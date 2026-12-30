// Napisy interfejsu z teksty.json (kopia docs/design/teksty.json; aktualizuje ją `npm run tokeny`).
// Nowe ekrany nie mają napisów w kodzie: t("licytacja.przebij", { o: 50, cena: 500 }).

export function utworzT(teksty) {
  return function t(klucz, zmienne = {}) {
    const napis = klucz.split(".").reduce((o, k) => o?.[k], teksty);
    if (typeof napis !== "string") return klucz; // test pilnuje kluczy; na ekranie lepszy klucz niż pusty przycisk
    return napis
      .replace(/\{(\w+)\}/g, (calosc, nazwa) => (nazwa in zmienne ? String(zmienne[nazwa]) : calosc))
      .replace(/ (?=z\u0142)/g, "\u00a0"); // kwota nie rozpada się na dwa wiersze
  };
}

// Forma rzeczownika po polsku: 1 karta, 2 karty, 5 kart.
export function odmiana(t, slowo, n) {
  const d = n % 10;
  const forma = n === 1 ? 0 : d >= 2 && d <= 4 && !(n % 100 >= 12 && n % 100 <= 14) ? 1 : 2;
  return t(`liczba.${slowo}.${forma}`);
}

// Raz na starcie: const t = await wczytajTeksty();
export async function wczytajTeksty() {
  return utworzT(await (await fetch("/teksty.json")).json());
}
