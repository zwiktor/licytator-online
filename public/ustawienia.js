// Ustawienia gracza na tym urządzeniu (docs/design/implementacja.md §5). Bez serwera; działają od razu.

const DOMYSLNE = { dzwiek: "true", wibracje: "true", rozmiar: "normalny", pseudonim: "" };
const pamiec = { ...DOMYSLNE }; // gdy przeglądarka nie daje localStorage (tryb prywatny)

export function ustawienie(nazwa) {
  try {
    return localStorage.getItem(`licytator.${nazwa}`) ?? pamiec[nazwa];
  } catch {
    return pamiec[nazwa];
  }
}

export function zapiszUstawienie(nazwa, wartosc) {
  pamiec[nazwa] = String(wartosc);
  try {
    localStorage.setItem(`licytator.${nazwa}`, String(wartosc));
  } catch {} // zostaje w pamięci do odświeżenia strony
}

export const wlaczone = (nazwa) => ustawienie(nazwa) === "true";
