import { cecha, scenariusz, oczekuj } from "../support/scenariusz.js";
import { nowyStanStolu, akcjaStolu, widokStolu, terminStolu, uplywStolu, wczytajStanStolu, WERSJA_STANU } from "../../src/domain/stol.js";
import { CZAS_PRZYGOTOWANIA_MS, CZAS_PRZERWY_MS } from "../../src/domain/dane/zasady.js";

// Pierwsza karta odkrywa się po minucie przygotowania i komunikacie przed rundą 1.
const P = CZAS_PRZYGOTOWANIA_MS + CZAS_PRZERWY_MS;

// Start w chwili 0, minuta przygotowania i komunikat: w chwili P odkrywa się pierwsza karta.
const poStarcie = (stan) => {
  const s = akcjaStolu(stan, "a", { typ: "start" }, { teraz: 0, ziarno: 1 }).stan;
  return uplywStolu(uplywStolu(s, CZAS_PRZYGOTOWANIA_MS).stan, P).stan;
};

function stolZGraczami() {
  let stan = nowyStanStolu();
  const env = { teraz: 0, ziarno: 5 };
  ["a", "b", "c", "d"].forEach((t, i) => {
    stan = akcjaStolu(stan, t, { typ: "usiadz", miejsce: i, pseudonim: t.toUpperCase() }, env).stan;
  });
  return stan;
}

cecha("Stół: lobby i partia razem", () => {
  scenariusz("Licytować można dopiero po starcie partii", () => {
    const stan = stolZGraczami();
    const wynik = akcjaStolu(stan, "a", { typ: "oferta", kwota: 50 }, { teraz: 0 });
    oczekuj.equal(wynik.blad, "Partia jeszcze się nie zaczęła");
  });

  scenariusz("Start rozdaje partię w scenariuszu wybranym w lobby", () => {
    let stan = stolZGraczami();
    stan = akcjaStolu(stan, "a", { typ: "scenariusz", scenariusz: "3" }, { teraz: 0 }).stan;
    const wynik = akcjaStolu(stan, "a", { typ: "start" }, { teraz: 1_000, ziarno: 7 });
    oczekuj.equal(wynik.blad, null);
    oczekuj.equal(wynik.stan.partia.scenariusz, "3");
    oczekuj.equal(terminStolu(wynik.stan), 1_000 + CZAS_PRZYGOTOWANIA_MS, "koniec przygotowania");
  });

  scenariusz("Oferta trafia do gracza z miejsca, przy którym siedzi token", () => {
    const stan = poStarcie(stolZGraczami());
    const wynik = akcjaStolu(stan, "c", { typ: "oferta", kwota: 100 }, { teraz: P + 500 });
    oczekuj.deepEqual(wynik.stan.partia.licytacja.oferty, [{ gracz: 2, kwota: 100 }]);
  });

  scenariusz("Osoba spoza stołu nie licytuje", () => {
    const stan = poStarcie(stolZGraczami());
    const wynik = akcjaStolu(stan, "obcy", { typ: "oferta", kwota: 100 }, { teraz: P + 500 });
    oczekuj.equal(wynik.blad, "Nie siedzisz przy stole");
  });

  scenariusz("Spóźniona oferta nie ratuje licytacji, której czas już minął", () => {
    let stan = poStarcie(stolZGraczami());
    stan = akcjaStolu(stan, "b", { typ: "oferta", kwota: 100 }, { teraz: P + 1_000 }).stan;
    // Alarm serwera się spóźnił: oferta C dociera po końcu licytacji (P + 11 000).
    const wynik = akcjaStolu(stan, "c", { typ: "oferta", kwota: 150 }, { teraz: P + 11_500 });
    oczekuj.ok(wynik.blad);
    oczekuj.equal(wynik.stan.partia.gracze[1].gotowka, 900, "karta przypadła B przed ofertą C");
  });

  scenariusz("Widok stołu zawiera partię z perspektywy gracza", () => {
    const stan = poStarcie(stolZGraczami());
    const widok = widokStolu(stan, "b", new Set(["b"]), P + 2_000);
    oczekuj.equal(widok.ty, 1);
    oczekuj.equal(widok.partia.ty, 1);
    oczekuj.equal(widok.partia.licytacja.pozostaloMs, 8_000);
    oczekuj.ok(!JSON.stringify(widok).includes('"token"'));
  });
});

cecha("Stół: zapisany stan ze starszej wersji", () => {
  scenariusz("Stół ze starszej wersji wraca do lobby z tymi samymi graczami", () => {
    const stary = { lobby: { faza: "partia", scenariusz: "2", miejsca: [{ pseudonim: "Ania", token: "a" }, null, null, null] }, partia: { runda: 1 } };
    const stan = wczytajStanStolu(stary);
    oczekuj.equal(stan.wersja, WERSJA_STANU);
    oczekuj.equal(stan.partia, null);
    oczekuj.equal(stan.lobby.faza, "lobby");
    oczekuj.equal(stan.lobby.miejsca[0].pseudonim, "Ania");
  });

  scenariusz("Stół z bieżącej wersji wczytuje się bez zmian", () => {
    const stan = akcjaStolu(stolZGraczami(), "a", { typ: "start" }, { teraz: 0, ziarno: 1 }).stan;
    oczekuj.equal(wczytajStanStolu(stan), stan);
  });

  scenariusz("Brak zapisanego stanu daje nowy stół", () => {
    oczekuj.deepEqual(wczytajStanStolu(undefined), nowyStanStolu());
  });

  scenariusz("Boty losują z osobnego ziarna, gdy serwer je poda", () => {
    const a = akcjaStolu(stolZGraczami(), "a", { typ: "start" }, { teraz: 0, ziarno: 1, ziarnoBotow: [9, 9, 9, 9] }).stan;
    oczekuj.deepEqual(a.ziarnoBotow, [9, 9, 9, 9]);
  });
});

cecha("Stół: wersja 3 (runda 3)", () => {
  scenariusz("Stół zapisany przez wersję 2 (np. zatrzymany na starcie rundy 3) wraca do lobby", () => {
    const stary = { wersja: 2, lobby: { faza: "partia", scenariusz: "1", miejsca: [{ pseudonim: "Ania", token: "a" }, null, null, null] }, partia: { runda: 3, licytacja: null, wynik: null } };
    const stan = wczytajStanStolu(stary);
    oczekuj.equal(stan.wersja, WERSJA_STANU);
    oczekuj.equal(stan.partia, null);
    oczekuj.equal(stan.lobby.faza, "lobby");
  });
});

cecha("Stół: partia z poprzedniej wersji stanu", () => {
  scenariusz("Partia zapisana przez poprzednią wersję wraca do lobby, a gracze i boty zostają na miejscach", () => {
    const trwa = poStarcie(stolZGraczami());
    const stan = wczytajStanStolu({ ...trwa, wersja: WERSJA_STANU - 1 });
    oczekuj.equal(stan.partia, null);
    oczekuj.equal(stan.lobby.faza, "lobby");
    oczekuj.deepEqual(stan.lobby.miejsca, trwa.lobby.miejsca);
    oczekuj.equal(terminStolu(stan), null);
  });
});
