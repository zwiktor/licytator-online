// Zmiany zasad z 29.12.2026 (decyzje Wiktora po badaniu UX).
// 1. Blokada prowadzącego: zablokowany nie licytuje dalej, ale jego oferta zostaje w mocy.
// 2. Pokazywanie kart wiedzy innym graczom na razie wyłączone.
// 3. Gracz widzi, z kim dzieli wspólną kartę wiedzy.
// 4. Bufor 1 s: przebicie w ciągu 1 s od zmiany ceny jest odrzucane komunikatem „Ktoś Cię uprzedził”
//    (gracz nie zapłaci więcej, niż widział na przycisku).
// Bramka 1 zaliczona 30.12.2026. Wszystkie punkty wdrożone.

import { cecha, scenariusz, oczekuj } from "../support/scenariusz.js";
import { zakladajac, G } from "../support/partia.js";
import { rozdaj, akcjaPartii, widokPartii } from "../../src/domain/partia.js";

cecha("Bloker: oferta zablokowanego prowadzącego zostaje w mocy", () => {
  const licytacja = (s) => s.widok("D").licytacja;
  // B prowadzi z 250 zł (przebił A), A blokuje B po 4 s.
  const blokadaProwadzacego = () =>
    zakladajac({ karta: "egipt 1" }).oferta("A", 200).oferta("B", 250).mija(4_000).blokuje("A", "B");

  scenariusz("Zakładając, że B prowadzi z 250 zł, gdy A blokuje B, wtedy B nadal prowadzi z 250 zł, a timer wraca do 10 s", () => {
    const s = blokadaProwadzacego();
    oczekuj.equal(s.blad, null);
    oczekuj.deepEqual(licytacja(s).najwyzsza, { gracz: G.B, kwota: 250 });
    oczekuj.equal(licytacja(s).cena, 250);
    oczekuj.equal(licytacja(s).pozostaloMs, 10_000);
    oczekuj.deepEqual(licytacja(s).blokady, [{ kto: G.A, kogo: G.B }]);
  });

  scenariusz("Zakładając zablokowanego B, gdy B próbuje przebić, wtedy dostaje błąd, bo w tej licytacji już nie licytuje", () => {
    const s = blokadaProwadzacego().gdy("B", { typ: "przebij", nad: 250, podbicie: 50 });
    oczekuj.equal(s.kod, "zablokowany");
    oczekuj.deepEqual(licytacja(s).najwyzsza, { gracz: G.B, kwota: 250 });
  });

  scenariusz("Zakładając zablokowanego prowadzącego B z 250 zł, gdy nikt nie przebije przez 10 s, wtedy B bierze kartę i płaci 250 zł", () => {
    const s = blokadaProwadzacego().mija(10_000);
    oczekuj.equal(s.gracz("B").kolekcja.length, 1);
    oczekuj.equal(s.gracz("B").gotowka, 750);
    oczekuj.equal(s.gracz("A").gotowka, 1000);
  });

  scenariusz("Zakładając zablokowanego prowadzącego B z 250 zł, gdy C przebija na 300 zł, wtedy prowadzi C, a B nie może odpowiedzieć", () => {
    const s = blokadaProwadzacego().gdy("C", { typ: "przebij", nad: 250, podbicie: 50 });
    oczekuj.equal(s.blad, null);
    oczekuj.deepEqual(licytacja(s).najwyzsza, { gracz: G.C, kwota: 300 });
    s.mija(1_000).gdy("B", { typ: "przebij", nad: 300, podbicie: 50 });
    oczekuj.equal(s.kod, "zablokowany");
    s.mija(10_000);
    oczekuj.equal(s.gracz("C").kolekcja.length, 1);
    oczekuj.equal(s.gracz("B").gotowka, 1000);
  });

  scenariusz("Zakładając blokadę jedynego licytującego B, gdy nikt nie przebije, wtedy B bierze kartę za swoją ofertę (karta nie wychodzi z gry)", () => {
    const s = zakladajac({ karta: "egipt 1" }).oferta("B", 100).blokuje("A", "B").mija(10_000);
    oczekuj.equal(s.gracz("B").kolekcja.length, 1);
    oczekuj.equal(s.gracz("B").gotowka, 900);
    oczekuj.deepEqual(s.stan.wyszly, []);
  });

  scenariusz("Zakładając blokadę gracza, który nie prowadzi, wtedy najwyższa oferta i cena się nie zmieniają", () => {
    const s = zakladajac().oferta("A", 200).oferta("B", 250).blokuje("C", "A");
    oczekuj.deepEqual(licytacja(s).najwyzsza, { gracz: G.B, kwota: 250 });
    oczekuj.equal(licytacja(s).cena, 250);
  });
});

