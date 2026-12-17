// Scenariusze: rozdanie i runda 1 (strażnik zasad, zatwierdzone przez Wiktora 2026-12-15).
// Źródła: instrukcja gry > specyfikacja online > notatki projektu.
// Gracze A–D siedzą na miejscach 1–4. Wartości kart z dokumentu „Scenariusze 1–3”.

import { cecha, scenariusz, oczekuj } from "../support/scenariusz.js";
import { zakladajac, k, G } from "../support/partia.js";
import { rozdaj } from "../../src/domain/partia.js";
import { SCENARIUSZE } from "../../src/domain/dane/scenariusze.js";

const typy = (zdarzenia) => zdarzenia.map((z) => z.typ);

cecha("Rozdanie", () => {
  // Zakładając: gospodarz wybrał scenariusz 2, przy stole siedzą A, B, C, D
  // Gdy: partia się zaczyna
  // Wtedy: 6 kart odłożonych, 8 na rundę 1, 4 pary na rundę 2, 4 pary na rundę 3; każda z 30 kart dokładnie raz
  scenariusz("Talia 30 kart dzieli się na 6 kart odłożonych i 24 karty rund: 8, 4 pary i 4 pary", () => {
    const { stan } = zakladajac({ scenariusz: "2" });
    oczekuj.equal(stan.odlozone.length, 6);
    oczekuj.equal(stan.rundy[1].length, 8);
    oczekuj.equal(stan.rundy[2].length, 4);
    oczekuj.equal(stan.rundy[3].length, 4);
    for (const para of [...stan.rundy[2], ...stan.rundy[3]]) oczekuj.equal(para.length, 2);
    const wszystkie = [...stan.odlozone, ...stan.rundy[1], ...stan.rundy[2].flat(), ...stan.rundy[3].flat()];
    oczekuj.deepEqual(wszystkie.sort((a, b) => a - b), Array.from({ length: 30 }, (_, i) => i + 1));
  });

  // Zakładając: dwa stoły startują z tym samym ziarnem i scenariuszem 2
  // Gdy: oba wykonują rozdanie
  // Wtedy: karty i ich kolejność są identyczne; przy innym ziarnie się różnią
  scenariusz("Tasowanie talii zależy tylko od ziarna losowości", () => {
    const a = rozdaj({ scenariusz: "2", ziarno: 99, teraz: 0 });
    const b = rozdaj({ scenariusz: "2", ziarno: 99, teraz: 0 });
    const c = rozdaj({ scenariusz: "2", ziarno: 100, teraz: 0 });
    oczekuj.deepEqual([a.odlozone, a.rundy], [b.odlozone, b.rundy]);
    oczekuj.notDeepEqual([a.odlozone, a.rundy], [c.odlozone, c.rundy]);
  });

  // Zakładając: scenariusz 2, A–D na miejscach 1–4
  // Gdy: partia się zaczyna
  // Wtedy: każdy gracz ma 1000 gotówki, gotowego Blokera i 0 kart przedmiotów
  scenariusz("Każdy gracz zaczyna z gotówką 1000 i gotowym Blokerem", () => {
    const { stan } = zakladajac();
    for (const g of stan.gracze) {
      oczekuj.equal(g.gotowka, 1000);
      oczekuj.equal(g.bloker, "gotowy");
      oczekuj.deepEqual(g.kolekcja, []);
    }
  });

  // Zakładając: scenariusz 2 (gracz 1: Inkowie + wspólna Unikaty … gracz 4: Słowianie + wspólna Polinezja)
  // Gdy: partia się zaczyna
  // Wtedy: każdy dostaje 2 karty wiedzy jednego gracza ze scenariusza; 4 numery na 4 różnych miejscach (losowo)
  scenariusz("Każdy gracz dostaje dwie karty wiedzy jednego gracza ze scenariusza", () => {
    const { stan } = zakladajac({ scenariusz: "2" });
    const numery = stan.gracze.map((g) => g.numerWiedzy);
    oczekuj.deepEqual([...numery].sort(), [0, 1, 2, 3]);
    stan.gracze.forEach((g) => {
      const wzor = SCENARIUSZE[2].wiedza[g.numerWiedzy];
      oczekuj.deepEqual(
        g.wiedza.map((w) => [w.rodzaj, w.kategoria]),
        [["specjalnosc", wzor.specjalnosc], ["wspolna", wzor.wspolna]]
      );
    });
    const rozne = new Set(Array.from({ length: 20 }, (_, z) =>
      rozdaj({ scenariusz: "2", ziarno: z, teraz: 0 }).gracze[0].numerWiedzy));
    oczekuj.ok(rozne.size > 1, "przydział kart wiedzy do miejsc jest losowy");
  });

  // Zakładając: partia się zaczęła
  // Gdy: rozdanie się kończy
  // Wtedy: trwa runda 1, odkryta jest pierwsza z 8 kart rundy 1 i zaczyna się jej licytacja jawna
  scenariusz("Po rozdaniu zaczyna się runda 1 od odkrycia pierwszej karty", () => {
    const { stan } = zakladajac();
    oczekuj.equal(stan.runda, 1);
    oczekuj.equal(stan.indeks, 0);
    oczekuj.deepEqual(stan.licytacja.karty, [stan.rundy[1][0]]);
    oczekuj.deepEqual(stan.licytacja.oferty, []);
  });
});

