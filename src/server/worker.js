// Serwer: Cloudflare Worker + Durable Objects. Tylko transport i trwałość.
// Reguły gry żyją w src/domain/ – tu ich nie powielamy.
// Jeden obiekt Table = jeden stół. Klient wysyła akcję, serwer liczy nowy
// stan w domenie i odsyła każdemu graczowi jego widok.

import { DurableObject } from "cloudflare:workers";
import { nowyStanStolu, wczytajStanStolu, akcjaStolu, uplywStolu, terminStolu, widokStolu } from "../domain/stol.js";
import { zapiszAnkiete } from "./ankiety.js";

const MAKS_POLACZEN = 16; // 4 graczy, kilka kart i urządzeń na zapas
const DOBA_MS = 24 * 60 * 60 * 1_000;
// Decyzja Wiktora z 30.12.2026: stół bez ruchu przez 30 dni znika. Zapis ruchu może być o dobę starszy niż ruch,
// więc doliczamy dobę: stół znika między 30. a 31. dniem, nigdy wcześniej.
const PORZUCONY_PO_MS = 31 * DOBA_MS;
const PROBY_KODU = 20; // tyle razy losujemy kod, gdy trafiamy na zajęty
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
      // Stół powstaje tutaj, a nie przy pierwszym połączeniu: dzięki temu literówka w kodzie to błąd, a nie pusty stół.
      for (let i = 0; i < PROBY_KODU; i++) {
        const kod = nowyKod();
        if (await env.TABLES.get(env.TABLES.idFromName(kod)).utworz(kod)) return json({ kod });
      }
      return json({ blad: "Nie udało się utworzyć stołu" }, 503);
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
    this.kod = null; // kod stołu do komunikatów
    this.ruch = null; // ostatni ruch gracza (z dokładnością do doby)
  }

  // Wołane przez /api/new. false: stół o tym kodzie już istnieje i zostaje nietknięty.
  async utworz(kod) {
    if (await this.ctx.storage.get("stol")) return false;
    this.stan = nowyStanStolu();
    this.kod = kod;
    await Promise.all([this.ctx.storage.put("stol", this.stan), this.ctx.storage.put("kod", kod)]);
    await this.odnotujRuch();
    return true;
  }

  async wczytaj() {
    if (!this.stan) {
      // Stan ze starszej wersji gry wraca do lobby (patrz wczytajStanStolu).
      this.stan = wczytajStanStolu(await this.ctx.storage.get("stol"));
      this.kod = (await this.ctx.storage.get("kod")) ?? null;
    }
    return this.stan;
  }

  // Zapisujemy najwyżej raz na dobę, żeby nie dokładać zapisu do każdej oferty.
  async odnotujRuch() {
    const teraz = Date.now();
    this.ruch ??= (await this.ctx.storage.get("ruch")) ?? null;
    if (this.ruch !== null && teraz - this.ruch < DOBA_MS) return;
    this.ruch = teraz;
    await this.ctx.storage.put("ruch", teraz);
    if (terminStolu(this.stan) === null) await this.ustawAlarm();
  }

  // Stół sprzed tej zmiany nie ma zapisanego ruchu: 30 dni liczy się od teraz.
  async ostatniRuch() {
    this.ruch ??= (await this.ctx.storage.get("ruch")) ?? null;
    if (this.ruch === null) {
      this.ruch = Date.now();
      await this.ctx.storage.put("ruch", this.ruch);
    }
    return this.ruch;
  }

  // Jeden alarm na dwie sprawy: najbliższy termin w grze, a gdy go nie ma – sprzątanie porzuconego stołu.
  async ustawAlarm() {
    await this.ctx.storage.setAlarm(terminStolu(this.stan) ?? (await this.ostatniRuch()) + PORZUCONY_PO_MS);
  }

  // → true, gdy stół był porzucony i zniknął. Ankiety są w osobnej bazie i zostają.
  async posprzatany() {
    if (terminStolu(this.stan) !== null) return false;
    if (Date.now() - (await this.ostatniRuch()) < PORZUCONY_PO_MS) return false;
    for (const ws of this.ctx.getWebSockets()) {
      this.wyslijBlad(ws, "brakStolu", "Stół był nieużywany przez 30 dni");
      ws.close(4404, "Nie ma takiego stołu");
    }
    await this.ctx.storage.deleteAll(); // razem z alarmem; gdyby zawiodło, Cloudflare ponowi alarm
    this.stan = this.kod = this.ruch = null;
    return true;
  }

  // Zapis stanu i ustawienie alarmu na najbliższy termin (koniec licytacji, koniec ekranu wyniku).
  async zapisz(nowy) {
    if (nowy === this.stan) return;
    this.stan = nowy;
    await this.ctx.storage.put("stol", nowy);
    await this.ustawAlarm();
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
    const kod = new URL(request.url).pathname.slice(-4);
    if (!(await this.ctx.storage.get("stol"))) {
      // Przeglądarka nie widzi treści nieudanego połączenia, więc otwieramy je, wysyłamy błąd i zamykamy.
      serwer.accept();
      this.wyslijBlad(serwer, "brakStolu", `Nie ma stołu o kodzie ${kod}`);
      serwer.close(4404, "Nie ma takiego stołu");
      return new Response(null, { status: 101, webSocket: klient });
    }
    await this.wczytaj();
    if (!this.kod) {
      // Stół sprzed 30.12.2026 nie miał zapisanego kodu.
      this.kod = kod;
      await this.ctx.storage.put("kod", kod);
    }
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

    if (!this.stan && !(await this.ctx.storage.get("stol"))) {
      this.wyslijBlad(ws, "brakStolu", "Nie ma takiego stołu"); // zniknął, gdy karta była otwarta
      return ws.close(4404, "Nie ma takiego stołu");
    }
    const stan = await this.wczytaj();
    await this.odnotujRuch();
    // 128 bitów: ziarna nie da się odgadnąć z odkrytych kart.
    const ziarno = Array.from(crypto.getRandomValues(new Uint32Array(4)));
    const ziarnoBotow = Array.from(crypto.getRandomValues(new Uint32Array(4)));
    const wynik = akcjaStolu(stan, token, wiadomosc, { teraz: Date.now(), ziarno, ziarnoBotow, kod: this.kod });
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
    if (!this.stan && !(await this.ctx.storage.get("stol"))) return;
    const stan = await this.wczytaj();
    if (await this.posprzatany()) return;
    const wynik = uplywStolu(stan, Date.now());
    await this.zapisz(wynik.stan);
    if (wynik.stan === stan) await this.ustawAlarm(); // alarm przyszedł za wcześnie
    this.rozeslij(wynik.zdarzenia);
  }

  async webSocketClose() {
    if (!this.stan && !(await this.ctx.storage.get("stol"))) return;
    await this.wczytaj();
    this.rozeslij();
  }

  async webSocketError() {
    await this.webSocketClose();
  }

  rozeslij(zdarzenia = []) {
    const polaczenia = this.ctx.getWebSockets();
    const online = new Set(
      polaczenia
        .filter((w) => w.readyState === WebSocket.OPEN)
        .map((w) => w.deserializeAttachment()?.token)
    );
    const teraz = Date.now();
    const publiczne = zdarzenia.filter((z) => !z.prywatne);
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
