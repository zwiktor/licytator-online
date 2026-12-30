// Domena: partia Licytatora (przygotowanie, runda 1, runda 2). Czyste funkcje.
// Czas (teraz, ms) i ziarno losowości przychodzą z zewnątrz.
//
//   rozdaj({ scenariusz, ziarno, teraz })        → stan
//   akcjaPartii(stan, gracz, akcja, teraz)       → { stan, blad, kod (przy błędzie), zdarzenia }
//   uplyw(stan, teraz)                           → { stan, zdarzenia }   (timery)
//   nastepnyTermin(stan)                         → ms | null             (kiedy wołać uplyw)
//   widokPartii(stan, gracz, teraz)              → co widzi gracz
//
// Etapy partii: przygotowanie (60 s) → runda 1 (8 licytacji jawnych) → runda 2 (4 pary,
// oferty w ciemno 30 s, przy remisie dogrywka) → runda 3 (4 pary licytowane jawnie,
// druga karta pary zakryta do końca licytacji) → koniec partii (punktacja: kolejny krok).
// Rodzaje licytacji: "jawna" (R1), "ciemno" (R2), "dogrywka" (remis w R2).
// Stan jest kopiowany (structuredClone) przy każdej zmianie, wejście zostaje nietknięte.

import { generator, potasuj, rzutK6 } from "./losowosc.js";
import { wynikPartii } from "./punktacja.js";
import { KARTY, karta, lotKarty } from "./dane/karty.js";
import { SCENARIUSZE } from "./dane/scenariusze.js";
import {
  GOTOWKA_STARTOWA, DOPLATA, MIN_OFERTA, MIN_PODBICIE, KROK_KWOTY, PRZEBICIA, DOMYSLNE_PRZEBICIE,
  CZAS_PRZYGOTOWANIA_MS, CZAS_PRZERWY_MS, CZAS_LICYTACJI_MS, CZAS_BUFORA_MS, CZAS_OFERT_W_CIEMNO_MS, CZAS_WYNIKU_MS,
  LICZBA_ODLOZONYCH, KART_W_RUNDZIE, PREMIA_INKOW, STRATA_ORIENTU, EFEKTY_KATEGORII,
} from "./dane/zasady.js";

const LICZBA_GRACZY = 4;
const PAR_W_RUNDZIE = KART_W_RUNDZIE / 2;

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
      { rodzaj: "specjalnosc", kategoria: dane.wiedza[nr].specjalnosc },
      { rodzaj: "wspolna", kategoria: dane.wiedza[nr].wspolna },
    ],
  }));

  return {
    scenariusz: nrScenariusza,
    rozdana: teraz, // do ankiety: długość partii
    gracze,
    odlozone,
    rundy: { 1: runda1, 2: runda2, 3: runda3 },
    runda: 1,
    indeks: 0,
    przygotowanie: { koniec: teraz + CZAS_PRZYGOTOWANIA_MS, gotowi: [] },
    przerwa: null, // komunikat przed rundą: { runda, poprzednia, doplata, koniec }
    licytacja: null,
    wynik: null, // ekran wyniku po licytacji
    wyszly: [],
    historia: [], // rozliczone licytacje: { runda, indeks, karty, zwyciezca, cena, efekty }
    // Losowania w trakcie partii (dogrywka bez podbicia) – z ziarna, nigdy w widoku.
    ziarnoLosowan: [0, 1, 2, 3].map(() => Math.floor(losuj() * 4294967296) >>> 0),
  };
}

function licytacjaJawna(karty, teraz) {
  return { rodzaj: "jawna", karty, oferty: [], blokady: [], start: teraz, koniec: teraz + CZAS_LICYTACJI_MS };
}

function licytacjaWCiemno(karty, teraz) {
  return { rodzaj: "ciemno", karty, oferty: [], blokady: [], start: teraz, koniec: teraz + CZAS_OFERT_W_CIEMNO_MS };
}

function dogrywka(karty, uczestnicy, prog, teraz) {
  return {
    rodzaj: "dogrywka", karty, uczestnicy, prog,
    oferty: [], blokady: [], start: teraz, koniec: teraz + CZAS_LICYTACJI_MS,
  };
}

// ---------- Pomocnicy licytacji ----------

