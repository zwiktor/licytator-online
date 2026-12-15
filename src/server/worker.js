// Serwer: Cloudflare Worker + Durable Objects. Tylko transport i trwałość.
// Reguły gry żyją w src/domain/ – tu ich nie powielamy.
// Jeden obiekt Table = jeden stół. Klient wysyła akcję, serwer liczy nowy
// stan w domenie i odsyła każdemu graczowi jego widok.

import { DurableObject } from "cloudflare:workers";
import { nowyStol, akcjaLobby, widokLobby } from "../domain/lobby.js";

const LITERY_KODU = "ABCDEFGHJKLMNPQRSTUVWXYZ"; // bez I i O, żeby nie myliły się z 1 i 0

function nowyKod() {
  const bajty = crypto.getRandomValues(new Uint8Array(4));
  return Array.from(bajty, (b) => LITERY_KODU[b % LITERY_KODU.length]).join("");
}

function json(dane, status = 200) {
  return new Response(JSON.stringify(dane), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/new" && request.method === "POST") {
      return json({ kod: nowyKod() });
    }

    const dopasowanie = url.pathname.match(/^\/ws\/([A-Z]{4})$/);
    if (dopasowanie) {
      const stub = env.TABLES.get(env.TABLES.idFromName(dopasowanie[1]));
      return stub.fetch(request);
    }

    return env.ASSETS.fetch(request);
  },
};

// Nazwa klasy "Table" zostaje po angielsku: jest już wdrożona, a zmiana nazwy wymaga migracji Durable Objects.
export class Table extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.stan = null;
  }

  async wczytaj() {
    if (!this.stan) this.stan = (await this.ctx.storage.get("stan")) ?? nowyStol();
    return this.stan;
  }

  async fetch(request) {
    if (request.headers.get("Upgrade") !== "websocket") {
      return new Response("Oczekiwano połączenia WebSocket", { status: 426 });
    }
    const para = new WebSocketPair();
    const [klient, serwer] = Object.values(para);
    this.ctx.acceptWebSocket(serwer); // Hibernation API
    return new Response(null, { status: 101, webSocket: klient });
  }

  async webSocketMessage(ws, surowa) {
    let wiadomosc;
    try {
      wiadomosc = JSON.parse(surowa);
    } catch {
      return this.wyslijBlad(ws, "Niepoprawna wiadomość");
    }
    const token = typeof wiadomosc.token === "string" ? wiadomosc.token.slice(0, 64) : null;
    if (!token) return this.wyslijBlad(ws, "Brak tokenu gracza");
    ws.serializeAttachment({ token });

    const stan = await this.wczytaj();
    if (wiadomosc.typ !== "witaj") {
      const wynik = akcjaLobby(stan, token, wiadomosc);
      if (wynik.blad) return this.wyslijBlad(ws, wynik.blad);
      this.stan = wynik.stan;
      await this.ctx.storage.put("stan", this.stan);
      // TODO (dane z testów): zapisać wynik.zdarzenia w historii partii.
    }
    this.rozeslij();
  }

  async webSocketClose() {
    await this.wczytaj();
    this.rozeslij();
  }

  async webSocketError() {
    await this.wczytaj();
    this.rozeslij();
  }

  rozeslij() {
    const polaczenia = this.ctx.getWebSockets();
    const online = new Set(
      polaczenia
        .filter((w) => w.readyState === WebSocket.OPEN)
        .map((w) => w.deserializeAttachment()?.token)
    );
    for (const ws of polaczenia) {
      const token = ws.deserializeAttachment()?.token;
      if (!token) continue;
      try {
        ws.send(JSON.stringify({ typ: "stan", ...widokLobby(this.stan, token, online) }));
      } catch {
        // połączenie już zamknięte
      }
    }
  }

  wyslijBlad(ws, komunikat) {
    ws.send(JSON.stringify({ typ: "blad", komunikat }));
  }
}