cecha("Runda 1: licytacja jawna", () => {
  // Zakładając: odkryta karta Inkowie 2, brak ofert, A ma 1000
  // Gdy: A składa ofertę 50
  // Wtedy: najwyższa oferta to 50 (A)
  scenariusz("Pierwsza oferta może wynosić 50, czyli tyle co cena wywoławcza", () => {
    const s = zakladajac({ karta: "inkowie 2" }).oferta("A", 50);
    oczekuj.equal(s.blad, null);
    oczekuj.deepEqual(s.widok("B").licytacja.najwyzsza, { gracz: G.A, kwota: 50 });
  });

  // Zakładając: brak ofert  Gdy: A składa 40  Wtedy: odrzucona, ofert nadal brak
  scenariusz("Oferta niższa niż cena wywoławcza 50 jest odrzucana", () => {
    const s = zakladajac().oferta("A", 40);
    oczekuj.ok(s.blad);
    oczekuj.deepEqual(s.stan.licytacja.oferty, []);
  });

  // Zakładając: najwyższa 200 (B)  Gdy: A podbija do 230  Wtedy: odrzucona, najwyższa nadal 200 (B)
  scenariusz("Podbicie musi być wyższe o co najmniej 50", () => {
    const s = zakladajac().oferta("B", 200).oferta("A", 230);
    oczekuj.ok(s.blad);
    oczekuj.deepEqual(s.widok("A").licytacja.najwyzsza, { gracz: G.B, kwota: 200 });
    s.oferta("A", 250);
    oczekuj.equal(s.blad, null);
  });

  // Zakładając: najwyższa 200 (B)  Gdy: A podbija do 275  Wtedy: odrzucona (wielokrotności 50)
  scenariusz("Oferta musi być wielokrotnością 50", () => {
    const s = zakladajac().oferta("B", 200).oferta("A", 275);
    oczekuj.ok(s.blad);
  });

  // Zakładając: najwyższa 600 (B), A ma 700  Gdy: A podbija do 750  Wtedy: odrzucona
  scenariusz("Oferta wyższa niż gotówka gracza jest odrzucana", () => {
    const s = zakladajac({ gotowka: { A: 700 } }).oferta("B", 600).oferta("A", 750);
    oczekuj.ok(s.blad);
    oczekuj.deepEqual(s.widok("A").licytacja.najwyzsza, { gracz: G.B, kwota: 600 });
  });

  // Zakładając: najwyższa 600 (B), A ma 650  Gdy: A podbija do 650  Wtedy: przyjęta
  scenariusz("Oferta równa całej gotówce gracza jest dozwolona", () => {
    const s = zakladajac({ gotowka: { A: 650 } }).oferta("B", 600).oferta("A", 650);
    oczekuj.equal(s.blad, null);
    oczekuj.deepEqual(s.widok("A").licytacja.najwyzsza, { gracz: G.A, kwota: 650 });
  });

  // Zakładając: najwyższa 300 (A)  Gdy: A podbija do 350  Wtedy: odrzucona
  scenariusz("Gracz z najwyższą ofertą nie podbija sam siebie", () => {
    const s = zakladajac().oferta("A", 300).oferta("A", 350);
    oczekuj.ok(s.blad);
  });

  // Zakładając: najwyższa 200 (A); B i C wysyłają 250 w tej samej chwili
  // Gdy: serwer przyjmuje najpierw B, potem C
  // Wtedy: najwyższa 250 (B), oferta C odrzucona
  scenariusz("Z dwóch równych ofert w tej samej chwili liczy się ta przyjęta pierwsza", () => {
    const s = zakladajac().oferta("A", 200).oferta("B", 250).oferta("C", 250);
    oczekuj.ok(s.blad);
    oczekuj.deepEqual(s.widok("A").licytacja.najwyzsza, { gracz: G.B, kwota: 250 });
  });
});

