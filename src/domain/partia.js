// Domena: partia Licytatora (rozdanie i runda 1). Czyste funkcje.
// Czas (teraz, ms) i ziarno losowości przychodzą z zewnątrz.
//
//   rozdaj({ scenariusz, ziarno, teraz })        → stan
//   akcjaPartii(stan, gracz, akcja, teraz)       → { stan, blad, zdarzenia }
//   uplyw(stan, teraz)                           → { stan, zdarzenia }   (timery)
//   nastepnyTermin(stan)                         → ms | null             (kiedy wołać uplyw)
//   widokPartii(stan, gracz, teraz)              → co widzi gracz
//
// Stan jest kopiowany (structuredClone) przy każdej zmianie, wejście zostaje nietknięte.

import { generator, potasuj } from "./losowosc.js";
import { KARTY, karta } from "./dane/karty.js";
import { SCENARIUSZE } from "./dane/scenariusze.js";
import {
  GOTOWKA_STARTOWA, DOPLATA, CENA_WYWOLAWCZA, MIN_PODBICIE, KROK_KWOTY,
  CZAS_LICYTACJI_MS, CZAS_WYNIKU_MS, LICZBA_ODLOZONYCH, KART_W_RUNDZIE,
  PREMIA_INKOW, STRATA_ORIENTU,
} from "./dane/zasady.js";

const LICZBA_GRACZY = 4;

// ---------- Rozdanie ----------

export function rozdaj({ scenariusz, ziarno, teraz }) {
  const losuj = generator(ziarno);
  const nrScenariusza = scenariusz === "random"
    ? String(1 + Math.floor(losuj() * 3))
    : String(scenariusz);
  const dane = SCENARIUSZE[nrScenariusza];
  if (!dane) throw new Error(`Nieznany scenariusz ${scenariusz}`);

  const talia = potasuj(KARTY.map((x) => x.lot), losuj);
  const odlozone = talia.slice(0, LICZBA_ODLOZONYCH);
  const reszta = talia.slice(LICZBA_ODLOZONYCH);
  const runda1 = reszta.slice(0, KART_W_RUNDZIE);
  const pary = (lista) => [0, 2, 4, 6].map((i) => [lista[i], lista[i + 1]]);
  const runda2 = pary(reszta.slice(KART_W_RUNDZIE, 2 * KART_W_RUNDZIE));
  const runda3 = pary(reszta.slice(2 * KART_W_RUNDZIE));

  const numeryWiedzy = potasuj([0, 1, 2, 3], losuj);
  const gracze = numeryWiedzy.map((nr) => ({
    gotowka: GOTOWKA_STARTOWA,
    bloker: "gotowy",
    kolekcja: [],
    numerWiedzy: nr,
    wiedza: [
      { rodzaj: "specjalnosc", kategoria: dane.wiedza[nr].specjalnosc, pokazanoKomu: [] },
      { rodzaj: "wspolna", kategoria: dane.wiedza[nr].wspolna, pokazanoKomu: [] },
    ],
  }));

  return {
    scenariusz: nrScenariusza,
    gracze,
    odlozone,
    rundy: { 1: runda1, 2: runda2, 3: runda3 },
    runda: 1,
    indeks: 0,
    licytacja: nowaLicytacja([runda1[0]], teraz),
    wynik: null, // ekran wyniku po licytacji: { karty, zwyciezca, cena, efekty, koniec }
    wyszly: [],
    historia: [], // rozliczone licytacje: { runda, indeks, karty, zwyciezca, cena }
  };
}

function nowaLicytacja(karty, teraz) {
  return { karty, oferty: [], blokady: [], start: teraz, koniec: teraz + CZAS_LICYTACJI_MS };
}

// ---------- Pomocnicy licytacji ----------

function zablokowani(licytacja) {
  return new Set(licytacja.blokady.map((b) => b.kogo));
}

// Najwyższa ważna oferta: oferty rosną, więc to ostatnia oferta gracza niezablokowanego.
function najwyzsza(licytacja) {
  const wykluczeni = zablokowani(licytacja);
  for (let i = licytacja.oferty.length - 1; i >= 0; i--) {
    const o = licytacja.oferty[i];
    if (!wykluczeni.has(o.gracz)) return o;
  }
  return null;
}

function blad(stan, komunikat) {
  return { stan, blad: komunikat, zdarzenia: [] };
}

// ---------- Akcje graczy ----------

export function akcjaPartii(stan, gracz, akcja, teraz) {
  if (!Number.isInteger(gracz) || gracz < 0 || gracz >= LICZBA_GRACZY) return blad(stan, "Nie siedzisz przy stole");
  switch (akcja?.typ) {
    case "oferta": return oferta(stan, gracz, akcja.kwota, teraz);
    case "blokuj": return blokuj(stan, gracz, akcja.cel, teraz);
    case "pokaz-wiedze": return pokazWiedze(stan, gracz, akcja.karta, akcja.komu);
    default: return blad(stan, "Nieznana akcja");
  }
}

