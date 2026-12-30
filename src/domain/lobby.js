// Domena: lobby stołu. Czyste funkcje, bez sieci, czasu i losowości.
// Każda akcja dostaje stan i zwraca nowy stan (albo błąd) oraz zdarzenia.

export const MIEJSCA = 4;
export const SCENARIUSZE = ["1", "2", "3", "random"];
export const MAKS_PSEUDONIM = 20;
const ZLY_PSEUDONIM = `Wpisz pseudonim (1–${MAKS_PSEUDONIM} znaków).`;

export function nowyStol() {
  return {
    faza: "lobby", // lobby → partia
    scenariusz: "random",
    miejsca: Array(MIEJSCA).fill(null), // { pseudonim, token }
    gospodarz: null, // token gospodarza, który wstał: miejsce 1 na niego czeka
  };
}

export function miejsceGracza(stan, token) {
  return stan.miejsca.findIndex((m) => m && m.token === token);
}

export function czyGospodarz(stan, token) {
  return miejsceGracza(stan, token) === 0;
}

// Bez znaków sterujących i formatujących (np. odwracanie kierunku tekstu).
function oczyscPseudonim(tekst) {
  return (typeof tekst === "string" ? tekst : "").replace(/[\p{Cc}\p{Cf}]/gu, "").trim();
}

function blad(stan, kod, komunikat) {
  return { stan, blad: komunikat, kod, zdarzenia: [] };
}

function ok(stan, zdarzenia = []) {
  return { stan, blad: null, zdarzenia };
}

