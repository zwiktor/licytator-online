// Koniec partii i meczu: rzut kostką, tabela wyników, karty i ceny, wartości kart, ankieta, wynik meczu.

import { utworzAnkiete } from "./ankieta.js";
import { graj } from "./dzwiek.js";
import { el, ikona, przycisk } from "./elementy.js";
import { kluczPartii, opiszBonusy, opiszKostke, opiszMecz, opiszWartosci, opiszWynik, opiszZakupy } from "./koniec-model.js";
import { postac } from "./lobby.js";
import { otworzOkno, zamknijOkna } from "./okno.js";
import { utworzEkranPelny } from "./uklad.js";

const KOSTKA_MS = 3_000;
const TOCZY_SIE_MS = 1_200;
const MS_SCIANKI = 150; // 8 ścianek w ruchu i ostatnia: 9 stuknięć
const RUCH_MS = { wynik: 520, mecz: 1_050 }; // jak długo trwają animacje w koniec.css
const pokazaneWidoki = new Set(); // `partia:widok`: animacja i fanfara grają raz na partię
const pokazane = new Set(); // rzut kostką raz na partię, dopóki strona jest otwarta

const znak = (kategoria) => {
  const i = ikona(kategoria);
  i.style.color = `var(--kolor-kategoria-${kategoria}-kolor)`;
  return i;
};
// Tabela z elementów div: w pionie wiersz łamie się na dwa, a czytnik ekranu nadal widzi tabelę.
const rola = (nazwa, e) => { e.setAttribute("role", nazwa); return e; };
const wiersz = (klasa, komorki, r = "cell") => rola("row", el("div", `wiersz ${klasa}`, ...komorki.map(([k, ...tresc]) => rola(r, el("div", k, ...tresc)))));
const tabela = (klasa, ...wiersze) => rola("table", el("div", `panel-jasny tabela ${klasa}`, ...wiersze));
const dwa = (szeroko, pion) => [el("span", "bez-pionu", szeroko), el("span", "tylko-pion", pion)];

