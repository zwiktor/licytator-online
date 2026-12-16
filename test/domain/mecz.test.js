// Scenariusze: mecz. Decyzje Wiktora 2026-12-16: mecz do 2 wygranych partii (maks. 5);
// remis w partii daje punkt każdemu z remisujących; kolejny scenariusz losowy spośród
// niezagranych (gdy wszystkie 3 zagrane – spośród wszystkich); kilka osób z drugim punktem
// w tej samej partii = wspólne zwycięstwo; boty grają cały mecz.

import { cecha, scenariusz, oczekuj } from "../support/scenariusz.js";
import { nowyStanStolu, akcjaStolu, uplywStolu, terminStolu, widokStolu } from "../../src/domain/stol.js";

const env = (teraz, ziarno = 1) => ({ teraz, ziarno, ziarnoBotow: [5, 6, 7, 8] });

// Ania (gospodarz) i boty na miejscach 2–4, start w chwili 0.
function stolZBotami(ziarno = 1, scenariuszLobby = "2") {
  let stan = nowyStanStolu();
  stan = akcjaStolu(stan, "a", { typ: "usiadz", miejsce: 0, pseudonim: "Ania" }, env(0)).stan;
  for (const m of [1, 2, 3]) stan = akcjaStolu(stan, "a", { typ: "dodaj-bota", miejsce: m }, env(0)).stan;
  stan = akcjaStolu(stan, "a", { typ: "scenariusz", scenariusz: scenariuszLobby }, env(0)).stan;
  return { stan: akcjaStolu(stan, "a", { typ: "start" }, env(0, ziarno)).stan, teraz: 0 };
}

// Puszcza czas aż do końca bieżącej partii.
function dograj({ stan, teraz }) {
  const zdarzenia = [];
  while (!stan.partia.koniecPartii) {
    teraz = terminStolu(stan);
    const w = uplywStolu(stan, teraz);
    stan = w.stan;
    zdarzenia.push(...w.zdarzenia);
  }
  return { stan, teraz, zdarzenia };
}

function kolejna(stol, token = "a", ziarno = 3) {
  const w = akcjaStolu(stol.stan, token, { typ: "kolejna-partia" }, env(stol.teraz + 1_000, ziarno));
  return { ...w, teraz: stol.teraz + 1_000 };
}

// Stan tuż przed rozliczeniem partii w meczu, z podanymi zwycięzcami partii.
function przedRozliczeniem(po, { wygrane, zwyciezcy }) {
  const stan = structuredClone(po.stan);
  stan.mecz.wygrane = wygrane;
  stan.mecz.partie = stan.mecz.partie.slice(0, -1);
  stan.mecz.rozliczona = false;
  stan.partia.wynikKoncowy.zwyciezcy = zwyciezcy;
  return uplywStolu(stan, po.teraz + 1).stan;
}

cecha("Mecz: punkty za partie", () => {
  scenariusz("Po końcu partii zwycięzca dostaje punkt meczu", () => {
    const { stan } = dograj(stolZBotami(1));
    const zwyciezcy = stan.partia.wynikKoncowy.zwyciezcy;
    const wygrane = [0, 1, 2, 3].map((i) => (zwyciezcy.includes(i) ? 1 : 0));
    oczekuj.deepEqual(stan.mecz.wygrane, wygrane);
    oczekuj.equal(stan.mecz.partie.length, 1);
    oczekuj.equal(stan.mecz.partie[0].scenariusz, "2");
  });

  scenariusz("Remis w partii daje punkt każdemu z remisujących", () => {
    const po = dograj(stolZBotami(1));
    const stan = przedRozliczeniem(po, { wygrane: [0, 0, 0, 0], zwyciezcy: [1, 3] });
    oczekuj.deepEqual(stan.mecz.wygrane, [0, 1, 0, 1]);
    oczekuj.deepEqual(stan.mecz.partie.at(-1).zwyciezcy, [1, 3]);
  });

  scenariusz("Widok pokazuje wygrane wszystkich i historię partii meczu", () => {
    const { stan, teraz } = dograj(stolZBotami(1));
    const w = widokStolu(stan, "a", new Set(["a"]), teraz);
    oczekuj.deepEqual(w.mecz.wygrane, stan.mecz.wygrane);
    oczekuj.equal(w.mecz.partie.length, 1);
    oczekuj.deepEqual(w.mecz.partie[0].zwyciezcy, stan.partia.wynikKoncowy.zwyciezcy);
    oczekuj.equal(w.mecz.koniec, false);
  });
});

