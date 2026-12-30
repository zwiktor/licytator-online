// Ekran licytacji w designie v1. Na razie szkielet (krok 2): strefy, stół i przyciski w trzech układach.
// Gracze, karta, wyniki i działanie przycisków dochodzą w kroku 3 – do tego czasu gra używa gra.js.

import { el, ikona, przycisk } from "./elementy.js";
import { STOLY } from "./uklad.js";

const PRZEBICIA = [50, 20, 10]; // kolejność na ekranie: +10 najbliżej kciuka

// stan: wiadomość „stan” z serwera; t: napisy; uklad: "pion" | "poziom" | "16x9".
export function rysujStol(strefy, stan, t, uklad) {
  const { partia: p, miejsca, ty } = stan;
  const l = p.licytacja;

  strefy.naglowek.replaceChildren(
    przycisk("drugorzedny", ikona("ustawienia"), { etykieta: t("a11y.ustawienia") }),
    przycisk("drugorzedny", t("wiedza.przycisk")),
    el("div", "tytul-rundy", t("gra.runda", { n: p.runda, i: p.indeks + 1, z: p.runda === 1 ? 8 : 4 })),
  );
  strefy.stol.replaceChildren(...obrusIKarta(uklad));

  const sekundy = Math.ceil(l.pozostaloMs / 1000);
  const czas = el("div", "czas", el("div", "czas-pasek"), el("div", "czas-sekundy", t("licytacja.sekundy", { s: sekundy })));
  czas.style.setProperty("--zostalo", l.pozostaloMs / l.czasMs);
  strefy.czas.replaceChildren(czas);

  strefy.cena.replaceChildren(el("div", "linia-ceny", liniaCeny(l, miejsca, ty, t)));
  strefy.przebicia.replaceChildren(...PRZEBICIA.map((o) => {
    const zmienne = { o, cena: (l.cena ?? 0) + o };
    const b = przycisk("glowny", [
      el("span", null, t("licytacja.przebijPion1", zmienne)),
      el("span", "po-przebiciu", t("licytacja.przebijPion2", zmienne)),
    ]);
    if (o === 50) b.classList.add("przebicie-50");
    return b;
  }));
  strefy.bloker.replaceChildren(przycisk("bloker", [ikona("bloker"), t("bloker.przycisk")]));
}

function liniaCeny(l, miejsca, ty, t) {
  if (l.cena === null) return t("licytacja.brakOfert");
  if (l.najwyzsza.gracz === ty) return t("licytacja.prowadzisz", { cena: l.cena });
  return t("licytacja.cena", { cena: l.cena, imie: miejsca[l.najwyzsza.gracz].pseudonim });
}

function obrusIKarta(uklad) {
  const { obrus, karta } = STOLY[uklad];
  const elipsa = el("div", "obrus");
  Object.assign(elipsa.style, {
    left: `${obrus.x - obrus.rx}px`, top: `${obrus.y - obrus.ry}px`, width: `${2 * obrus.rx}px`, height: `${2 * obrus.ry}px`,
  });
  // Miejsce na kartę 378×528 w skali układu; samą kartę rysuje krok 3.
  const miejsce = el("div", "miejsce-karty");
  Object.assign(miejsce.style, {
    left: `${karta.x}px`, top: `${karta.y}px`, width: `${378 * karta.skala}px`, height: `${528 * karta.skala}px`,
  });
  return [elipsa, miejsce];
}