function zablokowani(licytacja) {
  return new Set(licytacja.blokady.map((b) => b.kogo));
}

// Najwyższa oferta licytacji jawnej i dogrywki: oferty rosną, więc to ostatnia.
// Blokada jej nie cofa: zablokowany już nie licytuje, ale jego oferta zostaje w mocy
// (decyzja 29.12.2026). W rundzie 2 jest inaczej, patrz wazneOfertyWCiemno.
function najwyzsza(licytacja) {
  if (licytacja.rodzaj === "ciemno") return null;
  return licytacja.oferty[licytacja.oferty.length - 1] ?? null;
}

// Cena licytacji jawnej i dogrywki; kolejna oferta musi ją przebić.
function cena(licytacja) {
  return najwyzsza(licytacja)?.kwota ?? null;
}

// Ile zostało bufora po ostatniej zmianie ceny. Startuje tylko z ofertą: nie z blokadą,
// nową kartą ani początkiem dogrywki.
function buforMs(licytacja, teraz) {
  return Math.max(0, (licytacja.koniecBufora ?? teraz) - teraz);
}

// Oferty w ciemno, które się liczą (bez zablokowanych).
function wazneOfertyWCiemno(licytacja) {
  const wykluczeni = zablokowani(licytacja);
  return licytacja.oferty.filter((o) => !wykluczeni.has(o.gracz));
}

// kod: dla ekranu (docs/design/implementacja.md §4), blad: komunikat po polsku.
function blad(stan, kod, komunikat) {
  return { stan, blad: komunikat, kod, zdarzenia: [] };
}

// W dogrywce nikt nie używa Blokera: oferty są już ujawnione.
function blokadyDozwolone(licytacja) {
  return licytacja.rodzaj !== "dogrywka";
}

function trwa(stan, teraz) {
  return stan.licytacja && teraz < stan.licytacja.koniec;
}

// ---------- Akcje graczy ----------

export function akcjaPartii(stan, gracz, akcja, teraz) {
  if (!Number.isInteger(gracz) || gracz < 0 || gracz >= LICZBA_GRACZY) return blad(stan, "nieSiedzisz", "Nie siedzisz przy stole");
  if (stan.koniecPartii) return blad(stan, "poPartii", "Partia się skończyła");
  switch (akcja?.typ) {
    case "oferta": return oferta(stan, gracz, akcja.kwota, teraz);
    case "przebij": return przebij(stan, gracz, akcja.nad ?? null, akcja.podbicie ?? DOMYSLNE_PRZEBICIE, teraz);
    case "gotowy": return gotowy(stan, gracz, teraz);
    case "cofnij-gotowosc": return cofnijGotowosc(stan, gracz);
    case "blokuj": return blokuj(stan, gracz, akcja.cel, teraz);
    default: return blad(stan, "nieznanaAkcja", "Nieznana akcja");
  }
}

// → null albo [kod, komunikat]
function sprawdzKwote(stan, gracz, kwota) {
  if (!Number.isInteger(kwota) || kwota % KROK_KWOTY !== 0) return ["zlaKwota", `Kwota musi być wielokrotnością ${KROK_KWOTY}`];
  if (kwota < MIN_OFERTA) return ["zaMalaKwota", `Najniższa oferta to ${MIN_OFERTA}`];
  if (kwota > stan.gracze[gracz].gotowka) return ["brakGotowki", "Nie masz tyle gotówki"];
  return null;
}