cecha("Runda 1: timer i koniec licytacji", () => {
  // Zakładając: odkryto kartę Egipt 3 o t = 0, nikt nie licytuje
  // Gdy: mija 10 s
  // Wtedy: karta wychodzi z gry, gotówka graczy bez zmian
  scenariusz("Karta, na którą nikt nie licytuje przez 10 s od odkrycia, wychodzi z gry", () => {
    const s = zakladajac({ karta: "egipt 3" }).mija(9_999);
    oczekuj.ok(s.stan.licytacja, "licytacja trwa jeszcze przed upływem 10 s");
    s.mija(1);
    oczekuj.deepEqual(s.stan.wyszly, [k("egipt 3")]);
    for (const g of s.stan.gracze) {
      oczekuj.equal(g.gotowka, 1000);
      oczekuj.deepEqual(g.kolekcja, []);
    }
  });

  // Zakładając: karta odkryta o t = 0, A składa 100 o t = 7 s
  // Gdy: mija t = 12 s  Wtedy: licytacja trwa (koniec o t = 17 s)
  scenariusz("Każda przyjęta oferta restartuje timer 10 s", () => {
    const s = zakladajac().mija(7_000).oferta("A", 100).mija(5_000);
    oczekuj.ok(s.stan.licytacja);
    oczekuj.equal(s.widok("B").licytacja.pozostaloMs, 5_000);
    s.mija(5_000);
    oczekuj.equal(s.stan.licytacja, null);
    oczekuj.deepEqual(s.gracz("A").kolekcja.length, 1);
  });

  // Zakładając: 300 (B) o t = 4 s; o t = 9 s A wysyła odrzuconą 320
  // Gdy: mija t = 14 s  Wtedy: licytacja się kończy
  scenariusz("Odrzucona oferta nie restartuje timera", () => {
    const s = zakladajac().mija(4_000).oferta("B", 300).mija(5_000).oferta("A", 320);
    oczekuj.ok(s.blad);
    s.mija(5_000);
    oczekuj.equal(s.stan.licytacja, null);
    oczekuj.equal(s.gracz("B").kolekcja.length, 1);
  });

  // Zakładając: najwyższa 450 (C), B oferował 400, C ma 800
  // Gdy: mija 10 s  Wtedy: karta u C, C płaci 450 i ma 350; reszta bez zmian
  scenariusz("Po 10 s bez przebicia karta trafia do gracza z najwyższą ofertą, który płaci ją bankowi", () => {
    const s = zakladajac({ gotowka: { C: 800 }, karta: "egipt 2" })
      .oferta("B", 400).oferta("C", 450).mija(10_000);
    oczekuj.deepEqual(s.gracz("C").kolekcja, [k("egipt 2")]);
    oczekuj.equal(s.gracz("C").gotowka, 350);
    oczekuj.equal(s.gracz("B").gotowka, 1000);
    oczekuj.ok(typy(s.zdarzenia).includes("wygrana"));
  });

  // Zakładając: licytacja karty nr 3 skończyła się wygraną C
  // Gdy: serwer rozlicza wynik
  // Wtedy: najpierw płatność, potem efekt, dopiero po ekranie wyniku odkrywa się karta nr 4
  scenariusz("Następna karta jest odkrywana dopiero po rozliczeniu płatności i efektu", () => {
    const s = zakladajac();
    s.pominLicytacje().pominLicytacje();
    s.ustawKarte("inkowie 3").oferta("C", 100).mija(10_000);
    oczekuj.deepEqual(typy(s.zdarzenia), ["wygrana", "premia-inkow"]);
    oczekuj.equal(s.stan.licytacja, null);
    oczekuj.equal(s.widok("A").wynik.zwyciezca, G.C);
    s.mija(3_000);
    oczekuj.deepEqual(typy(s.zdarzenia), ["odkryta"]);
    oczekuj.equal(s.stan.indeks, 3);
  });
});

