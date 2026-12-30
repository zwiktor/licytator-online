// Panele przy stole (public/panel-model.js) i dźwięki po zdarzeniach (public/dzwiek.js).

import { readFileSync } from "node:fs";
import { cecha, scenariusz, oczekuj } from "../support/scenariusz.js";
import { zakladajac, G } from "../support/partia.js";
import { wiadomosc } from "../podglad/widoki.js";
import { kategorieZeStolu, opiszPanel } from "../../public/panel-model.js";
import { dzwiekGotowki, dzwiekZdarzen } from "../../public/dzwiek.js";
import { utworzT } from "../../public/teksty.js";
import { KARTY } from "../../src/domain/dane/karty.js";

const napis = utworzT(JSON.parse(readFileSync(new URL("../../docs/design/teksty.json", import.meta.url), "utf8")));
const t = (...a) => napis(...a).replaceAll("\u00a0", " ");
const panel = (s, p, litera = "A") => opiszPanel(p, wiadomosc(s, litera), t);
const wiersze = (o) => o.wiersze.map((w) => `${w.nazwa}: ${w.kwota}${w.wyrozniony ? " *" : ""}`);
const nazwa = (kategoria, nr) => KARTY.find((k) => k.kategoria === kategoria && k.nr === nr).nazwa;

cecha("Panel Wiedza", () => {
  scenariusz("Dwie zakładki: specjalność (tylko Ty) i wspólna z imieniem drugiej osoby; pięć kart z wartościami", () => {
    const s = zakladajac();
    const [moja, wspolna] = s.widok("A").mojaWiedza;
    const pierwsza = panel(s, { nazwa: "wiedza" });
    oczekuj.deepEqual(pierwsza.zakladki.map((z) => [z.kategoria, z.wybrana]), [[moja.kategoria, true], [wspolna.kategoria, false]]);
    oczekuj.equal(pierwsza.dodatkowy, "znasz ją tylko Ty");
    oczekuj.equal(pierwsza.wiersze.length, 5);
    const druga = panel(s, { nazwa: "wiedza", zakladka: 1 });
    oczekuj.equal(druga.dodatkowy, `zna ją też ${["Ania", "Bartek", "Celina", "Dawid"][wspolna.wspolnik]}`);
    oczekuj.ok(druga.zakladki[1].wybrana);
  });

  scenariusz("Karta ze stołu jest podświetlona, a inne nie", () => {
    const s = zakladajac();
    const { kategoria } = s.widok("A").mojaWiedza[0];
    const o = panel(s.ustawKarte(`${kategoria} 3`), { nazwa: "wiedza" });
    oczekuj.deepEqual(o.wiersze.map((w) => w.wyrozniony), [false, false, true, false, false]);
  });

  scenariusz("Osoba bez miejsca nie widzi żadnych wartości", () => {
    oczekuj.deepEqual(panel(zakladajac(), { nazwa: "wiedza" }, null), { tytul: "Twoja wiedza" });
  });
});