function oferta(stan, gracz, kwota, teraz) {
  const l = stan.licytacja;
  if (!trwa(stan, teraz)) return blad(stan, "brakLicytacji", "Teraz nie trwa licytacja");
  if (zablokowani(l).has(gracz)) return blad(stan, "zablokowany", "Jesteś zablokowany w tej licytacji");
  const zlaKwota = sprawdzKwote(stan, gracz, kwota);
  if (zlaKwota) return blad(stan, ...zlaKwota);

  if (l.rodzaj === "ciemno") {
    if (l.oferty.some((o) => o.gracz === gracz)) return blad(stan, "ofertaZlozona", "Oferta w ciemno jest już złożona");
    const nowy = structuredClone(stan);
    nowy.licytacja.oferty.push({ gracz, kwota });
    kompletOfert(nowy, teraz);
    // Zdarzenie trafia do wszystkich: bez kwoty.
    return { stan: nowy, blad: null, zdarzenia: [{ typ: "oferta-w-ciemno", gracz }] };
  }

  if (l.rodzaj === "dogrywka" && !l.uczestnicy.includes(gracz)) return blad(stan, "pozaDogrywka", "W dogrywce licytują tylko remisujący");
  const ostatnia = l.oferty[l.oferty.length - 1];
  if (ostatnia && ostatnia.gracz === gracz) return blad(stan, "prowadzisz", "Twoja oferta już prowadzi");
  const pulap = cena(l) ?? (l.rodzaj === "dogrywka" ? l.prog : null);
  if (pulap !== null && kwota < pulap + MIN_PODBICIE) return blad(stan, "zaMalaKwota", `Podbij co najmniej do ${pulap + MIN_PODBICIE}`);

  const nowy = structuredClone(stan);
  nowy.licytacja.oferty.push({ gracz, kwota });
  nowy.licytacja.koniec = teraz + CZAS_LICYTACJI_MS;
  nowy.licytacja.koniecBufora = teraz + CZAS_BUFORA_MS;
  return { stan: nowy, blad: null, zdarzenia: [{ typ: "oferta", gracz, kwota }] };
}

// Przyciski przebicia +10 / +20 / +50: kwota = najwyższa oferta + przebicie (pierwsza oferta
// to samo przebicie, w dogrywce kwota remisowa + przebicie). „nad” to najwyższa oferta, którą
// widział gracz: gdy ktoś był szybszy, oferta jest odrzucana, żeby nikt nie przebił niechcący.
// Z tego samego powodu przebicie odpada przez 1 s po każdej zmianie ceny (bufor, decyzja 30.12.2026).
function przebij(stan, gracz, nad, podbicie, teraz) {
  const l = stan.licytacja;
  if (!trwa(stan, teraz)) return blad(stan, "brakLicytacji", "Teraz nie trwa licytacja");
  if (l.rodzaj === "ciemno") return blad(stan, "ofertaWCiemno", "W ofertach w ciemno wpisz kwotę");
  if (!PRZEBICIA.includes(podbicie)) return blad(stan, "zlePrzebicie", `Przebicie może wynosić ${PRZEBICIA.join(", ")} zł`);
  const aktualna = cena(l);
  if (nad !== aktualna) return blad(stan, "uprzedzil", "Ktoś Cię uprzedził");
  const podstawa = aktualna !== null ? aktualna : l.rodzaj === "dogrywka" ? l.prog : 0;
  const wynik = oferta(stan, gracz, podstawa + podbicie, teraz);
  // Bufor na końcu: zablokowany, prowadzący albo gracz bez gotówki dostaje swój właściwy powód.
  if (!wynik.blad && buforMs(l, teraz) > 0) return blad(stan, "uprzedzil", "Ktoś Cię uprzedził");
  return wynik;
}

// Przygotowanie: gracz zgłasza gotowość; gdy gotowi są wszyscy, gra rusza od razu.
function gotowy(stan, gracz, teraz) {
  if (!stan.przygotowanie) return blad(stan, "poPrzygotowaniu", "Przygotowanie już się skończyło");
  if (stan.przygotowanie.gotowi.includes(gracz)) return blad(stan, "juzGotowy", "Już jesteś gotowy");
  const nowy = structuredClone(stan);
  nowy.przygotowanie.gotowi = [...nowy.przygotowanie.gotowi, gracz].sort((a, b) => a - b);
  if (nowy.przygotowanie.gotowi.length === LICZBA_GRACZY) nowy.przygotowanie.koniec = teraz;
  return { stan: nowy, blad: null, zdarzenia: [{ typ: "gotowy", gracz }] };
}

// Gotowość można cofnąć, dopóki ktoś jeszcze się przygotowuje. Komplet gotowych kończy przygotowanie bez odwołania.
function cofnijGotowosc(stan, gracz) {
  const p = stan.przygotowanie;
  if (!p || p.gotowi.length === LICZBA_GRACZY) return blad(stan, "poPrzygotowaniu", "Przygotowanie już się skończyło");
  if (!p.gotowi.includes(gracz)) return blad(stan, "nieGotowy", "Nie zgłaszasz gotowości");
  const nowy = structuredClone(stan);
  nowy.przygotowanie.gotowi = p.gotowi.filter((g) => g !== gracz);
  return { stan: nowy, blad: null, zdarzenia: [{ typ: "cofnieta-gotowosc", gracz }] };
}

