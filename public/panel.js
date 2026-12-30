// Panele przy stole: Wiedza, efekt kategorii, karty gracza, „Gra i ustawienia”, skróty testowe.
// Rysuje opis z panel-model.js. Niemodalne: licytacja działa dalej (docs/design/implementacja.md §5).

import { wyprobuj } from "./dzwiek.js";
import { el, ikona, przycisk } from "./elementy.js";
import { opiszPanel } from "./panel-model.js";
import { wlaczone, zapiszUstawienie } from "./ustawienia.js";

const znak = (kategoria) => {
  const i = ikona(kategoria);
  i.style.color = `var(--kolor-kategoria-${kategoria}-kolor)`;
  return i;
};

// Rysuje opis z panel-model.js. akcje: zakladka(n), kategoria(kat), wyslij(akcja). Używają go panele i okna.
export function rysujOpis(o, akcje = {}) {
  const zakladki = o.zakladki?.map(({ kategoria, wybrana, etykieta }, n) => {
    const z = przycisk("zakladka", znak(kategoria), { etykieta, klik: () => akcje.zakladka(n) });
    z.setAttribute("role", "tab");
    z.setAttribute("aria-selected", String(wybrana));
    return z;
  });
  const lista = zakladki && el("div", "panel-zakladki", ...zakladki);
  lista?.setAttribute("role", "tablist");
  const wstep = (o.glowny || o.dodatkowy) && el("div", "panel-wstep",
    lista ?? (o.ikona ? el("div", "panel-ikona", znak(o.ikona)) : null),
    el("div", null, o.glowny ? el("div", "panel-glowny", el("span", "dlugo", o.glowny), o.glownyKrotko ? el("span", "krotko", o.glownyKrotko) : null) : null, o.dodatkowy ? el("div", "panel-dopisek", o.dodatkowy) : null));
  return [
    wstep || null,
    o.wiersze?.length ? el("div", "panel-wiersze", ...o.wiersze.map((w) => el("div", `panel-wiersz${w.wyrozniony ? " wyrozniony" : ""}`,
      el("span", "panel-nazwa", ...(w.ikony ?? []).map(znak), w.nazwa), el("span", "panel-kwota", w.kwota)))) : null,
    o.akcje ? el("div", "panel-akcje", ...o.akcje.map(([napis, akcja, wylaczony]) => przycisk("glowny", napis, { wylaczony, klik: () => akcje.wyslij(akcja) }))) : null,
    ...(o.stopka ?? []).map((s) => el("div", "panel-dopisek panel-stopka", s)),
    o.kategorie ? el("div", "panel-kategorie", ...o.kategorie.map(({ kategoria, etykieta }) =>
      przycisk("zakladka", znak(kategoria), { etykieta, klik: () => akcje.kategoria(kategoria) }))) : null,
    o.przelaczniki ? el("div", "panel-przelaczniki", ...o.przelaczniki.map(([nazwa, napis]) => przelacznik(nazwa, napis))) : null,
  ].filter(Boolean);
}

