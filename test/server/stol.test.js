// Scenariusze: serwer przy stole (worker.js: /api/new, /ws/KOD i klasa Table).
// Kontrakt błędów: docs/design/implementacja.md §4.

import { cecha, scenariusz, oczekuj } from "../support/scenariusz.js";
import { serwer } from "../support/cloudflare.js";
import { nowyStanStolu } from "../../src/domain/stol.js";

const bledy = (gracz) => gracz.odebrane.filter((w) => w.typ === "blad");

cecha("Serwer: stół istnieje dopiero po utworzeniu", () => {
  scenariusz("Zakładając kod, dla którego nikt nie utworzył stołu, gdy ktoś łączy się z /ws/KOD, wtedy serwer odpowiada błędem „Nie ma stołu o kodzie KOD” i nie tworzy pustego stołu", async () => {
    const s = serwer();
    const gosc = await s.polacz("QWER", "a");
    oczekuj.deepEqual(gosc.odebrane, [{ typ: "blad", kod: "brakStolu", komunikat: "Nie ma stołu o kodzie QWER" }]);
    oczekuj.ok(gosc.zamkniete, "serwer zamyka połączenie");
    oczekuj.equal(s.obiekt("QWER").pamiec.size, 0, "nic nie zapisano");
    oczekuj.equal(s.obiekt("QWER").polaczenia.length, 0);
    oczekuj.equal((await s.polacz("QWER", "b")).odebrane[0].kod, "brakStolu", "druga próba też nie tworzy stołu");
  });

  scenariusz("Zakładając stół utworzony przez /api/new, gdy ktoś łączy się z jego kodem, wtedy trafia do lobby tego stołu", async () => {
    const s = serwer();
    const kod = await s.nowyStol();
    oczekuj.match(kod, /^[A-Z]{4}$/);
    const ania = await s.polacz(kod, "a");
    await ania.wyslij({ typ: "witaj" });
    oczekuj.equal(ania.zamkniete, null);
    oczekuj.equal(ania.odebrane.length, 1);
    oczekuj.equal(ania.odebrane[0].typ, "stan");
    oczekuj.equal(ania.odebrane[0].faza, "lobby");
    oczekuj.deepEqual(ania.odebrane[0].miejsca, [null, null, null, null]);
  });

  scenariusz("Zakładając istniejący stół, gdy los da ten sam kod drugi raz, wtedy stół zostaje nietknięty, a nowy dostaje inny kod", async () => {
    const s = serwer();
    const kod = await s.nowyStol();
    const ania = await s.polacz(kod, "a");
    await ania.wyslij({ typ: "usiadz", miejsce: 0, pseudonim: "Ania" });
    oczekuj.equal(await s.obiekt(kod).stol.utworz(kod), false);
    oczekuj.equal(s.obiekt(kod).pamiec.get("stol").lobby.miejsca[0].pseudonim, "Ania");

    // Pierwsze losowanie powtarza zajęty kod, następne są prawdziwe.
    const prawdziwe = crypto.getRandomValues;
    const LITERY = "ABCDEFGHJKLMNPQRSTUVWXYZ";
    let raz = true;
    crypto.getRandomValues = function (tablica) {
      if (!raz) return prawdziwe.call(crypto, tablica);
      raz = false;
      [...kod].forEach((litera, i) => { tablica[i] = LITERY.indexOf(litera); });
      return tablica;
    };
    try {
      oczekuj.notEqual(await s.nowyStol(), kod);
      oczekuj.equal(raz, false);
    } finally {
      delete crypto.getRandomValues;
    }
  });

  scenariusz("Zakładając stół zapisany przed tą zmianą (bez zapisanego kodu), wtedy dalej można do niego wejść, a komunikaty podają jego kod", async () => {
    const s = serwer();
    s.obiekt("STAR").pamiec.set("stol", nowyStanStolu());
    const ania = await s.polacz("STAR", "a");
    const bartek = await s.polacz("STAR", "b");
    await ania.wyslij({ typ: "usiadz", miejsce: 0, pseudonim: "Ania" });
    await bartek.wyslij({ typ: "usiadz", miejsce: 1, pseudonim: "ania" });
    oczekuj.equal(bledy(bartek)[0].komunikat, "Pseudonim „ania” jest już zajęty przy stole STAR");
  });
});

