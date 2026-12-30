// Przygotowanie: minuta na karty wiedzy. Panel „Twoja wiedza” jest od razu otwarty; efekt kategorii zajmuje jego miejsce.

import { graj } from "./dzwiek.js";
import { el, przycisk } from "./elementy.js";
import { postac } from "./lobby.js";
import { oknoJakGrac, przyciskiKategorii } from "./okno.js";
import { utworzPanele } from "./panel.js";
import { utworzEkranPelny } from "./uklad.js";

const CZAS_MS = 60_000;
const MS_ODPOWIEDZ = 3_000;
const MS_PODWOJNE = 500; // podwójne dotknięcie nie cofa gotowości

export function utworzPrzygotowanie(kontener, { t, kod, wyslij }) {
  const { ekran, usun } = utworzEkranPelny(kontener, "ekran-przygotowania");
  let stan = null;
  let odebrany = 0;
  let klatka = null;
  let narysowani = "";
  let zajetyDo = -Infinity;

  const panele = utworzPanele(ekran, {
    t,
    wyslij,
    stan: () => stan,
    naZmiane(panel) {
      wiedza.setAttribute("aria-expanded", String(panel?.nazwa === "wiedza"));
      skroty.setAttribute("aria-expanded", String(panel?.nazwa === "skroty"));
      // Po zamknięciu efektu wraca Wiedza: to ona jest tu najważniejsza.
      if (!panel && ostatni && ostatni !== "wiedza" && stan.ty >= 0) queueMicrotask(() => panele.otwarty() ?? panele.pokaz({ nazwa: "wiedza" }));
      ostatni = panel?.nazwa ?? null;
    },
  });
  let ostatni = null;

  const wiedza = przycisk("drugorzedny", t("wiedza.przycisk"), { klik: () => panele.przelacz({ nazwa: "wiedza" }) });
  const skroty = przycisk("drugorzedny", t("test.skroty"), { klik: () => panele.przelacz({ nazwa: "skroty" }) });
  const jakGrac = przycisk("drugorzedny", t("lobby.jakGrac"), { klik: () => oknoJakGrac(ekran, t, () => stan) });
  const sekundy = el("span");
  const zegar = el("div", "zegar", sekundy);
  zegar.setAttribute("role", "timer");
  const scenariusz = el("div", "prz-scenariusz");
  const start = el("div", "dopisek");
  const gracze = el("div", "prz-gracze");
  const gotowe = przycisk("glowny", t("przygotowanie.gotowe"), {
    klik() {
      // Jedno dotknięcie = jedna zmiana: czekamy na odpowiedź serwera, a po niej jeszcze pół sekundy.
      if (performance.now() < zajetyDo) return;
      zajetyDo = performance.now() + MS_ODPOWIEDZ;
      wyslij({ typ: stan.partia.przygotowanie.gotowi.includes(stan.ty) ? "cofnij-gotowosc" : "gotowy" });
    },
  });
  gotowe.onkeydown = (e) => { if (e.repeat) e.preventDefault(); }; // przytrzymany Enter
  const info = el("div", "dopisek prz-info");
  info.setAttribute("aria-live", "polite");

  ekran.append(
    el("div", "prz-naglowek", el("h1", "tytul-ekranu", el("span", "dlugo", t("przygotowanie.tytul", { kod })), el("span", "krotko", t("przygotowanie.tytulKrotko", { kod }))), info),
    el("div", "rzad prz-przyciski", jakGrac, wiedza, skroty),
    zegar,
    el("div", "prz-opis", scenariusz, start),
    gracze,
    el("div", "prz-kategorie", el("div", "etykieta", t("przygotowanie.kategorie")), el("div", "panel-kategorie", ...przyciskiKategorii(t, (kategoria) => panele.pokaz({ nazwa: "efekt", kategoria })))),
    el("div", "prz-gotowe", gotowe),
  );

  const klawisz = (e) => {
    if (e.key === "Escape") panele.zamknij();
    else if (e.key.toUpperCase() === t("klawisze.wiedza") && !e.repeat && stan?.ty >= 0 && !ekran.querySelector(".nakladka, .rozlaczenie")) panele.przelacz({ nazwa: "wiedza" });
  };
  document.addEventListener("keydown", klawisz);

  function tykaj() {
    cancelAnimationFrame(klatka);
    const krok = () => {
      const ms = Math.max(0, stan.partia.przygotowanie.pozostaloMs - (performance.now() - odebrany));
      const s = Math.ceil(ms / 1000);
      zegar.style.setProperty("--zostalo", ms / CZAS_MS);
      const napis = t("licytacja.sekundy", { s });
      if (sekundy.textContent !== napis) {
        sekundy.textContent = napis;
        zegar.setAttribute("aria-label", t("a11y.timer", { s }));
      }
      if (ms > 0) klatka = requestAnimationFrame(krok);
    };
    krok();
  }

  return {
    pokaz(nowy) {
      const pierwszy = !stan;
      stan = nowy;
      odebrany = performance.now();
      const { partia: p, miejsca, ty } = stan;
      const { gotowi } = p.przygotowanie;
      scenariusz.textContent = t("przygotowanie.scenariusz", { nr: p.scenariusz.nr, nazwa: p.scenariusz.nazwa });
      start.textContent = ty < 0 ? t("przygotowanie.ogladasz") : t("przygotowanie.start", { kwota: p.scenariusz.gotowkaStartowa });
      info.textContent = t("przygotowanie.info");
      const klucz = JSON.stringify([gotowi, miejsca]);
      if (klucz !== narysowani) {
        narysowani = klucz;
        gracze.replaceChildren(...miejsca.map((m, i) => el("div", "prz-gracz",
          postac(i, !gotowi.includes(i)),
          el("div", "miejsce-imie", i === ty ? t("wspolne.ty", { imie: m.pseudonim }) : m.pseudonim),
          el("div", `miejsce-rola${gotowi.includes(i) ? " zlota" : ""}`, t(gotowi.includes(i) ? "przygotowanie.statusGotowe" : m.online ? "przygotowanie.statusCzeka" : "polaczenie.offline")))));
      }
      const juz = gotowi.includes(ty);
      gotowe.hidden = ty < 0;
      if (juz !== gotowe.classList.contains("zrobione") || !gotowe.childElementCount) {
        if (gotowe.childElementCount) zajetyDo = performance.now() + MS_PODWOJNE;
        gotowe.classList.toggle("zrobione", juz);
        gotowe.replaceChildren(el("span", null, t(juz ? "przygotowanie.gotoweOk" : "przygotowanie.gotowe")), juz ? el("span", "prz-cofnij", t("przygotowanie.cofnij")) : "");
      }
      wiedza.hidden = ty < 0;
      skroty.hidden = !(stan.testowy && ty === 0);
      if (pierwszy && ty >= 0) panele.pokaz({ nazwa: "wiedza" });
      panele.odswiez();
      if (stan.zdarzenia?.some((z) => z.typ === "gotowy" && z.gracz === ty)) graj("wlasne");
      tykaj();
    },
    ekran,
    usun() {
      document.removeEventListener("keydown", klawisz);
      cancelAnimationFrame(klatka);
      usun();
    },
  };
}