cecha("Wiedza: bez pokazywania kart innym", () => {
  scenariusz("Zakładając przygotowanie albo licytację, gdy gracz wysyła akcję „pokaz-wiedze”, wtedy dostaje błąd i nikt nie widzi jego karty", () => {
    const pokaz = { typ: "pokaz-wiedze", karta: 0, komu: [G.A, G.C, G.D] };
    const przygotowanie = rozdaj({ scenariusz: "2", ziarno: 1, teraz: 0 });
    const wynik = akcjaPartii(przygotowanie, G.B, pokaz, 1_000);
    oczekuj.ok(wynik.blad);
    oczekuj.ok(wynik.kod);
    oczekuj.equal(wynik.stan, przygotowanie, "stan bez zmian");
    oczekuj.deepEqual(wynik.zdarzenia, []);

    const s = zakladajac();
    const przed = s.widok("A");
    oczekuj.ok(s.gdy("B", pokaz).blad);
    oczekuj.deepEqual(s.zdarzenia, []);
    oczekuj.deepEqual(s.widok("A"), przed);
  });

  scenariusz("Zakładając dowolny moment partii, wtedy widok gracza nie zawiera kart wiedzy innych graczy (pole pokazanaWiedza znika lub jest puste)", () => {
    const sprawdz = (widok, moment) => {
      oczekuj.ok(!("pokazanaWiedza" in widok), moment);
      oczekuj.ok(widok.gracze.every((g) => !("wiedza" in g) && !("numerWiedzy" in g)), moment);
      oczekuj.equal(widok.mojaWiedza.length, 2, moment);
      oczekuj.ok(widok.mojaWiedza.every((w) => !("pokazanoKomu" in w)), moment);
    };
    sprawdz(widokPartii(rozdaj({ scenariusz: "2", ziarno: 1, teraz: 0 }), G.A, 0), "przygotowanie");
    const s = zakladajac();
    sprawdz(s.widok("A"), "runda 1");
    sprawdz(s.doRundy2().widok("A"), "runda 2");
    sprawdz(s.doRundy3().widok("A"), "runda 3");
    while (!s.stan.koniecPartii) s.pominLicytacje();
    sprawdz(s.widok("A"), "koniec partii");
  });
});

cecha("Wiedza: osoba spoza stołu", () => {
  scenariusz("Zakładając osobę z kodem stołu, ale bez miejsca, wtedy jej widok nie zawiera żadnej wiedzy, wartości ani wspólnika", () => {
    const s = zakladajac().oferta("A", 100);
    const widok = widokPartii(s.stan, -1, s.teraz);
    oczekuj.deepEqual(widok.mojaWiedza, []);
    JSON.stringify(widok, (klucz, v) => {
      oczekuj.ok(!["wartosc", "wspolnik", "wiedza"].includes(klucz), klucz);
      return v;
    });
  });
});

cecha("Wiedza: wspólnik wspólnej karty", () => {
  const LITERY = ["A", "B", "C", "D"];
  const wspolna = (s, litera) => s.widok(litera).mojaWiedza.find((w) => w.rodzaj === "wspolna");
  // Przydział wiedzy do miejsc jest losowy: szukamy rozdania, w którym A i C mają tę samą wspólną kartę.
  const rozdanieAC = (scenariusz) => {
    for (let ziarno = 1; ziarno < 200; ziarno++) {
      const s = zakladajac({ scenariusz, ziarno });
      if (wspolna(s, "A").kategoria === wspolna(s, "C").kategoria) return s;
    }
    throw new Error("brak takiego rozdania");
  };

  for (const scenariuszGry of ["1", "2", "3"]) {
    scenariusz(`Zakładając, że A i C mają tę samą wspólną kartę wiedzy, wtedy widok A podaje C jako wspólnika tej karty, a widok C podaje A (scenariusz ${scenariuszGry})`, () => {
      const s = rozdanieAC(scenariuszGry);
      oczekuj.equal(wspolna(s, "A").wspolnik, G.C);
      oczekuj.equal(wspolna(s, "C").wspolnik, G.A);
      oczekuj.equal(wspolna(s, "B").wspolnik, G.D);
      oczekuj.equal(wspolna(s, "D").wspolnik, G.B);
    });
  }

  scenariusz("Zakładając widok B, wtedy B widzi tylko swojego wspólnika, a nie to, kto dzieli wspólną kartę z kim wśród pozostałych", () => {
    const s = rozdanieAC("2");
    for (const litera of LITERY) {
      const widok = s.widok(litera);
      let ile = 0;
      JSON.stringify(widok, (klucz, v) => {
        if (klucz === "wspolnik") ile += 1;
        return v;
      });
      oczekuj.equal(ile, 1, `${litera}: jeden wspólnik, tylko przy wspólnej karcie`);
      oczekuj.ok(!("wspolnik" in widok.mojaWiedza.find((w) => w.rodzaj === "specjalnosc")));
    }
  });
});

