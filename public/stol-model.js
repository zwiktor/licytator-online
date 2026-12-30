// Co pokazać na stole: z widoku serwera robi opis ekranu licytacji (napisy, stany przycisków i graczy).
// Czysta funkcja, bez DOM. Klient nie liczy reguł: wszystko wynika z pól widoku.

import { kolejnoscMiejsc } from "./stol-geometria.js";

export const PRZEBICIA = [50, 20, 10]; // kolejność na ekranie: +10 najbliżej kciuka
const zl = (t, kwota) => t("wspolne.kwota", { kwota });

export function opiszStol(stan, t) {
  const { partia: p, miejsca, ty } = stan;
  const l = p.licytacja;
  const w = p.wynik;
  const imie = (i) => miejsca[i].pseudonim;
  const blokada = (i) => l?.blokady.find((b) => b.kogo === i) ?? null;
  const kategorie = Object.keys(p.scenariusz.efekty);
  const wygrane = new Set(w && w.zwyciezca !== null ? w.karty.map((k) => k.kategoria) : []);
  const odnowiony = new Set((w?.efekty ?? []).filter((e) => e.typ === "odswiezenie-blokera").map((e) => e.gracz));

  const gracze = kolejnoscMiejsc(ty).map((i) => {
    const g = p.gracze[i];
    const b = blokada(i);
    const offline = !miejsca[i].online && i !== ty;
    const wygral = w?.zwyciezca === i;
    return {
      miejsce: i,
      imie: i === ty ? t("wspolne.ty", { imie: imie(i) }) : imie(i),
      krotko: i === ty ? t("wspolne.tyKrotko") : imie(i),
      gotowka: g.gotowka,
      saldo: zl(t, g.gotowka),
      stan: b ? "zablokowany" : offline ? "offline" : wygral ? "wygral" : "zwykly",
      szary: Boolean(b) || offline,
      znacznik: b ? { tekst: t("bloker.znacznik", { imie: imie(b.kto) }) }
        : offline ? { tekst: t("polaczenie.offline"), dlugi: t("polaczenie.offlineDlugie") }
          : wygral ? { tekst: `−${zl(t, w.cena)}` } : null,
      kafelki: [
        {
          rodzaj: "bloker",
          stan: odnowiony.has(i) ? "odnowiony" : g.bloker === "uzyty" ? "uzyty" : b ? "przygaszony" : "gotowy",
          etykieta: t(`a11y.${g.bloker === "uzyty" ? "blokerUzyty" : b ? "blokerPrzygaszony" : "blokerGotowy"}`),
        },
        ...kategorie.flatMap((kat) => {
          const n = g.kolekcja.filter((k) => k.kategoria === kat).length;
          if (!n) return [];
          const etykieta = t("a11y.kafelek", { kategoria: t(`kategoria.mianownik.${kat}`), n, kart: odmiana(t, "karta", n) });
          return [{ rodzaj: "karty", kategoria: kat, n, nowy: wygral && wygrane.has(kat), etykieta }];
        }),
      ],
      dymek: l?.najwyzsza?.gracz === i ? zl(t, l.najwyzsza.kwota) : null,
    };
  });

  return {
    tytul: t("gra.runda", { n: p.runda, i: p.indeks + 1, z: p.runda === 1 ? 8 : 4 }),
    gracze,
    karta: l ? l.karty[0] : w.karty[0],
    ...(l ? licytacja({ p, l, ty, t, imie, blokada }) : { wynik: opiszWynik({ w, ty, t, imie }) }),
  };
}

// Forma rzeczownika po polsku: 1 karta, 2 karty, 5 kart.
function odmiana(t, slowo, n) {
  const d = n % 10;
  const forma = n === 1 ? 0 : d >= 2 && d <= 4 && !(n % 100 >= 12 && n % 100 <= 14) ? 1 : 2;
  return t(`liczba.${slowo}.${forma}`);
}

