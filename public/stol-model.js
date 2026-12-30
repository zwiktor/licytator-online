// Co pokazać na stole: z widoku serwera robi opis ekranu licytacji (napisy, stany przycisków i graczy).
// Czysta funkcja, bez DOM. Klient nie liczy reguł: wszystko wynika z pól widoku.

import { kolejnoscMiejsc } from "./stol-geometria.js";
import { odmiana } from "./teksty.js";

export const PRZEBICIA = [50, 20, 10]; // kolejność na ekranie: +10 najbliżej kciuka
const KROK = 10; // kwoty są wielokrotnościami 10 (sprawdza je serwer)
const zl = (t, kwota) => t("wspolne.kwota", { kwota });

// „Bartek i Dawid”, „Ania, Bartek i Dawid”
export function lista(t, imiona) {
  return imiona.length < 2 ? imiona.join("") : t("wspolne.i", { lista: imiona.slice(0, -1).join(", "), ostatni: imiona.at(-1) });
}

// oferty: ujawnione oferty tej pary z poprzedniego widoku (dogrywka ich już nie niesie), albo null.
export function opiszStol(stan, t, { oferty = null } = {}) {
  const { partia: p, miejsca, ty } = stan;
  const l = p.licytacja;
  const w = p.wynik;
  const imie = (i) => miejsca[i].pseudonim;
  const blokada = (i) => l?.blokady.find((b) => b.kogo === i) ?? null;
  const poza = (i) => (l?.rodzaj === "dogrywka" && !l.uczestnicy.includes(i)) || Boolean(w?.losowanie && !w.losowani.includes(i));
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
      pseudonim: imie(i),
      gotowka: g.gotowka,
      saldo: zl(t, g.gotowka),
      stan: b ? "zablokowany" : offline ? "offline" : wygral ? "wygral" : "zwykly",
      szary: Boolean(b) || offline || poza(i),
      znacznik: b ? { tekst: t("bloker.znacznik", { imie: imie(b.kto) }) }
        : offline ? { tekst: t("polaczenie.offline"), dlugi: t("polaczenie.offlineDlugie") }
          : wygral ? { tekst: `−${zl(t, w.cena)}` }
            : l?.rodzaj === "dogrywka" && poza(i) && i !== ty ? { tekst: t("licytacja.pozaDogrywka"), poza: true } : null,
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
      dymek: opiszDymek({ i, l, w, t, ty, blokada: b, oferty }),
    };
  });

  return {
    tytul: t(p.przerwa ? "gra.rundaKrotko" : "gra.runda", { n: p.runda, i: p.indeks + 1, z: p.runda === 1 ? 8 : 4 }),
    gracze,
    karty: l?.karty ?? w?.karty ?? [],
    ...(l ? licytacja({ p, l, ty, t, imie, blokada, oferty })
      : w ? { wynik: opiszWynik({ w, odkryta: p.runda === 3 ? w.karty[1] : null, ty, t, imie }) }
        : { przerwa: p.przerwa && opiszPrzerwe(p.przerwa, p.scenariusz.czasWCiemnoMs, t) }),
  };
}

function opiszDymek({ i, l, w, t, ty, blokada, oferty }) {
  const kwota = (n, rodzaj) => ({ tekst: zl(t, n), rodzaj });
  const zlozona = oferty?.find((o) => o.gracz === i);
  if (w?.oferty) {
    const moja = w.oferty.find((o) => o.gracz === i);
    if (!moja) return null;
    return kwota(moja.kwota, w.zwyciezca === i || w.remis?.includes(i) ? "najwyzszy" : "zwykly");
  }
  if (!l) return null;
  if (l.rodzaj === "ciemno") {
    if (i === ty || blokada) return null; // własną ofertę pokazuje strefa akcji
    if (l.zlozyli.includes(i)) return { tekst: t("ciemno.statusZlozona"), rodzaj: "zlozona" };
    return l.czekamyNa.includes(i) ? { tekst: t("ciemno.mysli"), rodzaj: "mysli" } : null;
  }
  if (l.najwyzsza) return l.najwyzsza.gracz === i ? kwota(l.najwyzsza.kwota, "najwyzszy") : null;
  if (l.rodzaj !== "dogrywka") return null;
  if (l.uczestnicy.includes(i)) return kwota(l.prog, "najwyzszy");
  return zlozona ? kwota(zlozona.kwota, "zwykly") : null;
}

