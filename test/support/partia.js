// Stół testowy do scenariuszy partii. Gracze A–D = miejsca 1–4 (indeksy 0–3).
// Czas płynie tylko przez mija(ms), więc timery są w pełni powtarzalne.

import { rozdaj, akcjaPartii, uplyw, nastepnyTermin, widokPartii } from "../../src/domain/partia.js";
import { lotKarty } from "../../src/domain/dane/karty.js";
import { CZAS_WYNIKU_MS } from "../../src/domain/dane/zasady.js";

export const G = { A: 0, B: 1, C: 2, D: 3 };

// "inkowie 4" → LOT
export function k(opis) {
  const [kategoria, nr] = opis.split(" ");
  return lotKarty(kategoria, Number(nr));
}

function naMiejsca(obiekt, f) {
  for (const [litera, wartosc] of Object.entries(obiekt ?? {})) f(G[litera], wartosc);
}

// opcje: { scenariusz, ziarno, gotowka: {A: 500}, kolekcja: {A: ["inkowie 1"]},
//          bloker: {A: "uzyty"}, karta: "inkowie 4" (bieżąca karta rundy 1) }
export function zakladajac(opcje = {}) {
  let teraz = 0;
  let stan = rozdaj({ scenariusz: opcje.scenariusz ?? "2", ziarno: opcje.ziarno ?? 1, teraz });

  naMiejsca(opcje.gotowka, (g, v) => (stan.gracze[g].gotowka = v));
  naMiejsca(opcje.bloker, (g, v) => (stan.gracze[g].bloker = v));
  naMiejsca(opcje.kolekcja, (g, lista) => (stan.gracze[g].kolekcja = lista.map(k)));
  if (opcje.karta) ustawBiezacaKarte(stan, k(opcje.karta));

  let ostatni = { blad: null, zdarzenia: [] };
  const stol = {
    get stan() { return stan; },
    get teraz() { return teraz; },
    get blad() { return ostatni.blad; },
    get zdarzenia() { return ostatni.zdarzenia; },
    gracz(litera) { return stan.gracze[G[litera]]; },

    // Akcja gracza w bieżącej chwili.
    gdy(litera, akcja) {
      ostatni = akcjaPartii(stan, G[litera], akcja, teraz);
      stan = ostatni.stan;
      return stol;
    },
    oferta(litera, kwota) { return stol.gdy(litera, { typ: "oferta", kwota }); },
    blokuje(litera, cel) { return stol.gdy(litera, { typ: "blokuj", cel: G[cel] }); },

    // Upływ czasu tak jak na serwerze: alarm budzi stół w każdym terminie po kolei.
    mija(ms) {
      const cel = teraz + ms;
      const zdarzenia = [];
      for (;;) {
        const termin = nastepnyTermin(stan);
        if (termin === null || termin > cel) break;
        teraz = termin;
        const wynik = uplyw(stan, teraz);
        stan = wynik.stan;
        zdarzenia.push(...wynik.zdarzenia);
      }
      teraz = cel;
      ostatni = { blad: null, zdarzenia };
      return stol;
    },
    // Serwer spał i budzi się raz, dopiero po ms (spóźniony alarm).
    spoznionyAlarm(ms) {
      teraz += ms;
      const wynik = uplyw(stan, teraz);
      stan = wynik.stan;
      ostatni = { blad: null, zdarzenia: wynik.zdarzenia };
      return stol;
    },
    // Dokończ bieżącą licytację bez nowych ofert i przejdź przez ekran wyniku
    // aż do odkrycia następnej karty.
    pominLicytacje() { return stol.mija(stan.licytacja.koniec - teraz + CZAS_WYNIKU_MS); },
    ustawKarte(opis) { ustawBiezacaKarte(stan, k(opis)); return stol; },
    widok(litera) { return widokPartii(stan, G[litera], teraz); },
  };
  return stol;
}

// Zamienia bieżącą kartę rundy 1 z kartą o danym LOT (gdziekolwiek leży).
function ustawBiezacaKarte(stan, lot) {
  const r1 = stan.rundy[1];
  const i = stan.indeks;
  // Wszystkie listy kart, także pary rund 2 i 3.
  const listy = [r1, stan.odlozone, ...stan.rundy[2], ...stan.rundy[3]];
  const lista = listy.find((l) => l.includes(lot));
  const j = lista.indexOf(lot);
  [lista[j], r1[i]] = [r1[i], lista[j]];
  stan.licytacja.karty = [r1[i]];
}
