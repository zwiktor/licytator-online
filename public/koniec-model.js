// Koniec partii i meczu: z widoku serwera robi opisy tabel. Czyste funkcje, bez DOM. Kwoty liczy domena.

import { odmiana } from "./teksty.js";
import { KATEGORIE } from "./panel-model.js";

const zNawiasem = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : "0"); // minus typograficzny
const suma = (lista, f) => lista.reduce((razem, x) => razem + f(x), 0);

// „Ania, Bartek i Celina”
export function wymien(t, imiona) {
  if (imiona.length < 2) return imiona.join("");
  return t("wspolne.i", { lista: imiona.slice(0, -1).join(", "), ostatni: imiona.at(-1) });
}

const imie = (stan, i) => stan.miejsca[i].pseudonim;
const zTy = (stan, t, i) => (i === stan.ty ? t("wspolne.ty", { imie: imie(stan, i) }) : imie(stan, i));
const imiona = (stan, t, miejsca) => wymien(t, miejsca.map((i) => imie(stan, i)));
const bonusy = (g) => g.egipt + g.polinezja + g.unikaty;
const kwota = (t, n) => t("wspolne.kwota", { kwota: zNawiasem(n) });
const nazwaScenariusza = (t, nr) => t("lobby.scenariuszKrotko", { nr, nazwa: t(`lobby.nazwy.${nr}`).split(" ")[0] });

// Rozróżnia partie jednego stołu (także po nowym meczu): kostka raz na partię, szkic ankiety na partię.
export function kluczPartii(stan, kod) {
  const { rzut, gracze } = stan.partia.wynikKoncowy;
  return [kod, stan.mecz?.numerPartii ?? 1, stan.partia.scenariusz.nr, rzut, ...gracze.map((g) => g.suma)].join("-");
}

export function opiszKostke(stan, t) {
  const { rzut, gracze } = stan.partia.wynikKoncowy;
  const moje = gracze[stan.ty];
  return {
    rzut,
    twoje: moje?.unikaty ? t("kostka.twoje", { stawka: moje.unikaty / rzut, n: rzut, kwota: moje.unikaty }) : null,
  };
}

export function opiszWynik(stan, t) {
  const { ty, mecz } = stan;
  const { gracze, zwyciezcy, rzut } = stan.partia.wynikKoncowy;
  const remis = zwyciezcy.length > 1 && t("koniec.remis", { imiona: imiona(stan, t, zwyciezcy) });
  const moja = zwyciezcy[0] === ty;
  // Najpierw zwycięzcy (przy równej sumie decyduje gotówka), potem malejąco.
  const kolejnosc = gracze.map((_, i) => i).sort((a, b) => zwyciezcy.includes(b) - zwyciezcy.includes(a) || gracze[b].suma - gracze[a].suma || gracze[b].gotowka - gracze[a].gotowka);
  const prowadza = (mecz?.wygrane ?? []).map((n, i) => ({ n, i })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n || a.i - b.i);
  const zera = (mecz?.wygrane.length ?? 0) - prowadza.length;
  return {
    tytul: remis || (moja ? t("koniec.tytulTy") : t("koniec.tytul", { imie: imie(stan, zwyciezcy[0]) })),
    podtytul: remis || (moja ? t("koniec.wygrywasz") : t("koniec.wygrywaKrotko", { imie: imie(stan, zwyciezcy[0]) })),
    wiersze: kolejnosc.map((i) => ({
      imie: zTy(stan, t, i),
      zloty: zwyciezcy.includes(i),
      gotowka: t("wspolne.kwota", { kwota: gracze[i].gotowka }),
      wartosc: t("wspolne.kwota", { kwota: gracze[i].karty }),
      bonusy: kwota(t, bonusy(gracze[i])),
      bonusyPion: t("koniec.bonusyPion", { kwota: zNawiasem(bonusy(gracze[i])) }),
      suma: t("wspolne.kwota", { kwota: gracze[i].suma }),
    })),
    mecz: mecz && t("koniec.mecz", {
      stan: [...prowadza.map(({ i, n }) => t("koniec.graczMecz", { imie: imie(stan, i), n })), ...(zera ? [t("koniec.pozostali", { n: 0 })] : [])].join(t("wspolne.sep")),
    }),
    kostka: t("koniec.kostka", { n: rzut }),
    // Równa suma, a zwycięzca jeden: rozstrzygnęła gotówka.
    gotowkaDecyduje: gracze.filter((g) => g.suma === gracze[zwyciezcy[0]].suma).length > zwyciezcy.length,
    koniecMeczu: Boolean(mecz?.koniec),
    gospodarz: ty === 0,
    nastepnaInfo: t("koniec.nastepnaInfo", { imie: imie(stan, 0) }),
    // Gospodarz potwierdza, gdy ktoś jeszcze pisze ankietę.
    potwierdzenie: ty === 0 && stan.partia.wypelniajaAnkiete?.length ? t("koniec.potwierdzInfo", { imiona: imiona(stan, t, stan.partia.wypelniajaAnkiete) }) : null,
  };
}

