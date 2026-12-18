// Domena: lobby stołu. Czyste funkcje, bez sieci, czasu i losowości.
// Każda akcja dostaje stan i zwraca nowy stan (albo błąd) oraz zdarzenia.

export const MIEJSCA = 4;
export const SCENARIUSZE = ["1", "2", "3", "random"];
export const MAKS_PSEUDONIM = 20;

export function nowyStol() {
  return {
    faza: "lobby", // lobby → partia
    scenariusz: "random",
    miejsca: Array(MIEJSCA).fill(null), // { pseudonim, token }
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
  return String(tekst ?? "").replace(/[\p{Cc}\p{Cf}]/gu, "").trim().slice(0, MAKS_PSEUDONIM);
}

function blad(stan, komunikat) {
  return { stan, blad: komunikat, zdarzenia: [] };
}

function ok(stan, zdarzenia = []) {
  return { stan, blad: null, zdarzenia };
}

// akcja: { typ: "usiadz" | "wstan" | "scenariusz" | "start", ... }
export function akcjaLobby(stan, token, akcja) {
  if (String(token).startsWith("bot:")) return blad(stan, "Niepoprawny token");
  const moje = miejsceGracza(stan, token);

  switch (akcja.typ) {
    case "usiadz": {
      if (stan.faza !== "lobby") return blad(stan, "Gra już trwa");
      const nr = akcja.miejsce;
      const pseudonim = oczyscPseudonim(akcja.pseudonim);
      if (!Number.isInteger(nr) || nr < 0 || nr >= MIEJSCA) return blad(stan, "Złe miejsce");
      if (!pseudonim) return blad(stan, "Wpisz pseudonim");
      const powtorzony = stan.miejsca.some(
        (m) => m && m.token !== token && m.pseudonim.toLocaleLowerCase("pl") === pseudonim.toLocaleLowerCase("pl")
      );
      if (powtorzony) return blad(stan, "Ten pseudonim jest już przy stole");
      const zajete = stan.miejsca[nr];
      if (zajete && zajete.token !== token) return blad(stan, "Miejsce zajęte");
      const miejsca = stan.miejsca.slice();
      if (moje !== -1) miejsca[moje] = null; // przesiadka
      miejsca[nr] = { pseudonim, token };
      return ok({ ...stan, miejsca }, [{ typ: "usiadl", miejsce: nr, pseudonim }]);
    }

    case "wstan": {
      if (stan.faza !== "lobby") return blad(stan, "Gra już trwa");
      if (moje === -1) return ok(stan);
      const miejsca = stan.miejsca.slice();
      miejsca[moje] = null;
      return ok({ ...stan, miejsca }, [{ typ: "wstal", miejsce: moje }]);
    }

    case "dodaj-bota": {
      if (moje !== 0) return blad(stan, "Boty dosadza gospodarz (miejsce 1)");
      if (stan.faza !== "lobby") return blad(stan, "Gra już trwa");
      const nr = akcja.miejsce;
      if (!Number.isInteger(nr) || nr < 1 || nr >= MIEJSCA) return blad(stan, "Bot może usiąść na miejscach 2–4");
      if (stan.miejsca[nr]) return blad(stan, "Miejsce zajęte");
      const miejsca = stan.miejsca.slice();
      miejsca[nr] = { pseudonim: `Bot ${nr + 1}`, token: `bot:${nr}`, bot: true };
      return ok({ ...stan, miejsca }, [{ typ: "dodano-bota", miejsce: nr }]);
    }

    case "usun-bota": {
      if (moje !== 0) return blad(stan, "Boty usuwa gospodarz (miejsce 1)");
      if (stan.faza !== "lobby") return blad(stan, "Gra już trwa");
      const nr = akcja.miejsce;
      if (!Number.isInteger(nr) || !stan.miejsca[nr]?.bot) return blad(stan, "Na tym miejscu nie ma bota");
      const miejsca = stan.miejsca.slice();
      miejsca[nr] = null;
      return ok({ ...stan, miejsca }, [{ typ: "usunieto-bota", miejsce: nr }]);
    }

    case "scenariusz": {
      if (moje !== 0) return blad(stan, "Scenariusz wybiera gospodarz (miejsce 1)");
      if (stan.faza !== "lobby") return blad(stan, "Gra już trwa");
      if (!SCENARIUSZE.includes(akcja.scenariusz)) return blad(stan, "Nieznany scenariusz");
      return ok({ ...stan, scenariusz: akcja.scenariusz }, [
        { typ: "wybrano-scenariusz", scenariusz: akcja.scenariusz },
      ]);
    }

    case "testowy": {
      if (moje !== 0) return blad(stan, "Decyduje gospodarz (miejsce 1)");
      if (stan.faza !== "lobby") return blad(stan, "Tryb testowy ustawia się w lobby");
      const testowy = akcja.wlaczony === true;
      return ok({ ...stan, testowy }, [{ typ: "tryb-testowy", wlaczony: testowy }]);
    }

    case "start": {
      if (moje !== 0) return blad(stan, "Partię startuje gospodarz (miejsce 1)");
      if (stan.faza !== "lobby") return blad(stan, "Gra już trwa");
      if (stan.miejsca.some((m) => !m)) return blad(stan, "Potrzeba czterech graczy");
      return ok({ ...stan, faza: "partia" }, [{ typ: "start", scenariusz: stan.scenariusz }]);
    }

    default:
      return blad(stan, "Nieznana akcja");
  }
}

// Widok dla jednego gracza: bez tokenów innych osób.
export function widokLobby(stan, token, online = new Set()) {
  return {
    faza: stan.faza,
    scenariusz: stan.scenariusz,
    testowy: Boolean(stan.testowy),
    ty: miejsceGracza(stan, token),
    miejsca: stan.miejsca.map((m) => {
      if (!m) return null;
      if (m.bot) return { pseudonim: m.pseudonim, online: true, bot: true };
      return { pseudonim: m.pseudonim, online: online.has(m.token) };
    }),
  };
}
