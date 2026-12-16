// Domena: stół = lobby + partia. Łączy obie części i ustala kolejność:
// najpierw upływ czasu, potem akcja gracza. Serwer tylko woła te funkcje.

import { nowyStol, akcjaLobby, widokLobby, miejsceGracza } from "./lobby.js";
import { rozdaj, akcjaPartii, uplyw, nastepnyTermin, widokPartii } from "./partia.js";
import { generator } from "./losowosc.js";

// Bot (podstawowy, do testów): na każdą kartę (R1) i parę (R2) jedna losowa oferta
// 100–300 co 50, złożona 1–4 s po odkryciu. W R2 przycięta do gotówki. Nie blokuje,
// nie pokazuje wiedzy, w dogrywce nie podbija (plan jest jeden na kartę lub parę).
const BOT_KWOTY = [100, 150, 200, 250, 300];
const BOT_OPOZNIENIE_MS = [1_000, 4_000];

const AKCJE_LOBBY = new Set(["usiadz", "wstan", "scenariusz", "start", "dodaj-bota", "usun-bota"]);

// Podbijamy przy każdej zmianie kształtu zapisanego stanu.
export const WERSJA_STANU = 3; // 3: runda 3 i koniec partii

export function nowyStanStolu() {
  return { wersja: WERSJA_STANU, lobby: nowyStol(), partia: null };
}

// Stan zapisany przez starszą wersję gry: trwająca partia przepada (nie da się jej
// bezpiecznie dokończyć), ale gracze zostają na swoich miejscach w lobby.
export function wczytajStanStolu(zapisany) {
  if (!zapisany) return nowyStanStolu();
  if (zapisany.wersja === WERSJA_STANU) return zapisany;
  const nowy = nowyStanStolu();
  const miejsca = zapisany.lobby?.miejsca;
  if (Array.isArray(miejsca) && miejsca.length === nowy.lobby.miejsca.length) {
    nowy.lobby = { ...nowy.lobby, scenariusz: zapisany.lobby.scenariusz ?? nowy.lobby.scenariusz, miejsca };
  }
  return nowy;
}

// Rozlicza timery partii i zaplanowane oferty botów do chwili „teraz”, po kolei.
export function uplywStolu(stan, teraz) {
  let s = zaplanujBoty(stan);
  const zdarzenia = [];
  for (;;) {
    if (!s.partia) break;
    const tGry = nastepnyTermin(s.partia);
    const tBota = terminBotow(s);
    const t = Math.min(tGry ?? Infinity, tBota ?? Infinity);
    if (t === Infinity || t > teraz) break;
    if (tBota !== null && tBota <= (tGry ?? Infinity)) {
      s = wykonajBota(s, zdarzenia);
    } else {
      const wynik = uplyw(s.partia, teraz);
      s = { ...s, partia: wynik.stan };
      zdarzenia.push(...wynik.zdarzenia);
    }
    s = zaplanujBoty(s);
  }
  return { stan: s, zdarzenia };
}

export function terminStolu(stan) {
  if (!stan.partia) return null;
  const tGry = nastepnyTermin(stan.partia);
  const tBota = terminBotow(stan);
  if (tGry === null) return tBota;
  if (tBota === null) return tGry;
  return Math.min(tGry, tBota);
}

// ---------- Boty ----------

function miejscaBotow(stan) {
  return stan.lobby.miejsca.flatMap((m, i) => (m?.bot ? [i] : []));
}

// Na każdą nową licytację każdy bot dostaje jeden plan: kwotę i chwilę oferty.
function zaplanujBoty(stan) {
  const l = stan.partia?.licytacja;
  if (!l || !stan.ziarnoBotow) return stan;
  const klucz = `${stan.partia.runda}:${stan.partia.indeks}`;
  if (stan.boty?.klucz === klucz) return stan;
  const plany = miejscaBotow(stan).map((gracz) => {
    const [z0, z1, z2, z3] = stan.ziarnoBotow;
    const losuj = generator([z0 ^ (stan.partia.runda * 97 + stan.partia.indeks), z1 ^ (gracz + 1), z2, z3]);
    let kwota = BOT_KWOTY[Math.floor(losuj() * BOT_KWOTY.length)];
    const [od, doMs] = BOT_OPOZNIENIE_MS;
    const kiedy = l.start + od + Math.floor(losuj() * (doMs - od + 1));
    // Oferta w ciemno: przycięta do gotówki (co 50); bez 50 w kieszeni bot nie oferuje.
    let zrobiony = false;
    if (l.rodzaj === "ciemno") {
      kwota = Math.min(kwota, Math.floor(stan.partia.gracze[gracz].gotowka / 50) * 50);
      if (kwota < 50) zrobiony = true;
    }
    return { gracz, kwota, kiedy, zrobiony };
  });
  return { ...stan, boty: { klucz, plany } };
}