// Kto ile dostał na koniec i co zmieniło gotówkę w trakcie gry.
export function opiszBonusy(stan, t) {
  const { gracze, rzut } = stan.partia.wynikKoncowy;
  const efekty = stan.partia.historia.flatMap((h) => h.efekty ?? []);
  const nazwa = (kat) => t(`kategoria.mianownik.${kat}`);
  return [stan.ty, 0, 1, 2, 3].filter((i, n, l) => i >= 0 && l.indexOf(i) === n).map((i) => {
    const g = gracze[i];
    const wszystkie = suma(Object.values(g.liczby), (n) => n);
    const inkowie = suma(efekty.filter((e) => e.typ === "premia-inkow" && e.gracz === i), (e) => e.kwota);
    const orienty = efekty.filter((e) => e.typ === "strata-orientu");
    const wlasny = orienty.filter((e) => e.gracz === i).map((e, nr) => `${nr ? "−" : ""}${e.kwota}`);
    const stracone = suma(orienty.flatMap((e) => e.straty).filter((x) => x.gracz === i), (x) => x.kwota);
    const naKoniec = [
      g.egipt && t("bonusy.naKoniecKrotko", { kategoria: nazwa("egipt"), n: g.liczby.egipt, kwota: g.egipt }),
      g.polinezja && t("bonusy.stawkaKrotko", { kategoria: nazwa("polinezja"), stawka: g.polinezja / wszystkie, n: wszystkie, kwota: g.polinezja }),
      g.unikaty && t("bonusy.stawkaKrotko", { kategoria: nazwa("unikaty"), stawka: g.unikaty / rzut, n: rzut, kwota: g.unikaty }),
    ].filter(Boolean);
    const wGrze = [
      inkowie && t("bonusy.inkowieKrotko", { kwota: inkowie }),
      wlasny.length > 0 && t("bonusy.orientWlasnyKrotko", { kwota: wymien(t, wlasny) }),
      stracone && t("bonusy.orientyInnychKrotko", { kwota: stracone }),
    ].filter(Boolean);
    return {
      naglowek: t(bonusy(g) ? "bonusy.graczPlus" : "bonusy.graczKrotko", { imie: zTy(stan, t, i), kwota: bonusy(g) }),
      naKoniec: naKoniec.join(t("wspolne.sep")) || t("bonusy.brak"),
      wGrze: wGrze.length ? t("bonusy.wGrzeKrotko", { lista: wGrze.join(", ") }) : null,
    };
  });
}

