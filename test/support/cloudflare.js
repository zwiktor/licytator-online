// Atrapa Cloudflare do testów serwera: worker.js importuje „cloudflare:workers”,
// którego nie ma w Node. Tylko to, czego używa klasa Table.

import { registerHooks } from "node:module";

const ATRAPA = "data:text/javascript," + encodeURIComponent(
  "export class DurableObject { constructor(ctx, env) { this.ctx = ctx; this.env = env; } }"
);
registerHooks({
  resolve: (nazwa, kontekst, dalej) =>
    nazwa === "cloudflare:workers" ? { url: ATRAPA, shortCircuit: true } : dalej(nazwa, kontekst),
});

const { Table } = await import("../../src/server/worker.js");

// Stół z pamięcią zamiast Durable Object. polacz() → { wyslij(akcja), odebrane: [wiadomości] }
export function stolSerwera() {
  const pamiec = new Map();
  const polaczenia = [];
  const stol = new Table({
    id: "stol-testowy",
    getWebSockets: () => polaczenia,
    storage: {
      get: async (k) => pamiec.get(k),
      put: async (k, v) => { pamiec.set(k, structuredClone(v)); },
      setAlarm: async () => {},
      deleteAlarm: async () => {},
    },
  }, {});
  return {
    polacz(token) {
      const odebrane = [];
      let zalacznik = null;
      const ws = {
        readyState: WebSocket.OPEN,
        send: (tekst) => odebrane.push(JSON.parse(tekst)),
        serializeAttachment: (x) => { zalacznik = x; },
        deserializeAttachment: () => zalacznik,
      };
      polaczenia.push(ws);
      const surowe = (tekst) => stol.webSocketMessage(ws, tekst);
      return { odebrane, surowe, wyslij: (akcja) => surowe(JSON.stringify({ token, ...akcja })) };
    },
  };
}
