// Małe klocki ekranów designu v1: element, ikona z ikony.svg, przycisk. Wygląd w elementy.css.

export function el(znacznik, klasa, ...dzieci) {
  const e = document.createElement(znacznik);
  if (klasa) e.className = klasa;
  e.append(...dzieci.filter((d) => d !== null && d !== undefined));
  return e;
}

export function ikona(nazwa) {
  const SVG = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("class", "ikona");
  svg.setAttribute("aria-hidden", "true");
  const use = document.createElementNS(SVG, "use");
  use.setAttribute("href", `/ikony.svg#${nazwa}`);
  svg.append(use);
  return svg;
}

// rodzaj: "glowny" | "drugorzedny" | "bloker"; etykieta (aria-label) jest potrzebna, gdy przycisk ma samą ikonę.
export function przycisk(rodzaj, tresc, { etykieta, wylaczony = false, klik } = {}) {
  const b = el("button", `przycisk przycisk-${rodzaj}`, ...[tresc].flat());
  b.type = "button";
  b.disabled = wylaczony;
  if (etykieta) b.setAttribute("aria-label", etykieta);
  if (klik) b.onclick = klik;
  return b;
}
