// Scenariusze: podstawowy bot do testów. Zatwierdzone przez Wiktora 2026-12-16:
// - bot rzuca na każdą kartę jedną losową ofertę 100–300 (co 50) i więcej się nie odzywa,
// - licytuje każdą kartę,
// - boty dosadza i usuwa tylko gospodarz.

import { cecha, scenariusz, oczekuj } from "../support/scenariusz.js";
import { nowyStol, akcjaLobby, widokLobby } from "../../src/domain/lobby.js";
import { nowyStanStolu, akcjaStolu, uplywStolu, terminStolu, widokStolu } from "../../src/domain/stol.js";
import { akcjaPartii } from "../../src/domain/partia.js";
import { CZAS_PRZYGOTOWANIA_MS, CZAS_PRZERWY_MS } from "../../src/domain/dane/zasady.js";

// Pierwsza karta odkrywa się po minucie przygotowania i komunikacie przed rundą 1.
const P = CZAS_PRZYGOTOWANIA_MS + CZAS_PRZERWY_MS;

// ---------- Lobby ----------

function lobbyZGospodarzem() {
  return akcjaLobby(nowyStol(), "a", { typ: "usiadz", miejsce: 0, pseudonim: "Ania" }).stan;
}

cecha("Boty w lobby", () => {
  scenariusz("Gospodarz dosadza bota na wolne miejsce", () => {
    const { stan, blad } = akcjaLobby(lobbyZGospodarzem(), "a", { typ: "dodaj-bota", miejsce: 2 });
    oczekuj.equal(blad, null);
    const widok = widokLobby(stan, "a", new Set(["a"]));
    oczekuj.deepEqual(widok.miejsca[2], { pseudonim: "Bot 3", online: true, bot: true });
  });

  scenariusz("Tylko gospodarz dodaje i usuwa boty", () => {
    let stan = akcjaLobby(lobbyZGospodarzem(), "b", { typ: "usiadz", miejsce: 1, pseudonim: "Bartek" }).stan;
    oczekuj.ok(akcjaLobby(stan, "b", { typ: "dodaj-bota", miejsce: 2 }).blad);
    stan = akcjaLobby(stan, "a", { typ: "dodaj-bota", miejsce: 2 }).stan;
    oczekuj.ok(akcjaLobby(stan, "b", { typ: "usun-bota", miejsce: 2 }).blad);
  });

  scenariusz("Bot nie może zająć miejsca gospodarza ani zajętego miejsca", () => {
    const stan = lobbyZGospodarzem();
    oczekuj.ok(akcjaLobby(stan, "a", { typ: "dodaj-bota", miejsce: 0 }).blad);
    const zBotem = akcjaLobby(stan, "a", { typ: "dodaj-bota", miejsce: 1 }).stan;
    oczekuj.ok(akcjaLobby(zBotem, "a", { typ: "dodaj-bota", miejsce: 1 }).blad);
  });

  scenariusz("Gospodarz usuwa bota przed startem, ale nie usuwa ludzi", () => {
    let stan = akcjaLobby(lobbyZGospodarzem(), "a", { typ: "dodaj-bota", miejsce: 3 }).stan;
    stan = akcjaLobby(stan, "a", { typ: "usun-bota", miejsce: 3 }).stan;
    oczekuj.equal(stan.miejsca[3], null);
    oczekuj.ok(akcjaLobby(stan, "a", { typ: "usun-bota", miejsce: 0 }).blad, "gospodarz to nie bot");
    stan = akcjaLobby(stan, "d", { typ: "usiadz", miejsce: 3, pseudonim: "Darek" }).stan;
    oczekuj.equal(stan.miejsca[3].pseudonim, "Darek");
  });

  scenariusz("Partia startuje z jednym człowiekiem i trzema botami", () => {
    const stan = stolZBotami(1);
    oczekuj.ok(stan.partia);
    oczekuj.equal(stan.lobby.faza, "partia");
  });
});

// ---------- Licytacja ----------

// Ania na miejscu 1, boty na miejscach 2–4, start w chwili 0.
function stolZBotami(ziarno) {
  const env = { teraz: 0, ziarno };
  let stan = nowyStanStolu();
  stan = akcjaStolu(stan, "a", { typ: "usiadz", miejsce: 0, pseudonim: "Ania" }, env).stan;
  for (const m of [1, 2, 3]) stan = akcjaStolu(stan, "a", { typ: "dodaj-bota", miejsce: m }, env).stan;
  return akcjaStolu(stan, "a", { typ: "start" }, env).stan;
}