// stan(): ostatni widok z serwera; naZmiane(nazwa | null): otwarto, przełączono albo zamknięto.
export function utworzPanele(ekran, { t, wyslij, stan, naZmiane = () => {} }) {
  let otwarty = null; // { nazwa, zakladka?, kategoria?, miejsce?, zGry? }
  let powrot = null; // przycisk, który go otworzył
  let narysowany = "";
  let akcjaOd = -Infinity; // skrót testowy działa najwyżej raz na sekundę
  const naglowek = el("h2", "panel-tytul");
  naglowek.tabIndex = -1;
  const tresc = el("div", "panel-tresc");
  const wroc = przycisk("drugorzedny", ikona("wroc"), { etykieta: t("a11y.wroc"), klik: () => pokaz({ nazwa: "gra" }) });
  const zamknijGuzik = przycisk("drugorzedny", ikona("zamknij"), { etykieta: t("a11y.zamknij"), klik: () => zamknij() });
  // „jeszcze 2 ↓”: ile wierszy jest pod krawędzią przewijanego panelu.
  const wiecej = el("div", "panel-wiecej");
  wiecej.setAttribute("aria-hidden", "true"); // czytnik ekranu czyta wszystkie wiersze
  const policzWiecej = () => {
    const dol = tresc.getBoundingClientRect().bottom + 6;
    const n = [...tresc.querySelectorAll(".panel-wiersz, .panel-stopka")].filter((w) => w.getBoundingClientRect().bottom > dol).length;
    wiecej.hidden = !n;
    wiecej.textContent = t("wiedza.wiecej", { n });
  };
  tresc.addEventListener("scroll", policzWiecej, { passive: true });
  new ResizeObserver(policzWiecej).observe(tresc);
  const panel = el("div", "panel", el("div", "panel-naglowek", naglowek, wiecej, wroc, zamknijGuzik), tresc);
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-modal", "false");
  panel.addEventListener("keydown", (e) => {
    if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
    const ile = otwarty?.nazwa === "wiedza" ? stan().partia.mojaWiedza.length : otwarty?.kategorie?.length ?? 0;
    if (ile < 2) return;
    przelaczZakladke(((otwarty.zakladka ?? 0) + (e.key === "ArrowRight" ? 1 : ile - 1)) % ile);
  });

  function wyslijRaz(akcja) {
    if (performance.now() - akcjaOd < 1_000) return;
    akcjaOd = performance.now();
    wyslij(akcja);
  }

  function przelaczZakladke(zakladka) {
    pokaz({ ...otwarty, zakladka });
    tresc.querySelector('[aria-selected="true"]')?.focus({ preventScroll: true });
  }

  function pokaz(nowy) {
    const inny = otwarty?.nazwa !== nowy.nazwa || otwarty?.miejsce !== nowy.miejsce;
    otwarty = nowy;
    ekran.dataset.panel = nowy.nazwa;
    odswiez();
    if (!panel.isConnected) ekran.append(panel);
    tresc.scrollTop = 0;
    if (inny) naglowek.focus({ preventScroll: true });
    naZmiane(nowy);
  }

  function odswiez() {
    if (!otwarty) return;
    const o = opiszPanel(otwarty, stan(), t);
    // Bez zmian treści nie podmieniamy przycisków: stan może przyjść w trakcie dotknięcia.
    const klucz = JSON.stringify(o);
    if (klucz === narysowany && panel.isConnected) return;
    narysowany = klucz;
    naglowek.textContent = o.tytul;
    wroc.hidden = !o.wroc;
    const mialFokus = tresc.contains(document.activeElement);
    tresc.className = `panel-tresc panel-${otwarty.nazwa}`;
    tresc.replaceChildren(...rysujOpis(o, {
      zakladka: przelaczZakladke,
      kategoria: (kategoria) => pokaz({ nazwa: "efekt", kategoria, zGry: true }),
      wyslij: wyslijRaz,
    }));
    policzWiecej();
    if (mialFokus) naglowek.focus({ preventScroll: true });
  }

  function zamknij() {
    if (!otwarty) return;
    const mialFokus = panel.contains(document.activeElement);
    otwarty = null;
    delete ekran.dataset.panel;
    panel.remove();
    if (mialFokus && powrot?.isConnected) powrot.focus({ preventScroll: true });
    naZmiane(null);
  }

  return {
    zamknij,
    pokaz,
    otwarty: () => otwarty,
    wstrzymaj: (tak) => (panel.inert = tak), // brak połączenia: panel zostaje otwarty, ale nic nie robi
    odswiez,
    // Nowa karta na stole: panel „i” pokazuje jej efekt. Efekt otwarty z „Gra i ustawienia” zostaje.
    nowaKarta(kategorie) {
      if (otwarty?.nazwa === "efekt" && !otwarty.zGry && kategorie.length) pokaz({ nazwa: "efekt", kategorie });
    },
    przelacz(nowy) {
      const tenSam = otwarty && ["nazwa", "miejsce"].every((k) => otwarty[k] === nowy[k]);
      if (tenSam && !otwarty.zGry) return zamknij();
      if (!panel.contains(document.activeElement)) powrot = document.activeElement;
      pokaz(nowy);
    },
  };
}

// Pole wyboru: obszar 44 px, kwadrat 24 px. Zmiana działa od razu i zostaje na urządzeniu.
export function przelacznik(nazwa, napis) {
  const pole = el("input");
  pole.type = "checkbox";
  pole.checked = wlaczone(nazwa);
  pole.onchange = () => {
    zapiszUstawienie(nazwa, pole.checked);
    if (pole.checked) wyprobuj(nazwa);
  };
  return el("label", "przelacznik", pole, napis);
}
