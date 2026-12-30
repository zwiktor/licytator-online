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

cecha("Gospodarz opuszcza stół w lobby (decyzja Wiktora z 30.12.2026)", () => {
  const siada = (miejsce, pseudonim) => ({ typ: "usiadz", miejsce, pseudonim });

  scenariusz("Zakładając, że gospodarz wstał, wtedy miejsce 1 jest puste i nikt inny nie może na nim usiąść", () => {
    const s = stol().gdy("a", siada(0, "Ania")).gdy("b", siada(1, "Bartek")).gdy("a", { typ: "wstan" });
    oczekuj.equal(s.stan.miejsca[0], null);
    oczekuj.equal(s.gdy("c", siada(0, "Celina")).blad, "To miejsce czeka na gospodarza");
    oczekuj.equal(s.gdy("b", siada(0, "Bartek")).blad, "To miejsce czeka na gospodarza");
    oczekuj.equal(s.gdy("c", siada(2, "Celina")).blad, null);
  });

  scenariusz("Zakładając trzy boty i puste miejsce po gospodarzu, wtedy dla nowej osoby stół jest pełny, a gospodarz wraca i prowadzi dalej", () => {
    const s = stol().gdy("a", siada(0, "Ania"));
    for (const miejsce of [1, 2, 3]) s.gdy("a", { typ: "dodaj-bota", miejsce });
    s.gdy("a", { typ: "wstan" });
    oczekuj.equal(s.gdy("b", siada(0, "Bartek")).blad, "Stół jest pełny");
    oczekuj.equal(s.gdy("a", siada(0, "Ania")).blad, null);
    oczekuj.equal(s.gdy("a", { typ: "start" }).blad, null);
  });

  scenariusz("Widok mówi, czy miejsce czeka na Ciebie, ale nie podaje tokenu gospodarza; po powrocie rezerwacji nie ma", () => {
    const s = stol().gdy("token-ani", siada(0, "Ania")).gdy("b", siada(1, "Bartek")).gdy("token-ani", { typ: "wstan" });
    oczekuj.equal(widokLobby(s.stan, "token-ani").miejsceGospodarza, "twoje");
    oczekuj.equal(widokLobby(s.stan, "b").miejsceGospodarza, "czeka");
    oczekuj.ok(!JSON.stringify(widokLobby(s.stan, "b")).includes("token-ani"));
    s.gdy("token-ani", siada(0, "Ania"));
    oczekuj.equal(widokLobby(s.stan, "b").miejsceGospodarza, null);
  });

  scenariusz("Gdy wstaje zwykły gracz, jego miejsce jest wolne dla każdego", () => {
    const s = stol().gdy("a", siada(0, "Ania")).gdy("b", siada(1, "Bartek")).gdy("b", { typ: "wstan" });
    oczekuj.equal(s.gdy("c", siada(1, "Celina")).blad, null);
  });
});
