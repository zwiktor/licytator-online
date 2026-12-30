// Scenariusze: uwagi Wiktora po testach (2026-12-16).
// 1. Przygotowanie: przycisk „Gotowy”; gdy wszyscy gotowi – start od razu. Boty gotowe od razu,
//    minuta zostaje jako limit, gotowości nie da się cofnąć.
// 2. Licytacja jawna (rundy 1 i 3 oraz dogrywka): jeden przycisk „Przebij” = +50 od najwyższej
//    oferty; gdy ktoś był szybszy, oferta jest odrzucana („Ktoś Cię uprzedził”).
// 3. Runda 2: gdy ofertę złożyli wszyscy, którzy mogą (niezablokowani, z co najmniej 50),
//    ujawnienie następuje od razu.
// 4. Przed każdą rundą komunikat na 6 s: koniec poprzedniej rundy, dopłata, opis następnej.

import { cecha, scenariusz, oczekuj } from "../support/scenariusz.js";
import { zakladajac, G } from "../support/partia.js";
import { rozdaj, akcjaPartii, uplyw, widokPartii } from "../../src/domain/partia.js";
import { nowyStanStolu, akcjaStolu, uplywStolu } from "../../src/domain/stol.js";
import { CZAS_PRZYGOTOWANIA_MS, CZAS_PRZERWY_MS } from "../../src/domain/dane/zasady.js";

const typy = (zdarzenia) => zdarzenia.map((z) => z.typ);

cecha("Przygotowanie: gotowość graczy", () => {
  scenariusz("Gracz zgłasza gotowość, a wszyscy widzą, kto jest gotowy", () => {
    const stan = rozdaj({ scenariusz: "2", ziarno: 1, teraz: 0 });
    const w = akcjaPartii(stan, G.B, { typ: "gotowy" }, 1_000);
    oczekuj.equal(w.blad, null);
    oczekuj.deepEqual(widokPartii(w.stan, G.A, 1_000).przygotowanie.gotowi, [G.B]);
    oczekuj.deepEqual(typy(w.zdarzenia), ["gotowy"]);
  });

  scenariusz("Gdy wszyscy są gotowi, przygotowanie kończy się od razu", () => {
    let stan = rozdaj({ scenariusz: "2", ziarno: 1, teraz: 0 });
    for (const g of [0, 1, 2]) stan = akcjaPartii(stan, g, { typ: "gotowy" }, 5_000).stan;
    oczekuj.equal(uplyw(stan, 5_000).stan.przygotowanie !== null, true, "jeszcze czekamy na D");
    stan = akcjaPartii(stan, 3, { typ: "gotowy" }, 8_000).stan;
    const po = uplyw(stan, 8_000);
    oczekuj.equal(po.stan.przygotowanie, null);
    oczekuj.ok(po.stan.przerwa, "komunikat przed rundą 1");
  });

  scenariusz("Bez gotowości wszystkich gra rusza po minucie", () => {
    let stan = rozdaj({ scenariusz: "2", ziarno: 1, teraz: 0 });
    stan = akcjaPartii(stan, 0, { typ: "gotowy" }, 1_000).stan;
    oczekuj.ok(uplyw(stan, CZAS_PRZYGOTOWANIA_MS - 1).stan.przygotowanie);
    oczekuj.equal(uplyw(stan, CZAS_PRZYGOTOWANIA_MS).stan.przygotowanie, null);
  });

  scenariusz("Ponowne zgłoszenie gotowości i gotowość poza przygotowaniem są odrzucane", () => {
    let stan = rozdaj({ scenariusz: "2", ziarno: 1, teraz: 0 });
    stan = akcjaPartii(stan, 0, { typ: "gotowy" }, 1_000).stan;
    oczekuj.ok(akcjaPartii(stan, 0, { typ: "gotowy" }, 2_000).blad);
    const s = zakladajac();
    oczekuj.ok(s.gdy("A", { typ: "gotowy" }).blad);
  });

  scenariusz("Zakładając, że Bartek jest gotowy, gdy cofa gotowość, wtedy wszyscy widzą, że znów czeka, a czas przygotowania się nie zmienia", () => {
    let stan = rozdaj({ scenariusz: "2", ziarno: 1, teraz: 0 });
    for (const g of [G.A, G.B]) stan = akcjaPartii(stan, g, { typ: "gotowy" }, 1_000).stan;
    const w = akcjaPartii(stan, G.B, { typ: "cofnij-gotowosc" }, 2_000);
    oczekuj.equal(w.blad, null);
    oczekuj.deepEqual(typy(w.zdarzenia), ["cofnieta-gotowosc"]);
    oczekuj.deepEqual(widokPartii(w.stan, G.C, 2_000).przygotowanie, { pozostaloMs: CZAS_PRZYGOTOWANIA_MS - 2_000, gotowi: [G.A] });
    oczekuj.equal(akcjaPartii(w.stan, G.B, { typ: "gotowy" }, 3_000).blad, null, "może zgłosić ją ponownie");
  });

  scenariusz("Cofnąć gotowości nie może ten, kto jej nie zgłosił, ani nikt po komplecie gotowych i po starcie rundy", () => {
    let stan = rozdaj({ scenariusz: "2", ziarno: 1, teraz: 0 });
    oczekuj.equal(akcjaPartii(stan, G.A, { typ: "cofnij-gotowosc" }, 1_000).kod, "nieGotowy");
    for (const g of [0, 1, 2, 3]) stan = akcjaPartii(stan, g, { typ: "gotowy" }, 1_000).stan;
    oczekuj.equal(akcjaPartii(stan, G.A, { typ: "cofnij-gotowosc" }, 1_000).kod, "poPrzygotowaniu");
    oczekuj.equal(zakladajac().gdy("A", { typ: "cofnij-gotowosc" }).kod, "poPrzygotowaniu");
  });

  scenariusz("Boty są gotowe od razu, więc jeden człowiek z botami startuje jednym kliknięciem", () => {
    const env = { teraz: 0, ziarno: 1, ziarnoBotow: [1, 2, 3, 4] };
    let stan = nowyStanStolu();
    stan = akcjaStolu(stan, "a", { typ: "usiadz", miejsce: 0, pseudonim: "Ania" }, env).stan;
    for (const m of [1, 2, 3]) stan = akcjaStolu(stan, "a", { typ: "dodaj-bota", miejsce: m }, env).stan;
    stan = akcjaStolu(stan, "a", { typ: "start" }, env).stan;
    oczekuj.deepEqual(stan.partia.przygotowanie.gotowi, [1, 2, 3]);
    stan = akcjaStolu(stan, "a", { typ: "gotowy" }, { ...env, teraz: 3_000 }).stan;
    stan = uplywStolu(stan, 3_000).stan;
    oczekuj.equal(stan.partia.przygotowanie, null);
  });
});

