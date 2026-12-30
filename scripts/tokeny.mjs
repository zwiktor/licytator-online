// Generuje pliki klienta z designu (docs/design/): `npm run tokeny`.
//   public/tokeny.css   zmienne CSS i @font-face z tokeny.json
//   public/teksty.json  kopia napisów
//   public/ikony.svg    znaki narysowane funkcjami z zatwierdzonego mockupu
//   public/fonts/       woff2 i licencje z pakietów @fontsource
// Funkcje są czyste, żeby test (test/klient/fundament.test.js) mógł porównać wynik z plikami w repozytorium.

import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

// ---------- Zmienne CSS ----------

// Opisy dla ludzi i dane, które nie są wartościami CSS (np. nazwa kształtu, licencja), pomijamy.
const WARTOSC_CSS = /^(#[0-9A-F]{6}|cubic-bezier\(.+\)|ease(-in|-out)?|\d+% \d+%)$/i;
const BEZ_JEDNOSTKI = /^(waga|krycie.*|wysokoscLinii|proporcje|warstwa)$/;

function jednostka(sciezka) {
  if (sciezka.some((k) => BEZ_JEDNOSTKI.test(k))) return "";
  if (sciezka.some((k) => /^ms[A-Z]|Ms$/.test(k))) return "ms";
  return "px";
}

function zmienne(wezel, sciezka, zapasy) {
  if (typeof wezel === "object") {
    return Object.entries(wezel).flatMap(([klucz, w]) =>
      klucz.startsWith("$") || klucz === "wagi" ? [] : zmienne(w, [...sciezka, klucz], zapasy));
  }
  let wartosc = null;
  if (typeof wezel === "number") wartosc = `${wezel}${jednostka(sciezka)}`;
  else if (sciezka.at(-1) === "rodzina") wartosc = `"${wezel}", ${zapasy[wezel].zapas}`;
  else if (typeof wezel === "string" && WARTOSC_CSS.test(wezel)) wartosc = wezel;
  return wartosc === null ? [] : [`  --${sciezka.join("-")}: ${wartosc};`];
}

// ---------- Czcionki ----------

const PODZBIORY = {
  latin: "U+0-FF, U+131, U+152-153, U+2BB-2BC, U+2C6, U+2DA, U+2DC, U+2013-2014, U+2018-201A, U+201C-201E, U+2022, U+2026, U+2039-203A, U+20AC, U+2122, U+2212",
  "latin-ext": "U+100-130, U+132-151, U+154-24F, U+1E00-1EFF",
};
const RODZINY = ["Fraunces", "Nunito Sans"];
const pakiet = (rodzina) => rodzina.toLowerCase().replace(" ", "-");

export function plikiCzcionek(tokeny) {
  return RODZINY.flatMap((rodzina) =>
    tokeny.typografia.czcionki[rodzina].wagi.flatMap((waga) =>
      Object.keys(PODZBIORY).map((podzbior) => ({
        rodzina, waga, podzbior, plik: `${pakiet(rodzina)}-${podzbior}-${waga}-normal.woff2`,
      }))));
}

export function zbudujCss(tokeny) {
  const { czcionki } = tokeny.typografia;
  const kroje = plikiCzcionek(tokeny).map(({ rodzina, waga, podzbior, plik }) => `@font-face {
  font-family: "${rodzina}";
  font-weight: ${waga};
  font-display: ${czcionki.fontDisplay};
  src: url("/fonts/${plik}") format("woff2");
  unicode-range: ${PODZBIORY[podzbior]};
}
`);
  return `/* Plik wygenerowany z docs/design/tokeny.json: npm run tokeny. Nie zmieniaj ręcznie. */

${kroje.join("\n")}
:root {
${zmienne(tokeny, [], czcionki).join("\n")}
}
`;
}

// ---------- Ikony ----------

// Kod funkcji rysującej z mockupu, od „function NAZWA(” do pasującej klamry.
function funkcja(html, nazwa) {
  const start = html.indexOf(`function ${nazwa}(`);
  if (start === -1) throw new Error(`W mockupie nie ma funkcji ${nazwa}`);
  let poziom = 0;
  for (let i = html.indexOf("{", start); i < html.length; i++) {
    if (html[i] === "{") poziom += 1;
    if (html[i] === "}" && --poziom === 0) return html.slice(start, i + 1);
  }
  throw new Error(`Funkcja ${nazwa} w mockupie nie ma końca`);
}

function zamien(tekst, stare, nowe) {
  if (!tekst.includes(stare)) throw new Error(`Mockup się zmienił: nie znaleziono ${stare}`);
  return tekst.replaceAll(stare, nowe);
}

export function zbudujIkony(html) {
  const NAZWY = ["GLYPH", "NOGO", "HAND", "PAIR", "CLOSEX", "BACKX", "GEAR", "DIE", "fig"];
  // Kolory interfejsu zamieniamy na currentColor; kształty liczy kod mockupu.
  const rysuj = new Function(`
    const INK = "currentColor", TH = { ink: INK, chipInk: INK, panel: "none", acc: "none" };
    const SEC = TH, PRESS = TH, REG = [];
    const CATN = Array(6).fill(["", "", INK]);
    ${html.match(/^const SHAPE=.*$/m)[0]}
    ${NAZWY.map((n) => funkcja(html, n)).join("\n")}
    return { ${NAZWY.join(", ")} };
  `)();

  const bezPrzycisku = (s) => s.replace(/<rect data-btn="1"[^>]*\/>/, "");
  const w = (przeksztalcenie, tresc) => `<g transform="${przeksztalcenie}">${tresc}</g>`;
  // Środek koła zębatego jest dziurą: pierścień o tych samych promieniach (7,5 i 3) zamiast koła w kolorze tła.
  const kolo = zamien(bezPrzycisku(rysuj.GEAR(-10, -10)),
    '<circle r="7.5" fill="currentColor"/><circle r="3" fill="none"/>',
    '<circle r="5.25" fill="none" stroke="currentColor" stroke-width="4.5"/>');
  // Postać z miejsca 0; kolory miejsca podaje komponent: --ubranie, --skora, --wlosy (tokeny postac.*).
  let postac = rysuj.fig(0, 0, 1, 0, false).replace(' data-fig="1" transform="translate(0,0) scale(1)" ', "");
  for (const [stare, nowe] of [["#1F6FA8", "var(--ubranie)"], ["#F2C9A0", "var(--skora)"], ["#3B2A1E", "var(--wlosy)"]]) {
    postac = zamien(postac, `fill="${stare}"`, `fill="${nowe}"`);
  }

  const KATEGORIE = ["egipt", "inkowie", "slowianie", "polinezja", "orient", "unikaty"];
  const znaki = [
    ...KATEGORIE.map((id, i) => [id, rysuj.GLYPH(i, 12, 12, 10)]),
    ["bloker", w("translate(5.8 1.5) scale(1.5)", rysuj.HAND(0, 0))],
    ["blokada", w("translate(2.4 -.8) scale(1.6)", rysuj.NOGO(0, 0))],
    ["wspolnik", w("translate(-1 -1.3)", rysuj.PAIR(0, 0))],
    ["ustawienia", kolo],
    ["zamknij", bezPrzycisku(rysuj.CLOSEX(-10, -10))],
    ["wroc", bezPrzycisku(rysuj.BACKX(-10, -10))],
    ...[1, 2, 3, 4, 5, 6].map((n) => [`kostka-${n}`, w("scale(.2)", rysuj.DIE(2, 2, 116, n))]),
  ].map(([id, tresc]) => [id, "0 0 24 24", tresc]);

  const symbole = [...znaki, ["postac", "-74 -142 148 144", postac]]
    .map(([id, viewBox, tresc]) => `<symbol id="${id}" viewBox="${viewBox}">${tresc.replace(/\n\s*/g, "")}</symbol>`);
  return `<!-- Plik wygenerowany z docs/design/zrodla/mockup.html: npm run tokeny. Nie zmieniaj ręcznie. -->
<svg xmlns="http://www.w3.org/2000/svg">
${symbole.join("\n")}
</svg>
`;
}

// ---------- Zapis ----------

function zapisz() {
  const repo = new URL("../", import.meta.url);
  const plik = (sciezka) => new URL(sciezka, repo);
  const czytaj = (sciezka) => readFileSync(plik(sciezka), "utf8");
  const tokeny = JSON.parse(czytaj("docs/design/tokeny.json"));

  writeFileSync(plik("public/tokeny.css"), zbudujCss(tokeny));
  writeFileSync(plik("public/ikony.svg"), zbudujIkony(czytaj("docs/design/zrodla/mockup.html")));
  copyFileSync(plik("docs/design/teksty.json"), plik("public/teksty.json"));
  mkdirSync(plik("public/fonts/"), { recursive: true });
  for (const { rodzina, plik: nazwa } of plikiCzcionek(tokeny)) {
    copyFileSync(plik(`node_modules/@fontsource/${pakiet(rodzina)}/files/${nazwa}`), plik(`public/fonts/${nazwa}`));
  }
  for (const r of RODZINY.map(pakiet)) {
    copyFileSync(plik(`node_modules/@fontsource/${r}/LICENSE`), plik(`public/fonts/OFL-${r}.txt`));
  }
  console.log("Gotowe: tokeny.css, teksty.json, ikony.svg i fonts/ w public/");
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) zapisz();
