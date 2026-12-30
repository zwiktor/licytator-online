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
const PANEL = { gra: '[aria-label="Gra i ustawienia"]', efekt: ".przycisk-efekt", kategoria: ".panel-kategorie button:nth-child(4)", karty: ".cele .cel:nth-child(2)", twoje: ".cele .cel:nth-child(1)" };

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
    { imiona: ["Konstancja Malinowsk", "Maksymilian Kowalski", "Bardzo Długi Pseudon", "WWWWWWWWWWWWWWWWWWWW"] },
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
  "runda-1-panel-skroty": () => widok(poZakupach(), { testowy: true }, { panel: [".naglowek-przyciski .przycisk:nth-child(3)"] }),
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
};