cecha("Licytacja jawna: przebicie bez podanej kwoty (starszy ekran) to +50", () => {
  scenariusz("Pierwsze „Przebij” daje ofertę 50", () => {
    const s = zakladajac().gdy("A", { typ: "przebij", nad: null });
    oczekuj.equal(s.blad, null);
    oczekuj.deepEqual(s.widok("B").licytacja.najwyzsza, { gracz: G.A, kwota: 50 });
  });

  scenariusz("„Przebij” podnosi najwyższą ofertę o 50 i restartuje timer", () => {
    const s = zakladajac().oferta("B", 200).mija(6_000).gdy("A", { typ: "przebij", nad: 200 });
    oczekuj.deepEqual(s.widok("C").licytacja.najwyzsza, { gracz: G.A, kwota: 250 });
    oczekuj.equal(s.widok("C").licytacja.pozostaloMs, 10_000);
  });

  scenariusz("Gdy ktoś przebił szybciej, druga oferta jest odrzucana z komunikatem", () => {
    const s = zakladajac().oferta("A", 200).mija(1_000).gdy("B", { typ: "przebij", nad: 200 }).gdy("C", { typ: "przebij", nad: 200 });
    oczekuj.equal(s.blad, "Ktoś Cię uprzedził");
    oczekuj.deepEqual(s.widok("A").licytacja.najwyzsza, { gracz: G.B, kwota: 250 });
  });

  scenariusz("Bez gotówki na przebicie „Przebij” jest odrzucane", () => {
    const s = zakladajac({ gotowka: { C: 220 } }).oferta("A", 200).gdy("C", { typ: "przebij", nad: 200 });
    oczekuj.ok(s.blad);
  });

  scenariusz("W dogrywce „Przebij” zaczyna od kwoty remisowej + 50", () => {
    const s = zakladajac().doRundy2();
    s.oferta("B", 450).oferta("D", 450).mija(30_000).mija(3_000);
    oczekuj.equal(s.stan.licytacja.rodzaj, "dogrywka");
    s.gdy("D", { typ: "przebij", nad: null });
    oczekuj.deepEqual(s.widok("A").licytacja.najwyzsza, { gracz: G.D, kwota: 500 });
    oczekuj.ok(s.gdy("A", { typ: "przebij", nad: 500 }).blad, "gracz spoza remisu");
  });

  scenariusz("W ofertach w ciemno „Przebij” nie działa", () => {
    oczekuj.ok(zakladajac().doRundy2().gdy("A", { typ: "przebij", nad: null }).blad);
  });
});

