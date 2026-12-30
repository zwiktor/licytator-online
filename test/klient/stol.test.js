// Ekran licytacji: co pokazuje dla danego widoku serwera (public/stol-model.js) i jak zawija nazwy kart.
// Wygląd sprawdza `npm run zrzuty` i recenzja designu.

import { readFileSync } from "node:fs";
import { cecha, scenariusz, oczekuj } from "../support/scenariusz.js";
import { zakladajac } from "../support/partia.js";
import { wiadomosc } from "../podglad/widoki.js";
import { opiszStol, tekstBledu } from "../../public/stol-model.js";
import { zawin } from "../../public/karta.js";
import { utworzT } from "../../public/teksty.js";
import { KARTY } from "../../src/domain/dane/karty.js";

const teksty = JSON.parse(readFileSync(new URL("../../docs/design/teksty.json", import.meta.url), "utf8"));
const napis = utworzT(teksty);
const t = (...a) => napis(...a).replaceAll("\u00a0", " "); // zwykłe spacje, żeby scenariusze dało się czytać
const ekran = (s, litera = "A", opcje) => opiszStol(wiadomosc(s, litera, opcje), t);
const stany = (e) => e.przebicia.map((p) => [p.krotko, p.reszta, p.wylaczone]);

cecha("Ekran licytacji: cena i przebicia", () => {
  scenariusz("Bez ofert: „Brak ofert · zacznij”, a przyciski pokazują pierwszą kwotę", () => {
    const e = ekran(zakladajac({ karta: "egipt 1" }));
    oczekuj.equal(e.tytul, "Runda 1 · 1/8");
    oczekuj.equal(e.info.tekst, "Brak ofert · zacznij", "nie ma jeszcze dymka, więc mówi o tym komunikat");
    oczekuj.deepEqual(stany(e), [["+50", "→ 50 zł", false], ["+20", "→ 20 zł", false], ["+10", "→ 10 zł", false]]);
  });

  scenariusz("Cudza oferta: cena, kto prowadzi i cena po przebiciu", () => {
    const e = ekran(zakladajac().oferta("B", 450));
    oczekuj.equal(e.cena, "450 zł · prowadzi Bartek", "dla czytnika ekranu; na ekranie mówi to dymek");
    oczekuj.equal(e.info, null);
    oczekuj.deepEqual(stany(e), [["+50", "→ 500 zł", false], ["+20", "→ 470 zł", false], ["+10", "→ 460 zł", false]]);
    oczekuj.deepEqual(e.gracze.map((g) => g.dymek), [null, "450 zł", null, null]);
  });

  scenariusz("Gdy prowadzisz, przebicia są wyłączone", () => {
    const e = ekran(zakladajac().oferta("A", 450));
    oczekuj.equal(e.cena, "450 zł · prowadzisz");
    oczekuj.ok(e.przebicia.every((p) => p.wylaczone));
    oczekuj.equal(e.bloker.wylaczony, false, "Blokera można użyć");
  });

  scenariusz("Przebicie ponad saldo jest wyłączone i mówi dlaczego, a co do złotówki jeszcze działa", () => {
    const e = ekran(zakladajac({ gotowka: { A: 700 } }).oferta("D", 680));
    oczekuj.deepEqual(stany(e), [["+50", "brak gotówki", true], ["+20", "→ 700 zł", false], ["+10", "→ 690 zł", false]]);
  });

  scenariusz("Osoba bez miejsca ogląda: nie ma przebić ani Blokera", () => {
    const e = ekran(zakladajac().oferta("B", 450), null);
    oczekuj.equal(e.przebicia, false);
    oczekuj.equal(e.bloker, false);
    oczekuj.equal(e.gracze[0].imie, "Ania", "bez dopisku (ty)");
  });
});