cecha("Mecz: kolejna partia", () => {
  scenariusz("Kolejną partię startuje tylko gospodarz i tylko po końcu partii", () => {
    const trwa = stolZBotami(1);
    oczekuj.ok(kolejna(trwa).blad, "partia jeszcze trwa");
    const po = dograj(trwa);
    let stan = akcjaStolu(po.stan, "b", { typ: "usiadz", miejsce: 1, pseudonim: "Bartek" }, env(po.teraz)).stan;
    oczekuj.ok(akcjaStolu(stan, "b", { typ: "kolejna-partia" }, env(po.teraz + 1)).blad);
    oczekuj.equal(kolejna(po).blad, null);
  });

  scenariusz("Scenariusz kolejnej partii jest losowy spośród niezagranych", () => {
    const wybrane = new Set();
    for (let z = 1; z <= 20; z++) {
      const po = dograj(stolZBotami(1, "2"));
      const w = kolejna(po, "a", z);
      oczekuj.notEqual(w.stan.partia.scenariusz, "2");
      wybrane.add(w.stan.partia.scenariusz);
    }
    oczekuj.deepEqual([...wybrane].sort(), ["1", "3"]);
  });

  scenariusz("Gdy wszystkie trzy scenariusze były grane, losuje się spośród wszystkich", () => {
    const po = dograj(stolZBotami(1, "2"));
    po.stan.mecz.zagrane = ["1", "2", "3"];
    po.stan.mecz.wygrane = [0, 0, 0, 0];
    const w = kolejna(po, "a", 4);
    oczekuj.ok(["1", "2", "3"].includes(w.stan.partia.scenariusz));
  });

  scenariusz("W kolejnej partii gracze i boty siedzą na tych samych miejscach i zaczynają od nowa", () => {
    const po = dograj(stolZBotami(1));
    const w = kolejna(po);
    oczekuj.deepEqual(w.stan.lobby.miejsca.map((m) => m?.pseudonim), ["Ania", "Bot 2", "Bot 3", "Bot 4"]);
    for (const g of w.stan.partia.gracze) {
      oczekuj.equal(g.gotowka, 1000);
      oczekuj.equal(g.bloker, "gotowy");
      oczekuj.deepEqual(g.kolekcja, []);
    }
    oczekuj.equal(w.stan.partia.koniecPartii ?? false, false);
    oczekuj.ok(w.stan.partia.przygotowanie, "znów minuta przygotowania");
    oczekuj.equal(w.stan.mecz.partie.length, 1, "historia meczu zostaje");
  });
});

cecha("Mecz: koniec meczu", () => {
  // Dogrywa partie, aż mecz się skończy (boty grają cały mecz).
  function caloscMeczu(ziarno) {
    let stol = dograj(stolZBotami(ziarno));
    let n = 1;
    while (!stol.stan.mecz.koniec) {
      const w = kolejna(stol, "a", ziarno * 10 + n);
      oczekuj.equal(w.blad, null);
      stol = dograj({ stan: w.stan, teraz: w.teraz });
      n++;
    }
    return { stol, partii: n };
  }

  scenariusz("Mecz kończy się, gdy ktoś zdobędzie 2 wygrane, najpóźniej po 5 partiach", () => {
    for (let z = 1; z <= 8; z++) {
      const { stol, partii } = caloscMeczu(z);
      oczekuj.ok(partii <= 5, `${partii} partii`);
      const m = stol.stan.mecz;
      oczekuj.ok(m.zwyciezcy.length >= 1);
      for (const g of m.zwyciezcy) oczekuj.ok(m.wygrane[g] >= 2);
      oczekuj.ok(m.wygrane.every((w, i) => m.zwyciezcy.includes(i) || w < 2));
    }
  });

  scenariusz("Kilka osób z drugim punktem w tej samej partii wygrywa mecz wspólnie", () => {
    const po = dograj(stolZBotami(1));
    // A i C mają po 1 wygranej i remisują w tej partii.
    const stan = przedRozliczeniem(po, { wygrane: [1, 0, 1, 0], zwyciezcy: [0, 2] });
    oczekuj.equal(stan.mecz.koniec, true);
    oczekuj.deepEqual(stan.mecz.zwyciezcy, [0, 2]);
  });

  scenariusz("Po końcu meczu nie ma kolejnej partii, a nowy mecz wraca do lobby z tymi samymi graczami", () => {
    const { stol } = caloscMeczu(2);
    oczekuj.ok(kolejna(stol).blad);
    const w = akcjaStolu(stol.stan, "a", { typ: "nowy-mecz" }, env(stol.teraz + 1));
    oczekuj.equal(w.blad, null);
    oczekuj.equal(w.stan.lobby.faza, "lobby");
    oczekuj.equal(w.stan.partia, null);
    oczekuj.equal(w.stan.mecz, null);
    oczekuj.deepEqual(w.stan.lobby.miejsca.map((m) => m?.pseudonim), ["Ania", "Bot 2", "Bot 3", "Bot 4"]);
  });

  scenariusz("Nowy mecz w trakcie meczu jest niedozwolony", () => {
    const po = dograj(stolZBotami(1));
    if (po.stan.mecz.koniec) return;
    oczekuj.ok(akcjaStolu(po.stan, "a", { typ: "nowy-mecz" }, env(po.teraz + 1)).blad);
  });
});