cecha("Panel efektu kategorii", () => {
  scenariusz("Egipt z jedną kartą na ręku: podświetla wiersz, który da karta ze stołu, i mówi, ile to zmieni", () => {
    const o = panel(zakladajac({ karta: "egipt 1", kolekcja: { A: ["egipt 5"] } }), { nazwa: "efekt", kategoria: "egipt" });
    oczekuj.equal(o.tytul, "Efekt: Egipt");
    oczekuj.equal(o.dodatkowy, "masz 1 kartę Egiptu");
    oczekuj.deepEqual(wiersze(o), ["1 karta: 0 zł", "2 karty: 200 zł *", "3 karty: 400 zł", "4 karty: 800 zł", "5 kart: 1600 zł"]);
    oczekuj.deepEqual(o.stopka, ["Ta karta da Ci +200 zł na koniec partii."]);
  });

  scenariusz("Pierwsza karta Egiptu nic nie daje, więc nie ma obietnicy kwoty", () => {
    oczekuj.deepEqual(panel(zakladajac({ karta: "egipt 1" }), { nazwa: "efekt", kategoria: "egipt" }).stopka, ["Bonus liczy się po rundzie 3."]);
  });

  scenariusz("Każda kategoria ma swój zapis kwot, a Słowianie jeden wiersz bez kwoty", () => {
    const s = zakladajac({ karta: "egipt 1" });
    const pierwszy = (kategoria) => wiersze(panel(s, { nazwa: "efekt", kategoria }))[0];
    oczekuj.equal(pierwszy("inkowie"), "1. karta: +50 zł");
    oczekuj.equal(pierwszy("polinezja"), "1 karta: 50 zł × karty");
    oczekuj.equal(pierwszy("orient"), "1. karta: −50 zł");
    oczekuj.equal(pierwszy("unikaty"), "1 karta: 100 zł × rzut");
    oczekuj.deepEqual(wiersze(panel(s, { nazwa: "efekt", kategoria: "slowianie" })), ["Każda wygrana karta: odnawia użytego Blokera"]);
  });

  scenariusz("Tylko efekt otwarty z „Gra i ustawienia” ma strzałkę powrotu", () => {
    const s = zakladajac();
    oczekuj.equal(panel(s, { nazwa: "efekt", kategoria: "orient", zGry: true }).wroc, true);
    oczekuj.equal(panel(s, { nazwa: "efekt", kategoria: "orient" }).wroc, false);
  });
});

cecha("Panel kart gracza", () => {
  scenariusz("Pokazuje saldo, Blokera i kupione karty z ceną, bez wartości kart", () => {
    const s = zakladajac({ karta: "egipt 1" }).oferta("B", 200).mija(13_000);
    const o = panel(s, { nazwa: "karty", miejsce: G.B });
    oczekuj.deepEqual([o.tytul, o.glowny, o.dodatkowy], ["Karty gracza: Bartek", "Saldo 800 zł", "Bloker gotowy"]);
    oczekuj.deepEqual(wiersze(o), [`${nazwa("egipt", 1)}: 200 zł`]);
    oczekuj.ok(!JSON.stringify(o).includes("wartosc"));
  });

  scenariusz("Własne karty mają tytuł „Twoje karty”, a bez zakupów jest „brak kart”", () => {
    const o = panel(zakladajac(), { nazwa: "karty", miejsce: G.A });
    oczekuj.equal(o.tytul, "Twoje karty");
    oczekuj.deepEqual(o.stopka, ["brak kart"]);
  });

  scenariusz("Karty gracza nie mówią, kto zna Twoją wspólną kartę wiedzy: to jest tylko w panelu Wiedza", () => {
    const s = zakladajac();
    for (const miejsce of [1, 2, 3]) oczekuj.deepEqual(panel(s, { nazwa: "karty", miejsce }).stopka, ["brak kart"]);
  });
});

cecha("Panel „Gra i ustawienia”", () => {
  scenariusz("Scenariusz, trzy rundy z bieżącą podświetloną, dopłata z zasad, sześć kategorii i dwa przełączniki", () => {
    const o = panel(zakladajac({ scenariusz: "1" }), { nazwa: "gra" });
    oczekuj.ok(o.glowny.startsWith("Scenariusz 1 · "));
    oczekuj.equal(o.dodatkowy, "Runda 1 z 3 · karta 1 z 8");
    oczekuj.deepEqual(o.wiersze.map((w) => w.wyrozniony), [true, false, false]);
    oczekuj.deepEqual(o.stopka, ["Dopłata +500 zł przed rundą 2 i 3."]);
    oczekuj.deepEqual([o.kategorie.length, o.przelaczniki.length], [6, 2]);
  });
});

