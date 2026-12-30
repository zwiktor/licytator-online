// Stany gry do podglądu i zrzutów (npm run zrzuty). Buduje je domena, więc zawsze mają aktualny kształt widoku.
// Klucz = nazwa w podglad.html?widok=<nazwa>. Każdy nowy ekran dokłada tu swój stan.

import { widokLobby } from "../../src/domain/lobby.js";
import { zakladajac, G } from "../support/partia.js";

const IMIONA = ["Ania", "Bartek", "Celina", "Dawid"];

// Wiadomość „stan” taka, jaką dostaje gracz (jak w worker.js), z partii zbudowanej pomocnikiem testów.
export function wiadomosc(s, litera = "A", { imiona = IMIONA, offline = [], testowy = false } = {}) {
  const lobby = { faza: "partia", scenariusz: "2", testowy, miejsca: imiona.map((pseudonim, i) => ({ pseudonim, token: `t${i}` })) };
  const online = new Set(["A", "B", "C", "D"].filter((l) => !offline.includes(l)).map((l) => `t${G[l]}`));
  return { typ: "stan", ...widokLobby(lobby, litera ? `t${G[litera]}` : "gosc", online), partia: s.widok(litera ?? "gosc"), mecz: null, zdarzenia: [] };
}

// 7. karta z 8, jak w mockupie: salda i zebrane karty z przebiegu partii.
export const siodmaKarta = ({ karta = "egipt 1", ...opcje } = {}) => {
  const s = zakladajac({
    gotowka: { A: 700, B: 600, C: 640, D: 870 },
    bloker: { D: "uzyty" },
    kolekcja: { A: ["egipt 5", "unikaty 2"], B: ["egipt 3", "slowianie 3"], C: ["orient 2"], D: ["inkowie 2"] },
    ...opcje,
  });
  for (let i = 0; i < 6; i++) s.pominLicytacje();
  return s.ustawKarte(karta);
};

const widok = (s, opcje = {}, reszta = {}) => ({ stan: wiadomosc(s, "litera" in opcje ? opcje.litera : "A", opcje), ...reszta });
const bezBlokera = { bloker: {} };
// Karty kupione naprawdę (są w historii z ceną), a potem 7. karta na stole.
const poZakupach = (karta = "egipt 1") => {
  const s = zakladajac({ bloker: { D: "uzyty" } });
  for (const [co, kto, kwota] of [["egipt 5", "A", 100], ["egipt 3", "B", 200], ["orient 2", "C", 360], ["slowianie 3", "B", 150], ["inkowie 2", "D", 130], ["unikaty 2", "A", 150]]) {
    s.ustawKarte(co).oferta(kto, kwota).mija(13_000);
  }
  return s.ustawKarte(karta).oferta("B", 450).mija(3_000);
};
// Pierwsza para rundy 2: Inkowie i Słowianie, salda jak w mockupie.
const rundaDruga = ({ para = ["inkowie 4", "slowianie 1"], gotowka = { A: 1200, B: 650, C: 1140, D: 1370 }, kolekcja = { A: ["egipt 5", "unikaty 2"], B: ["egipt 3", "slowianie 3"], C: ["orient 2"], D: ["inkowie 2"] }, ...opcje } = {}) => {
  const s = zakladajac({ bloker: { D: "uzyty" }, ...opcje, kolekcja }).doRundy2().ustawPare(para);
  for (const [litera, kwota] of Object.entries(gotowka)) s.gracz(litera).gotowka = kwota;
  return s;
};
const DLUGIE = ["Maksymilian Kowalski", "AleksandraWiśniewska", "Bardzodługiepseudoni", "Ktoś Bardzo Znajomy"];
const rundaTrzecia = (para = ["slowianie 4", "orient 5"]) => {
  const s = zakladajac({
    bloker: { A: "uzyty", C: "uzyty" },
    kolekcja: { A: ["egipt 5", "egipt 2", "unikaty 2", "orient 3"], B: ["egipt 3", "slowianie 3", "slowianie 1", "inkowie 3"], C: ["polinezja 2", "orient 2", "unikaty 1"], D: ["inkowie 2", "polinezja 1", "orient 1"] },
  }).doRundy3().ustawPare(para);
  for (const [litera, kwota] of Object.entries({ A: 1150, B: 650, C: 1240, D: 1420 })) s.gracz(litera).gotowka = kwota;
  return s;
};
const oferty = (kwoty) => {
  const s = rundaDruga();
  for (const [litera, kwota] of Object.entries(kwoty)) s.oferta(litera, kwota);
  return s.ujawnij();
};
// Dogrywka na żywo: klient widział wcześniej ujawnione oferty.
const poRemisie = (kwoty, dalej = (s) => s) => {
  const s = oferty(kwoty);
  const przed = wiadomosc(s);
  dalej(s.mija(3_000));
  return { stan: przed, potem: wiadomosc(s) };
};
const przerwaPrzed = (runda) => {
  const s = zakladajac();
  if (runda === 1) return { ...s.widok("A"), licytacja: null, przerwa: { runda: 1, poprzednia: null, doplata: 0, pozostaloMs: 6_000 } };
  while (s.stan.przerwa?.runda !== runda) s.mija(1_000);
  return s.widok("A");
};
const PANEL = { gra: '[aria-label="Gra i ustawienia"]', efekt: ".przycisk-efekt", kategoria: ".panel-kategorie button:nth-child(4)", karty: ".cele .cel:nth-child(2)", twoje: ".cele .cel:nth-child(1)" };

