// Scenariusze dla nowych ekranów z mockupu UX/UI (iteracja 5, 29.12.2026).
// Tylko to, co dotyka domeny. Istnienie stołu (/api/new, /ws/KOD) jest w test/server/stol.test.js,
// zapis i eksport ankiet w test/server/ankiety.test.js.
// Bramka 1 zaliczona 30.12.2026.

import { readFileSync } from "node:fs";
import { cecha, scenariusz, oczekuj } from "../support/scenariusz.js";
import { zakladajac, G } from "../support/partia.js";
import { nowyStol, akcjaLobby } from "../../src/domain/lobby.js";
import { nowyStanStolu, akcjaStolu } from "../../src/domain/stol.js";
import { SCENARIUSZE } from "../../src/domain/dane/scenariusze.js";
import { karta } from "../../src/domain/dane/karty.js";
import { DOSWIADCZENIE, NIEJASNE, SKALE, TEKSTY, WERSJA_ANKIETY } from "../../src/domain/ankieta.js";
import * as ankietaKlienta from "../../public/ankieta-model.js";

cecha("Dołączanie do stołu: komunikaty błędów", () => {
  const siada = (token, miejsce, pseudonim = token) => [token, { typ: "usiadz", miejsce, pseudonim }];
  const czworo = ["a", "b", "c", "d"].map((t, i) => siada(t, i));
  const lobby = (akcje, srodowisko) =>
    akcje.reduce((o, [token, akcja]) => akcjaLobby(o.stan, token, akcja, srodowisko), { stan: nowyStol() });
  const PRZY_STOLE = { kod: "WXYZ" };

  scenariusz("Zakładając cztery zajęte miejsca, gdy piąta osoba próbuje usiąść, wtedy dostaje błąd „Stół jest pełny” i nikt nie traci miejsca", () => {
    for (const proba of [siada("e", 2), siada("e", 0), siada("e", 1, "a"), siada("e", 1, "")]) {
      const w = lobby([...czworo, proba]);
      oczekuj.equal(w.blad, "Stół jest pełny");
      oczekuj.equal(w.kod, "stolPelny");
      oczekuj.deepEqual(w.stan.miejsca.map((m) => m.token), ["a", "b", "c", "d"]);
    }
    oczekuj.equal(lobby([...czworo, siada("e", 2)], PRZY_STOLE).blad, "Stół WXYZ jest pełny");
  });

  scenariusz("Zakładając pełny stół z botem, gdy gospodarz usunie bota, wtedy nowa osoba może usiąść na zwolnionym miejscu", () => {
    const zBotem = [...czworo.slice(0, 3), ["a", { typ: "dodaj-bota", miejsce: 3 }]];
    oczekuj.equal(lobby([...zBotem, siada("e", 3)]).kod, "stolPelny");
    const w = lobby([...zBotem, ["a", { typ: "usun-bota", miejsce: 3 }], siada("e", 3)]);
    oczekuj.equal(w.blad, null);
    oczekuj.equal(w.stan.miejsca[3].token, "e");
  });

  scenariusz("Zakładając trwającą partię, gdy nowa osoba próbuje usiąść, wtedy dostaje błąd „Na tym stole trwa partia”", () => {
    const akcje = [...czworo, ["a", { typ: "start" }], siada("e", 2)];
    oczekuj.equal(lobby(akcje).blad, "Na tym stole trwa partia");
    oczekuj.equal(lobby(akcje).kod, "trwaPartia");
    oczekuj.equal(lobby(akcje, PRZY_STOLE).blad, "Na stole WXYZ trwa partia");
  });

  scenariusz("Zakładając, że Ania siedzi przy stole, gdy ktoś inny podaje pseudonim „ania”, wtedy dostaje błąd o zajętym pseudonimie z tym pseudonimem w treści", () => {
    const akcje = [siada("a", 0, "Ania"), siada("b", 1, " ania ")];
    oczekuj.equal(lobby(akcje).blad, "Pseudonim „ania” jest już zajęty przy tym stole");
    oczekuj.equal(lobby(akcje).kod, "pseudonimZajety");
    oczekuj.equal(lobby(akcje, PRZY_STOLE).blad, "Pseudonim „ania” jest już zajęty przy stole WXYZ");
  });
});

