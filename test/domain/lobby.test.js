import { cecha, scenariusz, oczekuj } from "../support/scenariusz.js";
import { nowyStol, akcjaLobby, widokLobby } from "../../src/domain/lobby.js";

// Mały pomocnik: kolejne akcje na jednym stole.
function stol() {
  let stan = nowyStol();
  let ostatni = null;
  return {
    gdy(token, akcja) {
      ostatni = akcjaLobby(stan, token, akcja);
      stan = ostatni.stan;
      return this;
    },
    get stan() { return stan; },
    get blad() { return ostatni?.blad ?? null; },
  };
}

function pelnyStol() {
  return stol()
    .gdy("a", { typ: "usiadz", miejsce: 0, pseudonim: "Ania" })
    .gdy("b", { typ: "usiadz", miejsce: 1, pseudonim: "Bartek" })
    .gdy("c", { typ: "usiadz", miejsce: 2, pseudonim: "Celina" })
    .gdy("d", { typ: "usiadz", miejsce: 3, pseudonim: "Darek" });
}

cecha("Lobby stołu", () => {
  scenariusz("Gracz siada na wolnym miejscu z pseudonimem", () => {
    const s = stol().gdy("a", { typ: "usiadz", miejsce: 2, pseudonim: "  Ania  " });
    oczekuj.equal(s.blad, null);
    oczekuj.equal(s.stan.miejsca[2].pseudonim, "Ania");
  });

  scenariusz("Nie można usiąść na zajętym miejscu", () => {
    const s = stol()
      .gdy("a", { typ: "usiadz", miejsce: 0, pseudonim: "Ania" })
      .gdy("b", { typ: "usiadz", miejsce: 0, pseudonim: "Bartek" });
    oczekuj.equal(s.blad, "Miejsce zajęte");
    oczekuj.equal(s.stan.miejsca[0].pseudonim, "Ania");
  });

  scenariusz("Bez pseudonimu nie można usiąść", () => {
    const s = stol().gdy("a", { typ: "usiadz", miejsce: 0, pseudonim: "   " });
    oczekuj.equal(s.blad, "Wpisz pseudonim (1–20 znaków).");
  });

  scenariusz("Brak numeru miejsca nie sadza gracza na miejscu gospodarza", () => {
    for (const miejsce of [null, "", "0", 1.5, undefined]) {
      const s = stol().gdy("a", { typ: "usiadz", miejsce, pseudonim: "Ania" });
      oczekuj.ok(s.blad, `miejsce ${JSON.stringify(miejsce)}`);
      oczekuj.equal(s.stan.miejsca[0], null);
    }
  });

  scenariusz("Pseudonim nie może powtarzać cudzego ani zawierać znaków sterujących", () => {
    const s = stol()
      .gdy("a", { typ: "usiadz", miejsce: 0, pseudonim: "Ania" })
      .gdy("b", { typ: "usiadz", miejsce: 1, pseudonim: "ania" });
    oczekuj.equal(s.blad, "Pseudonim „ania” jest już zajęty przy tym stole");
    s.gdy("b", { typ: "usiadz", miejsce: 1, pseudonim: "Bar\u202Etek\u0007" });
    oczekuj.equal(s.stan.miejsca[1].pseudonim, "Bartek");
    s.gdy("a", { typ: "usiadz", miejsce: 2, pseudonim: "Ania" });
    oczekuj.equal(s.blad, null, "ten sam gracz może się przesiąść z tym samym pseudonimem");
  });

  scenariusz("Przesiadka zwalnia poprzednie miejsce", () => {
    const s = stol()
      .gdy("a", { typ: "usiadz", miejsce: 0, pseudonim: "Ania" })
      .gdy("a", { typ: "usiadz", miejsce: 3, pseudonim: "Ania" });
    oczekuj.equal(s.stan.miejsca[0], null);
    oczekuj.equal(s.stan.miejsca[3].pseudonim, "Ania");
  });

  scenariusz("Scenariusz wybiera tylko gospodarz z miejsca 1", () => {
    const s = pelnyStol().gdy("b", { typ: "scenariusz", scenariusz: "2" });
    oczekuj.match(s.blad, /gospodarz/);
    s.gdy("a", { typ: "scenariusz", scenariusz: "2" });
    oczekuj.equal(s.stan.scenariusz, "2");
  });

  scenariusz("Partia startuje dopiero przy czterech graczach", () => {
    const s = stol()
      .gdy("a", { typ: "usiadz", miejsce: 0, pseudonim: "Ania" })
      .gdy("a", { typ: "start" });
    oczekuj.equal(s.blad, "Potrzeba czterech graczy");
    oczekuj.equal(s.stan.faza, "lobby");
  });

  scenariusz("Po starcie nikt nie może wstać ani się przesiąść", () => {
    const s = pelnyStol().gdy("a", { typ: "start" });
    oczekuj.equal(s.stan.faza, "partia");
    s.gdy("b", { typ: "wstan" });
    oczekuj.equal(s.blad, "Gra już trwa");
  });

  scenariusz("Widok gracza nie zdradza tokenów innych osób", () => {
    const s = pelnyStol();
    const widok = widokLobby(s.stan, "b", new Set(["a", "b"]));
    oczekuj.equal(widok.ty, 1);
    oczekuj.ok(!JSON.stringify(widok).includes('"token"'));
    oczekuj.deepEqual(widok.miejsca.map((m) => m.online), [true, true, false, false]);
  });
});