// Runda 2: miejsca graczy, którzy mogą jeszcze złożyć ofertę
// (niezablokowani, z co najmniej MIN_OFERTA, bez złożonej oferty).
function czekamyNa(gracze, licytacja) {
  const wykluczeni = zablokowani(licytacja);
  const zlozyli = new Set(licytacja.oferty.map((o) => o.gracz));
  return gracze.flatMap((g, i) => (!wykluczeni.has(i) && g.gotowka >= MIN_OFERTA && !zlozyli.has(i) ? [i] : []));
}

// Runda 2: gdy nie ma już na kogo czekać, zbieranie kończy się od razu.
function kompletOfert(s, teraz) {
  const l = s.licytacja;
  if (l?.rodzaj !== "ciemno") return;
  if (czekamyNa(s.gracze, l).length === 0) l.koniec = Math.min(l.koniec, teraz);
}

function blokuj(stan, gracz, cel, teraz) {
  const l = stan.licytacja;
  if (!trwa(stan, teraz)) return blad(stan, "brakLicytacji", "Blokować można tylko w trakcie licytacji");
  if (!blokadyDozwolone(l)) return blad(stan, "dogrywkaBezBlokad", "Po ogłoszeniu ofert nie można blokować");
  if (stan.gracze[gracz].bloker !== "gotowy") return blad(stan, "blokerUzyty", "Twój Bloker jest już użyty");
  if (!Number.isInteger(cel) || cel < 0 || cel >= LICZBA_GRACZY) return blad(stan, "nieznanyGracz", "Nieznany gracz");
  if (cel === gracz) return blad(stan, "blokadaSiebie", "Nie możesz zablokować siebie");
  const wykluczeni = zablokowani(l);
  if (wykluczeni.has(gracz)) return blad(stan, "zablokowany", "Jesteś zablokowany w tej licytacji");
  if (wykluczeni.has(cel)) return blad(stan, "juzZablokowany", "Ten gracz jest już zablokowany przez innego gracza");

  const nowy = structuredClone(stan);
  nowy.gracze[gracz].bloker = "uzyty";
  nowy.licytacja.blokady.push({ kto: gracz, kogo: cel });
  // Licytacja jawna: blokada restartuje timer. Oferty w ciemno: timer 30 s bez zmian.
  if (l.rodzaj === "jawna") nowy.licytacja.koniec = teraz + CZAS_LICYTACJI_MS;
  kompletOfert(nowy, teraz); // R2: blokada ostatniego, na którego czekamy, kończy zbieranie
  return { stan: nowy, blad: null, zdarzenia: [{ typ: "blokada", kto: gracz, kogo: cel }] };
}

// ---------- Upływ czasu ----------

export function nastepnyTermin(stan) {
  if (stan.przygotowanie) return stan.przygotowanie.koniec;
  if (stan.przerwa) return stan.przerwa.koniec;
  if (stan.licytacja) return stan.licytacja.koniec;
  if (stan.wynik) return stan.wynik.koniec;
  return null;
}

// Rozlicza wszystkie terminy do chwili „teraz”.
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
    if (s.przygotowanie) {
      s.przygotowanie = null;
      s.przerwa = { runda: 1, poprzednia: null, doplata: 0, koniec: start + CZAS_PRZERWY_MS };
      zdarzenia.push({ typ: "przerwa", runda: 1 });
    } else if (s.przerwa) {
      s.przerwa = null;
      odkryj(s, start, zdarzenia);
    } else if (s.licytacja) {
      zakonczLicytacje(s, start, zdarzenia);
    } else {
      zakonczWynik(s, start, zdarzenia);
    }
  }
  return { stan: s, zdarzenia };
}

