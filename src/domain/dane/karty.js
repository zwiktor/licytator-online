// Lista wzorcowa 30 kart przedmiotów (dokument projektu „Scenariusze 1–3”).

export const KATEGORIE = ["egipt", "inkowie", "slowianie", "polinezja", "orient", "unikaty"];

export const NAZWY_KATEGORII = {
  egipt: "Egipt",
  inkowie: "Inkowie",
  slowianie: "Słowianie",
  polinezja: "Polinezja",
  orient: "Orient",
  unikaty: "Unikaty",
};

const NAZWY = {
  egipt: ["Skarabeusz serca", "Złota maska faraona", "Posąg Anubisa", "Hak i bicz faraona", "Oko Horusa"],
  inkowie: ["Złoty Pręt Manco Capaca", "Kipu", "Złote tumi", "Złota lama", "Intihuatana"],
  slowianie: ["Róg Światowida", "Idol ze Zbrucza", "Kwiat paproci", "Topór Peruna", "Bursztyn z komarem"],
  polinezja: ["Płaszcz ʻahu ʻula", "Posąg Moai", "Haczyk Hei Matau", "Podwójne kanu", "Muszla Pū"],
  orient: ["Kusanagi", "Lampa dżina", "Terakotowy wojownik", "Waza Ming", "Maska teatru Nō"],
  unikaty: ["Złoty Stołek Aszanti", "Diament Hope", "Jajo Fabergé", "Kryształowa czaszka", "Excalibur w kamieniu"],
};

// { lot: 1..30, kategoria, nr: 1..5, nazwa }
export const KARTY = KATEGORIE.flatMap((kategoria, k) =>
  NAZWY[kategoria].map((nazwa, i) => ({ lot: k * 5 + i + 1, kategoria, nr: i + 1, nazwa }))
);

export function karta(lot) {
  const k = KARTY[lot - 1];
  if (!k) throw new Error(`Nie ma karty LOT ${lot}`);
  return k;
}

export function lotKarty(kategoria, nr) {
  return KATEGORIE.indexOf(kategoria) * 5 + nr;
}
