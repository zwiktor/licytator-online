// Co jest w panelach: Wiedza, efekt kategorii, karty gracza, „Gra i ustawienia”, skróty testowe.
// Czysta funkcja bez DOM: opiszPanel(panel, stan, t) → opis, który rysuje panel.js.
// panel: { nazwa, zakladka?, kategoria?, kategorie?, miejsce?, zGry? }; kategorie: efekty kart leżących na stole (para = zakładki)

import { odmiana } from "./teksty.js";

export const KATEGORIE = ["egipt", "inkowie", "slowianie", "polinezja", "orient", "unikaty"];
const STOPKA_EFEKTU = { egipt: "liczyPo", inkowie: "wyplata", slowianie: "nieuzyty", polinezja: "wszystkie", orient: "mniej", unikaty: "rzut" };
const KWOTA_EFEKTU = { egipt: "wspolne.kwota", inkowie: "efekt.wiersz.plus", polinezja: "efekt.wiersz.razyKarty", orient: "efekt.wiersz.minus", unikaty: "efekt.wiersz.razyRzut" };

// Kategorie odkrytych kart na stole, bez powtórzeń. Zakryta karta R3 niczego nie zdradza.
export const kategorieZeStolu = (partia) => [...new Set(naStole(partia).map((k) => k.kategoria))];

export function opiszPanel(panel, stan, t) {
  return OPISY[panel.nazwa](stan, t, panel);
}

const nazwaKategorii = (t, kat) => t(`kategoria.mianownik.${kat}`);
const naStole = (p) => (p?.licytacja?.karty ?? []).filter((k) => !k.zakryta);

