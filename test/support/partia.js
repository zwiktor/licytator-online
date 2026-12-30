// Stół testowy do scenariuszy partii. Gracze A–D = miejsca 1–4 (indeksy 0–3).
// Czas płynie tylko przez mija(ms), więc timery są w pełni powtarzalne.

import { rozdaj, akcjaPartii, uplyw, nastepnyTermin, widokPartii } from "../../src/domain/partia.js";
import { lotKarty } from "../../src/domain/dane/karty.js";
import { CZAS_WYNIKU_MS, CZAS_PRZYGOTOWANIA_MS, CZAS_PRZERWY_MS } from "../../src/domain/dane/zasady.js";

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
  // Rozdanie w chwili 0, minuta przygotowania i komunikat przed rundą 1; scenariusze
  // rundy 1 zaczynają się w chwili odkrycia pierwszej karty.
  let teraz = CZAS_PRZYGOTOWANIA_MS + CZAS_PRZERWY_MS;
  let stan = rozdaj({ scenariusz: opcje.scenariusz ?? "2", ziarno: opcje.ziarno ?? 1, teraz: 0 });
  stan = uplyw(stan, CZAS_PRZYGOTOWANIA_MS).stan;
  stan = uplyw(stan, teraz).stan;

  naMiejsca(opcje.gotowka, (g, v) => (stan.gracze[g].gotowka = v));
  naMiejsca(opcje.bloker, (g, v) => (stan.gracze[g].bloker = v));
  naMiejsca(opcje.kolekcja, (g, lista) => (stan.gracze[g].kolekcja = lista.map(k)));
  if (opcje.karta) ustawBiezacaKarte(stan, k(opcje.karta));

  let ostatni = { blad: null, zdarzenia: [] };
  const stol = {
    get stan() { return stan; },
    get teraz() { return teraz; },
    get blad() { return ostatni.blad; },
    get kod() { return ostatni.kod ?? null; },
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
    // Runda 2: do ujawnienia ofert (pełne 30 s albo wcześniej, gdy oferty złożyli wszyscy).
    ujawnij() { return stol.mija(Math.max(0, stan.licytacja.koniec - teraz)); },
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
    // Po ostatniej licytacji rundy przechodzi też przez komunikat przed następną rundą.
    pominLicytacje() {
      stol.mija(stan.licytacja.koniec - teraz + CZAS_WYNIKU_MS);
      if (stan.przerwa) {
        const wczesniej = ostatni.zdarzenia;
        stol.mija(stan.przerwa.koniec - teraz);
        ostatni = { blad: null, zdarzenia: [...wczesniej, ...ostatni.zdarzenia] };
      }
      return stol;
    },
    ustawKarte(opis) { ustawBiezacaKarte(stan, k(opis)); return stol; },
    // Przejdź przez rundę 1 bez ofert (karty wychodzą z gry) aż do odkrycia pierwszej pary rundy 2.
    doRundy2() {
      while (stan.runda === 1) stol.pominLicytacje();
      return stol;
    },
    // Przejdź przez rundy 1 i 2 bez ofert aż do odkrycia pierwszej pary rundy 3.
    doRundy3() {
      while (stan.runda < 3) stol.pominLicytacje();
      return stol;
    },
    // Podstaw konkretne karty jako bieżącą parę rundy 2 lub 3.
    ustawPare([pierwsza, druga]) {
      const para = stan.rundy[stan.runda][stan.indeks];
      zamienKarty(stan, para[0], k(pierwsza));
      zamienKarty(stan, stan.rundy[stan.runda][stan.indeks][1], k(druga));
      return stol;
    },
    widok(litera) { return widokPartii(stan, G[litera] ?? -1, teraz); },
  };
  return stol;
}

// Zamienia bieżącą kartę rundy 1 na kartę o danym LOT.
function ustawBiezacaKarte(stan, lot) {
  zamienKarty(stan, stan.rundy[1][stan.indeks], lot);
}

// Zamienia dwie karty miejscami w całym stanie (talia, rundy, licytacja, historia, kolekcje).
// Dzięki temu scenariusz może podstawić konkretne karty bez psucia reszty partii.
function zamienKarty(stan, a, b) {
  if (a === b) return;
  const zamien = (x) => (x === a ? b : x === b ? a : x);
  const lista = (l) => l.map((x) => (Array.isArray(x) ? x.map(zamien) : zamien(x)));
  stan.odlozone = lista(stan.odlozone);
  for (const r of [1, 2, 3]) stan.rundy[r] = lista(stan.rundy[r]);
  stan.wyszly = lista(stan.wyszly);
  for (const h of stan.historia) h.karty = lista(h.karty);
  for (const g of stan.gracze) g.kolekcja = lista(g.kolekcja);
  if (stan.licytacja) stan.licytacja.karty = lista(stan.licytacja.karty);
}
