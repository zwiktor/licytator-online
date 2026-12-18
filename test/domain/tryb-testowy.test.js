// Scenariusze: tryb testowy stołu. Decyzje Wiktora 2026-12-18:
// - włączany tylko przez adres ?test=1 (przełącznik „Stół testowy” w lobby, widoczny tylko z tym adresem),
// - skróty: „Dalej”, skok do rundy 2 / 3, „Zakończ partię”,
// - karty z pominiętych licytacji trafiają do losowego gracza za 50 (cena wywoławcza),
// - skrótów używa tylko gospodarz.

import { cecha, scenariusz, oczekuj } from "../support/scenariusz.js";
import { nowyStanStolu, akcjaStolu, widokStolu } from "../../src/domain/stol.js";
import { karta } from "../../src/domain/dane/karty.js";

// Bez botów: czas stoi, więc stan zmieniają tylko skróty.
const env = (teraz, ziarno = 1) => ({ teraz, ziarno, ziarnoBotow: [5, 6, 7, 8] });
const T = 1_000; // chwila wszystkich skrótów (czas nie płynie sam)

function lobby(testowy = true) {
  let stan = nowyStanStolu();
  ["Ania", "Bartek", "Celina", "Darek"].forEach((p, i) => {
    stan = akcjaStolu(stan, "t" + i, { typ: "usiadz", miejsce: i, pseudonim: p }, env(0)).stan;
  });
  if (testowy) stan = akcjaStolu(stan, "t0", { typ: "testowy", wlaczony: true }, env(0)).stan;
  return akcjaStolu(stan, "t0", { typ: "scenariusz", scenariusz: "2" }, env(0)).stan;
}
const partia = (testowy = true) => akcjaStolu(lobby(testowy), "t0", { typ: "start" }, env(0, 7)).stan;
const skrot = (stan, akcja, token = "t0", ziarno = 3) => akcjaStolu(stan, token, akcja, env(T, ziarno));
const dalej = (stan) => skrot(stan, { typ: "test-dalej" });
// Od startu do odkrycia pierwszej karty rundy 1.
const pierwszaKarta = () => dalej(dalej(partia()).stan).stan;

cecha("Tryb testowy: włączanie", () => {
  scenariusz("Zakładając nowy stół, wtedy nie jest testowy", () => {
    oczekuj.equal(widokStolu(nowyStanStolu(), "t0", new Set(), 0).testowy, false);
  });

  scenariusz("Zakładając lobby, gdy gospodarz włącza „Stół testowy”, wtedy wszyscy przy stole widzą, że stół jest testowy", () => {
    const stan = lobby();
    for (const t of ["t0", "t1", "t3"]) oczekuj.equal(widokStolu(stan, t, new Set(), 0).testowy, true);
    const wyl = akcjaStolu(stan, "t0", { typ: "testowy", wlaczony: false }, env(0)).stan;
    oczekuj.equal(widokStolu(wyl, "t1", new Set(), 0).testowy, false);
  });

  scenariusz("Zakładając lobby, gdy gracz inny niż gospodarz włącza tryb testowy, wtedy dostaje błąd „Decyduje gospodarz (miejsce 1)”", () => {
    const w = akcjaStolu(lobby(false), "t1", { typ: "testowy", wlaczony: true }, env(0));
    oczekuj.equal(w.blad, "Decyduje gospodarz (miejsce 1)");
  });

  scenariusz("Zakładając trwającą partię, gdy gospodarz próbuje włączyć albo wyłączyć tryb testowy, wtedy dostaje błąd „Tryb testowy ustawia się w lobby”", () => {
    oczekuj.equal(akcjaStolu(partia(false), "t0", { typ: "testowy", wlaczony: true }, env(T)).blad, "Tryb testowy ustawia się w lobby");
    oczekuj.equal(akcjaStolu(partia(), "t0", { typ: "testowy", wlaczony: false }, env(T)).blad, "Tryb testowy ustawia się w lobby");
  });

  scenariusz("Zakładając zwykły stół, gdy gospodarz używa skrótu testowego, wtedy dostaje błąd „To nie jest stół testowy” i nic się nie zmienia", () => {
    const stan = partia(false);
    for (const a of [{ typ: "test-dalej" }, { typ: "test-runda", runda: 2 }, { typ: "test-koniec" }]) {
      const w = skrot(stan, a);
      oczekuj.equal(w.blad, "To nie jest stół testowy");
      oczekuj.ok(w.stan.partia.przygotowanie);
    }
  });

  scenariusz("Zakładając stół testowy, gdy gracz inny niż gospodarz używa skrótu, wtedy dostaje błąd „Decyduje gospodarz (miejsce 1)”", () => {
    oczekuj.equal(skrot(partia(), { typ: "test-koniec" }, "t2").blad, "Decyduje gospodarz (miejsce 1)");
  });
});