function oferta(stan, gracz, kwota, teraz) {
  const l = stan.licytacja;
  if (!l || teraz >= l.koniec) return blad(stan, "Teraz nie trwa licytacja");
  if (zablokowani(l).has(gracz)) return blad(stan, "Jesteś zablokowany w tej licytacji");
  if (!Number.isInteger(kwota) || kwota % KROK_KWOTY !== 0) return blad(stan, `Kwota musi być wielokrotnością ${KROK_KWOTY}`);
  if (kwota < CENA_WYWOLAWCZA) return blad(stan, `Najniższa oferta to ${CENA_WYWOLAWCZA}`);
  if (kwota > stan.gracze[gracz].gotowka) return blad(stan, "Nie masz tyle gotówki");
  const prowadzi = najwyzsza(l);
  if (prowadzi && prowadzi.gracz === gracz) return blad(stan, "Twoja oferta już prowadzi");
  if (prowadzi && kwota < prowadzi.kwota + MIN_PODBICIE) return blad(stan, `Podbij co najmniej do ${prowadzi.kwota + MIN_PODBICIE}`);

  const nowy = structuredClone(stan);
  nowy.licytacja.oferty.push({ gracz, kwota });
  nowy.licytacja.koniec = teraz + CZAS_LICYTACJI_MS;
  return { stan: nowy, blad: null, zdarzenia: [{ typ: "oferta", gracz, kwota }] };
}

function blokuj(stan, gracz, cel, teraz) {
  const l = stan.licytacja;
  if (!l || teraz >= l.koniec) return blad(stan, "Blokować można tylko w trakcie licytacji");
  if (stan.gracze[gracz].bloker !== "gotowy") return blad(stan, "Twój Bloker jest już użyty");
  if (!Number.isInteger(cel) || cel < 0 || cel >= LICZBA_GRACZY) return blad(stan, "Nieznany gracz");
  if (cel === gracz) return blad(stan, "Nie możesz zablokować siebie");
  const wykluczeni = zablokowani(l);
  if (wykluczeni.has(gracz)) return blad(stan, "Jesteś zablokowany w tej licytacji");
  if (wykluczeni.has(cel)) return blad(stan, "Ten gracz jest już zablokowany");

  const nowy = structuredClone(stan);
  nowy.gracze[gracz].bloker = "uzyty";
  nowy.licytacja.blokady.push({ kto: gracz, kogo: cel });
  nowy.licytacja.koniec = teraz + CZAS_LICYTACJI_MS; // blokada zawsze restartuje timer
  return { stan: nowy, blad: null, zdarzenia: [{ typ: "blokada", kto: gracz, kogo: cel }] };
}

function pokazWiedze(stan, gracz, nrKarty, komu) {
  if (nrKarty !== 0 && nrKarty !== 1) return blad(stan, "Nieznana karta wiedzy");
  if (!Array.isArray(komu)) return blad(stan, "Wybierz graczy");
  const odbiorcy = [...new Set(komu)].filter((g) => Number.isInteger(g) && g >= 0 && g < LICZBA_GRACZY && g !== gracz);
  if (odbiorcy.length === 0) return blad(stan, "Wybierz graczy");

  const nowy = structuredClone(stan);
  const w = nowy.gracze[gracz].wiedza[nrKarty];
  w.pokazanoKomu = [...new Set([...w.pokazanoKomu, ...odbiorcy])].sort();
  return { stan: nowy, blad: null, zdarzenia: [{ typ: "pokazano-wiedze", gracz, karta: nrKarty, komu: odbiorcy }] };
}

// ---------- Upływ czasu ----------

export function nastepnyTermin(stan) {
  if (stan.licytacja) return stan.licytacja.koniec;
  if (stan.wynik) return stan.wynik.koniec;
  return null;
}

// Rozlicza wszystkie terminy do chwili „teraz” (także kilka naraz po przerwie serwera).
export function uplyw(stan, teraz) {
  let s = stan;
  const zdarzenia = [];
  for (;;) {
    const termin = nastepnyTermin(s);
    if (termin === null || teraz < termin) break;
    if (s === stan) s = structuredClone(stan);
    // Po przerwie serwera rozliczamy zaległy termin, ale kolejny etap
    // (ekran wyniku, nowa licytacja) dostaje pełny czas liczony od „teraz”.
    const start = Math.max(termin, teraz);
    if (s.licytacja) zakonczLicytacje(s, start, zdarzenia);
    else zakonczWynik(s, start, zdarzenia);
  }
  return { stan: s, zdarzenia };
}

function zakonczLicytacje(s, chwila, zdarzenia) {
  const l = s.licytacja;
  const wygrana = najwyzsza(l);
  const efekty = [];
  if (!wygrana) {
    s.wyszly.push(...l.karty);
    zdarzenia.push({ typ: "wyszla", karty: l.karty });
  } else {
    const g = s.gracze[wygrana.gracz];
    g.gotowka -= wygrana.kwota; // najpierw płatność
    g.kolekcja.push(...l.karty);
    zdarzenia.push({ typ: "wygrana", gracz: wygrana.gracz, karty: l.karty, cena: wygrana.kwota });
    for (const lot of l.karty) efekty.push(...efektNatychmiastowy(s, wygrana.gracz, lot)); // potem efekt
    zdarzenia.push(...efekty);
  }
  s.historia.push({ runda: s.runda, indeks: s.indeks, karty: l.karty, zwyciezca: wygrana?.gracz ?? null, cena: wygrana?.kwota ?? null });
  s.licytacja = null;
  s.wynik = { karty: l.karty, zwyciezca: wygrana?.gracz ?? null, cena: wygrana?.kwota ?? null, efekty, koniec: chwila + CZAS_WYNIKU_MS };
}