cecha("Runda 2: komplet ofert", () => {
  scenariusz("Gdy wszyscy złożą ofertę, ujawnienie następuje od razu", () => {
    const s = zakladajac().doRundy2().mija(5_000);
    s.oferta("A", 100).oferta("B", 200).oferta("C", 300);
    oczekuj.ok(s.stan.licytacja, "czekamy na D");
    s.oferta("D", 150).mija(0);
    oczekuj.equal(s.stan.licytacja, null);
    oczekuj.equal(s.widok("A").wynik.zwyciezca, G.C);
  });

  scenariusz("Nie czeka się na zablokowanych ani na graczy bez 10 zł", () => {
    const s = zakladajac().doRundy2();
    s.gracz("D").gotowka = 5;
    s.blokuje("A", "C").oferta("A", 100).oferta("B", 200).mija(0);
    oczekuj.equal(s.stan.licytacja, null);
    oczekuj.equal(s.widok("A").wynik.zwyciezca, G.B);
  });

  scenariusz("Na gracza offline, który może licytować, czeka się pełne 30 s", () => {
    const s = zakladajac().doRundy2().oferta("A", 100).oferta("B", 200).oferta("C", 300).mija(29_999);
    oczekuj.ok(s.stan.licytacja);
    s.mija(1);
    oczekuj.equal(s.stan.licytacja, null);
  });
});

cecha("Komunikat przed rundą", () => {
  scenariusz("Przed rundą 1 jest 6-sekundowy komunikat z opisem rundy", () => {
    const stan = rozdaj({ scenariusz: "2", ziarno: 1, teraz: 0 });
    const po = uplyw(stan, CZAS_PRZYGOTOWANIA_MS);
    const w = widokPartii(po.stan, G.A, CZAS_PRZYGOTOWANIA_MS);
    oczekuj.deepEqual(w.przerwa, { runda: 1, poprzednia: null, doplata: 0, pozostaloMs: CZAS_PRZERWY_MS });
    oczekuj.equal(po.stan.licytacja, null);
    const start = uplyw(po.stan, CZAS_PRZYGOTOWANIA_MS + CZAS_PRZERWY_MS);
    oczekuj.ok(start.stan.licytacja);
    oczekuj.deepEqual(typy(start.zdarzenia), ["odkryta"]);
  });

  scenariusz("Po rundzie 1 komunikat mówi o końcu rundy, dopłacie 500 i rundzie 2", () => {
    const s = zakladajac();
    for (let i = 0; i < 7; i++) s.pominLicytacje();
    s.mija(10_000).mija(3_000);
    oczekuj.ok(typy(s.zdarzenia).includes("koniec-rundy"));
    oczekuj.deepEqual(s.widok("A").przerwa, { runda: 2, poprzednia: 1, doplata: 500, pozostaloMs: CZAS_PRZERWY_MS });
    oczekuj.equal(s.stan.licytacja, null);
    oczekuj.ok(s.oferta("A", 100).blad, "w czasie komunikatu nie ma licytacji");
    s.mija(CZAS_PRZERWY_MS);
    oczekuj.equal(s.stan.licytacja.rodzaj, "ciemno");
  });

  scenariusz("Po rundzie 2 komunikat zapowiada rundę 3", () => {
    const s = zakladajac().doRundy2();
    for (let i = 0; i < 3; i++) s.pominLicytacje();
    s.mija(30_000).mija(3_000);
    oczekuj.deepEqual(s.widok("B").przerwa, { runda: 3, poprzednia: 2, doplata: 500, pozostaloMs: CZAS_PRZERWY_MS });
  });

  scenariusz("Po rundzie 3 nie ma komunikatu: od razu koniec partii", () => {
    const s = zakladajac().doRundy3();
    for (let i = 0; i < 4; i++) s.pominLicytacje();
    oczekuj.equal(s.stan.koniecPartii, true);
    oczekuj.equal(s.widok("A").przerwa, null);
  });
});
