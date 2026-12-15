// Scenariusze 1–3 (dokument projektu „Scenariusze 1–3”).
// wartosci[kategoria][nr - 1] = wartość karty o tym numerze w kategorii.
// wiedza[i] = karty wiedzy gracza nr i + 1 ze scenariusza.

export const SCENARIUSZE = {
  1: {
    nazwa: "Biedna aukcja",
    opis: "Kryzys na rynku: nawet perły niewiele kosztują, a karty są warte mniej niż gotówka w kieszeniach graczy.",
    wartosci: {
      egipt: [150, 400, 100, 50, 100],
      inkowie: [400, 150, 100, 50, 100],
      slowianie: [150, 100, 50, 400, 100],
      polinezja: [400, 150, 100, 50, 100],
      orient: [400, 50, 150, 100, 100],
      unikaty: [100, 50, 400, 100, 150],
    },
    wiedza: [
      { specjalnosc: "egipt", wspolna: "inkowie" },
      { specjalnosc: "polinezja", wspolna: "inkowie" },
      { specjalnosc: "slowianie", wspolna: "orient" },
      { specjalnosc: "unikaty", wspolna: "orient" },
    ],
  },
  2: {
    nazwa: "Klasyczna aukcja",
    opis: "Zwykły dzień w domu aukcyjnym: w każdej kolekcji jedna perła, jedna podróba i trzy karty pośrednie.",
    wartosci: {
      egipt: [700, 100, 150, 200, 50],
      inkowie: [50, 100, 150, 700, 200],
      slowianie: [200, 100, 700, 150, 50],
      polinezja: [150, 100, 50, 700, 200],
      orient: [700, 150, 50, 100, 200],
      unikaty: [100, 200, 700, 50, 150],
    },
    wiedza: [
      { specjalnosc: "inkowie", wspolna: "unikaty" },
      { specjalnosc: "orient", wspolna: "unikaty" },
      { specjalnosc: "egipt", wspolna: "polinezja" },
      { specjalnosc: "slowianie", wspolna: "polinezja" },
    ],
  },
  3: {
    nazwa: "Bogata aukcja",
    opis: "Złoty wiek kolekcjonerstwa: skarby są wszędzie i kosztują dużo, a gotówka szybko się kończy.",
    wartosci: {
      egipt: [700, 200, 250, 100, 350],
      inkowie: [350, 200, 250, 700, 100],
      slowianie: [350, 250, 700, 100, 200],
      polinezja: [350, 250, 700, 200, 100],
      orient: [700, 350, 200, 250, 100],
      unikaty: [100, 700, 200, 250, 350],
    },
    wiedza: [
      { specjalnosc: "polinezja", wspolna: "slowianie" },
      { specjalnosc: "inkowie", wspolna: "slowianie" },
      { specjalnosc: "orient", wspolna: "egipt" },
      { specjalnosc: "unikaty", wspolna: "egipt" },
    ],
  },
};
