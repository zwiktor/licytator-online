// Scenariusze: ankieta po partii. Decyzje Wiktora 2026-12-17: ankieta po każdej partii,
// tylko dla ludzi, odpowiedzi w bazie D1 (tabela `ankiety`), zapis przebiegu partii – później.
//
// Pytania (wszystkie nieobowiązkowe):
//  0 doswiadczenie   – Ile partii Licytatora zagrałeś przed tą? 0 | 1-2 | 3-5 | wiecej
//                      (klient pokazuje je tylko w pierwszej ankiecie na danym urządzeniu)
//  1 ocena           – Jak oceniasz tę partię? 1–5 (Bardzo słabo … Bardzo dobrze)
//  2 ponownie        – Czy chciałbyś zagrać ponownie? 1–5 (Na pewno nie … Na pewno tak)
//  3 tempo           – Tempo licytacji było… 1–5 (Zdecydowanie za wolne … Zdecydowanie za szybkie)
//  4 zrozumienie     – Na ile rozumiałeś, co dzieje się w grze? 1–5 (Prawie nic … Wszystko)
//  5 niejasne        – Co było niejasne? wiele z: licytacja, runda2, runda3, bloker, wiedza,
//                      efekty, punktacja; albo samo "nic"
//  6 wplyw           – Twój wynik zależał bardziej od… 1–5 (Głównie szczęścia … Głównie moich decyzji)
//  7 najlepsze       – Co było najlepsze? tekst do 500 znaków
//  8 zmiana          – Co byś zmienił? tekst do 500 znaków
//  9 dodatek         – Co byś dodał do tej gry? tekst do 500 znaków

import { cecha, scenariusz, oczekuj } from "../support/scenariusz.js";
import { nowyStanStolu, akcjaStolu, uplywStolu, terminStolu, widokStolu, WERSJA_STANU } from "../../src/domain/stol.js";

const env = (teraz, ziarno = 1) => ({ teraz, ziarno, ziarnoBotow: [5, 6, 7, 8] });
const URZADZENIE = "abc12345-dev";

// Ania (gospodarz, miejsce 0), Bartek (miejsce 1), boty na miejscach 2–3.
function stol() {
  let stan = nowyStanStolu();
  stan = akcjaStolu(stan, "a", { typ: "usiadz", miejsce: 0, pseudonim: "Ania" }, env(0)).stan;
  stan = akcjaStolu(stan, "b", { typ: "usiadz", miejsce: 1, pseudonim: "Bartek" }, env(0)).stan;
  for (const m of [2, 3]) stan = akcjaStolu(stan, "a", { typ: "dodaj-bota", miejsce: m }, env(0)).stan;
  stan = akcjaStolu(stan, "a", { typ: "scenariusz", scenariusz: "2" }, env(0)).stan;
  return { stan: akcjaStolu(stan, "a", { typ: "start" }, env(0)).stan, teraz: 0 };
}

function dograj({ stan, teraz }) {
  while (!stan.partia.koniecPartii) {
    teraz = terminStolu(stan);
    stan = uplywStolu(stan, teraz).stan;
  }
  return { stan, teraz: teraz + 1_000 };
}

const poPartii = () => dograj(stol());
const wyslij = (st, token, odpowiedzi, extra = {}) =>
  akcjaStolu(st.stan, token, { typ: "ankieta", odpowiedzi, urzadzenie: URZADZENIE, ...extra }, env(st.teraz));
const rekord = (w) => w.zdarzenia.find((z) => z.typ === "ankieta")?.rekord;