cecha("Licytacja: bufor 1 s po zmianie ceny", () => {
  const przebija = (nad) => ({ typ: "przebij", nad, podbicie: 50 });

  scenariusz("Zakładając, że B przebił 0,6 s temu, gdy A przebija, wtedy A dostaje „Ktoś Cię uprzedził”, a cena się nie zmienia", () => {
    const s = zakladajac().oferta("B", 200).mija(600).gdy("A", przebija(200));
    oczekuj.equal(s.blad, "Ktoś Cię uprzedził");
    oczekuj.equal(s.kod, "uprzedzil");
    const l = s.widok("C").licytacja;
    oczekuj.equal(l.cena, 200);
    oczekuj.deepEqual(l.najwyzsza, { gracz: G.B, kwota: 200 });
    oczekuj.equal(l.pozostaloMs, 9_400, "odrzucone przebicie nie odnawia timera");
    oczekuj.equal(l.buforMs, 400, "ani bufora");
  });

  scenariusz("Zakładając, że B przebił 1,2 s temu, gdy A przebija nad aktualną ceną, wtedy oferta A jest przyjęta", () => {
    const s = zakladajac().oferta("B", 200).mija(1_200).gdy("A", przebija(200));
    oczekuj.equal(s.blad, null);
    oczekuj.deepEqual(s.widok("C").licytacja.najwyzsza, { gracz: G.A, kwota: 250 });
  });

  scenariusz("Bufor trwa równo 1 s: po 999 ms przebicie odpada, po 1000 ms przechodzi", () => {
    const s = zakladajac().oferta("B", 200).mija(999).gdy("A", przebija(200));
    oczekuj.equal(s.kod, "uprzedzil");
    oczekuj.equal(s.mija(1).gdy("A", przebija(200)).blad, null);
  });

  scenariusz("Bufor działa też w dogrywce po przebiciu i w rundzie 3", () => {
    const d = zakladajac().doRundy2().oferta("A", 300).oferta("B", 300).ujawnij().mija(3_000);
    oczekuj.equal(d.gdy("A", przebija(null)).blad, null);
    oczekuj.equal(d.gdy("B", przebija(350)).kod, "uprzedzil");
    oczekuj.equal(d.mija(1_000).gdy("B", przebija(350)).blad, null);
    const r3 = zakladajac().doRundy3().gdy("A", przebija(null)).gdy("B", przebija(50));
    oczekuj.equal(r3.kod, "uprzedzil");
  });

  scenariusz("Zakładając bufor po przebiciu, wtedy widok podaje, do kiedy trwa bufor, żeby ekran mógł przygasić przyciski na 1 s", () => {
    const s = zakladajac().oferta("B", 200).mija(300);
    oczekuj.equal(s.widok("A").licytacja.buforMs, 700);
    oczekuj.equal(s.mija(700).widok("A").licytacja.buforMs, 0);
  });

  scenariusz("Zakładając blokadę prowadzącego (cena się nie zmienia), wtedy bufor nie startuje; nie startuje też przy nowej karcie ani starcie dogrywki", () => {
    const s = zakladajac().oferta("B", 200).mija(2_000).blokuje("A", "B");
    oczekuj.equal(s.widok("C").licytacja.buforMs, 0);
    oczekuj.equal(s.gdy("C", przebija(200)).blad, null, "po blokadzie można przebić od razu");

    s.mija(10_000 + 3_000);
    oczekuj.equal(s.stan.indeks, 1, "nowa karta");
    oczekuj.equal(s.widok("A").licytacja.buforMs, 0);
    oczekuj.equal(s.gdy("A", przebija(null)).blad, null);

    s.doRundy2().oferta("A", 300).oferta("D", 300).ujawnij().mija(3_000);
    oczekuj.equal(s.stan.licytacja.rodzaj, "dogrywka");
    oczekuj.equal(s.widok("A").licytacja.buforMs, 0);
    oczekuj.equal(s.gdy("A", przebija(null)).blad, null);
  });
});