function efektNatychmiastowy(s, gracz, lot) {
  const { kategoria } = karta(lot);
  const g = s.gracze[gracz];
  const ile = g.kolekcja.filter((x) => karta(x).kategoria === kategoria).length; // łącznie z nową kartą
  const stopien = Math.min(ile, 5) - 1;

  if (kategoria === "inkowie") {
    const premia = PREMIA_INKOW[stopien];
    g.gotowka += premia;
    return [{ typ: "premia-inkow", gracz, kwota: premia }];
  }
  if (kategoria === "orient") {
    const strata = STRATA_ORIENTU[stopien];
    const straty = [];
    s.gracze.forEach((inny, i) => {
      if (i === gracz) return;
      const ubytek = Math.min(inny.gotowka, strata); // nikt nie schodzi poniżej zera; strata idzie do banku
      inny.gotowka -= ubytek;
      straty.push({ gracz: i, kwota: ubytek });
    });
    return [{ typ: "strata-orientu", gracz, kwota: strata, straty }];
  }
  if (kategoria === "slowianie" && g.bloker === "uzyty") {
    g.bloker = "gotowy";
    return [{ typ: "odswiezenie-blokera", gracz }];
  }
  return [];
}

function zakonczWynik(s, chwila, zdarzenia) {
  s.wynik = null;
  if (s.runda === 1 && s.indeks < KART_W_RUNDZIE - 1) {
    s.indeks += 1;
    s.licytacja = nowaLicytacja([s.rundy[1][s.indeks]], chwila);
    zdarzenia.push({ typ: "odkryta", runda: 1, indeks: s.indeks, karty: s.licytacja.karty });
    return;
  }
  if (s.runda === 1) {
    zdarzenia.push({ typ: "koniec-rundy", runda: 1 });
    s.runda = 2;
    s.indeks = 0;
    for (const g of s.gracze) g.gotowka += DOPLATA;
    zdarzenia.push({ typ: "doplata", kwota: DOPLATA });
    // Runda 2 (oferty w ciemno) – kolejny krok. Na razie partia czeka w rundzie 2.
  }
}

// ---------- Widok gracza ----------

const publicznaKarta = (lot) => {
  const { kategoria, nr, nazwa } = karta(lot);
  return { lot, kategoria, nr, nazwa };
};

function kartaWiedzy(stan, w) {
  const wartosci = SCENARIUSZE[stan.scenariusz].wartosci[w.kategoria];
  return {
    rodzaj: w.rodzaj,
    kategoria: w.kategoria,
    pozycje: wartosci.map((wartosc, i) => ({ nr: i + 1, wartosc })),
  };
}

export function widokPartii(stan, gracz, teraz) {
  const dane = SCENARIUSZE[stan.scenariusz];
  const l = stan.licytacja;
  const ja = stan.gracze[gracz];

  const pokazanaWiedza = [];
  stan.gracze.forEach((g, i) => {
    if (i === gracz) return;
    g.wiedza.forEach((w, nr) => {
      if (w.pokazanoKomu.includes(gracz)) pokazanaWiedza.push({ od: i, karta: nr, ...kartaWiedzy(stan, w) });
    });
  });

  return {
    scenariusz: { nr: stan.scenariusz, nazwa: dane.nazwa, opis: dane.opis },
    runda: stan.runda,
    indeks: stan.indeks,
    ty: gracz,
    liczbaOdlozonych: stan.odlozone.length,
    gracze: stan.gracze.map((g) => ({
      gotowka: g.gotowka,
      bloker: g.bloker,
      kolekcja: g.kolekcja.map(publicznaKarta),
    })),
    mojaWiedza: ja ? ja.wiedza.map((w, nr) => ({ karta: nr, pokazanoKomu: w.pokazanoKomu, ...kartaWiedzy(stan, w) })) : [],
    pokazanaWiedza,
    licytacja: l && {
      karty: l.karty.map(publicznaKarta),
      najwyzsza: najwyzsza(l) && { gracz: najwyzsza(l).gracz, kwota: najwyzsza(l).kwota },
      blokady: l.blokady.map((b) => ({ kto: b.kto, kogo: b.kogo })),
      pozostaloMs: Math.max(0, l.koniec - teraz),
    },
    wynik: stan.wynik && {
      karty: stan.wynik.karty.map(publicznaKarta),
      zwyciezca: stan.wynik.zwyciezca,
      cena: stan.wynik.cena,
      efekty: stan.wynik.efekty,
      pozostaloMs: Math.max(0, stan.wynik.koniec - teraz),
    },
    historia: stan.historia.map((h) => ({ ...h, karty: h.karty.map(publicznaKarta) })),
  };
}