const lobby = (miejsca, opcje = {}) => ({
  ekran: "lobby",
  opcje: { kod: "TUMI", testDozwolony: Boolean(opcje.test) },
  stan: {
    faza: "lobby", scenariusz: opcje.scenariusz ?? "1", testowy: Boolean(opcje.testowy), ty: opcje.ty ?? 0, efekty: zakladajac().widok("A").scenariusz.efekty, partia: null, mecz: null,
    miejsca: miejsca.map((m) => (m === null ? null : typeof m === "string" ? { pseudonim: m, online: true } : m)),
  },
  ...opcje.reszta,
});
const bot = (n) => ({ pseudonim: `Bot ${n}`, online: true, bot: true });
const start = (opcje = {}) => ({ ekran: "start", opcje: { kod: opcje.kod ?? "" }, ustawienia: { rozmiar: "normalny", pseudonim: "Ania", ...opcje.ustawienia }, blad: opcje.blad, panel: opcje.panel });
const przygotowanie = (gotowi = [], opcje = {}, reszta = {}) => {
  const s = zakladajac({ scenariusz: "1" });
  const stan = wiadomosc(s, "litera" in opcje ? opcje.litera : "A", opcje);
  return { ekran: "przygotowanie", opcje: { kod: "TUMI" }, stan: { ...stan, partia: { ...stan.partia, licytacja: null, przygotowanie: { pozostaloMs: 42_000, gotowi } } }, ...reszta };
};
// Koniec partii: kilka prawdziwych zakupów w każdej rundzie, potem reszta licytacji bez ofert.
const poPartii = () => {
  const s = zakladajac({ scenariusz: "1" });
  for (const [co, kto, kwota] of [["egipt 5", "A", 100], ["egipt 3", "B", 200], ["orient 2", "C", 360], ["slowianie 3", "B", 150], ["inkowie 2", "D", 130], ["unikaty 2", "A", 150]]) s.ustawKarte(co).oferta(kto, kwota).mija(13_000);
  s.doRundy2();
  for (const [para, kto, kwota] of [[["egipt 2", "orient 5"], "A", 500], [["inkowie 4", "slowianie 1"], "B", 330], [["polinezja 1", "polinezja 3"], "D", 420]]) s.ustawPare(para).oferta(kto, kwota).pominLicytacje();
  s.doRundy3();
  for (const [para, kto, kwota] of [[["slowianie 4", "orient 1"], "A", 320], [["inkowie 3", "unikaty 4"], "B", 260]]) s.ustawPare(para).oferta(kto, kwota).pominLicytacje();
  while (!s.stan.koniecPartii) s.pominLicytacje();
  return s;
};
const MECZ = { wygrane: [1, 0, 0, 0], partie: [], numerPartii: 1, koniec: false, zwyciezcy: null, doWygranej: 2 };
const partiaMeczu = (scenariusz, zwyciezcy, suma) => ({ scenariusz, zwyciezcy, sumy: [0, 1, 2, 3].map((i) => (zwyciezcy.includes(i) ? suma : 900)) });
const KONIEC_MECZU = { ...MECZ, wygrane: [2, 1, 0, 0], numerPartii: 3, koniec: true, zwyciezcy: [0], partie: [partiaMeczu("1", [0], 2880), partiaMeczu("2", [1], 2840), partiaMeczu("3", [0], 3460)] };
const WSPOLNY_MECZ = { ...KONIEC_MECZU, wygrane: [2, 2, 0, 0], zwyciezcy: [0, 1], partie: [partiaMeczu("1", [0], 2880), partiaMeczu("2", [1], 2840), partiaMeczu("3", [0, 1], 3460)] };
const koniec = ({ litera = "A", mecz = MECZ, ankieta = litera ? "do-wypelnienia" : null, wypelniaja = null, imiona, partia = {} } = {}, reszta = {}) => {
  const stan = wiadomosc(poPartii(), litera, { imiona });
  return { ekran: "koniec", opcje: { kod: "TUMI", kostka: false }, stan: { ...stan, partia: { ...stan.partia, ankieta, wypelniajaAnkiete: wypelniaja, ...partia }, mecz }, ...reszta };
};
const remis = () => {
  const k = koniec();
  const w = k.stan.partia.wynikKoncowy;
  const gracze = w.gracze.map((g, i) => (i < 2 ? { ...w.gracze[0], gotowka: 830, suma: 2880 } : g));
  return koniec({ partia: { wynikKoncowy: { ...w, gracze, zwyciezcy: [0, 1] } }, mecz: { ...MECZ, wygrane: [1, 1, 0, 0] } });
};
const PRZYCISK = (n) => `.kon-przyciski .przycisk:nth-child(${n})`;
const OCENA = ".bez-pionu .ank-ocena .przycisk:nth-child(4)"; // w pionie niewidoczny, ale klik działa tak samo
const DALEJ = ".kon-dol .przycisk-glowny";
const ankieta = (ile, { dalejWPionie = 0, ...reszta } = {}) => koniec({}, { panel: [OCENA, ...Array(ile).fill(DALEJ), ...Array(dalejWPionie).fill(`[data-uklad="pion"] ${DALEJ}`)], ...reszta });
const DUZY = { ustawienia: { rozmiar: "duzy" } };

