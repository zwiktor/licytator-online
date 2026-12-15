// Licytator online – serwer (Cloudflare Worker + Durable Objects).
// Jeden obiekt Table = jeden stół. Serwer jest źródłem prawdy:
// klienci wysyłają akcje, a serwer odsyła każdemu jego widok stanu.

import { DurableObject } from "cloudflare:workers";

const CODE_LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ"; // bez I i O, żeby nie myliły się z 1 i 0
const SEATS = 4;
const SCENARIOS = ["1", "2", "3", "random"];

function newCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(4));
  return Array.from(bytes, (b) => CODE_LETTERS[b % CODE_LETTERS.length]).join("");
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Nowy stół: zwraca kod, pod którym stół jest dostępny.
    if (url.pathname === "/api/new" && request.method === "POST") {
      return json({ code: newCode() });
    }

    // Połączenie WebSocket z konkretnym stołem.
    const match = url.pathname.match(/^\/ws\/([A-Z]{4})$/);
    if (match) {
      const stub = env.TABLES.get(env.TABLES.idFromName(match[1]));
      return stub.fetch(request);
    }

    // Wszystko inne to pliki z folderu public/.
    return env.ASSETS.fetch(request);
  },
};

export class Table extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.state = null;
  }

  async load() {
    if (!this.state) {
      this.state = (await this.ctx.storage.get("state")) ?? {
        phase: "lobby", // lobby → game (logika gry w kolejnym kroku)
        scenario: "random",
        seats: Array(SEATS).fill(null), // { name, token }
        createdAt: Date.now(),
        log: [],
      };
    }
    return this.state;
  }

  async save() {
    await this.ctx.storage.put("state", this.state);
  }

  async fetch(request) {
    if (request.headers.get("Upgrade") !== "websocket") {
      return new Response("Oczekiwano połączenia WebSocket", { status: 426 });
    }
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    // Hibernation API: obiekt może zasnąć między wiadomościami, połączenia zostają.
    this.ctx.acceptWebSocket(server);
    return new Response(null, { status: 101, webSocket: client });
  }

  async webSocketMessage(ws, raw) {
    let msg;
    try {
      msg = JSON.parse(raw);
    } catch {
      return this.sendError(ws, "Niepoprawna wiadomość");
    }

    const st = await this.load();
    const token = typeof msg.token === "string" ? msg.token.slice(0, 64) : null;
    if (!token) return this.sendError(ws, "Brak tokenu gracza");

    // Każde połączenie pamięta token gracza (przetrwa hibernację obiektu).
    ws.serializeAttachment({ token });

    const mySeat = st.seats.findIndex((s) => s && s.token === token);
    const isHost = mySeat === 0;

    switch (msg.type) {
      case "hello":
        break; // tylko przypięcie tokenu i odesłanie stanu

      case "sit": {
        if (st.phase !== "lobby") return this.sendError(ws, "Gra już trwa");
        const seat = Number(msg.seat);
        const name = String(msg.name ?? "").trim().slice(0, 20);
        if (!Number.isInteger(seat) || seat < 0 || seat >= SEATS) return this.sendError(ws, "Złe miejsce");
        if (!name) return this.sendError(ws, "Wpisz pseudonim");
        if (st.seats[seat] && st.seats[seat].token !== token) return this.sendError(ws, "Miejsce zajęte");
        if (mySeat !== -1) st.seats[mySeat] = null; // przesiadka
        st.seats[seat] = { name, token };
        st.log.push({ t: Date.now(), e: "sit", seat, name });
        break;
      }

      case "leave": {
        if (st.phase !== "lobby") return this.sendError(ws, "Gra już trwa");
        if (mySeat !== -1) {
          st.seats[mySeat] = null;
          st.log.push({ t: Date.now(), e: "leave", seat: mySeat });
        }
        break;
      }

      case "scenario": {
        if (!isHost) return this.sendError(ws, "Scenariusz wybiera gospodarz (miejsce 1)");
        if (!SCENARIOS.includes(msg.scenario)) return this.sendError(ws, "Nieznany scenariusz");
        st.scenario = msg.scenario;
        break;
      }

      case "start": {
        if (!isHost) return this.sendError(ws, "Partię startuje gospodarz (miejsce 1)");
        if (st.seats.some((s) => !s)) return this.sendError(ws, "Potrzeba czterech graczy");
        st.phase = "game";
        st.log.push({ t: Date.now(), e: "start", scenario: st.scenario });
        // TODO: rozdanie kart wiedzy, Blokerów, 1000 żetonów i start rundy 1.
        break;
      }

      default:
        return this.sendError(ws, "Nieznana akcja");
    }

    await this.save();
    this.broadcast();
  }

  async webSocketClose() {
    await this.load();
    this.broadcast();
  }

  async webSocketError() {
    await this.load();
    this.broadcast();
  }

  // Widok stanu dla jednego gracza: bez tokenów innych osób,
  // a w przyszłości bez ukrytych wartości kart.
  viewFor(token) {
    const st = this.state;
    const online = new Set(
      this.ctx
        .getWebSockets()
        .filter((w) => w.readyState === WebSocket.OPEN)
        .map((w) => w.deserializeAttachment()?.token)
    );
    return {
      type: "state",
      phase: st.phase,
      scenario: st.scenario,
      you: st.seats.findIndex((s) => s && s.token === token),
      seats: st.seats.map((s) => (s ? { name: s.name, online: online.has(s.token) } : null)),
    };
  }

  broadcast() {
    for (const ws of this.ctx.getWebSockets()) {
      const token = ws.deserializeAttachment()?.token;
      if (!token) continue;
      try {
        ws.send(JSON.stringify(this.viewFor(token)));
      } catch {
        // połączenie już zamknięte
      }
    }
  }

  sendError(ws, message) {
    ws.send(JSON.stringify({ type: "error", message }));
  }
}
