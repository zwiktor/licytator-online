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

function blad(stan, komunikat) {
  return { stan, blad: komunikat, zdarzenia: [] };
}

function ok(stan, zdarzenia = []) {
  return { stan, blad: null, zdarzenia };
}

// akcja: { typ: "usiadz" | "wstan" | "scenariusz" | "start", ... }
export function akcjaLobby(stan, token, akcja) {
  const moje = miejsceGracza(stan, token);

  switch (akcja.typ) {
    case "usiadz": {
      if (stan.faza !== "lobby") return blad(stan, "Gra już trwa");
      const nr = Number(akcja.miejsce);
      const pseudonim = String(akcja.pseudonim ?? "").trim().slice(0, MAKS_PSEUDONIM);
      if (!Number.isInteger(nr) || nr < 0 || nr >= MIEJSCA) return blad(stan, "Złe miejsce");
      if (!pseudonim) return blad(stan, "Wpisz pseudonim");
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

    case "scenariusz": {
      if (moje !== 0) return blad(stan, "Scenariusz wybiera gospodarz (miejsce 1)");
      if (stan.faza !== "lobby") return blad(stan, "Gra już trwa");
      if (!SCENARIUSZE.includes(akcja.scenariusz)) return blad(stan, "Nieznany scenariusz");
      return ok({ ...stan, scenariusz: akcja.scenariusz }, [
        { typ: "wybrano-scenariusz", scenariusz: akcja.scenariusz },
      ]);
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
    ty: miejsceGracza(stan, token),
    miejsca: stan.miejsca.map((m) => (m ? { pseudonim: m.pseudonim, online: online.has(m.token) } : null)),
  };
}