function licytacja({ p, l, ty, t, imie, blokada }) {
  const cena = l.cena ?? 0;
  const gram = ty >= 0;
  const gotowka = gram ? p.gracze[ty].gotowka : 0;
  const prowadze = gram && l.najwyzsza?.gracz === ty;
  const naMnie = gram ? blokada(ty) : null;
  const bloker = gram ? p.gracze[ty].bloker : null;
  const info = (tekst, krotko = tekst) => ({ tekst, krotko });
  const opiszBloker = () => {
    const wylaczony = bloker === "uzyty" || Boolean(naMnie);
    return {
      napis: t(`bloker.${bloker === "uzyty" ? "uzyty" : naMnie ? "podBlokada" : "przycisk"}`),
      wylaczony,
      // Zajęty cel też jest na liście: po dotknięciu ekran mówi, że ktoś już zablokował tego gracza.
      cele: wylaczony ? [] : kolejnoscMiejsc(ty).slice(1).map((i) => {
        const zajety = Boolean(blokada(i));
        return { miejsce: i, zajety, etykieta: t(zajety ? "a11y.celZajety" : "a11y.celBlokera", { imie: imie(i) }) };
      }),
    };
  };
  return {
    // Najwyższą ofertę pokazują dymek i przyciski; ten napis jest dla czytnika ekranu.
    cena: l.cena === null ? t("licytacja.brakOfert")
      : prowadze ? t("licytacja.prowadzisz", { cena: l.cena })
        : t("licytacja.cena", { cena: l.cena, imie: imie(l.najwyzsza.gracz) }),
    info: naMnie ? info(t("bloker.naTobieKrotko", { imie: imie(naMnie.kto) }), t("bloker.naTobieLinia", { imie: imie(naMnie.kto) }))
      : l.cena === null ? info(t("licytacja.brakOfert")) : null,
    przebicia: gram && PRZEBICIA.map((o) => {
      const zaMalo = cena + o > gotowka;
      return {
        o,
        krotko: t("licytacja.przebijPion1", { o }),
        reszta: zaMalo ? t("licytacja.brakGotowkiReszta") : t("licytacja.przebijPion2", { cena: cena + o }),
        zaMalo,
        wylaczone: zaMalo || prowadze || Boolean(naMnie),
      };
    }),
    bloker: gram && opiszBloker(),
  };
}

function opiszWynik({ w, ty, t, imie }) {
  const [karta] = w.karty;
  if (w.zwyciezca === null) {
    return { tytul: t("wynik.brakOfert"), linie: [t("wynik.nikt"), t("wynik.kartaWychodzi", { karta: karta.nazwa })], sprzedane: null };
  }
  const efekty = w.efekty.map((e) => {
    if (e.typ === "premia-inkow") return t("licytacja.efektInkowie", { kwota: e.kwota });
    if (e.typ === "strata-orientu") return t("licytacja.efektOrient", { kwota: e.kwota });
    return t(e.gracz === ty ? "bloker.odnowionyTwoj" : "bloker.odnowiony");
  });
  const kategoria = t(`kategoria.mianownik.${karta.kategoria}`);
  return {
    tytul: w.zwyciezca === ty ? t("wynik.wygrywasz") : t("wynik.wygrywa", { imie: imie(w.zwyciezca) }),
    linie: [
      t("wynik.zaKwote", { karta: karta.nazwa, cena: w.cena }),
      ...(efekty.length ? efekty : [t("wspolne.efekt", { kategoria, opis: t(`efekt.krotko.${karta.kategoria}`) })]),
    ],
    sprzedane: t("licytacja.sprzedane", { cena: w.cena }),
  };
}

// Kontrakt błędów (implementacja.md §4): kod z serwera → napis; nieznany kod → tekst serwera.
const TEKST_BLEDU = {
  uprzedzil: "licytacja.uprzedzil", juzZablokowany: "bloker.juzKrotko", zablokowany: "bloker.naTobieInfo",
  prowadzisz: "licytacja.prowadziszInfo", brakGotowki: "licytacja.brakGotowkiInfo",
  blokerUzyty: "bloker.uzyty", dogrywkaBezBlokad: "bloker.dogrywka",
};
export const tekstBledu = ({ kod, komunikat }, t) => (TEKST_BLEDU[kod] ? t(TEKST_BLEDU[kod]) : komunikat);
