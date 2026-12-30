// Ankieta po partii: sprawdzenie odpowiedzi i rekord do zapisu w bazie.
// Wszystkie pytania są nieobowiązkowe; brak odpowiedzi = null.

// 2: pytania neutralne płciowo (decyzja 30.12.2026). Zmiana pytań = nowa wersja, żeby nie mieszać wyników.
export const WERSJA_ANKIETY = 2;
export const DOSWIADCZENIE = ["0", "1-2", "3-5", "wiecej"];
export const NIEJASNE = ["licytacja", "runda2", "runda3", "bloker", "wiedza", "efekty", "punktacja"];
export const SKALE = ["ocena", "ponownie", "tempo", "zrozumienie", "wplyw"];
export const TEKSTY = ["najlepsze", "zmiana", "dodatek"];
export const MAKS_TEKSTU = 500;

const brak = (v) => v === undefined || v === null || v === "";

// Odpowiedzi gracza → { odpowiedzi, blad }. Nieznane pola są pomijane.
export function sprawdzOdpowiedzi(wejscie) {
  const w = typeof wejscie === "object" && wejscie !== null && !Array.isArray(wejscie) ? wejscie : {};
  const odpowiedzi = {};

  if (brak(w.doswiadczenie)) odpowiedzi.doswiadczenie = null;
  else if (!DOSWIADCZENIE.includes(w.doswiadczenie)) return { blad: "Niepoprawna odpowiedź: doświadczenie" };
  else odpowiedzi.doswiadczenie = w.doswiadczenie;

  for (const pole of SKALE) {
    const v = w[pole];
    if (brak(v)) odpowiedzi[pole] = null;
    else if (!Number.isInteger(v) || v < 1 || v > 5) return { blad: "Odpowiedź na skali musi być od 1 do 5" };
    else odpowiedzi[pole] = v;
  }

  if (brak(w.niejasne)) odpowiedzi.niejasne = null;
  else {
    if (!Array.isArray(w.niejasne)) return { blad: "Niepoprawna odpowiedź: niejasne" };
    const zbior = [...new Set(w.niejasne)];
    if (zbior.includes("nic")) {
      if (zbior.length > 1) return { blad: "„Nic” nie łączy się z innymi odpowiedziami" };
      odpowiedzi.niejasne = ["nic"];
    } else {
      if (zbior.some((o) => !NIEJASNE.includes(o))) return { blad: "Niepoprawna odpowiedź: niejasne" };
      odpowiedzi.niejasne = zbior.length ? zbior : null;
    }
  }

  for (const pole of TEKSTY) odpowiedzi[pole] = oczyscTekst(w[pole]);
  return { odpowiedzi, blad: null };
}

function oczyscTekst(v) {
  if (typeof v !== "string") return null;
  const t = v.replace(/[\p{Cc}\p{Cf}]/gu, " ").trim().slice(0, MAKS_TEKSTU).trim();
  return t || null;
}

// Wersja pytań, które gracz naprawdę widział. Strona otwarta przed zmianą nie podaje jej wcale: to wersja 1.
export function wersjaAnkiety(v) {
  return Number.isInteger(v) && v >= 1 && v <= WERSJA_ANKIETY ? v : 1;
}

// Anonimowy identyfikator urządzenia z klienta (nie token, nie pseudonim).
export function oczyscUrzadzenie(v) {
  return typeof v === "string" && /^[A-Za-z0-9-]{8,64}$/.test(v) ? v : null;
}