cecha("Serwer: stół po hibernacji", () => {
  scenariusz("Zakładając uśpiony stół (nowy albo sprzed zmiany), gdy przychodzi wiadomość, wtedy gracze są na miejscach, a komunikat podaje kod stołu", async () => {
    const s = serwer();
    s.obiekt("STAR").pamiec.set("stol", nowyStanStolu());
    for (const kod of [await s.nowyStol(), "STAR"]) {
      const ania = await s.polacz(kod, "a");
      const bartek = await s.polacz(kod, "b");
      await ania.wyslij({ typ: "usiadz", miejsce: 0, pseudonim: "Ania" });
      s.obiekt(kod).uspij();
      await bartek.wyslij({ typ: "usiadz", miejsce: 1, pseudonim: "ania" });
      oczekuj.equal(bledy(bartek)[0].komunikat, `Pseudonim „ania” jest już zajęty przy stole ${kod}`);
      oczekuj.equal(bartek.odebrane.at(-1).miejsca[0].pseudonim, "Ania");
    }
  });
});

cecha("Serwer: odpowiedź błędu z kodem", () => {
  scenariusz("Zakładając błąd akcji, wtedy tylko nadawca dostaje {typ, kod, komunikat}", async () => {
    const s = serwer();
    const kod = await s.nowyStol();
    const ania = await s.polacz(kod, "a");
    const bartek = await s.polacz(kod, "b");
    await ania.wyslij({ typ: "usiadz", miejsce: 0, pseudonim: "Ania" });
    await bartek.wyslij({ typ: "usiadz", miejsce: 1, pseudonim: "ania" });
    oczekuj.deepEqual(bledy(bartek), [
      { typ: "blad", kod: "pseudonimZajety", komunikat: `Pseudonim „ania” jest już zajęty przy stole ${kod}` },
    ]);
    oczekuj.deepEqual(bledy(ania), []);
  });

  scenariusz("Zakładając wiadomość, której nie da się odczytać, albo brak tokenu, wtedy błąd też ma kod", async () => {
    const s = serwer();
    const gracz = await s.polacz(await s.nowyStol(), undefined);
    await gracz.surowe("{nie json");
    await gracz.wyslij({ typ: "witaj" });
    oczekuj.deepEqual(bledy(gracz), [
      { typ: "blad", kod: "zlaWiadomosc", komunikat: "Niepoprawna wiadomość" },
      { typ: "blad", kod: "brakTokenu", komunikat: "Brak tokenu gracza" },
    ]);
  });

  scenariusz("Status ankiet innych graczy dostaje tylko gospodarz", async () => {
    const s = serwer();
    const kod = await s.nowyStol();
    const ania = await s.polacz(kod, "a");
    const bartek = await s.polacz(kod, "b");
    await ania.wyslij({ typ: "usiadz", miejsce: 0, pseudonim: "Ania" });
    await bartek.wyslij({ typ: "usiadz", miejsce: 1, pseudonim: "Bartek" });
    for (const miejsce of [2, 3]) await ania.wyslij({ typ: "dodaj-bota", miejsce });
    for (const akcja of [{ typ: "testowy", wlaczony: true }, { typ: "start" }, { typ: "test-koniec" }]) await ania.wyslij(akcja);
    oczekuj.deepEqual(ania.odebrane.at(-1).partia.wypelniajaAnkiete, [1]);
    oczekuj.equal(bartek.odebrane.at(-1).partia.wypelniajaAnkiete, null);
    await bartek.wyslij({ typ: "ankieta-pomin" });
    oczekuj.deepEqual(ania.odebrane.at(-1).partia.wypelniajaAnkiete, []);
  });
});