cecha("Ekran licytacji: gracze", () => {
  scenariusz("Każdy gracz ma saldo, Blokera i zebrane karty z liczbą, bez znaku wspólnej wiedzy", () => {
    const s = zakladajac({ gotowka: { B: 650 }, bloker: { D: "uzyty" }, kolekcja: { B: ["egipt 1", "egipt 2", "orient 1"] } });
    const e = ekran(s);
    oczekuj.deepEqual(e.gracze.map((g) => g.imie), ["Ania (ty)", "Bartek", "Celina", "Dawid"]);
    oczekuj.equal(e.gracze[1].saldo, "650 zł");
    const kafelki = (g) => g.kafelki.map((k) => [k.kategoria ?? k.rodzaj, k.n ?? k.stan]);
    oczekuj.deepEqual(kafelki(e.gracze[1]), [["bloker", "gotowy"], ["egipt", 2], ["orient", 1]]);
    oczekuj.equal(e.gracze[1].kafelki.find((k) => k.kategoria === "egipt").etykieta, "Egipt: 2 karty");
    oczekuj.deepEqual(kafelki(e.gracze[3]), [["bloker", "uzyty"]]);
    oczekuj.ok(e.gracze.every((g) => g.kafelki.every((k) => ["bloker", "karty"].includes(k.rodzaj))), "wspólnik jest tylko w panelu Wiedza");
  });

  scenariusz("Zablokowany prowadzący jest szary i podpisany, a jego oferta zostaje na stole", () => {
    const e = ekran(zakladajac().oferta("B", 250).blokuje("D", "B"));
    const b = e.gracze[1];
    oczekuj.deepEqual([b.stan, b.szary, b.znacznik.tekst, b.dymek], ["zablokowany", true, "blokada: Dawid", "250 zł"]);
    oczekuj.equal(b.kafelki[0].stan, "przygaszony");
    oczekuj.equal(e.cena, "250 zł · prowadzi Bartek");
  });

  scenariusz("Blokada na Tobie: wiadomo od kogo, a przebicia i Bloker są wyłączone", () => {
    const e = ekran(zakladajac().oferta("B", 250).blokuje("D", "A"));
    oczekuj.deepEqual(e.info, { tekst: "Blokada na Tobie: Dawid. Nie licytujesz.", krotko: "Blokada na Tobie: Dawid" });
    oczekuj.ok(e.przebicia.every((p) => p.wylaczone));
    oczekuj.deepEqual(e.bloker, { napis: "Pod blokadą", wylaczony: true, cele: [] });
  });

  scenariusz("Gracz offline ma znacznik, a użyty Bloker – napis na przycisku", () => {
    const e = ekran(zakladajac({ bloker: { A: "uzyty" } }), "A", { offline: ["C"] });
    oczekuj.deepEqual([e.gracze[2].stan, e.gracze[2].znacznik.tekst], ["offline", "offline"]);
    oczekuj.deepEqual(e.bloker, { napis: "Bloker użyty", wylaczony: true, cele: [] });
  });
});

cecha("Ekran licytacji: wybór celu Blokera", () => {
  const cele = (e) => e.bloker.cele.map((c) => [c.miejsce, c.zajety, c.etykieta]);

  scenariusz("Z gotowym Blokerem można wskazać każdego poza sobą, w kolejności siedzenia od Ciebie", () => {
    const s = zakladajac().oferta("B", 250);
    oczekuj.deepEqual(cele(ekran(s, "A")), [[1, false, "Zablokuj: Bartek"], [2, false, "Zablokuj: Celina"], [3, false, "Zablokuj: Dawid"]]);
    oczekuj.deepEqual(cele(ekran(s, "C")).map(([m]) => m), [3, 0, 1]);
  });

  scenariusz("Gracz już zablokowany zostaje na liście jako zajęty, żeby dało się powiedzieć dlaczego", () => {
    const e = ekran(zakladajac().oferta("B", 250).blokuje("D", "B"));
    oczekuj.deepEqual(cele(e)[0], [1, true, "Bartek: Już zablokowany"]);
    oczekuj.equal(cele(e)[1][1], false);
  });

  scenariusz("Gracza offline też można zablokować", () => {
    oczekuj.deepEqual(cele(ekran(zakladajac(), "A", { offline: ["C"] }))[1], [2, false, "Zablokuj: Celina"]);
  });

  scenariusz("Po własnej blokadzie nie ma już celów, a po licytacji i dla osoby bez miejsca nie ma Blokera", () => {
    const s = zakladajac().oferta("B", 250).blokuje("A", "B");
    oczekuj.deepEqual(ekran(s).bloker, { napis: "Bloker użyty", wylaczony: true, cele: [] });
    oczekuj.equal(ekran(zakladajac().oferta("B", 250), null).bloker, false);
    oczekuj.equal(ekran(zakladajac().oferta("B", 250).mija(10_000)).bloker, undefined);
  });
});

