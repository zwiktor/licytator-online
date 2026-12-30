// Atrapa Cloudflare do testów serwera: worker.js importuje „cloudflare:workers”,
// którego nie ma w Node. Tylko to, czego używają worker i klasa Table.

import { registerHooks } from "node:module";

const ATRAPA = "data:text/javascript," + encodeURIComponent(
  "export class DurableObject { constructor(ctx, env) { this.ctx = ctx; this.env = env; } }"
);
registerHooks({
  resolve: (nazwa, kontekst, dalej) =>
    nazwa === "cloudflare:workers" ? { url: ATRAPA, shortCircuit: true } : dalej(nazwa, kontekst),
});

// Response z Node nie pozwala na status 101 i nie zna pola webSocket.
globalThis.Response = class {
  constructor(tresc, { status = 200, webSocket = null } = {}) {
    Object.assign(this, { tresc, status, webSocket });
  }
  async json() { return JSON.parse(this.tresc); }
};

// Para gniazd: co wyśle serwer, trafia do klient.odebrane.
globalThis.WebSocketPair = class {
  constructor() {
    const klient = { odebrane: [], zamkniete: null };
    let zalacznik = null;
    let przyjete = false; // prawdziwe środowisko odrzuca send i close przed przyjęciem gniazda
    const wymagajPrzyjecia = () => { if (!przyjete) throw new TypeError("Najpierw accept() albo acceptWebSocket()"); };
    const serwer = {
      klient,
      readyState: WebSocket.OPEN,
      accept() { przyjete = true; },
      send: (tekst) => { wymagajPrzyjecia(); klient.odebrane.push(JSON.parse(tekst)); },
      close: (kod, powod) => {
        wymagajPrzyjecia();
        klient.zamkniete = { kod, powod }; serwer.readyState = WebSocket.CLOSED;
      },
      serializeAttachment: (x) => { zalacznik = x; },
      deserializeAttachment: () => zalacznik,
    };
    this[0] = klient;
    this[1] = serwer;
  }
};

const { default: worker, Table } = await import("../../src/server/worker.js");

function obiektStolu() {
  const pamiec = new Map();
  const polaczenia = [];
  const obiekt = { pamiec, polaczenia, alarm: null };
  const ctx = {
    id: "stol-testowy",
    getWebSockets: () => polaczenia,
    acceptWebSocket: (ws) => { ws.accept(); polaczenia.push(ws); },
    storage: {
      get: async (k) => pamiec.get(k),
      put: async (k, v) => { pamiec.set(k, structuredClone(v)); },
      setAlarm: async (kiedy) => { obiekt.alarm = kiedy; },
      deleteAlarm: async () => { obiekt.alarm = null; },
      deleteAll: async () => { pamiec.clear(); obiekt.alarm = null; },
    },
  };
  obiekt.stol = new Table(ctx, {});
  // Hibernacja: Cloudflare tworzy obiekt od nowa, zostają tylko pamięć trwała i gniazda.
  obiekt.uspij = () => { obiekt.stol = new Table(ctx, {}); };
  return obiekt;
}

// Cały serwer: worker + stoły w pamięci. obiekt(kod) daje wgląd w Durable Object stołu.
export function serwer() {
  const obiekty = new Map();
  const obiekt = (kod) => {
    if (!obiekty.has(kod)) obiekty.set(kod, obiektStolu());
    return obiekty.get(kod);
  };
  const env = { TABLES: { idFromName: (kod) => kod, get: (kod) => obiekt(kod).stol } };
  const zapytanie = (sciezka, { method = "GET", headers = {} } = {}) =>
    worker.fetch({ url: `https://gra.test${sciezka}`, method, headers: new Headers(headers) }, env);

  return {
    obiekt,
    nowyStol: async () => (await (await zapytanie("/api/new", { method: "POST" })).json()).kod,
    // → { odebrane, zamkniete, surowe(tekst), wyslij(akcja) }
    async polacz(kod, token) {
      const { webSocket } = await zapytanie(`/ws/${kod}`, { headers: { Upgrade: "websocket" } });
      const o = obiekt(kod);
      const ws = o.polaczenia.find((x) => x.klient === webSocket);
      webSocket.surowe = (tekst) => o.stol.webSocketMessage(ws, tekst);
      webSocket.wyslij = (akcja) => webSocket.surowe(JSON.stringify({ token, ...akcja }));
      return webSocket;
    },
  };
}