cecha("Dźwięk po zdarzeniach", () => {
  const dzwiek = (s, litera) => dzwiekZdarzen(s.zdarzenia, G[litera]);

  scenariusz("Swoje przebicie brzmi inaczej niż cudze, a wygraną słyszy tylko zwycięzca", () => {
    const s = zakladajac({ karta: "egipt 1" }).oferta("B", 200);
    oczekuj.deepEqual([dzwiek(s, "B"), dzwiek(s, "A")], ["wlasne", "cudze"]);
    s.mija(10_000);
    oczekuj.deepEqual([dzwiek(s, "B"), dzwiek(s, "A")], ["wygrana", null]);
  });

  scenariusz("Wynik losowania słyszą wszyscy, także ci, którzy nie brali w nim udziału", () => {
    const s = zakladajac().doRundy2().ustawPare(["egipt 2", "unikaty 4"]);
    for (const [litera, kwota] of [["A", 100], ["B", 450], ["C", 300], ["D", 450]]) s.oferta(litera, kwota);
    s.ujawnij().mija(3_000).mija(10_000);
    oczekuj.ok(s.zdarzenia.some((z) => z.typ === "losowanie"));
    oczekuj.deepEqual(["A", "B", "C", "D"].map((l) => dzwiek(s, l)), Array(4).fill("wygrana"));
  });

  scenariusz("Losowanie z Orientem: najpierw fanfara dla wszystkich, a po niej strata u tych, którzy zapłacili", () => {
    const zdarzenia = [{ typ: "losowanie", gracze: [1, 3], zwyciezca: 1 }, { typ: "wygrana", gracz: 1 }, { typ: "strata-orientu", gracz: 1, straty: [{ gracz: 0, kwota: 50 }, { gracz: 2, kwota: 0 }] }];
    oczekuj.deepEqual([0, 1, 2].map((ty) => dzwiekZdarzen(zdarzenia, ty)), ["wygrana", "wygrana", "wygrana"]);
    oczekuj.deepEqual([0, 1, 2].map((ty) => dzwiekGotowki(zdarzenia, ty)), ["wdol", null, null]);
    oczekuj.equal(dzwiekGotowki([{ typ: "premia-inkow", gracz: 1, kwota: 50 }], 1), "wgore");
    oczekuj.equal(dzwiekGotowki(zdarzenia.slice(1), 0), null, "bez losowania strata brzmi od razu, raz");
  });

  scenariusz("Orient słyszą ci, którzy stracili pieniądze; blokadę słyszą wszyscy", () => {
    const s = zakladajac({ karta: "orient 1", gotowka: { C: 0 } }).oferta("B", 200).mija(10_000);
    oczekuj.deepEqual(["B", "A", "C"].map((l) => dzwiek(s, l)), ["wygrana", "wdol", null]);
    const b = zakladajac().oferta("B", 200).blokuje("D", "B");
    oczekuj.deepEqual([dzwiek(b, "A"), dzwiek(b, "D")], ["blokada", "blokada"]);
  });
});

cecha("Efekty pary (przycisk „i” w rundach 2 i 3)", () => {
  scenariusz("Para dwóch kategorii ma dwie zakładki, a każda pokazuje swój efekt", () => {
    const s = zakladajac().doRundy2().ustawPare(["inkowie 4", "slowianie 1"]);
    const kategorie = kategorieZeStolu(s.widok("A"));
    oczekuj.deepEqual(kategorie, ["inkowie", "slowianie"]);
    const pierwsza = panel(s, { nazwa: "efekt", kategorie });
    oczekuj.deepEqual([pierwsza.tytul, pierwsza.zakladki.map((z) => z.wybrana)], ["Efekt: Inkowie", [true, false]]);
    const druga = panel(s, { nazwa: "efekt", kategorie, zakladka: 1 });
    oczekuj.deepEqual([druga.tytul, druga.zakladki.map((z) => z.wybrana)], ["Efekt: Słowianie", [false, true]]);
  });

  scenariusz("Dwie karty tej samej kategorii to jeden efekt bez zakładek", () => {
    const s = zakladajac().doRundy2().ustawPare(["inkowie 4", "inkowie 1"]);
    oczekuj.deepEqual(kategorieZeStolu(s.widok("A")), ["inkowie"]);
    oczekuj.equal(panel(s, { nazwa: "efekt", kategorie: ["inkowie"] }).zakladki, undefined);
  });

  scenariusz("Runda 3: „i” pokazuje tylko odkrytą kartę, o zakrytej nic nie mówi", () => {
    const s = zakladajac().doRundy3().ustawPare(["slowianie 4", "orient 5"]);
    for (const litera of ["A", "B", "C", "D"]) oczekuj.deepEqual(kategorieZeStolu(s.widok(litera)), ["slowianie"]);
  });
});