export const WIDOKI = {
  "runda-1-pierwsza-oferta": () => widok(zakladajac({ karta: "egipt 5" })),
  "runda-1": () => widok(siodmaKarta().oferta("D", 440).oferta("B", 450).mija(3_000)),
  "runda-1-prowadzisz": () => widok(siodmaKarta().oferta("A", 450).mija(3_000)),
  "runda-1-bufor": () => widok(siodmaKarta().oferta("B", 450).oferta("D", 460), {}, { blad: { kod: "uprzedzil", komunikat: "" } }),
  "runda-1-za-malo-gotowki": () => widok(siodmaKarta().oferta("D", 680).mija(2_000)),
  "runda-1-offline": () => widok(siodmaKarta().oferta("B", 450).mija(3_000), { offline: ["C"] }),
  "runda-1-blokada": () => widok(siodmaKarta(bezBlokera).oferta("B", 450).blokuje("D", "C").mija(3_000)),
  "runda-1-blokada-prowadzacego": () => widok(siodmaKarta(bezBlokera).oferta("B", 450).blokuje("D", "B")),
  "runda-1-blokada-na-tobie": () => widok(siodmaKarta(bezBlokera).oferta("B", 450).blokuje("D", "A").mija(4_000)),
  "runda-1-ostatnie-sekundy": () => widok(siodmaKarta({ karta: "polinezja 1" }).oferta("B", 450).mija(8_200)),
  // Najdłuższe teksty: kwoty czterocyfrowe, pseudonimy na 20 znaków, najdłuższa nazwa karty.
  "runda-1-dlugie-teksty": () => widok(
    siodmaKarta({ gotowka: { A: 5_000, B: 5_000, C: 1_000, D: 1_000 }, karta: "inkowie 1" }).oferta("B", 1_250).mija(1_500),
    { imiona: ["Konstancja Malinowsk", "Maksymilian Kowalski", "Bardzo Długi Pseudon", "AleksandraWiśniewska"] },
  ),
  "runda-1-duzo-kart": () => widok(siodmaKarta({
    kolekcja: { A: ["egipt 5", "egipt 2", "unikaty 2", "orient 3"], B: ["egipt 3", "slowianie 3", "slowianie 1", "orient 1", "unikaty 1", "polinezja 3", "inkowie 3"] },
  }).oferta("B", 450).mija(2_000)),
  "runda-1-panel-wiedza": () => widok(siodmaKarta().oferta("B", 450).mija(3_000), {}, { panel: "w" }),
  "runda-1-panel-wiedza-wspolna": () => widok(siodmaKarta().oferta("B", 450).mija(3_000), {}, { panel: [".strefa-naglowek .przycisk:nth-child(2)", ".panel-zakladki button:nth-child(2)"] }),
  "runda-1-panel-efekt": () => widok(poZakupach(), {}, { panel: [PANEL.efekt] }),
  "runda-1-panel-gra": () => widok(poZakupach(), {}, { panel: [PANEL.gra] }),
  "runda-1-panel-gra-efekt": () => widok(poZakupach(), {}, { panel: [PANEL.gra, PANEL.kategoria] }),
  "runda-1-panel-karty": () => widok(poZakupach(), {}, { panel: [PANEL.karty] }),
  "runda-1-panel-twoje-karty": () => widok(poZakupach(), {}, { panel: [PANEL.twoje] }),
  "runda-1-panel-skroty": () => widok(poZakupach(), { testowy: true }, { panel: [".skroty"] }),
  "runda-1-wybor-celu": () => widok(siodmaKarta().oferta("B", 450).mija(3_000), {}, { panel: "b" }),
  "runda-1-wybor-celu-duzo-kart": () => widok(siodmaKarta({
    kolekcja: { B: ["egipt 3", "slowianie 3", "orient 1", "unikaty 1", "inkowie 3"], C: ["egipt 5", "slowianie 1", "orient 2", "unikaty 2"], D: ["egipt 2", "polinezja 3", "inkowie 2", "orient 3"] },
  }).oferta("B", 450).mija(3_000), {}, { panel: "b" }),
  "runda-1-wybor-celu-odmowa": () => widok(siodmaKarta(bezBlokera).oferta("B", 450).blokuje("D", "C").mija(3_000), {}, { panel: "b", blad: { kod: "juzZablokowany", komunikat: "" } }),
  "runda-1-wybor-celu-zajety": () => widok(siodmaKarta(bezBlokera).oferta("B", 450).blokuje("D", "C").mija(3_000), {}, { panel: "b" }),
  "runda-1-stol-testowy": () => widok(siodmaKarta().oferta("B", 450).mija(3_000), { testowy: true }),
  "runda-1-obserwator": () => widok(siodmaKarta().oferta("B", 450).mija(3_000), { litera: null }),
  "runda-1-brak-polaczenia": () => widok(siodmaKarta().oferta("B", 450).mija(3_000), {}, { rozlaczony: true }),
  // Zdarzenie na żywo: komunikat o ofercie w mocy i zanikający dymek poprzedniej oferty.
  "runda-1-oferta-w-mocy": () => {
    const s = siodmaKarta(bezBlokera).oferta("B", 450).mija(1_000);
    const przed = wiadomosc(s);
    s.blokuje("D", "B");
    return { stan: przed, potem: { ...wiadomosc(s), zdarzenia: s.zdarzenia } };
  },
  "runda-1-zanikajacy-dymek": () => {
    const s = siodmaKarta().oferta("D", 440).mija(1_000);
    const przed = wiadomosc(s);
    s.oferta("B", 450);
    return { stan: przed, potem: { ...wiadomosc(s), zdarzenia: s.zdarzenia } };
  },
  "runda-1-testowy-naprzeciw": () => widok(siodmaKarta().oferta("C", 450).mija(3_000), { testowy: true }),
  "runda-1-blad-gotowki": () => widok(siodmaKarta().oferta("B", 450).mija(3_000), {}, { blad: { kod: "brakGotowki", komunikat: "" } }),
  "wynik-orient": () => widok(siodmaKarta({ karta: "orient 3" }).oferta("D", 200).mija(10_000)),
  "wynik-wygrana-innego": () => widok(siodmaKarta().oferta("B", 450).mija(10_000)),
  "wynik-twoja-wygrana": () => widok(siodmaKarta({ karta: "inkowie 1" }).oferta("A", 300).mija(10_000)),
  "wynik-odnowiony-bloker": () => widok(siodmaKarta({ karta: "slowianie 5", bloker: { A: "uzyty" } }).oferta("A", 300).mija(10_000)),
  "wynik-bez-ofert": () => widok(siodmaKarta({ karta: "polinezja 5" }).mija(10_000)),
  "przerwa-1": () => { const s = zakladajac(); return { stan: { ...wiadomosc(s), partia: przerwaPrzed(1) } }; },
  "przerwa-2": () => ({ stan: { ...wiadomosc(zakladajac()), partia: przerwaPrzed(2) } }),
  "runda-2-ciemno": () => widok(rundaDruga().oferta("B", 300).oferta("D", 450).mija(6_000)),
  "runda-2-ciemno-duzo-kart": () => widok(rundaDruga({ kolekcja: { A: ["egipt 5", "egipt 2", "unikaty 2", "orient 3"], B: ["egipt 3", "slowianie 3", "orient 1", "unikaty 1"], C: ["polinezja 2", "orient 2"], D: ["inkowie 2", "egipt 4", "slowianie 5"] } }).oferta("B", 300).mija(6_000)),
  "runda-2-potwierdzenie": () => widok(rundaDruga().oferta("B", 300).mija(6_000), {}, { panel: [".oferta-formularz .zmiana-50", ".oferta-formularz .zmiana-50", ".strefa-glowna .przycisk"] }),
  "runda-2-zlozona": () => widok(rundaDruga().oferta("B", 300).oferta("A", 450).mija(6_000)),
  "runda-2-zablokowana": () => widok(rundaDruga({ bloker: {} }).oferta("B", 300).blokuje("C", "A").mija(6_000)),
  "runda-2-wybor-celu": () => widok(rundaDruga().oferta("C", 300).mija(6_000), {}, { panel: "b" }),
  "runda-2-bez-gotowki": () => widok(rundaDruga({ gotowka: { A: 0, B: 650, C: 1140, D: 1370 } }).mija(6_000)),
  "runda-2-panel-wiedza": () => widok(rundaDruga().oferta("B", 300).mija(6_000), {}, { panel: "w" }),
  "runda-2-panel-efekt": () => ({ ...WIDOKI["runda-2-panel-wiedza"](), panel: [".przycisk-efekt"] }),
  "runda-2-panel-efekt-druga": () => ({ ...WIDOKI["runda-2-panel-wiedza"](), panel: [".przycisk-efekt", ".panel-zakladki .przycisk:nth-child(2)"] }),
  "runda-2-testowy": () => widok(rundaDruga().oferta("C", 300).mija(6_000), { testowy: true }),
  "runda-2-odsloniecie": () => widok(oferty({ A: 500, B: 200, C: 300, D: 450 })),
  "runda-2-odsloniecie-innego": () => widok(oferty({ A: 100, B: 200, C: 700, D: 450 })),
  "runda-2-bez-ofert": () => widok(rundaDruga().ujawnij()),
  "runda-2-remis": () => widok(oferty({ A: 450, B: 450, C: 300, D: 200 })),
  "runda-2-dogrywka": () => poRemisie({ A: 450, B: 450, C: 300, D: 200 }),
  "runda-2-dogrywka-oferta": () => poRemisie({ A: 450, B: 450, C: 300, D: 200 }, (s) => s.oferta("A", 460).mija(2_000)),
  "runda-2-dogrywka-bez-ciebie": () => poRemisie({ A: 400, B: 450, C: 300, D: 450 }),
  "runda-2-dlugie-imiona": () => widok(rundaDruga().oferta("A", 10).mija(6_000), { imiona: DLUGIE }),
  "runda-2-dlugie-imiona-remis": () => widok(oferty({ A: 100, B: 450, C: 450, D: 450 }), { imiona: DLUGIE }),
  "runda-2-dlugie-imiona-widz": () => widok(oferty({ A: 100, B: 450, C: 450, D: 450 }).mija(3_000), { imiona: DLUGIE }),
  "przerwa-3": () => ({ stan: { ...wiadomosc(zakladajac()), partia: przerwaPrzed(3) } }),
  "runda-3-pierwsza-oferta": () => widok(rundaTrzecia()),
  "runda-3-prowadzisz": () => widok(rundaTrzecia().oferta("D", 300).mija(1_000).oferta("A", 320).mija(4_000)),
  "runda-3-innego": () => widok(rundaTrzecia().oferta("D", 300).mija(4_000)),
  "runda-3-panel-efekt": () => ({ ...WIDOKI["runda-3-innego"](), panel: [".przycisk-efekt"] }),
  "runda-3-odkrycie": () => widok(rundaTrzecia().oferta("A", 320).mija(10_000)),
  "runda-3-odkrycie-innego": () => widok(rundaTrzecia().oferta("C", 320).mija(10_000)),
  "runda-3-bez-ofert": () => widok(rundaTrzecia(["unikaty 3", "unikaty 4"]).mija(10_000)),
  "runda-2-losowanie": () => { const s = oferty({ A: 100, B: 450, C: 300, D: 450 }); return widok(s.mija(3_000).mija(10_000)); },
  "start": () => start(),
  "start-duzy": () => start({ ustawienia: { rozmiar: "duzy" } }),
  "start-zly-kod": () => start({ kod: "TUMA", blad: "brakStolu" }),
  "start-pseudonim-zajety": () => start({ kod: "TUMI", blad: "pseudonimZajety" }),
  "start-stol-pelny": () => start({ kod: "TUMI", blad: "stolPelny" }),
  "start-bez-polaczenia": () => start({ blad: "polaczenie" }),
  "start-ustawienia": () => start({ panel: [".start-ustawienia"] }),
  "start-ustawienia-duzy": () => start({ ustawienia: { rozmiar: "duzy" }, panel: [".start-ustawienia"] }),
  "lobby-gospodarz": () => lobby(["Ania", "Bartek", bot(3), null], { test: true }),
  "lobby-gospodarz-komplet": () => lobby(["Ania", "Bartek", bot(3), bot(4)], { scenariusz: "random", test: true, testowy: true }),
  "lobby-gospodarz-sam": () => lobby(["Ania", null, null, null]),
  "lobby-bez-gospodarza": () => lobby([null, "Bartek", bot(3), bot(4)], { ty: 1 }),
  "lobby-gracz": () => lobby(["Ania", "Bartek", bot(3), bot(4)], { ty: 1 }),
  "lobby-dlugie-imiona": () => lobby(["Maksymilian Kowalski", "AleksandraWiśniewska", { pseudonim: "Ktoś Bardzo Znajomy", online: false }, null], { ty: 1, scenariusz: "3" }),
  "lobby-duzy": () => ({ ...lobby(["Ania", "Bartek", bot(3), null]), ...DUZY }),
  "lobby-jak-grac": () => ({ ...lobby(["Ania", "Bartek", bot(3), null]), panel: [".lobby-przyciski .przycisk"] }),
  "lobby-jak-grac-duzy": () => ({ ...lobby(["Ania", "Bartek", bot(3), null]), ...DUZY, panel: [".lobby-przyciski .przycisk"] }),
  "lobby-efekt": () => ({ ...lobby(["Ania", "Bartek", bot(3), null]), panel: [".lobby-przyciski .przycisk", ".okno-jak-grac .przycisk-zakladka"] }),
  "przygotowanie": () => przygotowanie([1]),
  "przygotowanie-gotowe": () => przygotowanie([0, 1], { testowy: true }),
  "przygotowanie-efekt": () => przygotowanie([], {}, { panel: [".prz-kategorie .przycisk:nth-child(4)"] }),
  "przygotowanie-bez-panelu": () => przygotowanie([], {}, { panel: ['.panel [aria-label="Zamknij"]'] }),
  "przygotowanie-duzy": () => przygotowanie([], {}, DUZY),
  "przygotowanie-duzy-skroty": () => przygotowanie([0], { testowy: true }, DUZY),
  "runda-2-duzy": () => ({ ...WIDOKI["runda-2-ciemno-duzo-kart"](), ...DUZY }),
  "runda-2-duzy-efekt": () => ({ ...WIDOKI["runda-2-panel-efekt-druga"](), ...DUZY }),
  "runda-2-duzy-widz": () => ({ ...WIDOKI["runda-2-dogrywka-bez-ciebie"](), ...DUZY }),
  "runda-2-duzy-dlugie-imiona": () => ({ ...WIDOKI["runda-2-dlugie-imiona"](), ...DUZY }),
  "runda-3-duzy": () => ({ ...WIDOKI["runda-3-innego"](), ...DUZY }),
  "runda-3-duzy-odkrycie": () => ({ ...WIDOKI["runda-3-odkrycie"](), ...DUZY }),
  "przygotowanie-obserwator": () => przygotowanie([1], { litera: null }),
  "runda-1-duzy": () => widok(siodmaKarta().oferta("B", 450).mija(3_000), {}, DUZY),
  "runda-1-duzy-wiedza": () => widok(siodmaKarta().oferta("B", 450).mija(3_000), {}, { ...DUZY, panel: "w" }),
  "runda-1-duzy-efekt": () => widok(poZakupach(), {}, { ...DUZY, panel: [PANEL.efekt] }),
  "koniec-kostka": () => ({ ...koniec(), opcje: { kod: "TUMI" } }),
  "koniec-gospodarz": () => koniec(),
  "koniec-gracz": () => koniec({ litera: "B" }),
  "koniec-obserwator": () => koniec({ litera: null }),
  "koniec-remis": () => remis(),
  "koniec-dlugie-imiona": () => koniec({ imiona: DLUGIE, litera: "D", ankieta: "wyslana" }),
  "koniec-duzy": () => koniec({}, DUZY),
  "koniec-bonusy": () => koniec({}, { panel: [PRZYCISK(1)] }),
  "koniec-bonusy-duzy": () => koniec({}, { ...DUZY, panel: [PRZYCISK(1)] }),
  "koniec-zakupy": () => koniec({}, { panel: [PRZYCISK(2)] }),
  "koniec-zakupy-duzy": () => koniec({}, { ...DUZY, panel: [PRZYCISK(2)] }),
  "koniec-zakupy-dlugie-imiona": () => koniec({ imiona: DLUGIE }, { panel: [PRZYCISK(2)] }),
  "koniec-wartosci": () => koniec({}, { panel: [PRZYCISK(3)] }),
  "koniec-potwierdzenie": () => koniec({ wypelniaja: [1, 2] }, { panel: [PRZYCISK(4)] }),
  "ankieta-1": () => ankieta(0),
  "ankieta-2": () => ankieta(1),
  "ankieta-3": () => ankieta(2),
  "ankieta-niejasne": () => ankieta(3, { dalejWPionie: 3 }), // w pionie jest jedno pytanie na stronę
  "ankieta-teksty": () => ankieta(4, { dalejWPionie: 3 }),
  "ankieta-duzy": () => ankieta(1, DUZY),
  "ankieta-dzieki": () => ({ ...koniec({}, { panel: [OCENA] }), potem: null, poPanelu: koniec({ ankieta: "wyslana" }).stan }),
  "mecz-gospodarz": () => koniec({ mecz: KONIEC_MECZU }, { panel: [PRZYCISK(4)] }),
  "mecz-gracz": () => koniec({ litera: "B", mecz: KONIEC_MECZU }, { panel: [PRZYCISK(4)] }),
  "mecz-wspolny": () => koniec({ mecz: WSPOLNY_MECZ }, { panel: [PRZYCISK(4)] }),
  "mecz-dlugie-imiona": () => koniec({ imiona: DLUGIE, mecz: WSPOLNY_MECZ }, { panel: [PRZYCISK(4)] }),
};