// Zakupy jednego gracza: para to jeden zakup i jedna różnica (liczy ją serwer).
export function opiszZakupy(stan, t, miejsce) {
  const zakupy = stan.partia.historia.filter((h) => h.zwyciezca === miejsce);
  const wartosc = (h) => suma(h.karty, (x) => x.wartosc);
  const roznica = (n) => ({ tekst: kwota(t, n), znak: Math.sign(n) });
  const [cena, warte, zysk] = [suma(zakupy, (h) => h.cena), suma(zakupy, wartosc), suma(zakupy, (h) => h.roznica)];
  return {
    gracze: stan.miejsca.map((_, i) => ({ miejsce: i, imie: zTy(stan, t, i), krotko: imie(stan, i), wybrany: i === miejsce })),
    wiersze: zakupy.map((h) => {
      const runda = t("koniec.rundaKrotko", { n: h.runda });
      return {
        runda,
        kategorie: h.karty.map((x) => x.kategoria),
        nazwa: h.karty.length > 1 ? t("wspolne.para", { karta: h.karty[0].nazwa, karta2: h.karty[1].nazwa }) : h.karty[0].nazwa,
        cena: t("wspolne.kwota", { kwota: h.cena }),
        wartosc: t("wspolne.kwota", { kwota: wartosc(h) }),
        pion: t("koniec.zakup", { runda, cena: h.cena, wartosc: wartosc(h) }),
        roznica: roznica(h.roznica),
      };
    }),
    razem: zakupy.length ? {
      cena: t("wspolne.kwota", { kwota: cena }),
      wartosc: t("wspolne.kwota", { kwota: warte }),
      pion: t("koniec.razemPion", { cena, wartosc: warte }),
      roznica: roznica(zysk),
    } : null,
  };
}

export function opiszWartosci(stan, t) {
  const moje = new Set((stan.partia.gracze[stan.ty]?.kolekcja ?? []).map((x) => x.lot));
  return KATEGORIE.map((kategoria) => ({
    kategoria,
    nazwa: t(`kategoria.mianownik.${kategoria}`),
    karty: stan.partia.tabelaWartosci.filter((x) => x.kategoria === kategoria)
      .map((x) => ({ nazwa: x.nazwa, kwota: t("wspolne.kwota", { kwota: x.wartosc }), moja: moje.has(x.lot) })),
  }));
}

export function opiszMecz(stan, t) {
  const { mecz, ty } = stan;
  const wspolna = mecz.zwyciezcy.length > 1;
  const kto = imiona(stan, t, mecz.zwyciezcy);
  return {
    tytul: wspolna ? t("mecz.wspolna") : mecz.zwyciezcy[0] === ty ? t("mecz.tytulTy") : t("mecz.tytul", { imie: kto }),
    info: wspolna ? t("mecz.wspolnaInfo", { imiona: kto }) : t("mecz.pierwsza", { imie: kto }),
    podtytul: wspolna ? t("mecz.wspolnaPion", { imiona: kto }) : t("mecz.wygrywaMecz", { imie: kto }),
    gracze: mecz.wygrane.map((n, i) => ({ miejsce: i, imie: zTy(stan, t, i), zloty: mecz.zwyciezcy.includes(i), wygrane: t("mecz.wygrane", { n, wygranych: odmiana(t, "wygrana", n) }) })),
    partie: mecz.partie.map((p, i) => {
      const wygrali = imiona(stan, t, p.zwyciezcy);
      const scenariusz = nazwaScenariusza(t, p.scenariusz);
      return {
        nr: String(i + 1),
        scenariusz,
        zwyciezca: p.zwyciezcy.length > 1 ? t("mecz.remisWspolny", { imiona: wygrali }) : wygrali,
        wynik: t("wspolne.kwota", { kwota: p.sumy[p.zwyciezcy[0]] }),
        pion: t("mecz.partiaPion", { nr: i + 1, nazwa: t(`lobby.nazwy.${p.scenariusz}`).split(" ")[0], imiona: wygrali }),
      };
    }),
    gospodarz: ty === 0,
    nowyInfo: ty === 0 ? t("mecz.nowyInfo") : t("mecz.nowyGracz", { imie: imie(stan, 0) }),
    nowyInfoKrotko: t(ty === 0 ? "mecz.nowyKrotko" : "mecz.nowyGraczKrotko"),
  };
}