// Odkrywa bieżącą kartę (R1) albo parę (R2) według s.runda i s.indeks.
function odkryj(s, chwila, zdarzenia) {
  if (s.runda === 1) s.licytacja = licytacjaJawna([s.rundy[1][s.indeks]], chwila);
  else if (s.runda === 2) s.licytacja = licytacjaWCiemno([...s.rundy[2][s.indeks]], chwila);
  else {
    // Runda 3: para licytowana jawnie, druga karta zakryta do końca licytacji.
    s.licytacja = { ...licytacjaJawna([...s.rundy[3][s.indeks]], chwila), zakryta: 1 };
  }
  // Zdarzenie trafia do wszystkich: bez zakrytej karty.
  const widoczne = s.licytacja.karty.filter((_, i) => i !== s.licytacja.zakryta);
  if (s.runda === 2) kompletOfert(s, chwila); // nikt nie może licytować → od razu ujawnienie
  zdarzenia.push({
    typ: "odkryta", runda: s.runda, indeks: s.indeks, karty: widoczne,
    ...(s.licytacja.zakryta !== undefined ? { zakryta: true } : {}),
  });
}

function zakonczLicytacje(s, chwila, zdarzenia) {
  const l = s.licytacja;
  s.licytacja = null;

  if (l.rodzaj === "ciemno") {
    const wazne = wazneOfertyWCiemno(l);
    const maks = Math.max(0, ...wazne.map((o) => o.kwota));
    const remis = wazne.filter((o) => o.kwota === maks).map((o) => o.gracz).sort((a, b) => a - b);
    zdarzenia.push({ typ: "ujawnienie", oferty: wazne, remis: remis.length > 1 ? remis : null });
    if (remis.length > 1) {
      // Remis: ekran z ujawnionymi ofertami, potem dogrywka tylko remisujących.
      zdarzenia.push({ typ: "remis", gracze: remis, kwota: maks });
      s.wynik = {
        karty: l.karty, zwyciezca: null, cena: null, efekty: [], oferty: wazne,
        remis, losowanie: false, losowani: null, dogrywka: { uczestnicy: remis, prog: maks }, koniec: chwila + CZAS_WYNIKU_MS,
      };
      return;
    }
    rozlicz(s, l.karty, remis.length ? { gracz: remis[0], kwota: maks } : null, chwila, zdarzenia, { oferty: wazne });
    return;
  }

  if (l.rodzaj === "dogrywka") {
    const wygrana = najwyzsza(l);
    if (wygrana) {
      rozlicz(s, l.karty, wygrana, chwila, zdarzenia, {});
    } else {
      // Nikt nie podbił: losowanie między remisującymi, zwycięzca płaci kwotę remisową.
      const [z0, z1, z2, z3] = s.ziarnoLosowan;
      const losuj = generator([z0 ^ (s.runda * 97 + s.indeks), z1, z2, z3]);
      const gracz = l.uczestnicy[Math.floor(losuj() * l.uczestnicy.length)];
      zdarzenia.push({ typ: "losowanie", gracze: l.uczestnicy, zwyciezca: gracz });
      rozlicz(s, l.karty, { gracz, kwota: l.prog }, chwila, zdarzenia, { losowani: l.uczestnicy });
    }
    return;
  }

  if (l.zakryta !== undefined) {
    // Runda 3: zakrytą kartę odkrywa się wszystkim zaraz po licytacji, przed rozliczeniem.
    zdarzenia.push({ typ: "odkryta-zakryta", karta: publicznaKarta(l.karty[l.zakryta]) });
  }
  rozlicz(s, l.karty, najwyzsza(l), chwila, zdarzenia, {});
}