function licytacja({ p, l, ty, t, imie, blokada, oferty }) {
  const gram = ty >= 0;
  const gotowka = gram ? p.gracze[ty].gotowka : 0;
  const prowadze = gram && l.najwyzsza?.gracz === ty;
  const naMnie = gram ? blokada(ty) : null;
  const wCiemno = l.rodzaj === "ciemno";
  const wDogrywce = l.rodzaj === "dogrywka";
  const poza = gram && wDogrywce && !l.uczestnicy.includes(ty);
  const info = (tekst, krotko = tekst) => ({ tekst, krotko });
  const podstawa = l.cena ?? l.prog ?? 0; // w dogrywce bez ofert: kwota remisu

  const opiszBloker = () => {
    const stanBlokera = p.gracze[ty].bloker;
    const dlaczego = stanBlokera === "uzyty" ? "uzyty" : naMnie ? "podBlokada" : !l.blokadyDozwolone ? "nieWDogrywce" : null;
    return {
      napis: t(`bloker.${dlaczego ?? "przycisk"}`),
      wylaczony: dlaczego !== null,
      // Zajęty cel też jest na liście: po dotknięciu ekran mówi, że ktoś już zablokował tego gracza.
      cele: dlaczego ? [] : kolejnoscMiejsc(ty).slice(1).map((i) => {
        const zajety = Boolean(blokada(i));
        return { miejsce: i, zajety, etykieta: t(zajety ? "a11y.celZajety" : "a11y.celBlokera", { imie: imie(i) }) };
      }),
    };
  };

  const przebicia = () => PRZEBICIA.map((o) => {
    const zaMalo = podstawa + o > gotowka;
    return {
      o,
      krotko: t("licytacja.przebijPion1", { o }),
      reszta: zaMalo ? t("licytacja.brakGotowkiReszta") : t("licytacja.przebijPion2", { cena: podstawa + o }),
      zaMalo,
      wylaczone: zaMalo || prowadze || Boolean(naMnie),
    };
  });

  const czekamy = () => (l.czekamyNa.length ? [t("ciemno.czekamy", { imiona: l.czekamyNa.map(imie).join(", ") })] : []);
  // tryb strefy akcji: przebicia | ciemno (pole oferty) | zlozona | opis (same zdania) | widz (dogrywka bez Ciebie)
  const akcja = !gram ? { tryb: null }
    : wCiemno && naMnie ? { tryb: "opis", zdania: [t("bloker.r2NieLiczy"), ...czekamy()] }
      : wCiemno && l.mojaOferta !== null ? { tryb: "zlozona", kwota: t("ciemno.kwotaOk", { kwota: l.mojaOferta }), zdania: [...czekamy(), t("ciemno.ujawnienie")] }
        : wCiemno && gotowka < KROK ? { tryb: "opis", zdania: [t("ciemno.brakGotowki"), ...czekamy()] }
          : wCiemno ? { tryb: "ciemno", maks: Math.floor(gotowka / KROK) * KROK }
            : poza ? { tryb: "widz", ...widz() }
              : { tryb: "przebicia" };

  function widz() {
    const moja = oferty?.find((o) => o.gracz === ty);
    return {
      tytul: t("licytacja.widzTytul", { imiona: lista(t, l.uczestnicy.map(imie)) }),
      przegrana: moja ? t("licytacja.widzPrzegrana", { kwota: moja.kwota }) : t("licytacja.widzPion"),
    };
  }

  const cena = l.cena === null || l.cena === undefined ? null
    : prowadze ? t("licytacja.prowadzisz", { cena: l.cena })
      : t("licytacja.cena", { cena: l.cena, imie: imie(l.najwyzsza.gracz) });

  return {
    akcja,
    // Najwyższą ofertę pokazują dymek i przyciski; ten napis jest dla czytnika ekranu.
    cena: cena ?? (wDogrywce ? t("licytacja.remis", { cena: l.prog }) : wCiemno ? "" : t("licytacja.brakOfert")),
    info: naMnie ? (wCiemno ? info(t("bloker.naTobie", { imie: imie(naMnie.kto) }), t("bloker.naTobieLinia", { imie: imie(naMnie.kto) }))
      : info(t("bloker.naTobieKrotko", { imie: imie(naMnie.kto) }), t("bloker.naTobieLinia", { imie: imie(naMnie.kto) })))
      : akcja.tryb === "ciemno" ? info(t("ciemno.limit", { kwota: akcja.maks }))
        : akcja.tryb === "zlozona" ? info(t("ciemno.zlozona"))
          : wDogrywce && !poza && l.cena === null ? info(t("licytacja.remis", { cena: l.prog }))
            : !wCiemno && !wDogrywce && l.cena === null ? info(t("licytacja.brakOfert")) : null,
    przebicia: akcja.tryb === "przebicia" && przebicia(),
    bloker: gram && opiszBloker(),
  };
}