cecha("Runda 1: efekty natychmiastowe", () => {
  // Zakładając: A nie ma Inków, ma 1000  Gdy: wygrywa Inkowie 4 za 300  Wtedy: 1000 − 300 + 50 = 750
  scenariusz("Pierwsza wygrana karta Inków daje premię 50", () => {
    const s = zakladajac({ karta: "inkowie 4" }).oferta("A", 300).mija(10_000);
    oczekuj.equal(s.gracz("A").gotowka, 750);
  });

  // Zakładając: A ma 1 kartę Inków i 700  Gdy: wygrywa Inkowie 1 za 200  Wtedy: premia 100, ma 600
  scenariusz("Premia Inków zależy od liczby kart Inków w kolekcji, a nie od numeru karty", () => {
    const s = zakladajac({ gotowka: { A: 700 }, kolekcja: { A: ["inkowie 5"] }, karta: "inkowie 1" })
      .oferta("A", 200).mija(10_000);
    oczekuj.equal(s.gracz("A").gotowka, 600);
  });

  // Zakładając: A ma 4 karty Inków i 500  Gdy: wygrywa piątą za 500  Wtedy: 0 + 800 = 800
  scenariusz("Piąta karta Inków daje premię 800, nawet gdy gracz zapłacił całą gotówkę", () => {
    const s = zakladajac({
      gotowka: { A: 500 },
      kolekcja: { A: ["inkowie 1", "inkowie 2", "inkowie 3", "inkowie 4"] },
      karta: "inkowie 5",
    }).oferta("A", 500).mija(10_000);
    oczekuj.equal(s.gracz("A").gotowka, 800);
  });

  // Zakładając: B ma 2 karty Orientu  Gdy: B wygrywa trzecią  Wtedy: A, C, D tracą po 150; B nie traci
  scenariusz("Strata z Orientu rośnie z liczbą kart Orientu zwycięzcy: 50, 100, 150, 200, 250", () => {
    const s = zakladajac({ kolekcja: { B: ["orient 1", "orient 2"] }, karta: "orient 3" })
      .oferta("B", 100).mija(10_000);
    oczekuj.deepEqual(s.stan.gracze.map((g) => g.gotowka), [850, 900, 850, 850]);
  });

  // Zakładając: B ma 1 kartę Orientu; A 70, C 0, D 500  Gdy: B wygrywa drugą (strata 100)
  // Wtedy: A 0, C 0, D 400
  scenariusz("Gracz z mniejszą gotówką niż strata z Orientu traci wszystko, ale nie schodzi poniżej zera", () => {
    const s = zakladajac({ gotowka: { A: 70, C: 0, D: 500 }, kolekcja: { B: ["orient 1"] }, karta: "orient 2" })
      .oferta("B", 50).mija(10_000);
    oczekuj.deepEqual([s.gracz("A").gotowka, s.gracz("C").gotowka, s.gracz("D").gotowka], [0, 0, 400]);
  });

  // Zakładając: C ma użytego Blokera  Gdy: C wygrywa Słowianie 3  Wtedy: Bloker C znów gotowy, wszyscy o tym wiedzą
  // (gdy Bloker był gotowy, karta Słowian nic nie zmienia)
  scenariusz("Wygrana karta Słowian odświeża użytego Blokera", () => {
    const s = zakladajac({ bloker: { C: "uzyty" }, karta: "slowianie 3" }).oferta("C", 100).mija(10_000);
    oczekuj.equal(s.gracz("C").bloker, "gotowy");
    oczekuj.ok(typy(s.zdarzenia).includes("odswiezenie-blokera"));

    const t = zakladajac({ karta: "slowianie 3" }).oferta("C", 100).mija(10_000);
    oczekuj.equal(t.gracz("C").bloker, "gotowy");
    oczekuj.ok(!typy(t.zdarzenia).includes("odswiezenie-blokera"));
  });
});

