// Stany gry do podglądu i zrzutów (npm run zrzuty). Buduje je domena, więc zawsze mają aktualny kształt widoku.
// Klucz = nazwa w podglad.html?widok=<nazwa>. Każdy nowy ekran dokłada tu swój stan.

import { widokLobby } from "../../src/domain/lobby.js";
import { zakladajac, G } from "../support/partia.js";

const IMIONA = ["Ania", "Bartek", "Celina", "Dawid"];

// Wiadomość „stan” taka, jaką dostaje gracz (jak w worker.js), z partii zbudowanej pomocnikiem testów.
function wiadomosc(s, litera, imiona = IMIONA) {
  const lobby = { faza: "partia", scenariusz: "2", miejsca: imiona.map((pseudonim, i) => ({ pseudonim, token: `t${i}` })) };
  const online = new Set(lobby.miejsca.map((m) => m.token));
  return { typ: "stan", ...widokLobby(lobby, `t${G[litera]}`, online), partia: s.widok(litera), mecz: null, zdarzenia: [] };
}

const siodmaKarta = (opcje) => {
  const s = zakladajac(opcje);
  for (let i = 0; i < 6; i++) s.pominLicytacje();
  return s.ustawKarte("egipt 1");
};

export const WIDOKI = {
  "runda-1-pierwsza-oferta": () => wiadomosc(zakladajac({ karta: "egipt 1" }), "A"),
  "runda-1": () => wiadomosc(siodmaKarta().oferta("D", 440).oferta("B", 450).mija(3_000), "A"),
  // Najdłuższe teksty: kwota czterocyfrowa i pseudonim na 20 znaków.
  "runda-1-dlugie-teksty": () => wiadomosc(
    siodmaKarta({ gotowka: { B: 5_000, A: 5_000 } }).oferta("B", 1_250).mija(1_500), "A",
    ["Ania", "Maksymilian Kowalski", "Celina", "Dawid"],
  ),
};