// Puszcza czas do chwili „do”, budząc stół w każdym terminie jak alarm serwera.
function czekaj(stan, od, doChwili) {
  const zdarzenia = [];
  let teraz = od;
  for (;;) {
    const termin = terminStolu(stan);
    if (termin === null || termin > doChwili) break;
    teraz = termin;
    const wynik = uplywStolu(stan, teraz);
    stan = wynik.stan;
    zdarzenia.push(...wynik.zdarzenia.map((z) => ({ ...z, chwila: teraz })));
  }
  return { stan, zdarzenia };
}

const ofertyBotow = (zdarzenia) => zdarzenia.filter((z) => z.typ === "oferta" && z.gracz !== 0);

cecha("Bot w licytacji jawnej", () => {
  scenariusz("Na każdą kartę bot rzuca jedną ofertę od 100 do 300, co 50", () => {
    const kwoty = new Set();
    for (let z = 0; z < 30; z++) {
      const { zdarzenia } = czekaj(stolZBotami(z), 0, P + 13_000); // pierwsza karta
      const oferty = ofertyBotow(zdarzenia);
      for (const o of oferty) {
        oczekuj.ok(o.kwota >= 100 && o.kwota <= 300 && o.kwota % 50 === 0, `kwota ${o.kwota}`);
        kwoty.add(o.kwota);
      }
      const ilu = new Set(oferty.map((o) => o.gracz));
      oczekuj.equal(ilu.size, oferty.length, "każdy bot najwyżej jedna oferta na kartę");
    }
    oczekuj.ok(kwoty.size >= 4, "kwoty są losowe");
  });

  scenariusz("Bot składa ofertę po 1–4 s od odkrycia karty", () => {
    for (let z = 0; z < 30; z++) {
      for (const o of ofertyBotow(czekaj(stolZBotami(z), 0, P + 13_000).zdarzenia)) {
        oczekuj.ok(o.chwila >= P + 1_000 && o.chwila <= P + 4_000, `oferta w chwili ${o.chwila}`);
      }
    }
  });

  scenariusz("Po ofercie bota bufor trwa pełną sekundę, także gdy alarm serwera się spóźni", () => {
    for (const spoznienie of [0, 300, 1_200]) {
      const stan = czekaj(stolZBotami(3), 0, P).stan;
      const teraz = terminStolu(stan) + spoznienie;
      const po = uplywStolu(stan, teraz).stan;
      const licytacja = (chwila) => widokStolu(po, "a", new Set(), chwila).partia.licytacja;
      const { cena, buforMs } = licytacja(teraz);
      oczekuj.ok(cena >= 100, "bot złożył ofertę");
      oczekuj.equal(buforMs, 1_000, `spóźnienie ${spoznienie} ms`);
      const przebij = (chwila) => akcjaPartii(po.partia, 0, { typ: "przebij", nad: cena, podbicie: 10 }, chwila);
      oczekuj.equal(przebij(teraz + 999).kod, "uprzedzil");
      oczekuj.equal(przebij(teraz + 1_000).blad, null);
    }
  });

  scenariusz("Bot nie licytuje, gdy jego kwota nie przebija najwyższej oferty o 50", () => {
    let stan = czekaj(stolZBotami(3), 0, P).stan;
    stan = akcjaStolu(stan, "a", { typ: "oferta", kwota: 300 }, { teraz: P + 500 }).stan;
    const poBotach = czekaj(stan, P + 500, P + 4_000);
    oczekuj.ok(poBotach.stan.boty.plany.every((p) => p.zrobiony), "wszystkie boty już próbowały");
    oczekuj.equal(poBotach.stan.partia.licytacja.koniecBufora, P + 1_500, "odrzucona oferta bota nie przedłuża bufora");
    const { stan: po } = czekaj(stan, P + 500, P + 10_500);
    oczekuj.equal(ofertyBotow(czekaj(stan, P + 500, P + 10_000).zdarzenia).length, 0);
    oczekuj.equal(po.partia.gracze[0].kolekcja.length, 1, "karta przypadła Ani");
  });

  scenariusz("Bot bez gotówki albo zablokowany nie licytuje", () => {
    for (let z = 0; z < 20; z++) {
      let stan = czekaj(stolZBotami(z), 0, P).stan;
      stan.partia.gracze[1].gotowka = 80;
      stan = akcjaStolu(stan, "a", { typ: "blokuj", cel: 2 }, { teraz: P + 100 }).stan;
      const gracze = ofertyBotow(czekaj(stan, P + 100, P + 5_000).zdarzenia).map((o) => o.gracz);
      oczekuj.ok(!gracze.includes(1), "bot z 80 nie licytuje");
      oczekuj.ok(!gracze.includes(2), "zablokowany bot nie licytuje");
    }
  });

  scenariusz("Runda 1 z trzema botami dochodzi do końca bez udziału człowieka", () => {
    const { stan, zdarzenia } = czekaj(stolZBotami(9), 0, P + 8 * 20_000);
    oczekuj.ok(stan.partia.runda >= 2, "runda 1 się skończyła");
    const wygraneBotow = stan.partia.historia.filter((h) => h.runda === 1 && h.zwyciezca !== null && h.zwyciezca !== 0).length;
    oczekuj.ok(wygraneBotow >= 4, `boty wygrały ${wygraneBotow} kart`);
    // Bot nie używa Blokera.
    oczekuj.ok(!zdarzenia.some((z) => z.typ === "blokada"));
    for (const g of stan.partia.gracze.slice(1)) oczekuj.equal(g.bloker, "gotowy");
  });

  scenariusz("Gracze nie widzą planowanych ofert botów", () => {
    const stan = stolZBotami(4);
    const tekst = JSON.stringify(widokStolu(stan, "a", new Set(["a"]), 0));
    oczekuj.ok(!/plan|ziarno|boty/.test(tekst));
  });
});

