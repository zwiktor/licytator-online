// Serwer: Cloudflare Worker + Durable Objects. Tylko transport i trwałość.
// Reguły gry żyją w src/domain/ – tu ich nie powielamy.
// Jeden obiekt Table = jeden stół. Klient wysyła akcję, serwer liczy nowy
// stan w domenie i odsyła każdemu graczowi jego widok.

import { DurableObject } from "cloudflare:workers";
import { wczytajStanStolu, akcjaStolu, uplywStolu, terminStolu, widokStolu } from "../domain/stol.js";
import { zapiszAnkiete } from "./ankiety.js";

const MAKS_POLACZEN = 16; // 4 graczy, kilka kart i urządzeń na zapas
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
    if (!this.stan) {
      // Stan ze starszej wersji gry wraca do lobby (patrz wczytajStanStolu).
      this.stan = wczytajStanStolu(await this.ctx.storage.get("stol"));
    }
    return this.stan;
  }

  // Zapis stanu i ustawienie alarmu na najbliższy termin (koniec licytacji, koniec ekranu wyniku).
  async zapisz(nowy) {
    if (nowy === this.stan) return;
    this.stan = nowy;
    await this.ctx.storage.put("stol", nowy);
    const termin = terminStolu(nowy);
    if (termin === null) await this.ctx.storage.deleteAlarm();
    else await this.ctx.storage.setAlarm(termin);
  }

  async fetch(request) {
    if (request.headers.get("Upgrade") !== "websocket") {
      return new Response("Oczekiwano połączenia WebSocket", { status: 426 });
    }
    if (this.ctx.getWebSockets().length >= MAKS_POLACZEN) {
      return new Response("Przy tym stole jest za dużo połączeń", { status: 429 });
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
      wiadomosc = null;
    }
    if (typeof wiadomosc !== "object" || wiadomosc === null || Array.isArray(wiadomosc)) {
      return this.wyslijBlad(ws, "zlaWiadomosc", "Niepoprawna wiadomość");
    }
    const token = typeof wiadomosc.token === "string" ? wiadomosc.token.slice(0, 64) : null;
    if (!token) return this.wyslijBlad(ws, "brakTokenu", "Brak tokenu gracza");
    ws.serializeAttachment({ token });

    const stan = await this.wczytaj();
    // 128 bitów: ziarna nie da się odgadnąć z odkrytych kart.
    const ziarno = Array.from(crypto.getRandomValues(new Uint32Array(4)));
    const ziarnoBotow = Array.from(crypto.getRandomValues(new Uint32Array(4)));
    const wynik = akcjaStolu(stan, token, wiadomosc, { teraz: Date.now(), ziarno, ziarnoBotow });
    await this.zapisz(wynik.stan);
    if (wynik.blad) this.wyslijBlad(ws, wynik.kod, wynik.blad);
    // Ankiety: tylko do bazy D1, nigdy do graczy. Gracz widzi „Dzięki!” niezależnie od wyniku zapisu.
    for (const z of wynik.zdarzenia) {
      if (z.typ === "ankieta") await zapiszAnkiete(this.env.DB, z.rekord, this.ctx.id.toString());
    }
    // TODO (dane z testów): zapisać przebieg partii – po ustaleniu kształtu gry.
    this.rozeslij(wynik.zdarzenia);
  }

  // Timer licytacji: Cloudflare budzi obiekt w chwili najbliższego terminu.
  async alarm() {
    const stan = await this.wczytaj();
    const wynik = uplywStolu(stan, Date.now());
    await this.zapisz(wynik.stan);
    if (wynik.stan === stan) {
      // Alarm przyszedł za wcześnie: ustaw go ponownie.
      const termin = terminStolu(stan);
      if (termin !== null) await this.ctx.storage.setAlarm(termin);
    }
    this.rozeslij(wynik.zdarzenia);
  }

  async webSocketClose() {
    await this.wczytaj();
    this.rozeslij();
  }

  async webSocketError() {
    await this.wczytaj();
    this.rozeslij();
  }

  rozeslij(zdarzenia = []) {
    const polaczenia = this.ctx.getWebSockets();
    const online = new Set(
      polaczenia
        .filter((w) => w.readyState === WebSocket.OPEN)
        .map((w) => w.deserializeAttachment()?.token)
    );
    const teraz = Date.now();
    // Zdarzenia publiczne: bez pokazanych kart wiedzy (te widać tylko w widoku odbiorcy).
    const publiczne = zdarzenia.filter((z) => z.typ !== "pokazano-wiedze" && !z.prywatne);
    for (const ws of polaczenia) {
      const token = ws.deserializeAttachment()?.token;
      if (!token) continue;
      try {
        ws.send(JSON.stringify({ typ: "stan", ...widokStolu(this.stan, token, online, teraz), zdarzenia: publiczne }));
      } catch {
        // połączenie już zamknięte
      }
    }
  }

  // kod: klient wybiera po nim tekst (docs/design/implementacja.md §4); komunikat: tekst zapasowy.
  wyslijBlad(ws, kod, komunikat) {
    try {
      ws.send(JSON.stringify({ typ: "blad", kod, komunikat }));
    } catch {
      // nadawca już się rozłączył
    }
  }
}