cecha("Koniec partii: karty i ceny", () => {
  // Pierwsza licytacja bez ofert, druga za 300, reszta rundy 1 bez ofert; para rundy 2 za 400.
  const partia = () => {
    const s = zakladajac().pominLicytacje().oferta("B", 300).pominLicytacje().doRundy2();
    return s.oferta("C", 400).pominLicytacje();
  };
  const dokoncz = (s) => {
    while (!s.stan.koniecPartii) s.pominLicytacje();
    return s;
  };
  const wartosc = (lot) => {
    const { kategoria, nr } = karta(lot);
    return SCENARIUSZE[2].wartosci[kategoria][nr - 1];
  };

  scenariusz("Zakładając koniec partii, wtedy widok każdego gracza ma historię wszystkich licytacji: runda, karty (para razem), zwycięzca i zapłacona kwota", () => {
    const s = dokoncz(partia());
    for (const litera of ["A", "B", "C", "D"]) {
      const { historia } = s.widok(litera);
      oczekuj.deepEqual(historia.map((h) => h.runda), [...Array(8).fill(1), ...Array(4).fill(2), ...Array(4).fill(3)]);
      oczekuj.deepEqual(historia.map((h) => h.karty.length), [...Array(8).fill(1), ...Array(8).fill(2)]);
      oczekuj.deepEqual(historia.flatMap((h) => h.karty.map((x) => x.lot)),
        [...s.stan.rundy[1], ...s.stan.rundy[2].flat(), ...s.stan.rundy[3].flat()]);
      oczekuj.deepEqual([historia[1].zwyciezca, historia[1].cena], [G.B, 300]);
      oczekuj.deepEqual([historia[8].zwyciezca, historia[8].cena], [G.C, 400]);
    }
  });

  scenariusz("Zakładając koniec partii, wtedy dla każdej kupionej karty widok podaje jej wartość ze scenariusza, a różnica „wartość minus cena” liczy się dla całej pary", () => {
    const { historia } = dokoncz(partia()).widok("A");
    const [pojedyncza, para] = [historia[1], historia[8]];
    oczekuj.equal(pojedyncza.karty[0].wartosc, wartosc(pojedyncza.karty[0].lot));
    oczekuj.equal(pojedyncza.roznica, wartosc(pojedyncza.karty[0].lot) - 300);
    oczekuj.deepEqual(para.karty.map((x) => x.wartosc), para.karty.map((x) => wartosc(x.lot)));
    oczekuj.equal(para.roznica, wartosc(para.karty[0].lot) + wartosc(para.karty[1].lot) - 400);
  });

  scenariusz("Zakładając kartę bez ofert, wtedy w historii ma zwycięzcę null i cenę null, a w podsumowaniu gracza się nie pojawia", () => {
    const widok = dokoncz(partia()).widok("A");
    const [bezOfert] = widok.historia;
    oczekuj.deepEqual([bezOfert.zwyciezca, bezOfert.cena, bezOfert.roznica], [null, null, null]);
    const { lot } = bezOfert.karty[0];
    oczekuj.ok(!widok.gracze.some((g) => g.kolekcja.some((x) => x.lot === lot)));
    const kupione = widok.historia.filter((h) => h.zwyciezca !== null).flatMap((h) => h.karty.map((x) => x.lot));
    oczekuj.deepEqual(kupione.sort(), widok.gracze.flatMap((g) => g.kolekcja.map((x) => x.lot)).sort());
  });

  scenariusz("Zakładając trwającą partię, wtedy widok nie zawiera wartości kart ani tabeli wartości (dopiero po rundzie 3)", () => {
    const sprawdz = (s, wpisow) => {
      for (const litera of ["A", "B", "C", "D"]) {
        const widok = s.widok(litera);
        oczekuj.equal(widok.historia.length, wpisow);
        oczekuj.equal(widok.tabelaWartosci, null);
        JSON.stringify({ ...widok, mojaWiedza: [] }, (klucz, v) => {
          oczekuj.ok(!["wartosc", "wartosci", "roznica"].includes(klucz), `${litera}, po ${wpisow} licytacjach: ${klucz}`);
          return v;
        });
      }
    };
    const s = partia().doRundy3();
    for (let wpisow = 12; wpisow < 16; wpisow++) {
      sprawdz(s, wpisow); // trwa licytacja pary
      sprawdz(s.oferta("A", 50).mija(10_000), wpisow + 1); // ekran wyniku, także ostatni
      s.mija(3_000);
    }
    oczekuj.ok(s.stan.koniecPartii);
    oczekuj.ok("roznica" in s.widok("A").historia[15], "po partii już tak");
  });
});