cecha("Ankieta po partii: kiedy i kto", () => {
  scenariusz("Zakładając trwającą partię, gdy gracz wysyła ankietę, wtedy dostaje błąd „Ankieta będzie po partii”", () => {
    const w = wyslij(stol(), "a", { ocena: 4 });
    oczekuj.equal(w.blad, "Ankieta będzie po partii");
  });

  scenariusz("Zakładając koniec partii, gdy gracz przy stole wysyła ankietę, wtedy powstaje zdarzenie „ankieta” do zapisu w bazie", () => {
    const w = wyslij(poPartii(), "a", { ocena: 4, tempo: 3 });
    oczekuj.equal(w.blad, null);
    const z = w.zdarzenia.find((x) => x.typ === "ankieta");
    oczekuj.equal(z.prywatne, true);
    oczekuj.equal(z.rekord.odpowiedzi.ocena, 4);
    oczekuj.equal(z.rekord.odpowiedzi.tempo, 3);
    oczekuj.equal(z.rekord.pominieta, false);
  });

  scenariusz("Zakładając koniec partii, gdy ten sam gracz wysyła ankietę drugi raz, wtedy dostaje błąd „Ankieta już wysłana” i nic się nie zapisuje", () => {
    const st = poPartii();
    const raz = wyslij(st, "a", { ocena: 4 });
    const dwa = wyslij({ ...st, stan: raz.stan }, "a", { ocena: 5 });
    oczekuj.equal(dwa.blad, "Ankieta już wysłana");
    oczekuj.equal(rekord(dwa), undefined);
  });

  scenariusz("Zakładając koniec partii, gdy osoba spoza stołu wysyła ankietę, wtedy dostaje błąd „Nie siedzisz przy stole”", () => {
    const w = wyslij(poPartii(), "obcy", { ocena: 4 });
    oczekuj.equal(w.blad, "Nie siedzisz przy stole");
  });

  scenariusz("Zakładając koniec partii z botami, wtedy boty nigdy nie wysyłają ankiety", () => {
    const st = poPartii();
    oczekuj.equal(wyslij(st, "bot:2", { ocena: 1 }).blad, "Niepoprawny token");
    const dalej = uplywStolu(st.stan, st.teraz + 600_000);
    oczekuj.equal(dalej.zdarzenia.some((z) => z.typ === "ankieta"), false);
    oczekuj.deepEqual(dalej.stan.partia.ankiety ?? {}, {});
  });

  scenariusz("Zakładając koniec partii, gdy gracz pomija ankietę, wtedy znika ona z jego ekranu i zapisuje się samo pominięcie", () => {
    const st = poPartii();
    const w = akcjaStolu(st.stan, "a", { typ: "ankieta-pomin", urzadzenie: URZADZENIE }, env(st.teraz));
    oczekuj.equal(w.blad, null);
    oczekuj.equal(rekord(w).pominieta, true);
    oczekuj.equal(rekord(w).odpowiedzi, null);
    oczekuj.equal(widokStolu(w.stan, "a", new Set(), st.teraz).partia.ankieta, "pominieta");
    oczekuj.equal(wyslij({ ...st, stan: w.stan }, "a", { ocena: 3 }).blad, "Ankieta już wysłana");
  });

  scenariusz("Zakładając wysłaną ankietę w partii 1, gdy gospodarz zaczyna partię 2, wtedy po partii 2 gracz znów może wysłać ankietę", () => {
    const st = poPartii();
    const po1 = wyslij(st, "b", { ocena: 4 }).stan;
    const nowa = akcjaStolu(po1, "a", { typ: "kolejna-partia" }, env(st.teraz, 3));
    oczekuj.equal(nowa.blad, null);
    const st2 = dograj({ stan: nowa.stan, teraz: st.teraz });
    const w = wyslij(st2, "b", { ocena: 2 });
    oczekuj.equal(w.blad, null);
    oczekuj.equal(rekord(w).numerPartii, 2);
  });

  scenariusz("Zakładając koniec partii, gdy gospodarz zaczyna kolejną partię, a ktoś nie wypełnił ankiety, wtedy gra rusza bez czekania", () => {
    const st = poPartii();
    const w = akcjaStolu(st.stan, "a", { typ: "kolejna-partia" }, env(st.teraz, 3));
    oczekuj.equal(w.blad, null);
    oczekuj.ok(!w.stan.partia.koniecPartii);
  });
});

cecha("Ankieta po partii: odpowiedzi", () => {
  scenariusz("Zakładając pustą ankietę (wszystko pominięte), gdy gracz ją wysyła, wtedy zapis zawiera same braki odpowiedzi i kontekst partii", () => {
    const r = rekord(wyslij(poPartii(), "a", {}));
    oczekuj.deepEqual(r.odpowiedzi, {
      doswiadczenie: null, ocena: null, ponownie: null, tempo: null, zrozumienie: null, wplyw: null,
      niejasne: null, najlepsze: null, zmiana: null, dodatek: null,
    });
    oczekuj.equal(r.scenariusz, "2");
  });

  scenariusz("Gdy odpowiedź na skali jest spoza 1–5 albo nie jest liczbą całkowitą, wtedy gracz dostaje błąd i nic się nie zapisuje", () => {
    const st = poPartii();
    for (const zla of [0, 6, 2.5, "3"]) {
      const w = wyslij(st, "a", { ponownie: zla });
      oczekuj.equal(w.blad, "Odpowiedź na skali musi być od 1 do 5");
      oczekuj.equal(rekord(w), undefined);
    }
  });

  scenariusz("Gdy doświadczenie jest spoza listy 0 | 1-2 | 3-5 | wiecej, wtedy gracz dostaje błąd", () => {
    const st = poPartii();
    oczekuj.equal(wyslij(st, "a", { doswiadczenie: "100" }).blad, "Niepoprawna odpowiedź: doświadczenie");
    oczekuj.equal(rekord(wyslij(st, "a", { doswiadczenie: "1-2" })).odpowiedzi.doswiadczenie, "1-2");
  });

  scenariusz("Gdy „niejasne” zawiera nieznaną opcję albo „nic” razem z inną opcją, wtedy gracz dostaje błąd", () => {
    const st = poPartii();
    oczekuj.equal(wyslij(st, "a", { niejasne: ["kosmos"] }).blad, "Niepoprawna odpowiedź: niejasne");
    oczekuj.equal(wyslij(st, "a", { niejasne: ["nic", "bloker"] }).blad, "„Nic” nie łączy się z innymi odpowiedziami");
    oczekuj.deepEqual(rekord(wyslij(st, "a", { niejasne: ["nic"] })).odpowiedzi.niejasne, ["nic"]);
  });

  scenariusz("Gdy „niejasne” zawiera powtórzenia, wtedy zapisuje się każda opcja raz", () => {
    const r = rekord(wyslij(poPartii(), "a", { niejasne: ["bloker", "runda2", "bloker"] }));
    oczekuj.deepEqual(r.odpowiedzi.niejasne, ["bloker", "runda2"]);
  });

  scenariusz("Gdy tekst ma ponad 500 znaków, wtedy zapisuje się pierwsze 500, bez znaków sterujących i spacji na brzegach", () => {
    const r = rekord(wyslij(poPartii(), "a", { najlepsze: "  Blef\u0000!  ", dodatek: "x".repeat(700), zmiana: "   " }));
    oczekuj.equal(r.odpowiedzi.najlepsze, "Blef !");
    oczekuj.equal(r.odpowiedzi.dodatek.length, 500);
    oczekuj.equal(r.odpowiedzi.zmiana, null);
  });

  scenariusz("Gdy ankieta zawiera nieznane pola, wtedy są pomijane", () => {
    const r = rekord(wyslij(poPartii(), "a", { ocena: 5, hack: "x" }));
    oczekuj.equal("hack" in r.odpowiedzi, false);
  });
});