cecha("Tryb testowy: przycisk „Dalej”", () => {
  scenariusz("Zakładając przygotowanie do partii, gdy gospodarz klika „Dalej”, wtedy zaczyna się przerwa przed rundą 1", () => {
    const p = dalej(partia()).stan.partia;
    oczekuj.equal(p.przygotowanie, null);
    oczekuj.equal(p.przerwa.runda, 1);
  });

  scenariusz("Zakładając przerwę przed rundą, gdy gospodarz klika „Dalej”, wtedy od razu odkrywa się pierwsza karta rundy", () => {
    const p = pierwszaKarta().partia;
    oczekuj.equal(p.przerwa, null);
    oczekuj.equal(p.licytacja.rodzaj, "jawna");
    oczekuj.equal(p.indeks, 0);
  });

  scenariusz("Zakładając jawną licytację z ofertą Ani 150, gdy gospodarz klika „Dalej”, wtedy Ania wygrywa kartę za 150 jak po upływie czasu", () => {
    const stan = akcjaStolu(pierwszaKarta(), "t0", { typ: "oferta", kwota: 150 }, env(T)).stan;
    const w = dalej(stan);
    oczekuj.equal(w.stan.partia.wynik.zwyciezca, 0);
    oczekuj.equal(w.stan.partia.wynik.cena, 150);
  });

  scenariusz("Zakładając licytację w ciemno z częścią ofert, gdy gospodarz klika „Dalej”, wtedy oferty są ujawniane i rozliczane jak po upływie 30 s", () => {
    let stan = skrot(partia(), { typ: "test-runda", runda: 2 }).stan;
    stan = dalej(stan).stan; // przerwa → pierwsza para
    oczekuj.equal(stan.partia.licytacja.rodzaj, "ciemno");
    stan = akcjaStolu(stan, "t1", { typ: "oferta", kwota: 200 }, env(T)).stan;
    const w = dalej(stan);
    oczekuj.ok(w.zdarzenia.some((z) => z.typ === "ujawnienie"));
    oczekuj.equal(w.stan.partia.wynik.zwyciezca, 1);
    oczekuj.equal(w.stan.partia.wynik.cena, 200);
  });

  scenariusz("Zakładając ekran wyniku licytacji, gdy gospodarz klika „Dalej”, wtedy od razu odkrywa się następna karta", () => {
    const naWyniku = dalej(pierwszaKarta()).stan; // pusta licytacja → karta wychodzi, ekran wyniku
    oczekuj.ok(naWyniku.partia.wynik);
    const p = dalej(naWyniku).stan.partia;
    oczekuj.equal(p.indeks, 1);
    oczekuj.equal(p.licytacja.rodzaj, "jawna");
  });

  scenariusz("Zakładając koniec partii, gdy gospodarz klika „Dalej”, wtedy dostaje błąd „Partia się skończyła”", () => {
    const koniec = skrot(partia(), { typ: "test-koniec" }).stan;
    oczekuj.equal(dalej(koniec).blad, "Partia się skończyła");
  });
});

const doRundy = (stan, runda) => skrot(stan, { typ: "test-runda", runda });
const kupione = (p) => p.historia.filter((h) => h.zwyciezca !== null);