cecha("Runda 1: Bloker", () => {
  // Zakładając: najwyższa 200 (B), A ma gotowego Blokera  Gdy: A blokuje D
  // Wtedy: D wypada z licytacji, Bloker A użyty, wszyscy widzą kto kogo
  scenariusz("Blokada wyklucza wskazanego gracza z bieżącej licytacji i zużywa Blokera", () => {
    const s = zakladajac().oferta("B", 200).blokuje("A", "D");
    oczekuj.equal(s.blad, null);
    oczekuj.equal(s.gracz("A").bloker, "uzyty");
    oczekuj.deepEqual(s.widok("C").licytacja.blokady, [{ kto: G.A, kogo: G.D }]);
  });

  // Zakładając: D zablokowany  Gdy: D składa 300  Wtedy: odrzucona
  scenariusz("Zablokowany gracz nie może licytować w tej licytacji", () => {
    const s = zakladajac().oferta("B", 200).blokuje("A", "D").oferta("D", 300);
    oczekuj.ok(s.blad);
  });

  // Zakładając: D zablokowany, ma gotowego Blokera  Gdy: D blokuje A  Wtedy: odrzucone, Bloker D gotowy
  // (odrzucane też: blokada siebie, już zablokowanego, poza trwającą licytacją)
  scenariusz("Zablokowany gracz nie może blokować w tej licytacji", () => {
    const s = zakladajac().blokuje("A", "D").blokuje("D", "A");
    oczekuj.ok(s.blad);
    oczekuj.equal(s.gracz("D").bloker, "gotowy");

    oczekuj.ok(zakladajac().blokuje("B", "B").blad, "nie można blokować siebie");
    oczekuj.ok(zakladajac().blokuje("A", "D").blokuje("B", "D").blad, "nie można blokować już zablokowanego");
    oczekuj.ok(zakladajac().mija(10_000).blokuje("A", "D").blad, "nie można blokować między licytacjami");
  });

  // Zakładając: D zablokowany w karcie nr 1  Gdy: odkryta karta nr 2  Wtedy: D licytuje normalnie
  scenariusz("Blokada obowiązuje tylko do końca bieżącej licytacji", () => {
    const s = zakladajac().blokuje("A", "D").pominLicytacje().oferta("D", 100);
    oczekuj.equal(s.blad, null);
  });

  // Zakładając: oferty 100 (A), 150 (C), 250 (B), timer 3 s  Gdy: D blokuje B
  // Wtedy: prowadzi 150 (C), cena zostaje 250 (zmiana 2026-12-16), timer od 10 s
  scenariusz("Po blokadzie prowadzącego prowadzi najlepsza oferta pozostałych, a cena zostaje", () => {
    const s = zakladajac({ karta: "egipt 1" }).oferta("A", 100).oferta("C", 150).oferta("B", 250).mija(7_000).blokuje("D", "B");
    oczekuj.deepEqual(s.widok("A").licytacja.najwyzsza, { gracz: G.C, kwota: 150 });
    oczekuj.equal(s.widok("A").licytacja.pozostaloMs, 10_000);
    s.mija(10_000);
    oczekuj.equal(s.gracz("C").gotowka, 850);
    oczekuj.equal(s.gracz("B").gotowka, 1000);
  });

  // Zakładając: jedyna oferta 100 (B)  Gdy: A blokuje B  Wtedy: nikt nie prowadzi, cena 100, bez przebicia karta wychodzi
  scenariusz("Blokada jedynego licytującego zostawia licytację bez prowadzącego", () => {
    const s = zakladajac().oferta("B", 100).blokuje("A", "B");
    oczekuj.equal(s.widok("C").licytacja.najwyzsza, null);
    s.mija(10_000);
    oczekuj.equal(s.stan.wyszly.length, 1);
  });

  // Zakładając: karta właśnie odkryta  Gdy: A blokuje C  Wtedy: przyjęta, C nie licytuje
  scenariusz("Blokować można też przed pierwszą ofertą", () => {
    const s = zakladajac().blokuje("A", "C");
    oczekuj.equal(s.blad, null);
    oczekuj.ok(s.oferta("C", 50).blad);
  });

  // Zakładając: A użył Blokera, potem wygrał Słowianie  Gdy: w kolejnej licytacji blokuje D  Wtedy: przyjęta
  scenariusz("Odświeżony Bloker można użyć jeszcze raz", () => {
    const s = zakladajac({ karta: "slowianie 4" }).blokuje("A", "D").oferta("A", 100).mija(13_000);
    oczekuj.equal(s.gracz("A").bloker, "gotowy");
    s.blokuje("A", "D");
    oczekuj.equal(s.blad, null);
    oczekuj.equal(s.gracz("A").bloker, "uzyty");
  });
});