// odkryta: karta rundy 3, która do końca licytacji leżała zakryta
function opiszWynik({ w, odkryta, ty, t, imie }) {
  const [karta, druga] = w.karty;
  const para = Boolean(druga);
  const nazwy = para ? t("wspolne.para", { karta: karta.nazwa, karta2: druga.nazwa }) : karta.nazwa;
  if (w.remis) {
    const cena = Math.max(...w.oferty.map((o) => o.kwota));
    return { tytul: t("licytacja.remisKrotko", { cena }), linie: [t("licytacja.dogrywkaKto", { imiona: lista(t, w.remis.map(imie)) })], sprzedane: null };
  }
  if (w.zwyciezca === null) {
    return {
      tytul: t("wynik.brakOfert"),
      linie: [...(odkryta ? [t("wynik.odkryta", { karta: odkryta.nazwa })] : w.oferty ? [] : [t("wynik.nikt")]), para ? t("wynik.paraWychodzi") : t("wynik.kartaWychodzi", { karta: karta.nazwa })],
      sprzedane: null,
    };
  }
  const efekty = w.efekty.map((e) => {
    if (e.typ === "premia-inkow") return t("licytacja.efektInkowie", { kwota: e.kwota });
    if (e.typ === "strata-orientu") return t("licytacja.efektOrient", { kwota: e.kwota });
    return t(e.gracz === ty ? "bloker.odnowionyTwoj" : "bloker.odnowiony");
  });
  // Runda 3: co było zakryte, potem cena z efektem pieniężnym w jednym wierszu, na końcu odnowiony Bloker.
  const poOdkryciu = (klucz) => {
    const bloker = efekty.filter((_, i) => w.efekty[i].typ === "odswiezenie-blokera");
    const pieniadze = efekty.filter((_, i) => w.efekty[i].typ !== "odswiezenie-blokera");
    return [t(klucz, { karta: odkryta.nazwa }), [zl(t, w.cena), ...pieniadze.slice(0, 1)].join(t("wspolne.sep")), ...pieniadze.slice(1), ...bloker];
  };
  const efektKarty = t("wspolne.efekt", { kategoria: t(`kategoria.mianownik.${karta.kategoria}`), opis: t(`efekt.krotko.${karta.kategoria}`) });
  const moj = w.zwyciezca === ty;
  return {
    tytul: w.losowanie ? t("wynik.losowanie", { imie: imie(w.zwyciezca) })
      : moj ? t(para ? "wynik.wygrywaszPare" : "wynik.wygrywasz")
        : t(para ? "wynik.wygrywaPare" : "wynik.wygrywa", { imie: imie(w.zwyciezca) }),
    linie: [
      ...(odkryta ? poOdkryciu("wynik.odkryta")
        : [
          w.losowanie ? t("wynik.remisBez", { cena: w.cena }) : t("wynik.zaKwote", { karta: nazwy, cena: w.cena }),
          ...(efekty.length ? efekty : para ? [] : [efektKarty]),
        ]),
    ],
    ...(odkryta ? { linieKrotko: poOdkryciu("wynik.odkrytaKrotko") } : {}),
    sprzedane: t("licytacja.sprzedane", { cena: w.cena }),
  };
}

function opiszPrzerwe({ runda, poprzednia, doplata }, czasWCiemnoMs, t) {
  const opis = {
    1: ["komunikat.runda1Krotko", "komunikat.przebicia", "komunikat.ostatnia"],
    2: ["komunikat.runda2", "komunikat.remis"],
    3: ["komunikat.runda3"],
  }[runda];
  return {
    tytul: poprzednia ? t("komunikat.koniecRundy", { n: poprzednia }) : t("komunikat.poczatek"),
    linie: [
      ...(doplata > 0 ? [t("komunikat.doplata", { kwota: doplata })] : []),
      t(opis[0]),
      runda === 2 ? t("komunikat.czas", { s: czasWCiemnoMs / 1000 }) : t("komunikat.czasPo"),
      ...opis.slice(1).map((klucz) => t(klucz)),
    ],
  };
}

// Kontrakt błędów (implementacja.md §4): kod z serwera → napis; nieznany kod → tekst serwera.
const TEKST_BLEDU = {
  uprzedzil: "licytacja.uprzedzil", juzZablokowany: "bloker.juzKrotko", zablokowany: "bloker.naTobieInfo",
  prowadzisz: "licytacja.prowadziszInfo", brakGotowki: "licytacja.brakGotowkiInfo",
  blokerUzyty: "bloker.uzyty", dogrywkaBezBlokad: "bloker.dogrywka",
};
export const tekstBledu = ({ kod, komunikat }, t) => (TEKST_BLEDU[kod] ? t(TEKST_BLEDU[kod]) : komunikat);