export function utworzKoniec(kontener, { t, kod, wyslij, wyjdz, kostka = true }) {
  const { ekran, usun } = utworzEkranPelny(kontener, "ekran-konca");
  const tresc = el("div", "pelny-tresc");
  ekran.append(tresc);
  let stan = null;
  let zegarRuchu = null;
  let widok = "wynik"; // wynik | zakupy | wartosci | ankieta | mecz
  let gracz = null; // czyje karty i ceny
  let kategoria = "egipt"; // wartości w pionie: jedna kategoria naraz
  let ankieta = null;
  let narysowane = "";
  let pionowo = false;
  let klucz = null; // której partii dotyczy ekran
  let zegar = null;
  let oknoKostki = null;

  const idz = (nowy) => {
    widok = nowy;
    rysuj(true);
  };
  const tytul = (szeroko, pion, obok) => {
    const h = el("h1", "tytul-ekranu", ...(pion ? dwa(szeroko, pion) : [szeroko]));
    h.tabIndex = -1;
    return el("div", "kon-naglowek", h, obok ?? null);
  };
  const wroc = () => przycisk("drugorzedny", t("koniec.wrocDoWyniku"), { klik: () => idz("wynik") });
  const zakladka = (tekst, wybrana, klik, etykieta) => {
    const b = przycisk("drugorzedny", tekst, { klik, etykieta });
    b.setAttribute("aria-pressed", String(wybrana));
    return b;
  };

  const ikonaKategorii = (k) => {
    const b = przycisk("zakladka", znak(k.kategoria), { etykieta: k.nazwa, klik: () => { kategoria = k.kategoria; rysuj(); } });
    b.setAttribute("aria-pressed", String(k.kategoria === kategoria));
    return b;
  };

  // ---------- Widoki ----------

  function rysujWynik() {
    const o = opiszWynik(stan, t);
    const status = stan.partia.ankieta;
    const dalej = o.koniecMeczu ? przycisk("glowny", t("koniec.wynikMeczu"), { klik: () => idz("mecz") })
      : o.gospodarz ? przycisk("glowny", t("koniec.nastepna"), { klik: nastepna })
        : el("div", "dopisek kon-czekamy", o.nastepnaInfo);
    return [
      tytul(o.tytul, t("koniec.tytulPion"), el("div", "podtytul tylko-pion", o.podtytul)),
      tabela("tab-wynik",
        wiersz("naglowek", [["k-imie", t("koniec.gracz")], ["", t("koniec.gotowka")], ["", ...dwa(t("koniec.wartosc"), t("koniec.wartoscKrotko"))], ["k-bonusy", t("koniec.bonusy")], ["k-suma", t("koniec.suma")]], "columnheader"),
        ...o.wiersze.map((w) => wiersz(w.zloty ? "zloty" : "", [["k-imie", w.imie], ["", w.gotowka], ["", w.wartosc], ["k-bonusy", ...dwa(w.bonusy, w.bonusyPion)], ["k-suma", w.suma]]))),
      el("div", "kon-przyciski",
        przycisk("drugorzedny", t("koniec.szczegoly"), { klik: oknoBonusow }),
        przycisk("drugorzedny", t("koniec.kartyCeny"), { klik: () => { gracz = Math.max(stan.ty, 0); idz("zakupy"); } }),
        przycisk("drugorzedny", t("koniec.wartosci"), { klik: () => idz("wartosci") }),
        dalej),
      o.gotowkaDecyduje ? el("div", "dopisek", t("koniec.rownaSuma")) : null,
      el("div", "kon-mecz", el("span", null, o.mecz), el("span", "dopisek", o.kostka)),
      status === "do-wypelnienia" ? ankieta.pasek() : status === "wyslana" ? el("div", "dopisek", t("ankieta.dzieki")) : null,
    ];
  }

  function rysujZakupy() {
    const o = opiszZakupy(stan, t, gracz);
    const roznica = (r) => ["k-roznica", el("span", r.znak > 0 ? "plus" : r.znak < 0 ? "minus" : "", r.tekst)];
    return [
      tytul(t("koniec.kartyCenyTytul", { n: stan.mecz?.numerPartii ?? 1 }), t("koniec.kartyCeny")),
      el("div", "kon-zakladki", ...o.gracze.map((g) => zakladka(el("span", "miejsce-imie", ...dwa(g.imie, g.krotko)), g.wybrany, () => { gracz = g.miejsce; rysuj(); }, g.imie))),
      tabela("tab-zakupy",
        wiersz("naglowek", [["k-runda", t("koniec.runda")], ["k-karta", t("koniec.karta")], ["", t("koniec.zaplacono")], ["", t("koniec.wartoscKrotko")], ["k-roznica", t("koniec.roznica")]], "columnheader"),
        ...o.wiersze.map((w) => wiersz("", [["k-runda", w.runda], ["k-karta", el("span", "k-znaki", ...w.kategorie.map(znak)), el("span", null, w.nazwa)], ["k-cena", w.cena], ["k-warte", w.wartosc], ["k-pion", w.pion], roznica(w.roznica)])),
        o.razem ? wiersz("razem", [["k-karta", ...dwa(t("koniec.razem"), o.razem.pion)], ["k-cena", o.razem.cena], ["k-warte", o.razem.wartosc], roznica(o.razem.roznica)]) : el("div", "brak-zakupow", t("koniec.bezZakupow"))),
      el("div", "dopisek", t("koniec.roznicaInfo")),
      el("div", "kon-dol", wroc()),
    ];
  }

  function rysujWartosci() {
    const kategorie = opiszWartosci(stan, t);
    const nr = stan.partia.scenariusz.nr;
    return [
      tytul(t("koniec.wartosciTytul", { nr }), t("koniec.wartosci")),
      el("div", "kon-zakladki tylko-pion", ...kategorie.map(ikonaKategorii)),
      el("div", "panel-jasny wartosci", ...kategorie.map((k) => el("section", k.kategoria === kategoria ? "" : "bez-pionu",
        el("h2", null, znak(k.kategoria), el("span", null, ...dwa(k.nazwa, t("koniec.wartosciKat", { kategoria: k.nazwa, nr })))),
        ...k.karty.map((x) => el("div", `wartosc${x.moja ? " moja" : ""}`, el("span", null, x.nazwa), el("span", null, x.kwota)))))),
      el("div", "dopisek", ...dwa(t("koniec.wartosciInfo"), t("koniec.podswietlone"))),
      el("div", "kon-dol", wroc()),
    ];
  }

  function rysujAnkiete() {
    const h = t("ankieta.tytul");
    if (stan.partia.ankieta === "wyslana") {
      return [
        tytul(h),
        el("div", "panel-jasny ank-dzieki", el("h2", null, t("ankieta.dzieki")), el("p", null, t("ankieta.dziekiInfo"))),
        el("div", "kon-dol", wroc()),
      ];
    }
    const s = ankieta.strona(pionowo);
    return [tytul(h, null, el("span", "dopisek", s.licznik)), s.tresc, el("div", "kon-dol rozstawione", wroc(), ...s.przyciski)];
  }

  function rysujMecz() {
    const o = opiszMecz(stan, t);
    const kolumny = [0, 1, 2, 3].map((i) => ["", t(`mecz.kolumny.${i}`)]);
    return [
      tytul(o.tytul, t("mecz.tytulPion"), el("div", "podtytul", el("span", "dopisek bez-pionu", o.info), el("span", "tylko-pion", o.podtytul))),
      el("div", "mecz-gracze", ...o.gracze.map((g) => el("div", `mecz-gracz${g.zloty ? " zloty" : ""}`, postac(g.miejsce), el("div", "mecz-imie", g.imie), el("div", "mecz-wygrane", g.wygrane)))),
      tabela("tab-mecz bez-pionu", wiersz("naglowek", kolumny, "columnheader"), ...o.partie.map((p) => wiersz("", [["", p.nr], ["", p.scenariusz], ["", p.zwyciezca], ["", p.wynik]]))),
      el("div", "panel-jasny tylko-pion mecz-partie", el("h2", null, t("mecz.partie")), ...o.partie.map((p) => el("div", null, p.pion))),
      el("div", "kon-dol",
        o.gospodarz ? przycisk("glowny", t("mecz.nowy"), { klik: () => wyslij({ typ: "nowy-mecz" }) }) : null,
        przycisk("drugorzedny", t("koniec.wrocDoWyniku"), { klik: () => idz("wynik") }),
        przycisk("drugorzedny", t("mecz.wyjdz"), { klik: wyjdz }),
        el("div", "dopisek", el("span", "dlugo", o.nowyInfo), el("span", "krotko", o.nowyInfoKrotko))),
    ];
  }

  const WIDOKI = { wynik: rysujWynik, zakupy: rysujZakupy, wartosci: rysujWartosci, ankieta: rysujAnkiete, mecz: rysujMecz };

  // Od czego zależy bieżący widok: gdy się nie zmieniło, nie podmieniamy przycisków pod palcem ani pisanego tekstu.
  const zaleznosci = () => [widok, gracz, kategoria, stan.partia.ankieta, stan.mecz?.koniec, stan.ty, widok === "ankieta" ? ankieta.pola(pionowo) : stan.partia.wypelniajaAnkiete];

  // Klasa „pierwszy” znika po animacji, żeby obrót telefonu jej nie powtórzył. Stan, który przyszedł w trakcie, rysuje się teraz.
  function poRuchu() {
    zegarRuchu = null;
    tresc.classList.remove("pierwszy");
    if (narysowane !== JSON.stringify(zaleznosci())) rysuj();
  }

  function rysuj(zmianaWidoku = false) {
    const nowe = WIDOKI[widok]().filter(Boolean);
    const przedtem = [...tresc.querySelectorAll("button")];
    const nr = przedtem.indexOf(document.activeElement);
    const nowyWidok = widok in RUCH_MS && !pokazaneWidoki.has(`${klucz}:${widok}`);
    pokazaneWidoki.add(`${klucz}:${widok}`);
    clearTimeout(zegarRuchu);
    zegarRuchu = nowyWidok ? setTimeout(poRuchu, RUCH_MS[widok]) : null;
    tresc.className = `pelny-tresc kon-${widok}${nowyWidok ? " pierwszy" : ""}`;
    if (nowyWidok && widok === "mecz") graj("wygrana");
    tresc.replaceChildren(...nowe);
    narysowane = JSON.stringify(zaleznosci());
    if (zmianaWidoku) ekran.scrollTop = 0;
    // Ten sam przycisk po przerysowaniu; gdy zniknął (np. „Pomiń”), czytnik zaczyna od tytułu.
    const teraz = tresc.querySelectorAll("button");
    if (zmianaWidoku || nr >= 0) (!zmianaWidoku && teraz.length === przedtem.length ? teraz[nr] : tresc.querySelector("h1")).focus({ preventScroll: true });
  }

  // ---------- Okna ----------

  function oknoBonusow() {
    const zamknij = otworzOkno(ekran, {
      t,
      tytul: t("bonusy.tytul"),
      klasa: "okno-bonusow",
      tresc: [
        el("div", "dopisek", t("bonusy.wGotowce")),
        el("div", "bonusy", ...opiszBonusy(stan, t).map((b) => el("section", null, el("h3", null, b.naglowek), el("p", null, b.naKoniec), b.wGrze ? el("p", "dopisek", b.wGrze) : null))),
        el("div", "okno-dol", przycisk("glowny", t("bonusy.wrocDoTabeli"), { klik: () => zamknij() })),
      ],
    });
  }

  function nastepna() {
    const { potwierdzenie } = opiszWynik(stan, t);
    const zacznij = () => wyslij({ typ: "kolejna-partia" });
    if (!potwierdzenie) return zacznij();
    const zamknij = otworzOkno(ekran, {
      t,
      tytul: t("koniec.potwierdzTytul"),
      klasa: "okno-potwierdzenia",
      tresc: [
        el("p", null, potwierdzenie),
        el("div", "okno-dol", przycisk("drugorzedny", t("koniec.wroc"), { klik: () => zamknij() }), przycisk("glowny", t("koniec.zacznij"), { klik: () => { zamknij(); zacznij(); } })),
      ],
    });
  }

  // Jeden wspólny rzut: 3 s, potem tabela. Do tego czasu wyniku nie ma na ekranie ani dla czytnika.
  function rzucKostka(potem) {
    const o = opiszKostke(stan, t);
    const bezRuchu = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const start = performance.now();
    const scianka = el("div", "kostka");
    const wynik = el("div", "kostka-wynik", el("div", "kostka-liczba", t("kostka.wynik", { n: o.rzut })), el("div", null, t("kostka.wspolny")), o.twoje ? el("div", "kostka-twoje", o.twoje) : null);
    const dalej = el("div", "przerwa-start");
    dalej.setAttribute("aria-hidden", "true"); // czytnik nie powtarza odliczania co sekundę
    const okno = el("div", "nakladka", el("div", "nakladka-panel kostka-okno", el("h2", "przerwa-tytul", t("kostka.tytul")), scianka, wynik, dalej));
    okno.setAttribute("role", "status");
    ekran.append(okno);
    oknoKostki = okno;
    let ostatnia = 0;
    let stoi = false;
    const krok = () => {
      const minelo = performance.now() - start;
      const toczySie = !bezRuchu && minelo < TOCZY_SIE_MS;
      let n = o.rzut;
      if (toczySie) {
        do n = 1 + Math.floor(Math.random() * 6); while (n === ostatnia);
        graj("kostka");
      }
      if (n !== ostatnia) scianka.replaceChildren(ikona(`kostka-${n}`));
      if (!toczySie && !stoi) {
        stoi = true;
        graj("kostkaStaje");
      }
      ostatnia = n;
      scianka.classList.toggle("toczy", toczySie);
      wynik.style.visibility = toczySie ? "hidden" : "";
      dalej.textContent = t("kostka.dalej", { s: Math.max(1, Math.ceil((KOSTKA_MS - minelo) / 1000)) });
      if (minelo < KOSTKA_MS) zegar = setTimeout(krok, toczySie ? MS_SCIANKI : 200);
      else {
        okno.remove();
        zegar = null;
        potem();
      }
    };
    krok();
  }

  // Obrót telefonu zmienia podział pytań na strony.
  const dopasuj = () => {
    const teraz = ekran.dataset.uklad === "pion";
    if (teraz === pionowo) return;
    pionowo = teraz;
    // Strona z polami tekstowymi jest w obu układach ta sama, więc klawiatura ekranowa nie zabiera fokusu.
    if (stan && !zegar && widok === "ankieta" && narysowane !== JSON.stringify(zaleznosci())) rysuj();
  };
  window.addEventListener("resize", dopasuj);
  dopasuj();

  return {
    pokaz(nowy) {
      stan = nowy;
      const nowyKlucz = kluczPartii(stan, kod);
      const pierwszy = nowyKlucz !== klucz;
      if (pierwszy) {
        // Pierwszy raz albo powrót po przerwie, w której skończyła się następna partia: zaczynamy od nowa.
        klucz = nowyKlucz;
        zamknijOkna();
        clearTimeout(zegar);
        zegar = null;
        oknoKostki?.remove();
        tresc.replaceChildren();
        widok = "wynik";
        clearTimeout(zegarRuchu);
        zegarRuchu = null;
        gracz = null;
        narysowane = "";
        ankieta = null;
      }
      ankieta ??= utworzAnkiete({ t, klucz, wyslij, otworz: () => idz("ankieta"), odswiez: () => rysuj(true) });
      if (pierwszy && kostka && !pokazane.has(klucz)) {
        pokazane.add(klucz);
        return rzucKostka(() => {
          rysuj(true);
          if (stan.partia.wynikKoncowy.zwyciezcy.includes(stan.ty)) graj("wygrana");
        });
      }
      if (zegar) return; // tabela pokaże najnowszy stan po rzucie
      if (stan.partia.ankieta === "wyslana") ankieta.wyslana();
      const zAnkiety = widok === "ankieta" && stan.partia.ankieta !== "do-wypelnienia";
      if (widok === "ankieta" && stan.partia.ankieta === "pominieta") widok = "wynik";
      if (zegarRuchu && !zAnkiety) return; // poRuchu() dorysuje
      if (narysowane !== JSON.stringify(zaleznosci())) rysuj(zAnkiety);
    },
    ekran,
    usun() {
      clearTimeout(zegar);
      clearTimeout(zegarRuchu);
      window.removeEventListener("resize", dopasuj);
      usun();
    },
  };
}