cecha("Ankieta po partii: kontekst i prywatność", () => {
  scenariusz("Zapis zawiera kontekst partii: scenariusz, numer partii w meczu, czy gracz wygrał, jego wynik i miejsce w rankingu, liczbę ludzi i botów przy stole, długość partii, wersję zasad", () => {
    const st = poPartii();
    const r = rekord(wyslij(st, "b", { ocena: 3 }));
    const w = st.stan.partia.wynikKoncowy;
    oczekuj.equal(r.scenariusz, "2");
    oczekuj.equal(r.numerPartii, 1);
    oczekuj.equal(r.wygral, w.zwyciezcy.includes(1));
    oczekuj.equal(r.wynik, w.gracze[1].suma);
    oczekuj.equal(r.miejsceWRankingu, 1 + w.gracze.filter((g) => g.suma > w.gracze[1].suma).length);
    oczekuj.equal(r.ludzie, 2);
    oczekuj.equal(r.boty, 2);
    oczekuj.ok(r.dlugoscPartiiMs > 0);
    oczekuj.equal(r.wersjaZasad, WERSJA_STANU);
  });

  scenariusz("Zapis zawiera anonimowy identyfikator urządzenia z klienta, a nie pseudonim ani token gracza", () => {
    const st = poPartii();
    const r = rekord(wyslij(st, "a", { ocena: 3 }));
    oczekuj.equal(r.urzadzenie, URZADZENIE);
    const tekst = JSON.stringify(r);
    oczekuj.equal(tekst.includes("Ania"), false);
    oczekuj.equal(tekst.includes('"a"'), false);
    oczekuj.equal(rekord(wyslij(st, "a", {}, { urzadzenie: "<script>" })).urzadzenie, null);
  });

  scenariusz("Zdarzenie „ankieta” jest prywatne (tylko do bazy), a widok pozostałych graczy nie zawiera odpowiedzi", () => {
    const st = poPartii();
    const w = wyslij(st, "a", { najlepsze: "tajne zdanie" });
    oczekuj.equal(w.zdarzenia.find((z) => z.typ === "ankieta").prywatne, true);
    const widokB = JSON.stringify(widokStolu(w.stan, "b", new Set(), st.teraz));
    oczekuj.equal(widokB.includes("tajne zdanie"), false);
  });

  scenariusz("Widok gracza po partii mówi, czy jego ankieta jest do wypełnienia, wysłana czy pominięta – także po odświeżeniu strony", () => {
    const st = poPartii();
    oczekuj.equal(widokStolu(stol().stan, "a", new Set(), 0).partia.ankieta, null);
    oczekuj.equal(widokStolu(st.stan, "a", new Set(), st.teraz).partia.ankieta, "do-wypelnienia");
    const po = wyslij(st, "a", {}).stan;
    const odtworzony = JSON.parse(JSON.stringify(po)); // jak po zapisie w pamięci stołu
    oczekuj.equal(widokStolu(odtworzony, "a", new Set(), st.teraz).partia.ankieta, "wyslana");
    oczekuj.equal(widokStolu(odtworzony, "b", new Set(), st.teraz).partia.ankieta, "do-wypelnienia");
    oczekuj.equal(widokStolu(odtworzony, "obcy", new Set(), st.teraz).partia.ankieta, null);
  });
});