cecha("Runda 1: spóźniony serwer", () => {
  // Zakładając: A licytuje 100, a serwer budzi się dopiero po 60 s (np. ponowiony alarm)
  // Gdy: serwer rozlicza zaległy czas
  // Wtedy: rozliczona jest tylko zaległa licytacja; następna karta dostaje pełne 10 s
  scenariusz("Spóźniony alarm nie skraca ani nie pomija następnych licytacji", () => {
    const s = zakladajac().oferta("A", 100).spoznionyAlarm(60_000);
    oczekuj.equal(s.stan.historia.length, 1, "tylko jedna licytacja rozliczona");
    oczekuj.equal(s.gracz("A").kolekcja.length, 1);
    oczekuj.ok(s.stan.wynik, "trwa ekran wyniku");
    s.mija(3_000);
    oczekuj.equal(s.stan.indeks, 1);
    oczekuj.equal(s.widok("B").licytacja.pozostaloMs, 10_000);
  });
});

cecha("Runda 1: gracz offline", () => {
  // Zakładając: D rozłączony, A składa 100  Gdy: mija 10 s  Wtedy: karta u A; gra nie czeka na D
  scenariusz("Gra toczy się dalej bez gracza, który jest offline", () => {
    const s = zakladajac().oferta("A", 100).mija(10_000);
    oczekuj.equal(s.gracz("A").kolekcja.length, 1);
    s.mija(3_000);
    oczekuj.equal(s.stan.indeks, 1);
  });

  // Zakładając: najwyższa 300 (D), D się rozłącza  Gdy: mija 10 s  Wtedy: karta u D, D płaci 300
  scenariusz("Najwyższa oferta gracza, który się rozłączył, zostaje ważna", () => {
    const s = zakladajac({ karta: "egipt 1" }).oferta("D", 300).mija(10_000);
    oczekuj.deepEqual(s.gracz("D").kolekcja, [k("egipt 1")]);
    oczekuj.equal(s.gracz("D").gotowka, 700);
  });

  // Zakładając: D był offline w kartach 1–2  Gdy: wraca przy karcie 3
  // Wtedy: ma aktualny stan i może licytować
  scenariusz("Gracz, który wraca, licytuje od bieżącej karty z aktualnym stanem", () => {
    const s = zakladajac().oferta("A", 100).mija(13_000).pominLicytacje();
    const widok = s.widok("D");
    oczekuj.equal(widok.indeks, 2);
    oczekuj.equal(widok.gracze[G.A].gotowka, s.gracz("A").gotowka);
    oczekuj.equal(s.oferta("D", 50).blad, null);
  });
});

