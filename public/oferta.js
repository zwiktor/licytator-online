// Strefa akcji rundy 2: pole kwoty, −/+, „Złóż ofertę” z potwierdzeniem, zdania po złożeniu i panel widza dogrywki.
// Stałe elementy: stan z serwera, który przyjdzie w trakcie dotknięcia albo pisania, niczego nie podmienia.

import { el, przycisk } from "./elementy.js";

const NAJNIZSZA = 10;
const MS_NA_NAMYSL = 450; // „Tak, złóż” staje pod palcem: drugie dotknięcie z rozpędu nic nie składa
const ZMIANY = [-50, -10, 50, 20, 10]; // kolejność na ekranie: obok pola − −, w drugim rzędzie + + +

// zloz(kwota): wysyła ofertę; naZmiane(): trzeba odświeżyć komunikat nad czasem.
export function utworzOferte(strefy, { t, zloz, naZmiane }) {
  let akcja = { tryb: null };
  let kwota = NAJNIZSZA;
  let para = null; // oferta w ciemno dotyczy tej pary; nowa para zaczyna od najniższej kwoty
  let potwierdzam = false;
  let pytamOd = 0; // chwila pokazania pytania
  let wstrzymana = false; // trwa wybór celu Blokera

  const pole = el("input", "pole-kwoty");
  pole.type = "text";
  pole.inputMode = "numeric";
  pole.autocomplete = "off";
  pole.maxLength = 5;
  pole.setAttribute("aria-label", t("ciemno.pole"));
  const ramka = el("label", "ramka-kwoty", pole, el("span", null, t("ciemno.zl")));
  const zmiany = ZMIANY.map((o) => {
    const b = przycisk(o < 0 ? "drugorzedny" : "glowny", t(o < 0 ? "ciemno.mniej" : "ciemno.wiecej", { o: Math.abs(o) }), { klik: () => zmien(o) });
    b.classList.add(`zmiana${o < 0 ? "-mniej" : `-${o}`}`);
    return [o, b];
  });
  const guziki = zmiany.map(([, b]) => b);
  const formularz = el("div", "oferta-formularz", el("div", "oferta-rzad oferta-rzad-pola", ramka, ...guziki.slice(0, 2)), el("div", "oferta-rzad", ...guziki.slice(2)));
  const zlozGuzik = przycisk("glowny", t("ciemno.zloz"), { klik: () => ustawPotwierdzenie(true) });
  const wroc = przycisk("drugorzedny", t("ciemno.wroc"), { klik: () => ustawPotwierdzenie(false) });
  const tak = przycisk("glowny", t("ciemno.takZloz"), { klik: () => zlozPoNamysle() });
  const opis = el("div", "oferta-opis");

  const przytnij = (v) => Math.min(akcja.maks, Math.max(NAJNIZSZA, Math.floor(v / 10) * 10));
  const wpisana = () => przytnij(Number(pole.value) || 0);

  pole.oninput = () => {
    pole.value = pole.value.replace(/\D/g, "");
    kwota = wpisana();
    odswiez(false);
  };
  pole.onblur = () => odswiez();
  pole.onfocus = () => pole.select();

  function zlozPoNamysle() {
    if (!potwierdzam || wstrzymana || performance.now() - pytamOd < MS_NA_NAMYSL) return;
    zloz(kwota);
  }

  function zmien(o) {
    if (akcja.tryb !== "ciemno" || potwierdzam || wstrzymana) return;
    kwota = przytnij(kwota + o);
    odswiez();
  }

  function ustawPotwierdzenie(tak_) {
    if (akcja.tryb !== "ciemno" || wstrzymana) return;
    kwota = wpisana();
    potwierdzam = tak_;
    pytamOd = performance.now();
    odswiez();
    (tak_ ? tak : zlozGuzik).focus({ preventScroll: true });
    naZmiane();
  }

  function odswiez(zPolem = true) {
    if (zPolem) pole.value = String(kwota);
    const stoi = potwierdzam || wstrzymana;
    pole.disabled = stoi;
    ramka.classList.toggle("ostateczna", potwierdzam);
    for (const [o, b] of zmiany) b.disabled = stoi || przytnij(kwota + o) === kwota;
    zlozGuzik.disabled = wstrzymana;
    const przyciski = akcja.tryb !== "ciemno" ? [] : potwierdzam ? [wroc, tak] : [zlozGuzik];
    if (przyciski.length !== strefy.glowna.childElementCount || przyciski.some((b) => !b.isConnected)) strefy.glowna.replaceChildren(...przyciski);
  }

  return {
    get potwierdzam() { return potwierdzam; },
    // Zwraca true, gdy stan przerwał potwierdzanie (blokada albo koniec czasu).
    pokaz(nowa, klucz, wybieramCel) {
      const przerwane = potwierdzam && nowa.tryb !== "ciemno";
      if (klucz !== para) {
        para = klucz;
        kwota = NAJNIZSZA;
        potwierdzam = false;
      }
      akcja = nowa;
      wstrzymana = wybieramCel;
      if (akcja.tryb !== "ciemno" || wybieramCel) potwierdzam = false;
      if (!akcja.tryb) return przerwane; // wynik albo przerwa: strefa jest ukryta, jej układ zostaje
      if (akcja.tryb === "ciemno") kwota = przytnij(kwota);
      odswiez(document.activeElement !== pole);
      const zdania = (akcja.zdania ?? []).map((z) => el("div", "oferta-zdanie", z));
      const tresc = {
        ciemno: () => [formularz],
        zlozona: () => [el("div", "oferta-zlozona", akcja.kwota), ...zdania],
        opis: () => zdania,
        widz: () => [el("div", "widz", el("div", "widz-tytul", akcja.tytul), el("div", null, akcja.przegrana))],
      }[akcja.tryb]?.() ?? [];
      if (akcja.tryb === "ciemno" && formularz.isConnected) return przerwane;
      opis.replaceChildren(...tresc);
      if (!opis.isConnected) strefy.przebicia.append(opis);
      return przerwane;
    },
    // Runda 2 z klawiatury: ↑↓ ±10, Shift ±50, Enter składa i potwierdza, Esc wraca. true = klawisz obsłużony.
    klawisz(e) {
      if (akcja.tryb !== "ciemno" || wstrzymana) return false;
      if (e.key === "ArrowUp" || e.key === "ArrowDown") {
        e.preventDefault();
        zmien((e.key === "ArrowUp" ? 1 : -1) * (e.shiftKey ? 50 : 10));
        return true;
      }
      if (e.key === "Escape" && potwierdzam) {
        ustawPotwierdzenie(false);
        return true;
      }
      if (e.key === "Enter" && (!e.target.closest?.("button") || formularz.contains(e.target))) {
        e.preventDefault(); // inaczej ten sam Enter kliknąłby „Tak, złóż”, które właśnie dostaje fokus
        if (potwierdzam) zlozPoNamysle();
        else ustawPotwierdzenie(true);
        return true;
      }
      return false;
    },
  };
}