// Płatność, karty do kolekcji, efekty natychmiastowe po kolei; potem ekran wyniku.
function rozlicz(s, karty, wygrana, chwila, zdarzenia, dodatki) {
  const efekty = [];
  if (!wygrana) {
    s.wyszly.push(...karty);
    zdarzenia.push({ typ: "wyszla", karty });
  } else {
    const g = s.gracze[wygrana.gracz];
    g.gotowka -= wygrana.kwota; // najpierw płatność
    zdarzenia.push({ typ: "wygrana", gracz: wygrana.gracz, karty, cena: wygrana.kwota });
    for (const lot of karty) {
      g.kolekcja.push(lot);
      efekty.push(...efektNatychmiastowy(s, wygrana.gracz, lot)); // potem efekty, karta po karcie
    }
    zdarzenia.push(...efekty);
  }
  s.historia.push({ runda: s.runda, indeks: s.indeks, karty, zwyciezca: wygrana?.gracz ?? null, cena: wygrana?.kwota ?? null, efekty });
  s.wynik = {
    karty,
    zwyciezca: wygrana?.gracz ?? null,
    cena: wygrana?.kwota ?? null,
    efekty,
    oferty: dodatki.oferty ?? null,
    remis: null,
    losowanie: Boolean(dodatki.losowani),
    losowani: dodatki.losowani ?? null, // remisujący, między którymi rozstrzygnął los
    dogrywka: null,
    koniec: chwila + CZAS_WYNIKU_MS,
  };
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
  const w = s.wynik;
  s.wynik = null;

  if (w.dogrywka) {
    s.licytacja = dogrywka(w.karty, w.dogrywka.uczestnicy, w.dogrywka.prog, chwila);
    zdarzenia.push({ typ: "dogrywka", gracze: w.dogrywka.uczestnicy, prog: w.dogrywka.prog });
    return;
  }

  const ostatni = s.runda === 1 ? KART_W_RUNDZIE - 1 : PAR_W_RUNDZIE - 1;
  if (s.indeks < ostatni) {
    s.indeks += 1;
    odkryj(s, chwila, zdarzenia);
    return;
  }
  if (s.runda <= 2) {
    zdarzenia.push({ typ: "koniec-rundy", runda: s.runda });
    s.runda += 1;
    s.indeks = 0;
    for (const g of s.gracze) g.gotowka += DOPLATA;
    zdarzenia.push({ typ: "doplata", kwota: DOPLATA });
    // Komunikat przed rundą: koniec poprzedniej, dopłata, opis następnej (klient).
    s.przerwa = { runda: s.runda, poprzednia: s.runda - 1, doplata: DOPLATA, koniec: chwila + CZAS_PRZERWY_MS };
    zdarzenia.push({ typ: "przerwa", runda: s.runda });
    return;
  }
  // Koniec rundy 3: koniec licytacji w partii, bez dopłaty. Jeden wspólny rzut k6
  // (z ziarna partii, nieznany graczom do tej chwili) i wynik końcowy.
  zdarzenia.push({ typ: "koniec-rundy", runda: 3 });
  s.koniecPartii = true;
  s.zakonczona = chwila;
  const [z0, z1, z2, z3] = s.ziarnoLosowan;
  const rzut = rzutK6(generator([z0 ^ 0x6b36, z1 ^ 0x9e37, z2, z3]));
  s.wynikKoncowy = wynikPartii(s, rzut);
  zdarzenia.push({ typ: "rzut-k6", wynik: rzut });
  zdarzenia.push({ typ: "koniec-partii", zwyciezcy: s.wynikKoncowy.zwyciezcy });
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
    pozycje: wartosci.map((wartosc, i) => {
      const { lot, nr, nazwa } = karta(lotKarty(w.kategoria, i + 1));
      return { nr, lot, nazwa, wartosc };
    }),
  };
}

// Miejsce drugiego gracza z tą samą wspólną kartą wiedzy (scenariusz daje ją zawsze dwóm).
function wspolnik(stan, gracz, kategoria) {
  return stan.gracze.findIndex((g, i) => i !== gracz && g.wiedza.some((w) => w.rodzaj === "wspolna" && w.kategoria === kategoria));
}

function widokLicytacji(l, gracze, gracz, teraz) {
  const wspolne = {
    rodzaj: l.rodzaj,
    // Zakryta karta rundy 3: tylko znacznik, bez LOT, nazwy i kategorii.
    karty: l.karty.map((lot, i) => (i === l.zakryta ? { zakryta: true } : publicznaKarta(lot))),
    blokady: l.blokady.map((b) => ({ kto: b.kto, kogo: b.kogo })),
    blokadyDozwolone: blokadyDozwolone(l),
    czasMs: l.rodzaj === "ciemno" ? CZAS_OFERT_W_CIEMNO_MS : CZAS_LICYTACJI_MS, // pełne odliczanie
    pozostaloMs: Math.max(0, l.koniec - teraz),
  };
  if (l.rodzaj === "ciemno") {
    // Przed ujawnieniem: kto złożył, bez kwot; własna kwota tylko dla siebie.
    const moja = l.oferty.find((o) => o.gracz === gracz);
    return {
      ...wspolne,
      najwyzsza: null,
      zlozyli: l.oferty.map((o) => o.gracz),
      czekamyNa: czekamyNa(gracze, l),
      mojaOferta: moja ? moja.kwota : null,
    };
  }
  const n = najwyzsza(l);
  return {
    ...wspolne,
    najwyzsza: n && { gracz: n.gracz, kwota: n.kwota },
    cena: cena(l),
    buforMs: n?.gracz === gracz ? 0 : buforMs(l, teraz), // tylko po cudzej ofercie
    ...(l.rodzaj === "dogrywka" ? { uczestnicy: l.uczestnicy, prog: l.prog } : {}),
  };
}