cecha("Koniec rundy 1", () => {
  // Zakładając: trwa licytacja ósmej karty  Gdy: licytacja i wynik się kończą  Wtedy: zaczyna się runda 2
  scenariusz("Po ósmej karcie runda 1 się kończy", () => {
    const s = zakladajac();
    for (let i = 0; i < 7; i++) s.pominLicytacje();
    oczekuj.equal(s.stan.indeks, 7);
    oczekuj.equal(s.stan.runda, 1);
    s.pominLicytacje();
    oczekuj.equal(s.stan.runda, 2);
    oczekuj.ok(typy(s.zdarzenia).includes("koniec-rundy"));
  });

  // Zakładając: po rundzie 1 A 350, B 0, C 1200, D 800  Gdy: zaczyna się runda 2  Wtedy: +500 każdemu
  scenariusz("Przed rundą 2 każdy gracz dostaje dopłatę 500", () => {
    const s = zakladajac();
    for (let i = 0; i < 7; i++) s.pominLicytacje();
    Object.assign(s.gracz("A"), { gotowka: 350 });
    Object.assign(s.gracz("B"), { gotowka: 0 });
    Object.assign(s.gracz("C"), { gotowka: 1200 });
    Object.assign(s.gracz("D"), { gotowka: 800 });
    s.pominLicytacje();
    oczekuj.deepEqual(s.stan.gracze.map((g) => g.gotowka), [850, 500, 1700, 1300]);
  });

  // Zakładając: w rundzie 1 karty wyszły z gry  Gdy: zaczyna się runda 2  Wtedy: runda 2 ma swoje 4 pary
  scenariusz("Karty, które wyszły z gry, nie są zastępowane", () => {
    const s = zakladajac();
    const pary = JSON.stringify(s.stan.rundy[2]);
    for (let i = 0; i < 8; i++) s.pominLicytacje();
    oczekuj.equal(s.stan.wyszly.length, 8);
    oczekuj.equal(JSON.stringify(s.stan.rundy[2]), pary);
  });

  // Zakładając: A użył Blokera w rundzie 1 i nie wygrał Słowian  Gdy: zaczyna się runda 2  Wtedy: nadal użyty
  scenariusz("Nowa runda nie odświeża Blokera", () => {
    const s = zakladajac().blokuje("A", "D");
    for (let i = 0; i < 8; i++) s.pominLicytacje();
    oczekuj.equal(s.stan.runda, 2);
    oczekuj.equal(s.gracz("A").bloker, "uzyty");
  });
});

