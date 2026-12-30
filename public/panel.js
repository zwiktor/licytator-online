// Panele ekranu licytacji, wersja przejściowa: tyle, żeby w rundzie 1 dało się używać Wiedzy, Blokera i skrótów
// testowych. Bloker z wyborem celu na stole zastąpi ją w kroku 4, a pełne panele w kroku 5.

import { el, ikona, przycisk } from "./elementy.js";

export function utworzPanele(ekran, { t, wyslij, stan }) {
  let otwarty = null; // nazwa panelu
  let powrot = null; // przycisk, który go otworzył
  const naglowek = el("h2", "panel-tytul");
  naglowek.tabIndex = -1;
  const tresc = el("div", "panel-tresc");
  const zamknijGuzik = przycisk("drugorzedny", ikona("zamknij"), { etykieta: t("a11y.zamknij"), klik: () => zamknij() });
  const panel = el("div", "panel", el("div", "panel-naglowek", naglowek, zamknijGuzik), tresc);
  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-modal", "false");

  const TYTULY = { wiedza: "wiedza.tytul", bloker: "bloker.wybierz", skroty: "test.tytul" };

  const RYSUJ = {
    wiedza: ({ partia, miejsca }) => partia.mojaWiedza.flatMap((w) => {
      const kategoria = t(`kategoria.mianownik.${w.kategoria}`);
      const wspolna = w.rodzaj === "wspolna";
      const znak = ikona(w.kategoria);
      znak.style.color = `var(--kolor-kategoria-${w.kategoria}-kolor)`;
      return [
        el("div", "panel-grupa", znak, el("span", null, t(wspolna ? "wiedza.wspolna" : "wiedza.specjalnosc", { kategoria }))),
        el("div", "panel-dopisek", wspolna ? t("wiedza.wspolnik", { imie: miejsca[w.wspolnik].pseudonim }) : t("wiedza.tylkoTy")),
        ...w.pozycje.map((x) => {
          const naStole = partia.licytacja?.karty.some((k) => k.lot === x.lot);
          return el("div", `panel-wiersz ${naStole ? "na-stole" : ""}`, el("span", null, x.nazwa), el("span", null, t("wspolne.kwota", { kwota: x.wartosc })));
        }),
      ];
    }),
    bloker: ({ partia, miejsca, ty }) => miejsca.flatMap((m, i) => {
      if (i === ty) return [];
      const zajety = partia.licytacja.blokady.some((b) => b.kogo === i);
      return [przycisk("bloker", zajety ? `${m.pseudonim}: ${t("bloker.juzTelefon")}` : m.pseudonim, {
        wylaczony: zajety,
        klik: () => {
          wyslij({ typ: "blokuj", cel: i });
          zamknij();
        },
      })];
    }),
    skroty: ({ partia }) => [
      ["test.dalej", { typ: "test-dalej" }, false],
      ["test.doR2", { typ: "test-runda", runda: 2 }, partia.runda >= 2],
      ["test.doR3", { typ: "test-runda", runda: 3 }, partia.runda >= 3],
      ["test.zakoncz", { typ: "test-koniec" }, false],
    ].map(([klucz, akcja, wylaczony]) => przycisk("glowny", t(klucz), { wylaczony, klik: () => wyslij(akcja) }))
      .concat(el("div", "panel-dopisek", t("test.pominiete"))),
  };

  function odswiez() {
    if (!otwarty) return;
    const s = stan();
    const jaZablokowany = s.partia.licytacja?.blokady.some((b) => b.kogo === s.ty);
    if (otwarty === "bloker" && (!s.partia.licytacja || jaZablokowany || s.partia.gracze[s.ty].bloker !== "gotowy")) return zamknij();
    // Bez zmian treści nie podmieniamy przycisków: stan może przyjść w trakcie dotknięcia.
    const nowa = el("div", null, ...RYSUJ[otwarty](s));
    if (nowa.innerHTML !== tresc.innerHTML) tresc.replaceChildren(...nowa.childNodes);
  }

  function zamknij() {
    if (!otwarty) return;
    otwarty = null;
    delete ekran.dataset.panel;
    panel.remove();
    if (powrot?.isConnected) powrot.focus({ preventScroll: true });
  }

  return {
    zamknij,
    odswiez,
    przelacz(nazwa) {
      if (otwarty === nazwa) return zamknij();
      if (!otwarty) powrot = document.activeElement;
      otwarty = nazwa;
      ekran.dataset.panel = nazwa;
      naglowek.textContent = t(TYTULY[nazwa]);
      tresc.className = `panel-tresc panel-${nazwa}`;
      tresc.replaceChildren();
      ekran.append(panel);
      odswiez();
      naglowek.focus({ preventScroll: true });
    },
  };
}