cecha("Licytacja: stany potrzebne ekranowi", () => {
  scenariusz("Zakładając gotówkę 860 zł i cenę 840 zł, gdy gracz przebija o 50 zł, wtedy dostaje błąd o za małej gotówce, a widok pozwala ekranowi wyłączyć ten przycisk (widać własną gotówkę i cenę)", () => {
    const s = zakladajac({ gotowka: { A: 860 } }).oferta("B", 840).mija(1_000);
    const widok = s.widok("A");
    oczekuj.equal(widok.gracze[widok.ty].gotowka, 860);
    oczekuj.equal(widok.licytacja.cena, 840);
    oczekuj.equal(s.gdy("A", { typ: "przebij", nad: 840, podbicie: 50 }).kod, "brakGotowki");
    oczekuj.equal(s.gdy("A", { typ: "przebij", nad: 840, podbicie: 20 }).blad, null);
  });

  scenariusz("Zakładając rundę 2 i blokadę Ani, wtedy widok Ani mówi, że jest zablokowana w tej parze i kto ją zablokował", () => {
    const s = zakladajac().doRundy2().blokuje("C", "A");
    oczekuj.deepEqual(s.widok("A").licytacja.blokady, [{ kto: G.C, kogo: G.A }]);
    oczekuj.deepEqual(s.pominLicytacje().widok("A").licytacja.blokady, [], "w następnej parze już nie");
  });

  scenariusz("Zakładając dogrywkę, wtedy widok mówi, że Bloker jest w niej niedostępny", () => {
    const dozwolone = (s) => s.widok("A").licytacja.blokadyDozwolone;
    const s = zakladajac();
    oczekuj.equal(dozwolone(s), true);
    oczekuj.equal(dozwolone(s.doRundy2()), true);
    s.oferta("A", 100).oferta("B", 100).ujawnij().mija(3_000);
    oczekuj.equal(s.stan.licytacja.rodzaj, "dogrywka");
    oczekuj.equal(dozwolone(s), false);
    oczekuj.equal(s.blokuje("C", "A").kod, "dogrywkaBezBlokad");
    oczekuj.equal(dozwolone(s.doRundy3()), true);
  });

  scenariusz("Zakładając dogrywkę bez przebicia, wtedy wynik zawiera listę losowanych (remisujący) i zwycięzcę losowania, żeby ekran mógł je pokazać", () => {
    const s = zakladajac().doRundy2().oferta("B", 100).oferta("D", 100).ujawnij();
    oczekuj.equal(s.widok("A").wynik.losowani, null, "przed dogrywką nikt nie losuje");
    s.mija(3_000 + 10_000);
    const { wynik } = s.widok("A");
    oczekuj.equal(wynik.losowanie, true);
    oczekuj.deepEqual(wynik.losowani, [G.B, G.D]);
    oczekuj.ok(wynik.losowani.includes(wynik.zwyciezca));

    const zPrzebiciem = zakladajac().doRundy2().oferta("B", 100).oferta("D", 100).ujawnij().mija(3_000);
    zPrzebiciem.gdy("B", { typ: "przebij", nad: null, podbicie: 10 }).mija(10_000);
    oczekuj.equal(zPrzebiciem.widok("A").wynik.losowani, null);
  });
});