function terminBotow(stan) {
  if (!stan.partia?.licytacja || !stan.boty) return null;
  const czekajace = stan.boty.plany.filter((p) => !p.zrobiony).map((p) => p.kiedy);
  return czekajace.length ? Math.min(...czekajace) : null;
}

function wykonajBota(stan, zdarzenia) {
  const plany = stan.boty.plany.map((p) => ({ ...p }));
  const plan = plany.filter((p) => !p.zrobiony).sort((a, b) => a.kiedy - b.kiedy)[0];
  plan.zrobiony = true;
  // Zasady sprawdza domena partii: za mało gotówki, blokada albo za niska kwota = brak oferty.
  const wynik = akcjaPartii(stan.partia, plan.gracz, { typ: "oferta", kwota: plan.kwota }, plan.kiedy);
  if (!wynik.blad) zdarzenia.push(...wynik.zdarzenia);
  return { ...stan, partia: wynik.stan, boty: { ...stan.boty, plany } };
}

// srodowisko: { teraz, ziarno } – ziarno potrzebne tylko przy starcie partii.
// srodowisko.ziarnoBotow (opcjonalnie): osobne 128 bitów dla botów, niezależne od talii.
export function akcjaStolu(stan, token, akcja, { teraz, ziarno, ziarnoBotow: ziarnoDlaBotow }) {
  const czas = uplywStolu(stan, teraz);
  let s = czas.stan;
  const zdarzenia = [...czas.zdarzenia];
  const blad = (komunikat) => ({ stan: s, blad: komunikat, zdarzenia });

  if (String(token).startsWith("bot:")) return blad("Niepoprawny token");
  if (akcja?.typ === "witaj") return { stan: s, blad: null, zdarzenia };

  if (AKCJE_LOBBY.has(akcja?.typ)) {
    const wynik = akcjaLobby(s.lobby, token, akcja);
    if (wynik.blad) return blad(wynik.blad);
    s = { ...s, lobby: wynik.stan };
    zdarzenia.push(...wynik.zdarzenia);
    if (akcja.typ === "start") {
      s.partia = rozdaj({ scenariusz: s.lobby.scenariusz, ziarno, teraz });
      s.ziarnoBotow = ziarnoDlaBotow ?? ziarnoBotow(ziarno);
      s = zaplanujBoty(s);
      zdarzenia.push({ typ: "rozdanie", scenariusz: s.partia.scenariusz });
    }
    return { stan: s, blad: null, zdarzenia };
  }

  if (!s.partia) return blad("Partia jeszcze się nie zaczęła");
  const gracz = miejsceGracza(s.lobby, token);
  if (gracz === -1) return blad("Nie siedzisz przy stole");
  const wynik = akcjaPartii(s.partia, gracz, akcja, teraz);
  if (wynik.blad) return blad(wynik.blad);
  return { stan: { ...s, partia: wynik.stan }, blad: null, zdarzenia: [...zdarzenia, ...wynik.zdarzenia] };
}

export function widokStolu(stan, token, online, teraz) {
  const lobby = widokLobby(stan.lobby, token, online);
  return {
    ...lobby,
    partia: stan.partia ? widokPartii(stan.partia, lobby.ty, teraz) : null,
  };
}

// Osobny strumień losowości dla botów, wyprowadzony z ziarna partii.
function ziarnoBotow(ziarno) {
  const losuj = generator(ziarno);
  return [0, 1, 2, 3].map(() => Math.floor(losuj() * 4294967296) >>> 0);
}
