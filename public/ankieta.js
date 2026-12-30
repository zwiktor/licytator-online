// Ankieta po partii: pasek pod tabelą wyników i kolejne strony. Szkic żyje w sessionStorage do następnej partii.

import { KODY, MAKS_TEKSTU, TEKSTY, WERSJA, doWyslania, ilePytan, nowySzkic, strona, zaznacz } from "./ankieta-model.js";
import { el, przycisk } from "./elementy.js";

const KLUCZ_SZKICU = "licytator.ankieta";
const KLUCZ_DOSW = "licytator-ankieta-doswiadczenie";
const KLUCZ_URZ = "licytator-urzadzenie";

function pamiec(magazyn, klucz, wartosc) {
  try {
    if (wartosc === undefined) return window[magazyn].getItem(klucz);
    window[magazyn].setItem(klucz, wartosc);
  } catch {}
  return null;
}

// Anonimowy identyfikator urządzenia: łączy ankiety jednej osoby, nie mówi, kto to jest.
function urzadzenie() {
  let id = pamiec("localStorage", KLUCZ_URZ);
  if (!id) {
    id = crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
    pamiec("localStorage", KLUCZ_URZ, id);
  }
  return id;
}

// otworz(): pokaż strony ankiety. odswiez(): narysuj bieżącą stronę od nowa.
export function utworzAnkiete({ t, klucz, wyslij, otworz, odswiez }) {
  let szkic = null;
  try {
    szkic = JSON.parse(pamiec("sessionStorage", KLUCZ_SZKICU));
  } catch {}
  if (szkic?.klucz !== klucz) szkic = nowySzkic(klucz, { pytajDosw: !pamiec("localStorage", KLUCZ_DOSW), losuj: Math.random });
  const zapisz = () => pamiec("sessionStorage", KLUCZ_SZKICU, JSON.stringify(szkic));

  const pomin = () => wyslij({ typ: "ankieta-pomin", wersja: WERSJA, urzadzenie: urzadzenie() });
  const wyslijOdpowiedzi = () => {
    wyslij({ typ: "ankieta", wersja: WERSJA, odpowiedzi: doWyslania(szkic.odp), urzadzenie: urzadzenie() });
  };

  // Przyciski odpowiedzi jednego pytania. poWyborze: w pasku pierwsza odpowiedź otwiera ankietę.
  function odpowiedzi(pole, poWyborze) {
    const kody = pole === "niejasne" ? szkic.kolejnosc : KODY[pole];
    const wybrana = (kod) => (pole === "niejasne" ? szkic.odp.niejasne.includes(kod) : szkic.odp[pole] === kod);
    const guziki = kody.map((kod) => {
      const i = KODY[pole].indexOf(kod);
      const napis = t(`ankieta.odpowiedzi.${pole}.${i}`);
      const tresc = pole === "niejasne" ? [el("span", "bez-poziomu", napis), el("span", "tylko-poziom", t(`ankieta.odpowiedzi.niejasneKrotko.${i}`))] : napis;
      return [kod, przycisk("drugorzedny", tresc, { klik: () => wybierz(kod) })];
    });
    const wybierz = (kod) => {
      // W pasku dotknięcie zaznaczonej odpowiedzi tylko wraca do ankiety; na stronach ją cofa.
      if (!poWyborze || !wybrana(kod)) szkic.odp = zaznacz(szkic.odp, pole, kod);
      zapisz();
      stany();
      poWyborze?.();
    };
    const stany = () => guziki.forEach(([kod, b]) => b.setAttribute("aria-pressed", String(wybrana(kod))));
    stany();
    const grupa = el("div", `ank-odpowiedzi ank-${pole}`, ...guziki.map(([, b]) => b));
    grupa.setAttribute("role", "group");
    grupa.setAttribute("aria-label", t(`ankieta.pytania.${pole}`));
    return grupa;
  }

  function poleTekstowe(pole) {
    const tekst = el("textarea", "pole");
    tekst.rows = 1;
    tekst.maxLength = MAKS_TEKSTU;
    tekst.placeholder = t("ankieta.odpowiedzKrotko");
    tekst.value = szkic.odp[pole] ?? "";
    const licznik = el("span", "ank-znaki");
    const policz = () => (licznik.textContent = t("ankieta.znaki", { n: tekst.value.length }));
    policz();
    tekst.oninput = () => {
      szkic.odp = { ...szkic.odp, [pole]: tekst.value };
      zapisz();
      policz();
    };
    return el("label", "ank-pytanie ank-tekst", el("span", "ank-tresc", t(`ankieta.pytania.${pole}`)), tekst, licznik);
  }

  return {
    // Dopiero gdy serwer przyjął odpowiedzi: o doświadczenie pytamy raz na urządzenie.
    wyslana() {
      if (szkic.pytajDosw) pamiec("localStorage", KLUCZ_DOSW, "1");
    },
    pola: (pion) => strona(szkic, pion).pola,
    pasek() {
      return el("div", "panel-jasny ank-pasek",
        el("div", "bez-pionu", el("div", "ank-tresc", t("ankieta.pasek")),
          el("div", "ank-rzad", odpowiedzi("ocena", otworz), przycisk("drugorzedny", t("ankieta.pominKrotko"), { klik: pomin }))),
        el("div", "tylko-pion", el("div", "ank-tresc", t("ankieta.naglowekPion")),
          el("div", "ank-rzad", przycisk("drugorzedny", t("ankieta.wypelnij"), { klik: otworz }), przycisk("drugorzedny", t("ankieta.pominKrotko"), { klik: pomin })),
          el("div", "ank-info", t("ankieta.krotkich", { n: ilePytan(szkic) }))));
    },
    // Tytuł z licznikiem rysuje ekran końca partii.
    strona(pion) {
      const s = strona(szkic, pion);
      const jedno = s.od === s.do;
      const dalej = () => {
        szkic.od = s.nastepna;
        zapisz();
        odswiez();
      };
      const info = s.pola[0] === "niejasne" ? [el("span", "bez-poziomu", t("ankieta.nicOdznacza")), el("span", "tylko-poziom", t("ankieta.nicTelefon"))] : TEKSTY.includes(s.pola[0]) ? null : [t("ankieta.nieobowiazkoweDlugie")];
      return {
        licznik: jedno ? t("ankieta.licznikJedno", { n: s.od, z: s.z }) : t("ankieta.licznik", s),
        tresc: el("div", "panel-jasny ank-strona",
          ...s.pola.map((pole) => (TEKSTY.includes(pole) ? poleTekstowe(pole) : el("div", "ank-pytanie", el("div", "ank-tresc", t(`ankieta.pytania.${pole}`)), odpowiedzi(pole)))),
          info && el("div", "ank-info", ...info)),
        przyciski: [
          przycisk("drugorzedny", t("ankieta.pomin"), { klik: pomin }),
          s.nastepna === null ? przycisk("glowny", t("ankieta.wyslij"), { klik: wyslijOdpowiedzi }) : przycisk("glowny", t("ankieta.dalej"), { klik: dalej }),
        ],
      };
    },
  };
}