const OPISY = {
  wiedza({ partia: p, miejsca }, t, { zakladka = 0 }) {
    const w = p.mojaWiedza[zakladka] ?? p.mojaWiedza[0];
    if (!w) return { tytul: t("wiedza.tytul") };
    const wspolna = w.rodzaj === "wspolna";
    const loty = new Set(naStole(p).map((k) => k.lot));
    return {
      tytul: t("wiedza.tytul"),
      zakladki: p.mojaWiedza.map((x) => ({
        kategoria: x.kategoria,
        wybrana: x === w,
        etykieta: t(`wiedza.${x.rodzaj === "wspolna" ? "wspolna" : "specjalnosc"}`, { kategoria: nazwaKategorii(t, x.kategoria) }),
      })),
      glowny: t(wspolna ? "wiedza.wspolna" : "wiedza.specjalnosc", { kategoria: nazwaKategorii(t, w.kategoria) }),
      dodatkowy: wspolna ? t("wiedza.wspolnik", { imie: miejsca[w.wspolnik].pseudonim }) : t("wiedza.tylkoTy"),
      wiersze: w.pozycje.map((x) => ({ nazwa: x.nazwa, kwota: t("wspolne.kwota", { kwota: x.wartosc }), wyrozniony: loty.has(x.lot) })),
    };
  },

  efekt({ partia: p, ty, efekty }, t, { kategorie, zakladka = 0, zGry, ...panel }) {
    const kategoria = kategorie ? kategorie[zakladka] ?? kategorie[0] : panel.kategoria;
    const kwoty = (p?.scenariusz.efekty ?? efekty)[kategoria]; // w lobby nie ma jeszcze partii
    const mam = p?.gracze[ty]?.kolekcja.filter((k) => k.kategoria === kategoria).length ?? 0;
    const zeStolu = naStole(p).filter((k) => k.kategoria === kategoria).length;
    const poWygranej = zeStolu ? mam + zeStolu : 0; // który wiersz da karta ze stołu
    const natychmiast = kategoria === "inkowie" || kategoria === "orient";
    const przyrost = kategoria === "egipt" && zeStolu === 1 && p.licytacja.karty.length === 1 ? kwoty[mam] - (kwoty[mam - 1] ?? 0) : 0;
    return {
      tytul: t("efekt.tytul", { kategoria: nazwaKategorii(t, kategoria) }),
      wroc: Boolean(zGry),
      ikona: kategoria,
      ...(kategorie?.length > 1 ? {
        zakladki: kategorie.map((kat) => ({ kategoria: kat, wybrana: kat === kategoria, etykieta: t("a11y.efekt", { kategoria: nazwaKategorii(t, kat) }) })),
      } : {}),
      glowny: t(`efekt.opis.${kategoria}`),
      glownyKrotko: t(`efekt.krotko.${kategoria}`),
      dodatkowy: ty < 0 ? null : mam
        ? t("efekt.masz", { n: mam, kartBiernik: odmiana(t, "kartaBiernik", mam), kategoriaDop: t(`kategoria.dopelniacz.${kategoria}`) })
        : p && !p.przygotowanie ? t("efekt.niemasz") : p ? t("efekt.naRazie") : null,
      wiersze: kwoty.length
        ? kwoty.map((kwota, i) => ({
          nazwa: natychmiast ? t("efekt.wiersz.nta", { n: i + 1 }) : t("efekt.wiersz.karty", { n: i + 1, kart: odmiana(t, "karta", i + 1) }),
          kwota: t(KWOTA_EFEKTU[kategoria], { kwota }),
          wyrozniony: ty >= 0 && i + 1 === poWygranej,
        }))
        : [{ nazwa: t("efekt.wiersz.kazda"), kwota: t("efekt.wiersz.odnawia"), wyrozniony: false }],
      stopka: [przyrost > 0 ? t("efekt.daCi", { kwota: przyrost }) : t(`efekt.${STOPKA_EFEKTU[kategoria]}`)],
    };
  },

  karty({ partia: p, miejsca, ty }, t, { miejsce }) {
    const g = p.gracze[miejsce];
    const zakupy = p.historia.filter((h) => h.zwyciezca === miejsce);
    return {
      tytul: miejsce === ty ? t("kartyGracza.twoje") : t("kartyGracza.tytul", { imie: miejsca[miejsce].pseudonim }),
      glowny: t("kartyGracza.saldo", { kwota: g.gotowka }),
      dodatkowy: t(g.bloker === "gotowy" ? "kartyGracza.blokerGotowy" : "kartyGracza.blokerUzyty"),
      wiersze: zakupy.map(({ karty: [a, b], cena }) => ({
        ikony: b ? [a.kategoria, b.kategoria] : [a.kategoria],
        nazwa: b ? t("wspolne.para", { karta: a.nazwa, karta2: b.nazwa }) : a.nazwa,
        kwota: t("wspolne.kwota", { kwota: cena }),
      })),
      stopka: [zakupy.length ? t("kartyGracza.stopka") : t("wspolne.brakKart")], // kto zna wspólną kartę, mówi tylko Wiedza
    };
  },

  gra({ partia: p }, t) {
    return {
      tytul: t("gra.ustawienia"),
      glowny: t("przygotowanie.scenariusz", { nr: p.scenariusz.nr, nazwa: p.scenariusz.nazwa }),
      dodatkowy: p.przygotowanie ? null : t("gra.postep", { n: p.runda, z: 3, i: p.indeks + 1, k: p.runda === 1 ? 8 : 4 }),
      wiersze: [1, 2, 3].map((n) => ({
        nazwa: t("gra.rundaKrotko", { n }),
        kwota: t(`gra.przebieg${n}`),
        wyrozniony: !p.przygotowanie && p.runda === n,
      })),
      stopka: [t("gra.doplata", { kwota: p.scenariusz.doplata })],
      kategorie: KATEGORIE.map((kategoria) => ({ kategoria, etykieta: t("a11y.efekt", { kategoria: nazwaKategorii(t, kategoria) }) })),
      przelaczniki: [["dzwiek", t("ustawienia.dzwiek")], ["wibracje", t("ustawienia.wibracjeKrotko")]],
    };
  },

  skroty({ partia: p }, t) {
    const runda = p.przerwa?.runda ?? p.runda;
    return {
      tytul: t("test.tytul"),
      dodatkowy: t("test.tylkoKrotko"),
      akcje: [
        [t("test.dalej"), { typ: "test-dalej" }, false],
        [t("test.doR2"), { typ: "test-runda", runda: 2 }, runda >= 2],
        [t("test.doR3"), { typ: "test-runda", runda: 3 }, runda >= 3],
        [t("test.zakoncz"), { typ: "test-koniec" }, false],
      ],
      stopka: [t("test.pominieteKrotko")],
    };
  },
};
