// Wejście do gry: błędy na ekranie startu, opis lobby, okno efektu bez partii.

import { readFileSync } from "node:fs";
import { cecha, scenariusz, oczekuj } from "../support/scenariusz.js";
import { opiszBladStartu } from "../../public/start.js";
import { opiszLobby, wybierzMiejsce } from "../../public/lobby-model.js";
import { opiszPanel } from "../../public/panel-model.js";
import { utworzT } from "../../public/teksty.js";
import { SCENARIUSZE } from "../../src/domain/dane/scenariusze.js";
import { EFEKTY_KATEGORII } from "../../src/domain/dane/zasady.js";
import { KARTY } from "../../src/domain/dane/karty.js";
import { nowyStanStolu, akcjaStolu, widokStolu } from "../../src/domain/stol.js";

const teksty = JSON.parse(readFileSync(new URL("../../docs/design/teksty.json", import.meta.url), "utf8"));
const napis = utworzT(teksty);
const t = (...a) => napis(...a).replaceAll("\u00a0", " ");

// Stół w lobby: gracze a, b, c… siadają po kolei.
function stol(...gracze) {
  let stan = nowyStanStolu();
  const akcja = (token, a) => (stan = akcjaStolu(stan, token, a, { teraz: 0, ziarno: [1, 2, 3, 4], kod: "TUMI" }).stan);
  gracze.forEach((pseudonim, miejsce) => akcja(pseudonim, { typ: "usiadz", miejsce, pseudonim }));
  return { akcja, lobby: (token, opcje) => opiszLobby(widokStolu(stan, token, new Set(gracze), 0), t, { kod: "TUMI", ...opcje }), widok: (token) => widokStolu(stan, token, new Set(gracze), 0) };
}

cecha("Błędy na ekranie startu", () => {
  scenariusz("Zły kod stoi przy polu kodu, a zajęty albo pusty pseudonim przy polu pseudonimu", () => {
    oczekuj.deepEqual(opiszBladStartu("brakStolu", t, { kod: "TUMA" }), { pole: "kod", tekst: "Nie ma stołu o kodzie TUMA. Sprawdź kod." });
    oczekuj.deepEqual(opiszBladStartu("pseudonimZajety", t, { kod: "TUMI", nick: "Ania" }), { pole: "pseudonim", tekst: "Pseudonim „Ania” jest już zajęty przy stole TUMI." });
    for (const kod of ["pseudonimPusty", "pseudonimZaDlugi"]) oczekuj.equal(opiszBladStartu(kod, t).tekst, "Wpisz pseudonim (1–20 znaków).");
  });

  scenariusz("Pełny stół, trwająca partia i brak połączenia to informacja z radą, a nie błąd pola", () => {
    oczekuj.equal(opiszBladStartu("stolPelny", t, { kod: "TUMI" }).tekst, "Stół TUMI jest pełny (4 z 4 miejsc).");
    oczekuj.equal(opiszBladStartu("trwaPartia", t, { kod: "TUMI" }).tekst, "Na stole TUMI trwa partia.");
    oczekuj.deepEqual(opiszBladStartu("polaczenie", t), { pole: null, tekst: "Nie udało się połączyć. Spróbuj ponownie.", rada: null });
  });
});