// akcja: { typ: "usiadz" | "wstan" | "scenariusz" | "start", ... }
// srodowisko.kod: kod stołu do komunikatów (zna go serwer); bez niego komunikat mówi „ten stół”.
export function akcjaLobby(stan, token, akcja, { kod = null } = {}) {
  if (String(token).startsWith("bot:")) return blad(stan, "zlyToken", "Niepoprawny token");
  const moje = miejsceGracza(stan, token);

  switch (akcja.typ) {
    case "usiadz": {
      if (stan.faza !== "lobby") return blad(stan, "trwaPartia", `${kod ? `Na stole ${kod}` : "Na tym stole"} trwa partia`);
      const czeka = Boolean(stan.gospodarz) && stan.gospodarz !== token; // miejsce 1 jest puste, ale nie dla tej osoby
      if (moje === -1 && stan.miejsca.every((m, i) => m || (i === 0 && czeka))) return blad(stan, "stolPelny", `Stół ${kod ? `${kod} ` : ""}jest pełny`);
      const nr = akcja.miejsce;
      const pseudonim = oczyscPseudonim(akcja.pseudonim);
      if (!Number.isInteger(nr) || nr < 0 || nr >= MIEJSCA) return blad(stan, "zleMiejsce", "Złe miejsce");
      if (!pseudonim) return blad(stan, "pseudonimPusty", ZLY_PSEUDONIM);
      if ([...pseudonim].length > MAKS_PSEUDONIM) return blad(stan, "pseudonimZaDlugi", ZLY_PSEUDONIM);
      const powtorzony = stan.miejsca.some(
        (m) => m && m.token !== token && m.pseudonim.toLocaleLowerCase("pl") === pseudonim.toLocaleLowerCase("pl")
      );
      if (powtorzony) return blad(stan, "pseudonimZajety", `Pseudonim „${pseudonim}” jest już zajęty przy ${kod ? `stole ${kod}` : "tym stole"}`);
      const zajete = stan.miejsca[nr];
      if (zajete && zajete.token !== token) return blad(stan, "miejsceZajete", "Miejsce zajęte");
      if (nr === 0 && czeka) return blad(stan, "miejsceGospodarza", "To miejsce czeka na gospodarza");
      const miejsca = stan.miejsca.slice();
      if (moje !== -1) miejsca[moje] = null; // przesiadka
      miejsca[nr] = { pseudonim, token };
      return ok({ ...stan, miejsca, gospodarz: nr === 0 ? null : stan.gospodarz ?? null }, [{ typ: "usiadl", miejsce: nr, pseudonim }]);
    }

    case "wstan": {
      if (stan.faza !== "lobby") return blad(stan, "trwaPartia", "Gra już trwa");
      if (moje === -1) return ok(stan);
      const miejsca = stan.miejsca.slice();
      miejsca[moje] = null;
      return ok({ ...stan, miejsca, gospodarz: moje === 0 ? token : stan.gospodarz ?? null }, [{ typ: "wstal", miejsce: moje }]);
    }

    case "dodaj-bota": {
      if (moje !== 0) return blad(stan, "tylkoGospodarz", "Boty dosadza gospodarz (miejsce 1)");
      if (stan.faza !== "lobby") return blad(stan, "trwaPartia", "Gra już trwa");
      const nr = akcja.miejsce;
      if (!Number.isInteger(nr) || nr < 1 || nr >= MIEJSCA) return blad(stan, "zleMiejsce", "Bot może usiąść na miejscach 2–4");
      if (stan.miejsca[nr]) return blad(stan, "miejsceZajete", "Miejsce zajęte");
      const miejsca = stan.miejsca.slice();
      miejsca[nr] = { pseudonim: `Bot ${nr + 1}`, token: `bot:${nr}`, bot: true };
      return ok({ ...stan, miejsca }, [{ typ: "dodano-bota", miejsce: nr }]);
    }

    case "usun-bota": {
      if (moje !== 0) return blad(stan, "tylkoGospodarz", "Boty usuwa gospodarz (miejsce 1)");
      if (stan.faza !== "lobby") return blad(stan, "trwaPartia", "Gra już trwa");
      const nr = akcja.miejsce;
      if (!Number.isInteger(nr) || !stan.miejsca[nr]?.bot) return blad(stan, "brakBota", "Na tym miejscu nie ma bota");
      const miejsca = stan.miejsca.slice();
      miejsca[nr] = null;
      return ok({ ...stan, miejsca }, [{ typ: "usunieto-bota", miejsce: nr }]);
    }

    case "scenariusz": {
      if (moje !== 0) return blad(stan, "tylkoGospodarz", "Scenariusz wybiera gospodarz (miejsce 1)");
      if (stan.faza !== "lobby") return blad(stan, "trwaPartia", "Gra już trwa");
      if (!SCENARIUSZE.includes(akcja.scenariusz)) return blad(stan, "nieznanyScenariusz", "Nieznany scenariusz");
      return ok({ ...stan, scenariusz: akcja.scenariusz }, [
        { typ: "wybrano-scenariusz", scenariusz: akcja.scenariusz },
      ]);
    }

    case "testowy": {
      if (moje !== 0) return blad(stan, "tylkoGospodarz", "Decyduje gospodarz (miejsce 1)");
      if (stan.faza !== "lobby") return blad(stan, "trwaPartia", "Tryb testowy ustawia się w lobby");
      const testowy = akcja.wlaczony === true;
      return ok({ ...stan, testowy }, [{ typ: "tryb-testowy", wlaczony: testowy }]);
    }

    case "start": {
      if (moje !== 0) return blad(stan, "tylkoGospodarz", "Partię startuje gospodarz (miejsce 1)");
      if (stan.faza !== "lobby") return blad(stan, "trwaPartia", "Gra już trwa");
      if (stan.miejsca.some((m) => !m)) return blad(stan, "brakGraczy", "Potrzeba czterech graczy");
      return ok({ ...stan, faza: "partia" }, [{ typ: "start", scenariusz: stan.scenariusz }]);
    }

    default:
      return blad(stan, "nieznanaAkcja", "Nieznana akcja");
  }
}

// Widok dla jednego gracza: bez tokenów innych osób.
export function widokLobby(stan, token, online = new Set()) {
  return {
    faza: stan.faza,
    scenariusz: stan.scenariusz,
    testowy: Boolean(stan.testowy),
    miejsceGospodarza: stan.gospodarz ? (stan.gospodarz === token ? "twoje" : "czeka") : null, // gospodarz wstał w lobby
    ty: miejsceGracza(stan, token),
    miejsca: stan.miejsca.map((m) => {
      if (!m) return null;
      if (m.bot) return { pseudonim: m.pseudonim, online: true, bot: true };
      return { pseudonim: m.pseudonim, online: online.has(m.token) };
    }),
  };
}