// Rozliczona licytacja. Wartości kart i różnica „wartość minus cena” (dla pary łącznie)
// dopiero po partii: dane = scenariusz albo null, gdy partia jeszcze trwa.
function widokHistorii(h, dane) {
  if (!dane) return { ...h, karty: h.karty.map(publicznaKarta) };
  const karty = h.karty.map((lot) => ({ ...publicznaKarta(lot), wartosc: wartoscKarty(dane, lot) }));
  const roznica = h.zwyciezca === null ? null : karty.reduce((s, x) => s + x.wartosc, 0) - h.cena;
  return { ...h, karty, roznica };
}

function wartoscKarty(dane, lot) {
  const { kategoria, nr } = karta(lot);
  return dane.wartosci[kategoria][nr - 1];
}

export function widokPartii(stan, gracz, teraz) {
  const dane = SCENARIUSZE[stan.scenariusz];
  const ja = stan.gracze[gracz];

  const w = stan.wynik;
  return {
    scenariusz: { nr: stan.scenariusz, nazwa: dane.nazwa, opis: dane.opis, efekty: EFEKTY_KATEGORII, gotowkaStartowa: GOTOWKA_STARTOWA, doplata: DOPLATA, czasWCiemnoMs: CZAS_OFERT_W_CIEMNO_MS },
    runda: stan.runda,
    indeks: stan.indeks,
    ty: gracz,
    liczbaOdlozonych: stan.odlozone.length,
    przygotowanie: stan.przygotowanie && {
      pozostaloMs: Math.max(0, stan.przygotowanie.koniec - teraz),
      gotowi: stan.przygotowanie.gotowi,
    },
    przerwa: stan.przerwa && {
      runda: stan.przerwa.runda,
      poprzednia: stan.przerwa.poprzednia,
      doplata: stan.przerwa.doplata,
      pozostaloMs: Math.max(0, stan.przerwa.koniec - teraz),
    },
    koniecPartii: Boolean(stan.koniecPartii),
    wynikKoncowy: stan.koniecPartii ? stan.wynikKoncowy : null,
    // Po rundzie 3: wartości wszystkich 30 kart (bez informacji, które były odłożone).
    tabelaWartosci: stan.koniecPartii
      ? KARTY.map((x) => ({ ...publicznaKarta(x.lot), wartosc: wartoscKarty(dane, x.lot) }))
      : null,
    gracze: stan.gracze.map((g) => ({
      gotowka: g.gotowka,
      bloker: g.bloker,
      kolekcja: g.kolekcja.map(publicznaKarta),
    })),
    mojaWiedza: ja ? ja.wiedza.map((x, nr) => ({
      karta: nr,
      ...kartaWiedzy(stan, x),
      ...(x.rodzaj === "wspolna" ? { wspolnik: wspolnik(stan, gracz, x.kategoria) } : {}),
    })) : [],
    licytacja: stan.licytacja && widokLicytacji(stan.licytacja, stan.gracze, gracz, teraz),
    wynik: w && {
      karty: w.karty.map(publicznaKarta),
      zwyciezca: w.zwyciezca,
      cena: w.cena,
      efekty: w.efekty,
      oferty: w.oferty && w.oferty.map((o) => ({ gracz: o.gracz, kwota: o.kwota })),
      remis: w.remis,
      losowanie: w.losowanie,
      losowani: w.losowani,
      pozostaloMs: Math.max(0, w.koniec - teraz),
    },
    historia: stan.historia.map((h) => widokHistorii(h, stan.koniecPartii ? dane : null)),
  };
}
