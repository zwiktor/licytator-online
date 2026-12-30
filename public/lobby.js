// Ekran lobby (gospodarz i gracz). Rysuje opis z lobby-model.js.

import { el, ikona, przycisk } from "./elementy.js";
import { opiszLobby } from "./lobby-model.js";
import { oknoJakGrac } from "./okno.js";
import { utworzEkranPelny } from "./uklad.js";

export function postac(miejsce, szary = false) {
  const p = ikona("postac");
  p.setAttribute("class", `postac${szary ? " szara" : ""}`);
  for (const co of ["ubranie", "skora", "wlosy"]) p.style.setProperty(`--${co}`, `var(--postac-${co}-${miejsce})`);
  return p;
}

export function utworzLobby(kontener, { t, kod, wyslij, testDozwolony, opusc }) {
  const { ekran, usun } = utworzEkranPelny(kontener, "ekran-lobby");
  let stan = null;
  let narysowane = "";
  const link = `${location.origin}/?t=${kod}`;
  const kopiuj = przycisk("drugorzedny", t("lobby.kopiujLink"), {
    async klik() {
      try {
        await navigator.clipboard.writeText(link);
        kopiuj.textContent = t("lobby.skopiowano");
        setTimeout(() => (kopiuj.textContent = t("lobby.kopiujLink")), 2_000);
      } catch {
        prompt(t("lobby.linkDoSkopiowania"), link);
      }
    },
  });
  const jakGrac = przycisk("drugorzedny", t("lobby.jakGrac"), { klik: () => oknoJakGrac(ekran, t, () => stan) });
  const naglowek = el("div", "lobby-naglowek");
  const tresc = el("div", "lobby-tresc");
  ekran.append(el("div", "pelny-tresc", naglowek, el("div", "rzad lobby-przyciski", jakGrac, kopiuj), tresc));

  function rysuj(o) {
    naglowek.replaceChildren(el("h1", "tytul-ekranu", o.tytul), o.plakietkaTestu ? el("span", "plakietka-testu", t("test.plakietka")) : "", el("div", "dopisek lobby-info", o.info));
    const s = o.scenariusz;
    const start = o.start && przycisk("glowny", t("lobby.rozpocznij"), { wylaczony: !o.start.gotowy, klik: () => wyslij({ typ: "start" }) });
    const testowy = o.testowy && el("input");
    if (testowy) {
      testowy.type = "checkbox";
      testowy.checked = o.testowy.wlaczony;
      testowy.dataset.klucz = "testowy";
      testowy.onchange = () => {
        wyslij({ typ: "testowy", wlaczony: testowy.checked });
        testowy.checked = o.testowy.wlaczony; // zmieni go dopiero odpowiedź serwera
      };
    }
    const aktywny = document.activeElement?.dataset?.klucz;
    const zKluczem = (e, klucz) => { e.dataset.klucz = klucz; return e; };
    tresc.replaceChildren(
      el("div", "miejsca", ...o.miejsca.map((m) => el("div", `miejsce${m.wolne ? " wolne" : ""}`,
        m.wolne ? el("div", "miejsce-rola", m.wolne) : postac(m.miejsce, m.szary),
        m.wolne ? null : el("div", "miejsce-imie", m.imie),
        m.wolne ? null : el("div", `miejsce-rola${m.gospodarz ? " zlota" : ""}`, m.rola),
        m.akcja ? zKluczem(przycisk("drugorzedny", m.akcja.napis, { klik: () => wyslij(m.akcja.wyslij) }), `bot-${m.miejsce}`) : null))),
      el("div", "lobby-scenariusz",
        el("div", "etykieta", t(s.wybor ? "lobby.scenariusz" : "lobby.scenariuszWybiera")),
        s.wybor ? el("div", "scenariusze", ...s.wybor.map(({ nr, napis, wybrany }) => {
          const b = zKluczem(przycisk("drugorzedny", napis, { klik: () => wyslij({ typ: "scenariusz", scenariusz: nr }) }), `scenariusz-${nr}`);
          b.setAttribute("aria-pressed", String(wybrany));
          return b;
        })) : el("div", "scenariusz-nazwa", s.nazwa),
        el("div", "dopisek", el("span", "dlugo", s.opis), el("span", "krotko", s.opisKrotko))),
      el("div", "lobby-dol",
        testowy ? el("label", "przelacznik", testowy, el("span", "dlugo", t("lobby.stolTestowy")), el("span", "krotko", t("lobby.stolTestowyKrotko"))) : null,
        o.start ? null : przycisk("drugorzedny", t("lobby.wyjdz"), { klik: opusc }),
        o.czekamy ? el("div", "lobby-czekamy", o.czekamy) : null,
        o.start?.brakuje ? el("div", "dopisek lobby-brakuje", el("span", "dlugo", o.start.brakuje), el("span", "krotko", o.start.brakujeKrotko)) : null,
        start ? zKluczem(start, "start") : null),
    );
    if (aktywny) tresc.querySelector(`[data-klucz="${aktywny}"]`)?.focus({ preventScroll: true });
  }

  return {
    pokaz(nowy) {
      const pierwszy = !stan;
      stan = nowy;
      const o = opiszLobby(stan, t, { kod, testDozwolony });
      const klucz = JSON.stringify(o);
      if (klucz !== narysowane) rysuj(o); // bez zmian nie podmieniamy przycisków pod palcem
      narysowane = klucz;
      if (pierwszy) {
        const tytul = naglowek.querySelector("h1");
        tytul.tabIndex = -1;
        tytul.focus({ preventScroll: true });
      }
    },
    ekran,
    usun,
  };
}