cecha("Ankieta: wersja 2 (pytania neutralne płciowo)", () => {
  const poPartii = () => {
    let stan = nowyStanStolu();
    const akcje = [
      ["a", { typ: "usiadz", miejsce: 0, pseudonim: "Ania" }], ["b", { typ: "usiadz", miejsce: 1, pseudonim: "Bartek" }],
      ["a", { typ: "dodaj-bota", miejsce: 2 }], ["a", { typ: "dodaj-bota", miejsce: 3 }],
      ["a", { typ: "testowy", wlaczony: true }], ["a", { typ: "start" }], ["a", { typ: "test-koniec" }],
    ];
    for (const [token, akcja] of akcje) stan = akcjaStolu(stan, token, akcja, { teraz: 0, ziarno: 1 }).stan;
    return stan;
  };
  const rekord = (akcja) => akcjaStolu(poPartii(), "b", akcja, { teraz: 0 }).zdarzenia.find((z) => z.typ === "ankieta").rekord;

  scenariusz("Zakładając nową ankietę, wtedy pytania mają brzmienie z docs/design/teksty.json → ankieta.pytania", () => {
    const { pytania, odpowiedzi } = JSON.parse(readFileSync(new URL("../../docs/design/teksty.json", import.meta.url), "utf8")).ankieta;
    // Klient bierze brzmienie prosto z teksty.json; kody odpowiedzi muszą pasować do napisów i do domeny.
    const { KODY, WERSJA } = ankietaKlienta;
    oczekuj.deepEqual(Object.keys(pytania).sort(), [...SKALE, "doswiadczenie", "niejasne", ...TEKSTY].sort());
    for (const [pole, kody] of Object.entries(KODY)) oczekuj.equal(kody.length, odpowiedzi[pole].length, pole);
    oczekuj.deepEqual(KODY.doswiadczenie, DOSWIADCZENIE);
    oczekuj.deepEqual(KODY.niejasne, [...NIEJASNE, "nic"]);
    oczekuj.deepEqual([ankietaKlienta.SKALE, ankietaKlienta.TEKSTY], [SKALE, TEKSTY]);
    oczekuj.equal(WERSJA, WERSJA_ANKIETY);
  });

  scenariusz("Każda odpowiedź i każde pominięcie zapisuje się z wersją ankiety 2", () => {
    oczekuj.equal(WERSJA_ANKIETY, 2);
    oczekuj.equal(rekord({ typ: "ankieta", wersja: 2, odpowiedzi: { ocena: 4 } }).wersjaAnkiety, 2);
    oczekuj.equal(rekord({ typ: "ankieta-pomin", wersja: 2 }).wersjaAnkiety, 2);
  });

  scenariusz("Zakładając stronę otwartą przed zmianą pytań (bez numeru wersji), wtedy jej odpowiedź zapisuje się jako wersja 1", () => {
    for (const wersja of [undefined, 1, 3, "2", null]) {
      oczekuj.equal(rekord({ typ: "ankieta", wersja, odpowiedzi: {} }).wersjaAnkiety, 1, `wersja ${wersja}`);
    }
  });

  scenariusz("Zakładając, że gospodarz zaczyna następną partię, gdy ankieta gracza nie jest wysłana, wtedy ankieta się zamyka i nic nie jest zapisywane (jak dotąd)", () => {
    const nowa = akcjaStolu(poPartii(), "a", { typ: "kolejna-partia" }, { teraz: 1_000, ziarno: 2 });
    oczekuj.equal(nowa.blad, null);
    oczekuj.ok(!nowa.zdarzenia.some((z) => z.typ === "ankieta"));
    const spozniona = akcjaStolu(nowa.stan, "b", { typ: "ankieta", wersja: 2, odpowiedzi: { ocena: 4 } }, { teraz: 2_000 });
    oczekuj.equal(spozniona.blad, "Ankieta będzie po partii");
    oczekuj.ok(!spozniona.zdarzenia.some((z) => z.typ === "ankieta"));
  });
});