cecha("Lobby", () => {
  scenariusz("Gospodarz widzi boty do dodania na wolnych miejscach i ile osób brakuje; start czeka na czterech", () => {
    const s = stol("Ania", "Bartek");
    const o = s.lobby("Ania");
    oczekuj.deepEqual(o.miejsca.map((m) => m.imie ?? m.wolne), ["Ania (ty)", "Bartek", "Wolne miejsce", "Wolne miejsce"]);
    oczekuj.deepEqual(o.miejsca[2].akcja, { napis: "+ Dodaj bota", wyslij: { typ: "dodaj-bota", miejsce: 2 } });
    oczekuj.deepEqual([o.start.gotowy, o.start.brakuje], [false, "Brakuje 2 graczy: dodaj boty albo poczekaj"]);
    s.akcja("Ania", { typ: "dodaj-bota", miejsce: 2 });
    oczekuj.equal(s.lobby("Ania").start.brakuje, "Brakuje 1 gracza: dodaj bota albo poczekaj");
    oczekuj.deepEqual(s.lobby("Ania").miejsca[2].akcja.wyslij, { typ: "usun-bota", miejsce: 2 });
    s.akcja("Ania", { typ: "dodaj-bota", miejsce: 3 });
    oczekuj.deepEqual([s.lobby("Ania").start.gotowy, s.lobby("Ania").start.brakuje], [true, null]);
  });

  scenariusz("Gracz widzi scenariusz i na kogo czeka, ale niczego nie ustawia", () => {
    const s = stol("Ania", "Bartek");
    s.akcja("Ania", { typ: "scenariusz", scenariusz: "2" });
    const o = s.lobby("Bartek", { testDozwolony: true });
    oczekuj.deepEqual([o.scenariusz.wybor, o.scenariusz.nazwa, o.start, o.testowy], [null, "2 · Klasyczna aukcja", null, null]);
    oczekuj.equal(o.czekamy, "Czekamy, aż Ania rozpocznie partię…");
    oczekuj.ok(o.miejsca.every((m) => m.akcja === null));
  });

  scenariusz("Gospodarz może opuścić stół: jego miejsce zostaje puste, inni czekają, a po powrocie znów prowadzi stół", () => {
    const s = stol("Ania", "Bartek");
    s.akcja("Ania", { typ: "scenariusz", scenariusz: "3" });
    s.akcja("Ania", { typ: "wstan" });
    const o = s.lobby("Bartek");
    oczekuj.equal(o.miejsca[0].wolne, "Miejsce gospodarza");
    oczekuj.deepEqual([o.czekamy, o.start], ["Czekamy, aż gospodarz wróci do stołu…", null]);
    s.akcja("Celina", { typ: "usiadz", miejsce: wybierzMiejsce(s.widok("Celina").miejsca, false), pseudonim: "Celina" });
    oczekuj.equal(s.widok("Celina").ty, 2, "nowa osoba nie zajmuje miejsca gospodarza");
    s.akcja("Ania", { typ: "usiadz", miejsce: wybierzMiejsce(s.widok("Ania").miejsca, true), pseudonim: "Ania" });
    oczekuj.equal(s.widok("Ania").ty, 0);
    oczekuj.equal(s.widok("Ania").scenariusz, "3");
    oczekuj.ok(s.lobby("Ania").start);
  });

  scenariusz("Miejsce gospodarza dostaje ktoś inny tylko wtedy, gdy nie ma innego wolnego", () => {
    oczekuj.equal(wybierzMiejsce([null, {}, null, {}], false), 2);
    oczekuj.equal(wybierzMiejsce([null, {}, {}, {}], false), 0);
    oczekuj.equal(wybierzMiejsce([{}, {}, null, {}], true), 2);
    oczekuj.equal(wybierzMiejsce([{}, {}, {}, {}], false), 0, "pełny stół: błąd poda serwer");
  });

  scenariusz("Pole „Stół testowy” jest tylko u gospodarza i tylko pod adresem z ?test=1", () => {
    const s = stol("Ania");
    oczekuj.equal(s.lobby("Ania").testowy, null);
    oczekuj.deepEqual(s.lobby("Ania", { testDozwolony: true }).testowy, { wlaczony: false });
  });

  scenariusz("Nazwy scenariuszy i kart na ekranach zgadzają się z danymi gry", () => {
    oczekuj.deepEqual(teksty.lobby.nazwy, Object.fromEntries(Object.entries(SCENARIUSZE).map(([nr, s]) => [nr, s.nazwa])));
    for (const nazwa of teksty.start.karty) oczekuj.ok(KARTY.some((k) => k.nazwa === nazwa), nazwa);
  });

  scenariusz("Pole efekty w widoku stołu to stałe kwoty kategorii, takie same dla każdego i bez wartości kart", () => {
    const s = stol("Ania", "Bartek", "Celina", "Dawid");
    oczekuj.deepEqual(s.widok("Ania").efekty, EFEKTY_KATEGORII);
    s.akcja("Ania", { typ: "start" });
    for (const token of ["Ania", "Bartek", "obcy"]) {
      const { efekty } = s.widok(token);
      oczekuj.deepEqual(efekty, EFEKTY_KATEGORII);
      oczekuj.ok(!KARTY.some((k) => JSON.stringify(efekty).includes(k.nazwa)));
    }
  });

  scenariusz("Efekt kategorii da się obejrzeć już w lobby, przed rozdaniem", () => {
    const o = opiszPanel({ nazwa: "efekt", kategoria: "egipt" }, stol("Ania").widok("Ania"), t);
    oczekuj.deepEqual(o.wiersze.map((w) => w.kwota), ["0 zł", "200 zł", "400 zł", "800 zł", "1600 zł"]);
    oczekuj.equal(o.dodatkowy, null);
  });
});