cecha("Widok gracza w rundzie 1", () => {
  // Wtedy: widok nie zawiera wartości kart spoza kart wiedzy A ani tabeli wartości
  scenariusz("Gracz nie widzi wartości kart spoza swoich kart wiedzy", () => {
    const s = zakladajac({ scenariusz: "2" });
    const widok = s.widok("A");
    const moje = new Set(s.gracz("A").wiedza.map((w) => w.kategoria));
    const wartosciWidoku = [];
    JSON.stringify(widok, (klucz, v) => {
      if (klucz === "wartosc") wartosciWidoku.push(v);
      return v;
    });
    oczekuj.equal(wartosciWidoku.length, 10, "tylko 10 wartości z dwóch kart wiedzy A");
    oczekuj.ok(!JSON.stringify(widok).includes("wartosci"), "brak tabeli wartości scenariusza");
    for (const w of widok.mojaWiedza) oczekuj.ok(moje.has(w.kategoria));
  });

  // Wtedy: widok nie zawiera tożsamości 6 kart odłożonych
  scenariusz("Karty odłożone nie trafiają do żadnego widoku", () => {
    const s = zakladajac();
    for (const litera of ["A", "B", "C", "D"]) {
      const widok = s.widok(litera);
      oczekuj.equal(widok.liczbaOdlozonych, 6);
      const loty = lotyWWidoku(widok, { bezWiedzy: true });
      for (const lot of s.stan.odlozone) oczekuj.ok(!loty.has(lot), `LOT ${lot} odłożony, a widoczny`);
    }
  });

  // Zakładając: licytacja karty nr 3  Wtedy: widok zawiera karty 1–3, nie zawiera 4–8 ani rund 2–3
  scenariusz("Gracz nie widzi kart, które nie zostały jeszcze odkryte", () => {
    const s = zakladajac().pominLicytacje().pominLicytacje();
    const loty = lotyWWidoku(s.widok("A"), { bezWiedzy: true });
    const r1 = s.stan.rundy[1];
    for (const lot of r1.slice(0, 3)) oczekuj.ok(loty.has(lot));
    for (const lot of [...r1.slice(3), ...s.stan.rundy[2].flat(), ...s.stan.rundy[3].flat()]) {
      oczekuj.ok(!loty.has(lot), `LOT ${lot} nieodkryty, a widoczny`);
    }
  });

  // Zakładając: B nikomu nie pokazał kart wiedzy  Wtedy: A nie widzi ich kategorii ani wartości
  scenariusz("Gracz nie widzi cudzych kart wiedzy, dopóki ich nie pokazano", () => {
    const s = zakladajac();
    const widok = s.widok("A");
    oczekuj.deepEqual(widok.pokazanaWiedza, []);
    oczekuj.ok(!("wiedza" in widok.gracze[G.B]));
  });

  // Zakładając: B pokazuje specjalność graczom A i C  Wtedy: A i C ją widzą, D nie; wspólna B ukryta
  scenariusz("Pokazana karta wiedzy trafia tylko do wybranych graczy", () => {
    const s = zakladajac().gdy("B", { typ: "pokaz-wiedze", karta: 0, komu: [G.A, G.C] });
    oczekuj.equal(s.blad, null);
    const specB = s.gracz("B").wiedza[0].kategoria;
    for (const litera of ["A", "C"]) {
      const pokazane = s.widok(litera).pokazanaWiedza;
      oczekuj.equal(pokazane.length, 1);
      oczekuj.equal(pokazane[0].od, G.B);
      oczekuj.equal(pokazane[0].kategoria, specB);
      oczekuj.equal(pokazane[0].rodzaj, "specjalnosc");
    }
    oczekuj.deepEqual(s.widok("D").pokazanaWiedza, []);
  });

  // Zakładając: A 750, B 1000, C 350, D 900; B i D z użytymi Blokerami
  // Wtedy: A widzi gotówkę, Blokery, zdobyte karty wszystkich, bieżącą kartę, najwyższą ofertę, timer
  scenariusz("Gracz widzi gotówkę, Blokery i zdobyte karty wszystkich graczy", () => {
    const s = zakladajac({
      gotowka: { A: 750, B: 1000, C: 350, D: 900 },
      bloker: { B: "uzyty", D: "uzyty" },
      kolekcja: { C: ["orient 2"] },
    }).oferta("B", 100);
    const widok = s.widok("A");
    oczekuj.deepEqual(widok.gracze.map((g) => g.gotowka), [750, 1000, 350, 900]);
    oczekuj.deepEqual(widok.gracze.map((g) => g.bloker), ["gotowy", "uzyty", "gotowy", "uzyty"]);
    oczekuj.deepEqual(widok.gracze[G.C].kolekcja.map((x) => [x.kategoria, x.nr]), [["orient", 2]]);
    oczekuj.equal(widok.licytacja.karty[0].lot, s.stan.rundy[1][0]);
    oczekuj.deepEqual(widok.licytacja.najwyzsza, { gracz: G.B, kwota: 100 });
    oczekuj.equal(widok.licytacja.pozostaloMs, 10_000);
  });
});

// Wszystkie numery LOT, które pojawiają się w widoku (pole „lot”).
function lotyWWidoku(widok, { bezWiedzy = false } = {}) {
  const loty = new Set();
  const kopia = bezWiedzy ? { ...widok, mojaWiedza: [], pokazanaWiedza: [] } : widok;
  JSON.stringify(kopia, (klucz, v) => {
    if (klucz === "lot") loty.add(v);
    return v;
  });
  return loty;
}
