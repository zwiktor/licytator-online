// Tożsamość gracza w przeglądarce (bez konta). Czysta funkcja: magazyny podaje wywołujący.
//
// Zwykły tryb: token w localStorage, wspólny dla wszystkich kart przeglądarki,
//   a gdy localStorage nie działa (tryb prywatny) – w sessionStorage.
// Tryb testowy (?test=1): osobny token w sessionStorage każdej karty,
//   więc jedna osoba może usiąść za czterech graczy w czterech kartach.

const KLUCZ = "licytator-token";
const KLUCZ_TESTOWY = "licytator-token-test";

function zMagazynu(m, klucz, nowyId) {
  try {
    let t = m.getItem(klucz);
    if (!t) {
      t = nowyId();
      m.setItem(klucz, t);
    }
    return m.getItem(klucz) === t ? t : null;
  } catch {
    return null;
  }
}

export function wybierzToken({ test, lokalny, sesyjny, nowyId }) {
  if (test) return zMagazynu(sesyjny, KLUCZ_TESTOWY, nowyId) ?? nowyId();
  return zMagazynu(lokalny, KLUCZ, nowyId) ?? zMagazynu(sesyjny, KLUCZ, nowyId) ?? nowyId();
}