cecha("Bezpieczeństwo botów", () => {
  scenariusz("Człowiek nie może podszyć się pod bota", () => {
    const stan = stolZBotami(2);
    const wynik = akcjaStolu(czekaj(stan, 0, P).stan, "bot:1", { typ: "oferta", kwota: 100 }, { teraz: P + 100 });
    oczekuj.ok(wynik.blad);
    oczekuj.deepEqual(wynik.stan.partia.licytacja.oferty, []);
  });
});

// Stół z botami doprowadzony do pierwszej pary rundy 2 (Ania nic nie robi w rundzie 1).
function doRundy2(ziarno) {
  let stan = stolZBotami(ziarno);
  let teraz = 0;
  while (stan.partia.runda === 1 || !stan.partia.licytacja) {
    teraz = terminStolu(stan);
    stan = uplywStolu(stan, teraz).stan;
  }
  return { stan, teraz };
}

cecha("Bot w rundzie 2", () => {
  scenariusz("Bot składa jedną ofertę w ciemno 100–300, nie wyższą niż jego gotówka", () => {
    for (let z = 0; z < 15; z++) {
      const { stan, teraz } = doRundy2(z);
      const { zdarzenia, stan: po } = czekaj(stan, teraz, teraz + 29_000);
      const zlozyli = zdarzenia.filter((x) => x.typ === "oferta-w-ciemno").map((x) => x.gracz);
      oczekuj.deepEqual([...new Set(zlozyli)].sort(), zlozyli.slice().sort(), "najwyżej jedna oferta na bota");
      for (const o of po.partia.licytacja.oferty) {
        oczekuj.ok(o.kwota >= 50 && o.kwota <= 300 && o.kwota % 50 === 0, `kwota ${o.kwota}`);
        oczekuj.ok(o.kwota <= stan.partia.gracze[o.gracz].gotowka);
      }
    }
  });

  scenariusz("Bot z 50–99 gotówki oferuje 50, a bez gotówki nie oferuje", () => {
    for (let z = 0; z < 15; z++) {
      let { stan, teraz } = doRundy2(z);
      stan.partia.gracze[1].gotowka = 80;
      stan.partia.gracze[2].gotowka = 0;
      stan.boty = null;
      stan = uplywStolu(stan, teraz).stan; // nowe plany botów przy obecnej gotówce
      const { stan: po } = czekaj(stan, teraz, teraz + 29_000);
      const oferta = (g) => po.partia.licytacja.oferty.find((o) => o.gracz === g);
      oczekuj.equal(oferta(1)?.kwota, 50);
      oczekuj.equal(oferta(2), undefined);
    }
  });

  scenariusz("Bot nie licytuje w dogrywce", () => {
    for (let z = 0; z < 15; z++) {
      let { stan, teraz } = doRundy2(z);
      // Ania i bot z miejsca 2 remisują po 300: ustaw bota na 300, Ania składa 300.
      stan = akcjaStolu(stan, "a", { typ: "oferta", kwota: 300 }, { teraz: teraz + 10 }).stan;
      const plan = stan.boty.plany.find((p) => p.gracz === 1);
      plan.kwota = 300;
      for (const p of stan.boty.plany) if (p.gracz !== 1) p.zrobiony = true;
      const poUjawnieniu = czekaj(stan, teraz + 10, teraz + 33_000);
      const l = poUjawnieniu.stan.partia.licytacja;
      oczekuj.equal(l.rodzaj, "dogrywka");
      const { zdarzenia } = czekaj(poUjawnieniu.stan, teraz + 33_000, teraz + 43_000);
      oczekuj.ok(!zdarzenia.some((x) => x.typ === "oferta" && x.gracz !== 0), "bot nie podbija w dogrywce");
    }
  });
});
