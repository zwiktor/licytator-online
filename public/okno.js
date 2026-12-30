// Okna na przyciemnionym ekranie: „Ustawienia”, „Jak grać”, efekt kategorii, potwierdzenia, brak połączenia.

import { el, ikona, przycisk } from "./elementy.js";
import { KATEGORIE, opiszPanel } from "./panel-model.js";
import { przelacznik, rysujOpis } from "./panel.js";
import { ustawienie, zapiszUstawienie } from "./ustawienia.js";

const otwarte = new Set();
// Zmiana ekranu (np. gospodarz rozpoczął partię): okna starego ekranu znikają razem z nasłuchem klawiszy.
export function zamknijOkna() {
  for (const zamknij of [...otwarte].reverse()) zamknij();
}

// Okno modalne: reszta ekranu jest nieczynna, Esc i × zamykają, fokus wraca tam, skąd przyszedł.
export function otworzOkno(ekran, { t, tytul, tresc, klasa = "", przyZamknieciu = () => {} }) {
  const powrot = document.activeElement;
  const naglowek = el("h2", "panel-tytul", tytul);
  naglowek.tabIndex = -1;
  const zamknijGuzik = przycisk("drugorzedny", ikona("zamknij"), { etykieta: t("a11y.zamknij"), klik: () => zamknij() });
  const okno = el("div", `nakladka-panel okno ${klasa}`, el("div", "panel-naglowek", naglowek, zamknijGuzik), el("div", "okno-tresc", ...tresc));
  okno.setAttribute("role", "dialog");
  okno.setAttribute("aria-modal", "true");
  okno.setAttribute("aria-label", tytul);
  const nakladka = el("div", "nakladka", okno);
  const pod = [...ekran.children].filter((e) => !e.inert);
  for (const e of pod) e.inert = true;
  ekran.append(nakladka);
  naglowek.focus({ preventScroll: true });
  const klawisz = (e) => {
    if (e.key !== "Escape" || nakladka.inert) return;
    e.stopImmediatePropagation();
    zamknij();
  };
  document.addEventListener("keydown", klawisz, true);

  function zamknij() {
    if (!otwarte.delete(zamknij)) return;
    document.removeEventListener("keydown", klawisz, true);
    nakladka.remove();
    for (const e of pod) e.inert = false;
    if (powrot?.isConnected) powrot.focus({ preventScroll: true });
    przyZamknieciu();
  }
  otwarte.add(zamknij);
  return zamknij;
}

export function oknoEfektu(ekran, t, stan, kategoria) {
  const o = opiszPanel({ nazwa: "efekt", kategoria }, stan, t);
  return otworzOkno(ekran, { t, tytul: o.tytul, klasa: "okno-efektu", tresc: rysujOpis(o) });
}

// Przyciski sześciu kategorii; każdy otwiera okno efektu albo to, co poda klik.
export function przyciskiKategorii(t, klik) {
  return KATEGORIE.map((kategoria) => {
    const znak = ikona(kategoria);
    znak.style.color = `var(--kolor-kategoria-${kategoria}-kolor)`;
    const nazwa = t(`kategoria.mianownik.${kategoria}`);
    return przycisk("zakladka", [znak, el("span", "nazwa-kategorii", nazwa)], { etykieta: t("a11y.efekt", { kategoria: nazwa }), klik: () => klik(kategoria) });
  });
}

const DZIALY = ["cel", "przebieg", "licytacja", "wiedza", "bloker"];

export function oknoJakGrac(ekran, t, stan) {
  return otworzOkno(ekran, {
    t,
    tytul: t("lobby.jakGrac"),
    klasa: "okno-jak-grac",
    tresc: [
      ...DZIALY.map((dzial) => el("section", null,
        el("h3", null, t(`jakGrac.${dzial}.0`)),
        el("p", "dlugo", t(`jakGrac.${dzial}.1`)),
        el("p", "krotko", t(`jakGracKrotko.${dzial}`)))),
      el("section", null, el("h3", null, t("gra.efekty")), el("div", "panel-kategorie", ...przyciskiKategorii(t, (kat) => oknoEfektu(ekran, t, stan(), kat)))),
    ],
  });
}

// „Duży” powiększa tekst w panelach, oknach, lobby i ustawieniach od razu.
export function zastosujRozmiar() {
  document.documentElement.dataset.rozmiar = ustawienie("rozmiar");
}

export function oknoUstawien(ekran, t, { pseudonim, naPseudonim }) {
  const pole = el("input", "pole");
  pole.type = "text";
  pole.maxLength = 20;
  pole.autocomplete = "nickname";
  pole.value = pseudonim;
  pole.oninput = () => naPseudonim(pole.value);
  const rozmiary = ["normalny", "duzy"].map((rozmiar) => {
    const b = przycisk("drugorzedny", t(`ustawienia.${rozmiar}`), { klik: () => { zapiszUstawienie("rozmiar", rozmiar); zastosujRozmiar(); odswiez(); } });
    return [rozmiar, b];
  });
  const odswiez = () => rozmiary.forEach(([rozmiar, b]) => b.setAttribute("aria-pressed", String(ustawienie("rozmiar") === rozmiar)));
  odswiez();
  const jezyk = przycisk("drugorzedny", t("ustawienia.polski"));
  jezyk.setAttribute("aria-pressed", "true");
  const zamknij = otworzOkno(ekran, {
    t,
    tytul: t("ustawienia.tytul"),
    klasa: "okno-ustawien",
    tresc: [
      el("label", "ust-pseudonim", el("span", "etykieta", t("ustawienia.pseudonim")), pole, el("span", "dopisek", t("ustawienia.pseudonimInfo"))),
      el("div", "ust-dzwiek", el("div", "etykieta", t("ustawienia.dzwiekIWibracje")), przelacznik("dzwiek", t("ustawienia.dzwiek")), przelacznik("wibracje", t("ustawienia.wibracje"))),
      el("div", "ust-rozmiar", el("div", "etykieta", t("ustawienia.rozmiar")), el("div", "rzad", ...rozmiary.map(([, b]) => b))),
      el("div", "ust-jezyk", el("div", "etykieta", t("ustawienia.jezyk")), el("div", "rzad", jezyk, el("span", "dopisek", t("ustawienia.inneWkrotce")))),
      el("div", "ust-gotowe", przycisk("glowny", t("ustawienia.gotowe"), { klik: () => zamknij() }), el("span", "dopisek", t("ustawienia.odRazu"))),
    ],
  });
  return zamknij;
}

// Brak własnego połączenia: ekran zamrożony, na środku ile sekund ma to, co widać.
export function utworzRozlaczenie(ekran, t) {
  const stan = el("div", "rozlaczenie-stan");
  const okno = el("div", "rozlaczenie", el("div", "rozlaczenie-okno", el("div", "rozlaczenie-tytul", t("polaczenie.tytul")), el("div", null, t("polaczenie.opis")), stan));
  okno.setAttribute("role", "alert");
  let zegar = null;
  let pod = []; // pod oknem nic nie działa, także z klawiatury
  return {
    pokaz(odebrany) {
      clearInterval(zegar);
      const odswiez = () => (stan.textContent = t("polaczenie.stan", { s: Math.round((performance.now() - odebrany) / 1000) }));
      odswiez();
      zegar = setInterval(odswiez, 1_000);
      if (!okno.isConnected) pod = [...ekran.children].filter((e) => !e.inert);
      for (const e of pod) e.inert = true;
      ekran.append(okno);
    },
    ukryj() {
      clearInterval(zegar);
      for (const e of pod) e.inert = false;
      pod = [];
      okno.remove();
    },
  };
}
