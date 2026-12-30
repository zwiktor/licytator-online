// Karta przedmiotu bez ilustracji (docs/design/karta.md): SVG w bazie 378×528, wariant pełny albo kompaktowy.
// Wielkość pisma zależy od skali, żeby nazwa miała na ekranie co najmniej 14 px.

const SVG = "http://www.w3.org/2000/svg";
const KOMPAKT_PONIZEJ = 0.45;
const PODPIS_OD = 0.28; // mniejsza karta ma samą nazwę
const SZER_LITERY = 0.6; // średnia szerokość litery Fraunces 900 względem wielkości pisma

function wezel(nazwa, atrybuty, tekst) {
  const e = document.createElementNS(SVG, nazwa);
  for (const [k, v] of Object.entries(atrybuty)) e.setAttribute(k, v);
  if (tekst !== undefined) e.textContent = tekst;
  return e;
}

export function zawin(nazwa, maks) {
  const linie = [""];
  for (const slowo of nazwa.split(" ")) {
    const ostatnia = linie.at(-1);
    if (ostatnia && `${ostatnia} ${slowo}`.length > maks) linie.push(slowo);
    else linie[linie.length - 1] = ostatnia ? `${ostatnia} ${slowo}` : slowo;
  }
  return linie;
}

// Zakryta karta rundy 3: nic nie zdradza, serwer nie podaje nawet jej kategorii.
function rysujRewers(skala, t) {
  const svg = wezel("svg", { class: "karta-przedmiotu karta-rewers", viewBox: "-4 -4 386 536", width: 386 * skala, height: 536 * skala, role: "img", "aria-label": t("a11y.zakryta") });
  svg.append(
    wezel("rect", { width: 378, height: 528, rx: 18, fill: "var(--kolor-przycisk-plus50-tlo)", stroke: "var(--kolor-akcent-zloto)", "stroke-width": 8 }),
    wezel("rect", { x: 28, y: 28, width: 322, height: 472, rx: 10, fill: "none", stroke: "var(--kolor-akcent-zloto)", "stroke-width": 3, "stroke-dasharray": "12 9" }),
    wezel("text", { x: 189, y: 318, "text-anchor": "middle", class: "karta-nazwa karta-znak", "font-size": 150 }, "?"),
  );
  return svg;
}

export function rysujKarte({ kategoria, nazwa, zakryta }, skala, t) {
  if (zakryta) return rysujRewers(skala, t);
  const kolor = (co) => `var(--kolor-kategoria-${kategoria}-${co})`;
  const kompakt = skala < KOMPAKT_PONIZEJ;
  const najdluzsze = Math.max(...nazwa.split(" ").map((s) => s.length));
  const pismo = Math.min(70, Math.max(34, 15 / skala), 334 / (najdluzsze * SZER_LITERY));
  const linie = zawin(nazwa, kompakt ? Math.max(5, Math.min(14, Math.floor(320 / (pismo * 0.62)))) : 16);
  const wiersz = pismo * 1.3;
  const pole = (y, h, reszta) => wezel("rect", { x: 18, y, width: 342, height: h, rx: 8, ...reszta });
  const symbol = (x, y, r, reszta = {}) => wezel("use", { href: `/ikony.svg#${kategoria}`, x: x - r * 1.2, y: y - r * 1.2, width: r * 2.4, height: r * 2.4, color: kolor("kolor"), ...reszta });
  const napis = (y, wielkosc, klasa, tekst) => wezel("text", { x: 189, y, "text-anchor": "middle", class: klasa, "font-size": wielkosc }, tekst);
  const nazwaOd = (srodek) => linie.map((l, i) => napis(srodek - ((linie.length - 1) * wiersz) / 2 + pismo * 0.35 + i * wiersz, pismo, "karta-nazwa", l));
  const nazwaKategorii = t(`kategoria.mianownik.${kategoria}`);

  const svg = wezel("svg", { class: "karta-przedmiotu", viewBox: "-4 -4 386 536", width: 386 * skala, height: 536 * skala, role: "img", "aria-label": `${nazwa}, ${nazwaKategorii}` });
  svg.append(
    wezel("rect", { width: 378, height: 528, rx: 18, fill: kolor("ciemny"), stroke: "var(--kolor-akcent-zloto)", "stroke-width": 8 }),
    pole(18, 60, { fill: kolor("kolor") }),
    wezel("circle", { cx: 54, cy: 48, r: 22, fill: kolor("jasny") }),
    symbol(54, 48, 13),
  );
  if (kompakt) {
    const podpis = 14 / skala;
    svg.append(pole(96, 414, { fill: kolor("jasny") }), ...nazwaOd(96 + (414 - (skala >= PODPIS_OD ? podpis * 1.2 : 0)) / 2));
    if (skala >= PODPIS_OD) {
      svg.append(
        wezel("rect", { x: 30, y: 510 - podpis * 1.9, width: 318, height: 3, fill: kolor("kolor"), opacity: 0.5 }),
        napis(510 - podpis * 0.55, podpis, "karta-podpis", nazwaKategorii),
      );
    }
    return svg;
  }
  const wysNazwy = Math.max(90, linie.length * wiersz + 26);
  const gora = 98 + wysNazwy;
  const wysPola = 410 - gora;
  const opis = Math.max(26, 14 / skala);
  const opisOd = 420 + (90 - 2.3 * opis) / 2;
  svg.append(
    pole(88, wysNazwy, { fill: kolor("jasny") }),
    ...nazwaOd(88 + wysNazwy / 2),
    pole(gora, wysPola, { fill: kolor("ciemny"), stroke: kolor("kolor"), "stroke-width": 3 }),
    symbol(189, gora + wysPola / 2, Math.min(60, wysPola / 2 - 16), { opacity: 0.55 }),
    pole(420, 90, { fill: kolor("jasny") }),
    napis(opisOd + opis * 0.95, opis, "karta-podpis", nazwaKategorii),
    napis(opisOd + opis * 2.2, opis, "karta-podpis", t(`efekt.krotko.${kategoria}`)),
  );
  return svg;
}
