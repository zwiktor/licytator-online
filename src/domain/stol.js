// Domena: stół = lobby + partia. Łączy obie części i ustala kolejność:
// najpierw upływ czasu, potem akcja gracza. Serwer tylko woła te funkcje.

import { nowyStol, akcjaLobby, widokLobby, miejsceGracza } from "./lobby.js";
import { rozdaj, akcjaPartii, uplyw, nastepnyTermin, widokPartii } from "./partia.js";

const AKCJE_LOBBY = new Set(["usiadz", "wstan", "scenariusz", "start"]);

export function nowyStanStolu() {
  return { lobby: nowyStol(), partia: null };
}

// Rozlicza timery partii do chwili „teraz”.
export function uplywStolu(stan, teraz) {
  if (!stan.partia) return { stan, zdarzenia: [] };
  const wynik = uplyw(stan.partia, teraz);
  if (wynik.stan === stan.partia) return { stan, zdarzenia: [] };
  return { stan: { ...stan, partia: wynik.stan }, zdarzenia: wynik.zdarzenia };
}

export function terminStolu(stan) {
  return stan.partia ? nastepnyTermin(stan.partia) : null;
}

// srodowisko: { teraz, ziarno } – ziarno potrzebne tylko przy starcie partii.
export function akcjaStolu(stan, token, akcja, { teraz, ziarno }) {
  const czas = uplywStolu(stan, teraz);
  let s = czas.stan;
  const zdarzenia = [...czas.zdarzenia];
  const blad = (komunikat) => ({ stan: s, blad: komunikat, zdarzenia });

  if (akcja?.typ === "witaj") return { stan: s, blad: null, zdarzenia };

  if (AKCJE_LOBBY.has(akcja?.typ)) {
    const wynik = akcjaLobby(s.lobby, token, akcja);
    if (wynik.blad) return blad(wynik.blad);
    s = { ...s, lobby: wynik.stan };
    zdarzenia.push(...wynik.zdarzenia);
    if (akcja.typ === "start") {
      s.partia = rozdaj({ scenariusz: s.lobby.scenariusz, ziarno, teraz });
      zdarzenia.push({ typ: "rozdanie", scenariusz: s.partia.scenariusz });
    }
    return { stan: s, blad: null, zdarzenia };
  }

  if (!s.partia) return blad("Partia jeszcze się nie zaczęła");
  const gracz = miejsceGracza(s.lobby, token);
  if (gracz === -1) return blad("Nie siedzisz przy stole");
  const wynik = akcjaPartii(s.partia, gracz, akcja, teraz);
  if (wynik.blad) return blad(wynik.blad);
  return { stan: { ...s, partia: wynik.stan }, blad: null, zdarzenia: [...zdarzenia, ...wynik.zdarzenia] };
}

export function widokStolu(stan, token, online, teraz) {
  const lobby = widokLobby(stan.lobby, token, online);
  return {
    ...lobby,
    partia: stan.partia ? widokPartii(stan.partia, lobby.ty, teraz) : null,
  };
}
