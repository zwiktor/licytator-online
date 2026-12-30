// Treść ankiety. Brzmienie z docs/design/teksty.json → ankieta (test/domain/ekrany.test.js pilnuje zgodności).
// Zmiana pytań lub odpowiedzi = nowa WERSJA tu i w src/domain/ankieta.js, żeby nie mieszać wyników.

export const WERSJA = 2;

export const PYTANIA = {
  ocena: "Jak oceniasz tę partię?",
  ponownie: "Zagrasz jeszcze raz?",
  tempo: "Tempo licytacji było…",
  zrozumienie: "Na ile rozumiesz, co dzieje się w grze?",
  wplyw: "Twój wynik zależał bardziej od…",
  doswiadczenie: "Ile partii Licytatora masz za sobą (przed tą)?",
  niejasne: "Co było niejasne? (można kilka)",
  najlepsze: "Co było najlepsze?",
  zmiana: "Co warto zmienić?",
  dodatek: "Czego brakuje w grze?",
};

export const ODPOWIEDZI = {
  ocena: ["Bardzo słabo", "Słabo", "Przeciętnie", "Dobrze", "Bardzo dobrze"],
  ponownie: ["Na pewno nie", "Raczej nie", "Nie wiem", "Raczej tak", "Na pewno tak"],
  tempo: ["Za wolne", "Trochę za wolne", "W sam raz", "Trochę za szybkie", "Za szybkie"],
  zrozumienie: ["Prawie nic", "Niewiele", "Częściowo", "Większość", "Wszystko"],
  wplyw: ["Głównie szczęścia", "Raczej szczęścia", "Po równo", "Raczej decyzji", "Głównie decyzji"],
  doswiadczenie: ["0", "1–2", "3–5", "więcej"],
  niejasne: ["Licytacja", "Runda 2 (w ciemno)", "Runda 3 (zakryta karta)", "Bloker", "Karty wiedzy", "Efekty kategorii", "Punktacja", "Nic, wszystko jasne"],
};

// Kody domeny w tej samej kolejności co odpowiedzi powyżej.
export const KODY = {
  doswiadczenie: ["0", "1-2", "3-5", "wiecej"],
  niejasne: ["licytacja", "runda2", "runda3", "bloker", "wiedza", "efekty", "punktacja", "nic"],
};