cecha("Ekran wyniku licytacji", () => {
  scenariusz("Cudza wygrana: kto, za ile i co daje karta; zwycięzca ma nowy kafelek i zapłaconą kwotę", () => {
    const e = ekran(zakladajac({ karta: "egipt 1" }).oferta("B", 450).mija(10_000));
    oczekuj.deepEqual(e.wynik, {
      tytul: "Bartek wygrywa",
      linie: [`${KARTY[0].nazwa} za 450 zł`, "Egipt: bonus na koniec partii"],
      sprzedane: "Sprzedane · 450 zł",
    });
    const b = e.gracze[1];
    oczekuj.deepEqual([b.stan, b.saldo, b.znacznik.tekst], ["wygral", "550 zł", "−450 zł"]);
    oczekuj.equal(b.kafelki.find((k) => k.kategoria === "egipt").nowy, true);
  });

  scenariusz("Twoja wygrana z efektem: „Wygrywasz” i kwota efektu", () => {
    const e = ekran(zakladajac({ karta: "inkowie 1" }).oferta("A", 300).mija(10_000));
    oczekuj.equal(e.wynik.tytul, "Wygrywasz");
    oczekuj.equal(e.wynik.linie[1], "Inkowie: +50 zł");
  });

  scenariusz("Odnowiony Bloker jest wyróżniony, a tekst mówi, że to Twój", () => {
    const e = ekran(zakladajac({ karta: "slowianie 1", bloker: { A: "uzyty" } }).oferta("A", 300).mija(10_000));
    oczekuj.equal(e.wynik.linie[1], "Słowianie: Twój Bloker znów gotowy");
    oczekuj.equal(e.gracze[0].kafelki[0].stan, "odnowiony");
  });

  scenariusz("Karta bez ofert wychodzi z gry", () => {
    const e = ekran(zakladajac({ karta: "polinezja 5" }).mija(10_000));
    oczekuj.deepEqual(e.wynik, { tytul: "Brak ofert", linie: ["Nikt nie licytował", "Muszla Pū wychodzi z gry"], sprzedane: null });
  });
});

cecha("Komunikaty błędów i nazwy kart", () => {
  scenariusz("Kod błędu daje napis z designu, a nieznany kod – tekst serwera", () => {
    oczekuj.equal(tekstBledu({ kod: "uprzedzil", komunikat: "x" }, t), "Ktoś Cię uprzedził");
    oczekuj.equal(tekstBledu({ kod: "brakGotowki", komunikat: "x" }, t), "Masz za mało gotówki na to przebicie.");
    oczekuj.equal(tekstBledu({ kod: "cosNowego", komunikat: "Tekst serwera" }, t), "Tekst serwera");
  });

  scenariusz("Nazwy wszystkich 30 kart zawijają się po słowach do najwyżej 2 linii po 16 znaków", () => {
    oczekuj.deepEqual(zawin("Złoty Pręt Manco Capaca", 16), ["Złoty Pręt Manco", "Capaca"]);
    for (const { nazwa } of KARTY) {
      const linie = zawin(nazwa, 16);
      oczekuj.equal(linie.join(" "), nazwa);
      oczekuj.ok(linie.length <= 2 && linie.every((l) => l.length <= 16), nazwa);
    }
  });
});