cecha("Tryb testowy: skoki", () => {
  scenariusz("Zakładając rundę 1, gdy gospodarz wybiera „Do rundy 2”, wtedy pozostałe karty rundy 1 trafiają do losowych graczy za 50 i zaczyna się przerwa przed rundą 2 z dopłatą 500", () => {
    const w = doRundy(partia(), 2);
    oczekuj.equal(w.blad, null);
    const p = w.stan.partia;
    oczekuj.equal(p.przerwa.runda, 2);
    oczekuj.equal(p.przerwa.doplata, 500);
    const r1 = p.historia.filter((h) => h.runda === 1);
    oczekuj.equal(r1.length, 8);
    oczekuj.ok(r1.every((h) => h.zwyciezca !== null && h.cena === 50));
    oczekuj.ok(new Set(r1.map((h) => h.zwyciezca)).size > 1, "karty trafiają do różnych graczy");
  });

  scenariusz("Zakładając skok, wtedy karta trafia tylko do gracza, który ma co najmniej 50; gdy nikt nie ma 50, karta wychodzi z gry", () => {
    const bez = structuredClone(partia());
    bez.partia.gracze.forEach((g, i) => (g.gotowka = i === 2 ? 1000 : 0));
    const p = doRundy(bez, 2).stan.partia;
    oczekuj.ok(kupione(p).every((h) => h.zwyciezca === 2), "kupuje tylko Celina");

    const nikt = structuredClone(partia());
    nikt.partia.gracze.forEach((g) => (g.gotowka = 0));
    const p2 = doRundy(nikt, 2).stan.partia;
    oczekuj.equal(kupione(p2).length, 0);
    oczekuj.equal(p2.wyszly.length, 8);
  });

  scenariusz("Zakładając skok, wtedy działają efekty wygranych kart: premia Inków, strata z Orientu, odświeżenie Blokera Słowian", () => {
    const start = structuredClone(partia());
    start.partia.gracze.forEach((g) => (g.bloker = "uzyty"));
    const w = skrot(start, { typ: "test-koniec" });
    const typy = new Set(w.zdarzenia.map((z) => z.typ));
    const kategorie = new Set(kupione(w.stan.partia).flatMap((h) => h.karty).map((l) => karta(l).kategoria));
    if (kategorie.has("inkowie")) oczekuj.ok(typy.has("premia-inkow"));
    if (kategorie.has("orient")) oczekuj.ok(typy.has("strata-orientu"));
    if (kategorie.has("slowianie")) oczekuj.ok(typy.has("odswiezenie-blokera"));
    oczekuj.ok(kategorie.has("inkowie") || kategorie.has("orient"), "partia zawiera karty z efektami");
  });

  scenariusz("Zakładając skok, wtedy licytacja z już złożonymi ofertami rozstrzyga się normalnie (prowadzący wygrywa za swoją cenę)", () => {
    const stan = akcjaStolu(pierwszaKarta(), "t3", { typ: "oferta", kwota: 300 }, env(T)).stan;
    const p = doRundy(stan, 2).stan.partia;
    oczekuj.deepEqual({ zwyciezca: p.historia[0].zwyciezca, cena: p.historia[0].cena }, { zwyciezca: 3, cena: 300 });
  });

  scenariusz("Zakładając rundę 1, gdy gospodarz wybiera „Do rundy 3”, wtedy pomija rundy 1 i 2, gracze dostają obie dopłaty i zaczyna się przerwa przed rundą 3", () => {
    const w = doRundy(partia(), 3);
    const p = w.stan.partia;
    oczekuj.equal(p.przerwa.runda, 3);
    oczekuj.equal(p.historia.length, 12); // 8 kart + 4 pary
    oczekuj.equal(w.zdarzenia.filter((z) => z.typ === "przerwa" && z.runda > 1).length, 2);
  });

  scenariusz("Zakładając rundę 3, gdy gospodarz wybiera „Do rundy 2” albo „Do rundy 3”, wtedy dostaje błąd „Ta runda już trwa albo minęła”", () => {
    const r3 = doRundy(partia(), 3).stan;
    oczekuj.equal(doRundy(r3, 2).blad, "Ta runda już trwa albo minęła");
    oczekuj.equal(doRundy(r3, 3).blad, "Ta runda już trwa albo minęła");
  });

  scenariusz("Zakładając dowolny etap partii, gdy gospodarz wybiera „Zakończ partię”, wtedy pozostałe karty trafiają do losowych graczy za 50, jest rzut k6, wynik końcowy, punkt w meczu i ankieta", () => {
    for (const stan of [partia(), pierwszaKarta(), doRundy(partia(), 2).stan, doRundy(partia(), 3).stan]) {
      const w = skrot(stan, { typ: "test-koniec" });
      oczekuj.equal(w.blad, null);
      const p = w.stan.partia;
      oczekuj.ok(p.koniecPartii);
      oczekuj.equal(p.historia.length, 16);
      oczekuj.ok(w.zdarzenia.some((z) => z.typ === "rzut-k6"));
      oczekuj.equal(w.stan.mecz.partie.length, 1);
      oczekuj.equal(widokStolu(w.stan, "t1", new Set(), T).partia.ankieta, "do-wypelnienia");
    }
  });

  scenariusz("Zakładając skok, wtedy przydział kart jest losowy, ale powtarzalny dla tego samego ziarna", () => {
    const zwyciezcy = (z) => skrot(partia(), { typ: "test-koniec" }, "t0", z).stan.partia.historia.map((h) => h.zwyciezca);
    oczekuj.deepEqual(zwyciezcy(11), zwyciezcy(11));
    oczekuj.notDeepEqual(zwyciezcy(11), zwyciezcy(12));
  });

  scenariusz("Zakładając skok, wtedy wartości kart i zakryte karty nadal nie trafiają do widoku graczy przed czasem", () => {
    let stan = doRundy(partia(), 3).stan;
    stan = dalej(stan).stan; // pierwsza para rundy 3
    const l = stan.partia.licytacja;
    const zakryta = l.karty[l.zakryta];
    for (const t of ["t0", "t1"]) {
      const widok = widokStolu(stan, t, new Set(), T);
      oczekuj.equal(widok.partia.tabelaWartosci ?? null, null);
      oczekuj.equal(JSON.stringify(widok.partia.licytacja.karty).includes(`"lot":${zakryta}`), false);
    }
  });
});

cecha("Tryb testowy: ankieta", () => {
  scenariusz("Zakładając stół testowy, gdy gracz wysyła ankietę, wtedy zapis ma oznaczenie „testowy”, żeby dało się go odfiltrować", () => {
    const koniec = skrot(partia(), { typ: "test-koniec" }).stan;
    const w = akcjaStolu(koniec, "t1", { typ: "ankieta", odpowiedzi: { ocena: 3 } }, env(T + 1));
    oczekuj.equal(w.zdarzenia.find((z) => z.typ === "ankieta").rekord.testowy, true);
    const zwykly = skrot(akcjaStolu(partia(false), "t0", { typ: "witaj" }, env(T)).stan, { typ: "test-koniec" });
    oczekuj.equal(zwykly.blad, "To nie jest stół testowy");
  });
});
