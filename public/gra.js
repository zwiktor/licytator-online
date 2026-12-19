// Ekran partii (runda 1). Tylko rysuje widok od serwera i wysyła akcje.
// Nie liczy reguł: przyciski podpowiadają kwoty, ale o ważności decyduje serwer.

import { rysujAnkiete } from "./ankieta.js";

const KOLORY = {
  egipt: "#B07F1E", inkowie: "#167F72", slowianie: "#4F7A2E",
  polinezja: "#1F6FA8", orient: "#B02A3A", unikaty: "#6B4BA8",
};
const NAZWY = {
  egipt: "Egipt", inkowie: "Inkowie", slowianie: "Słowianie",
  polinezja: "Polinezja", orient: "Orient", unikaty: "Unikaty",
};
const KATEGORIE = Object.keys(NAZWY);

const el = (tag, cls, tekst) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (tekst !== undefined) e.textContent = tekst;
  return e;
};
const zl = (kwota) => `${kwota.toLocaleString("pl-PL")} zł`;

let otrzymano = 0; // chwila nadejścia widoku (do lokalnego odliczania timera)
let ostatni = null;
let panel = null; // "blokuj" | { pokaz: nr karty } | null

export function rysujGre(stan, wyslij, komunikat) {
  ostatni = { stan, wyslij, komunikat };
  otrzymano = performance.now();
  const p = stan.partia;
  const kontener = document.getElementById("game");
  // Zachowaj wpisywaną kwotę: widok odświeża się przy każdej cudzej ofercie.
  const stare = document.getElementById("kwota");
  const wpisane = stare ? { wartosc: stare.value, fokus: document.activeElement === stare } : null;
  kontener.innerHTML = "";
  if (!p) return;

  const imie = (i) => stan.miejsca[i]?.pseudonim ?? `Gracz ${i + 1}`;
  const ja = p.ty;

  // Nagłówek
  const naglowek = el("div", "gra-naglowek");
  const nrPartii = stan.mecz ? `Partia ${stan.mecz.numerPartii} · ` : "";
  const etap = nrPartii + (p.przygotowanie ? "Przygotowanie"
    : p.przerwa ? `Runda ${p.przerwa.runda}`
    : p.koniecPartii ? "Koniec partii"
    : p.runda === 1 ? `Runda 1 · karta ${p.indeks + 1}/8`
    : `Runda ${p.runda} · para ${p.indeks + 1}/4`);
  naglowek.append(el("div", "etap", etap), el("div", "scen", `Scenariusz ${p.scenariusz.nr}: ${p.scenariusz.nazwa}`));
  if (stan.testowy) naglowek.append(el("div", "test-plakietka", "STÓŁ TESTOWY"));
  kontener.append(naglowek);
  if (stan.testowy && ja === 0 && !p.koniecPartii) kontener.append(rysujSkroty(p, wyslij));

  // Gracze
  const lista = el("div", "gracze");
  const prowadzacy = p.licytacja?.najwyzsza?.gracz;
  const zablokowani = new Set((p.licytacja?.blokady ?? []).map((b) => b.kogo));
  p.gracze.forEach((g, i) => {
    const wiersz = el("div", "gracz" + (i === ja ? " ja" : "") + (i === prowadzacy ? " prowadzi" : ""));
    const gora = el("div", "gracz-gora");
    const online = stan.miejsca[i]?.online;
    gora.append(el("span", "dot " + (online ? "on" : "off")));
    gora.append(el("span", "gracz-imie", imie(i)));
    gora.append(el("span", "gracz-gotowka", zl(g.gotowka)));
    wiersz.append(gora);
    const dol = el("div", "gracz-dol");
    if (i === ja) dol.append(el("span", "znacznik ty", "Ty"));
    dol.append(el("span", "bloker " + g.bloker, g.bloker === "gotowy" ? "Bloker gotowy" : "Bloker użyty"));
    if (zablokowani.has(i)) dol.append(el("span", "znacznik", "zablokowany"));
    for (const kat of KATEGORIE) {
      const ile = g.kolekcja.filter((x) => x.kategoria === kat).length;
      if (!ile) continue;
      const z = el("span", "kat", `${NAZWY[kat]} ${ile}`);
      z.style.background = KOLORY[kat];
      dol.append(z);
    }
    wiersz.append(dol);
    lista.append(wiersz);
  });
  kontener.append(lista);

  // Licytacja albo wynik
  if (p.przygotowanie) kontener.append(rysujPrzygotowanie(p, ja, imie, wyslij));
  else if (p.przerwa) kontener.append(rysujPrzerwe(p));
  else if (p.koniecPartii && !p.wynik) kontener.append(rysujPodsumowanie(p, stan.mecz, imie, wyslij));
  else if (p.licytacja?.rodzaj === "ciemno") kontener.append(rysujOfertyWCiemno(p, ja, imie, wyslij, komunikat));
  else if (p.licytacja) kontener.append(rysujLicytacje(p, ja, imie, wyslij, komunikat));
  else if (p.wynik) kontener.append(rysujWynik(p, imie));


  // Moja wiedza i wiedza pokazana przez innych
  kontener.append(rysujWiedze(p, ja, imie, wyslij));

  // Historia rundy
  if (p.historia.length) {
    const h = el("div", "card historia");
    h.append(el("div", "label", "Wyniki licytacji"));
    for (const x of p.historia) {
      const opis = x.zwyciezca === null ? "bez ofert, wychodzi z gry" : `${imie(x.zwyciezca)} za ${zl(x.cena)}`;
      const w = el("div", "historia-wiersz");
      for (const k of x.karty) {
        const pasek = el("span", "kat", `${NAZWY[k.kategoria]} ${k.nr}`);
        pasek.style.background = KOLORY[k.kategoria];
        w.append(pasek);
      }
      w.append(el("span", null, `${x.karty.map((k) => k.nazwa).join(" + ")}: ${opis}`));
      h.append(w);
    }
    kontener.append(h);
  }

  const nowe = document.getElementById("kwota");
  if (nowe && wpisane) {
    nowe.value = wpisane.wartosc;
    if (wpisane.fokus) nowe.focus();
  }
}

function kartaPrzedmiotu(k) {
  if (k.zakryta) {
    // Runda 3: rewers – nic nie zdradza, karta odkryje się po licytacji.
    const rewers = el("div", "przedmiot rewers");
    rewers.append(el("div", "rewers-znak", "?"), el("div", "rewers-opis", "Karta zakryta"));
    return rewers;
  }
  const karta = el("div", "przedmiot");
  karta.style.setProperty("--kolor", KOLORY[k.kategoria]);
  const pas = el("div", "przedmiot-pas");
  pas.append(el("span", null, `${NAZWY[k.kategoria].toUpperCase()} ${k.nr}`), el("span", null, `LOT ${String(k.lot).padStart(2, "0")}`));
  karta.append(pas, el("div", "przedmiot-nazwa", k.nazwa));
  return karta;
}

// Jedna karta (runda 1) albo para obok siebie (runda 2).
function kartyLicytacji(karty) {
  if (karty.length === 1) return kartaPrzedmiotu(karty[0]);
  const para = el("div", "para");
  for (const k of karty) para.append(kartaPrzedmiotu(k));
  return para;
}

function rysujLicytacje(p, ja, imie, wyslij, komunikat) {
  const l = p.licytacja;
  const blok = el("div", "licytacja");
  blok.append(kartyLicytacji(l.karty));

  const oferta = el("div", "oferta");
  const cenaWyzsza = l.cena !== null && (!l.najwyzsza || l.cena > l.najwyzsza.kwota);
  if (cenaWyzsza) {
    // Prowadzący został zablokowany: cena zostaje, prowadzi najlepsza oferta pozostałych.
    oferta.append(el("div", "oferta-kwota", `Cena ${zl(l.cena)} · przebij, żeby prowadzić`));
    oferta.append(el("div", "note pelna", l.najwyzsza
      ? `Bez przebicia kartę bierze ${imie(l.najwyzsza.gracz)} za ${zl(l.najwyzsza.kwota)}.`
      : "Bez przebicia karta wyjdzie z gry."));
  } else {
    oferta.append(l.najwyzsza
      ? el("div", "oferta-kwota", `${zl(l.najwyzsza.kwota)} · ${imie(l.najwyzsza.gracz)}`)
      : l.rodzaj === "dogrywka"
        ? el("div", "oferta-kwota", `Remis ${zl(l.prog)} · brak przebicia`)
        : el("div", "oferta-kwota brak", "Brak ofert"));
  }
  const timer = el("div", "timer");
  const pasek = el("div", "timer-pasek");
  timer.append(pasek);
  const sekundy = el("div", "timer-s");
  oferta.append(timer, sekundy);
  blok.append(oferta);
  odliczaj(pasek, sekundy, l.pozostaloMs, 10_000);
  if (l.rodzaj === "dogrywka") {
    blok.append(el("div", "note", `Dogrywka: ${l.uczestnicy.map(imie).join(", ")} od ${zl(l.prog)}. Pozostali czekają.`));
  }

  if (l.blokady.length) {
    blok.append(el("div", "note", l.blokady.map((b) => `Zablokowany: ${imie(b.kogo)} (Bloker gracza ${imie(b.kto)})`).join(" · ")));
  }

  if (ja < 0) return blok;
  const moja = p.gracze[ja];
  const zablokowany = l.blokady.some((b) => b.kogo === ja);
  const prowadze = l.najwyzsza?.gracz === ja && !cenaWyzsza;
  const podstawa = l.cena ?? (l.rodzaj === "dogrywka" ? l.prog : 0);
  const poza = l.rodzaj === "dogrywka" && !l.uczestnicy.includes(ja);

  const akcje = el("div", "akcje");
  if (poza) {
    akcje.append(el("div", "note", "Nie bierzesz udziału w tej dogrywce."));
  } else if (zablokowany) {
    akcje.append(el("div", "note", "Jesteś zablokowany w tej licytacji."));
  } else if (prowadze) {
    akcje.append(el("div", "note", "Twoja oferta prowadzi."));
  } else {
    // Trzy przyciski: +10 / +20 / +50 od najwyższej oferty. Serwer odrzuci, gdy ktoś był szybszy.
    const przebicia = el("div", "row wrap przebicia");
    let zadenNie = true;
    for (const podbicie of [10, 20, 50]) {
      const b = el("button", "primary przebij", `+${podbicie} zł`);
      b.disabled = podstawa + podbicie > moja.gotowka;
      if (!b.disabled) zadenNie = false;
      b.onclick = () => wyslij({ typ: "przebij", nad: l.cena, podbicie });
      przebicia.append(b);
    }
    akcje.append(przebicia);
    if (zadenNie) akcje.append(el("div", "note", "Nie masz gotówki na przebicie."));
  }

  if (l.rodzaj === "jawna") akcje.append(przyciskBlokera(p, ja, imie, wyslij));
  blok.append(akcje);
  return blok;
}

// Bloker: wybór gracza do zablokowania w bieżącej licytacji.
function przyciskBlokera(p, ja, imie, wyslij) {
  const l = p.licytacja;
  const moja = p.gracze[ja];
  const zablokowany = l.blokady.some((b) => b.kogo === ja);
  const akcje = el("div", "akcje");
  if (moja.bloker === "gotowy" && !zablokowany) {
    if (panel === "blokuj") {
      const wybor = el("div", "row wrap");
      p.gracze.forEach((_, i) => {
        if (i === ja) return;
        const blokada = l.blokady.find((x) => x.kogo === i);
        const b = el("button", "blokuj", blokada ? `${imie(i)}: już zablokowany (${imie(blokada.kto)})` : `Zablokuj ${imie(i)}`);
        b.disabled = Boolean(blokada);
        b.onclick = () => { panel = null; wyslij({ typ: "blokuj", cel: i }); };
        wybor.append(b);
      });
      const anuluj = el("button", null, "Anuluj");
      anuluj.onclick = () => { panel = null; przerysuj(); };
      wybor.append(anuluj);
      akcje.append(wybor);
    } else {
      const b = el("button", "blokuj", "Użyj Blokera…");
      b.onclick = () => { panel = "blokuj"; przerysuj(); };
      akcje.append(b);
    }
  }
  return akcje;
}

function rysujWynik(p, imie) {
  const w = p.wynik;
  const blok = el("div", "licytacja");
  blok.append(kartyLicytacji(w.karty));
  const karta = el("div", "card wynik");
  let tekst;
  if (w.remis) tekst = `Remis: ${w.remis.map(imie).join(", ")}. Za chwilę dogrywka.`;
  else if (w.zwyciezca === null) tekst = w.karty.length > 1 ? "Brak ważnych ofert: para wychodzi z gry." : "Nikt nie licytował: karta wychodzi z gry.";
  else if (w.losowanie) tekst = `Nikt nie podbił. Losowanie: ${imie(w.zwyciezca)} wygrywa za ${zl(w.cena)}.`;
  else tekst = `${imie(w.zwyciezca)} wygrywa za ${zl(w.cena)}.`;
  karta.append(el("h2", null, tekst));
  if (w.oferty) {
    const lista = el("div", "ujawnione");
    const posortowane = [...w.oferty].sort((a, b) => b.kwota - a.kwota);
    for (const o of posortowane) lista.append(el("div", "ujawniona", `${imie(o.gracz)}: ${zl(o.kwota)}`));
    if (!posortowane.length) lista.append(el("div", "note", "Nikt nie złożył ważnej oferty."));
    karta.append(lista);
  }
  for (const e of w.efekty) {
    if (e.typ === "premia-inkow") karta.append(el("p", null, `Inkowie: ${imie(e.gracz)} dostaje ${zl(e.kwota)}.`));
    if (e.typ === "strata-orientu") karta.append(el("p", null, `Orient: pozostali tracą po ${zl(e.kwota)} (nie poniżej zera).`));
    if (e.typ === "odswiezenie-blokera") karta.append(el("p", null, `Słowianie: Bloker ${imie(e.gracz)} znów gotowy.`));
  }
  if (!w.remis) karta.append(el("div", "note", "Gra toczy się dalej za chwilę…"));
  blok.append(karta);
  return blok;
}

function timerZOpisem(pozostaloMs, calosc) {
  const timer = el("div", "timer");
  const pasek = el("div", "timer-pasek");
  timer.append(pasek);
  const sekundy = el("div", "timer-s");
  odliczaj(pasek, sekundy, pozostaloMs, calosc);
  return [timer, sekundy];
}

// ---------- Podsumowanie partii i mecz ----------

const KOSTKA = ["⚀", "⚁", "⚂", "⚃", "⚄", "⚅"];
let animowanyRzut = null; // partia, dla której animacja już się odbyła

function rysujPodsumowanie(p, mecz, imie, wyslij) {
  const w = p.wynikKoncowy;
  const blok = el("div", "podsumowanie");

  // Rzut kostką: jeden wspólny dla wszystkich, animowany raz na partię.
  const kostka = el("div", "card kostka");
  const twarz = el("div", "kostka-twarz", KOSTKA[w.rzut - 1]);
  const opis = el("div", "kostka-opis", `Rzut kostką za Unikaty: ${w.rzut}`);
  kostka.append(twarz, opis);
  const klucz = `${mecz?.numerPartii ?? 1}:${p.scenariusz.nr}`;
  if (animowanyRzut !== klucz) {
    animowanyRzut = klucz;
    opis.textContent = "Rzut kostką za Unikaty…";
    const start = performance.now();
    const krok = () => {
      const t = performance.now() - start;
      if (t < 1600) {
        twarz.textContent = KOSTKA[Math.floor(t / 90) % 6];
        twarz.classList.add("toczy");
        requestAnimationFrame(krok);
      } else {
        twarz.textContent = KOSTKA[w.rzut - 1];
        twarz.classList.remove("toczy");
        opis.textContent = `Rzut kostką za Unikaty: ${w.rzut}`;
      }
    };
    requestAnimationFrame(krok);
  }
  blok.append(kostka);

  // Arkusz wyników: gracze w kolumnach, jak na papierowym arkuszu.
  const arkusz = el("div", "card");
  const tekst = w.zwyciezcy.length > 1
    ? `Remis: wygrywają ${w.zwyciezcy.map(imie).join(", ")}`
    : `Partię wygrywa ${imie(w.zwyciezcy[0])}`;
  arkusz.append(el("h2", null, tekst));
  const tabela = el("table", "arkusz");
  const naglowek = el("tr");
  naglowek.append(el("th"));
  w.gracze.forEach((_, i) => naglowek.append(el("th", w.zwyciezcy.includes(i) ? "zwyciezca" : null, imie(i))));
  tabela.append(naglowek);
  const wiersze = [
    ["Gotówka", (g) => g.gotowka],
    ["Karty", (g) => g.karty],
    ["Egipt", (g) => g.egipt],
    ["Polinezja", (g) => g.polinezja],
    ["Unikaty", (g) => g.unikaty],
  ];
  for (const [nazwa, f] of wiersze) {
    const tr = el("tr");
    tr.append(el("th", null, nazwa));
    w.gracze.forEach((g) => tr.append(el("td", null, f(g).toLocaleString("pl-PL"))));
    tabela.append(tr);
  }
  const suma = el("tr", "suma");
  suma.append(el("th", null, "Suma"));
  w.gracze.forEach((g, i) => suma.append(el("td", w.zwyciezcy.includes(i) ? "zwyciezca" : null, g.suma.toLocaleString("pl-PL"))));
  tabela.append(suma);
  arkusz.append(tabela);
  arkusz.append(el("div", "note", "Przy równym wyniku wygrywa więcej gotówki; pełny remis to punkt dla każdego."));
  blok.append(arkusz);
  const ankieta = rysujAnkiete(p.ankieta, klucz, wyslij);
  if (ankieta) blok.append(ankieta);
  if (mecz) blok.append(rysujMecz(mecz, p.ty, imie, wyslij));

  // Zdobyte karty z wartościami.
  const wartosc = new Map((p.tabelaWartosci ?? []).map((x) => [x.lot, x.wartosc]));
  const karty = el("div", "card");
  karty.append(el("div", "label", "Zdobyte karty i ich wartości"));
  p.gracze.forEach((g, i) => {
    const wiersz = el("div", "koniec-gracz");
    wiersz.append(el("div", "koniec-naglowek", imie(i)));
    const lista = el("div", "row wrap");
    for (const k of g.kolekcja) {
      const z = el("span", "kat", `${NAZWY[k.kategoria]} ${k.nr}: ${wartosc.get(k.lot)}`);
      z.style.background = KOLORY[k.kategoria];
      lista.append(z);
    }
    if (!g.kolekcja.length) lista.append(el("span", "note", "brak kart"));
    wiersz.append(lista);
    karty.append(wiersz);
  });
  blok.append(karty);
  return blok;
}

function rysujMecz(mecz, ja, imie, wyslij) {
  const karta = el("div", "card mecz");
  karta.append(el("h2", null, mecz.koniec
    ? (mecz.zwyciezcy.length > 1 ? `Mecz wygrywają wspólnie: ${mecz.zwyciezcy.map(imie).join(", ")}` : `Mecz wygrywa ${imie(mecz.zwyciezcy[0])}`)
    : `Mecz do ${mecz.doWygranej} wygranych`));
  const lista = el("div", "mecz-lista");
  mecz.wygrane.forEach((n, i) => {
    const wiersz = el("div", "mecz-gracz" + (mecz.zwyciezcy?.includes(i) ? " zwyciezca" : ""));
    wiersz.append(el("span", null, imie(i)), el("span", "gwiazdki", "★".repeat(n) + "☆".repeat(Math.max(0, mecz.doWygranej - n))));
    lista.append(wiersz);
  });
  karta.append(lista);
  for (const [nr, x] of mecz.partie.entries()) {
    karta.append(el("div", "note", `Partia ${nr + 1} · ${x.nazwa}: ${x.zwyciezcy.map(imie).join(", ")}`));
  }
  if (ja === 0) {
    const b = el("button", "primary", mecz.koniec ? "Nowy mecz" : "Kolejna partia");
    b.onclick = () => wyslij({ typ: mecz.koniec ? "nowy-mecz" : "kolejna-partia" });
    karta.append(b);
    if (!mecz.koniec) karta.append(el("div", "note", "Kolejny scenariusz zostanie wylosowany spośród niezagranych."));
  } else {
    karta.append(el("div", "note", mecz.koniec ? "Gospodarz może zacząć nowy mecz." : "Czekamy, aż gospodarz zacznie kolejną partię."));
  }
  return karta;
}

function rysujPrzygotowanie(p, ja, imie, wyslij) {
  const karta = el("div", "card");
  karta.append(el("h2", null, "Przygotowanie do gry"));
  karta.append(el("p", null, `${p.scenariusz.opis} Sprawdź swoje karty wiedzy poniżej i zaplanuj strategię.`));
  const wiersz = el("div", "oferta");
  wiersz.append(el("div", "oferta-kwota brak", "Start najpóźniej za"), ...timerZOpisem(p.przygotowanie.pozostaloMs, 60_000));
  karta.append(wiersz);

  const gotowi = p.przygotowanie.gotowi;
  const lista = el("div", "row wrap");
  p.gracze.forEach((_, i) => {
    const jest = gotowi.includes(i);
    lista.append(el("span", "znacznik" + (jest ? " zlozyl" : ""), `${imie(i)}: ${jest ? "gotowy ✓" : "czyta…"}`));
  });
  karta.append(lista);
  if (ja >= 0) {
    if (gotowi.includes(ja)) {
      karta.append(el("div", "note", "Jesteś gotowy. Gra ruszy, gdy wszyscy będą gotowi."));
    } else {
      const b = el("button", "primary", "Gotowy");
      b.onclick = () => wyslij({ typ: "gotowy" });
      karta.append(b);
    }
  }
  return karta;
}

const OPISY_RUND = {
  1: { tytul: "Runda 1: licytacja jawna", opis: "8 pojedynczych kart, jedna po drugiej. Przyciski +10, +20 i +50 zł podnoszą najwyższą ofertę, a timer 10 s rusza od nowa po każdej ofercie." },
  2: { tytul: "Runda 2: licytacja w ciemno", opis: "4 pary kart. Każdy składa jedną ofertę w ciemno – najwyższa wygrywa obie karty. Remis najwyższych ofert to dogrywka." },
  3: { tytul: "Runda 3: para z zakrytą kartą", opis: "4 pary, w każdej druga karta leży zakryta do końca licytacji. Licytacja jawna, jedna cena za całą parę." },
};

function rysujPrzerwe(p) {
  const x = p.przerwa;
  const karta = el("div", "card przerwa");
  if (x.poprzednia) {
    karta.append(el("div", "label", `Runda ${x.poprzednia} zakończona`));
    if (x.doplata) karta.append(el("div", "doplata", `+${zl(x.doplata)} dla każdego gracza`));
  }
  karta.append(el("h2", null, OPISY_RUND[x.runda].tytul));
  karta.append(el("p", null, OPISY_RUND[x.runda].opis));
  const wiersz = el("div", "oferta");
  wiersz.append(el("div", "oferta-kwota brak", "Start za"), ...timerZOpisem(x.pozostaloMs, 6_000));
  karta.append(wiersz);
  return karta;
}

function rysujOfertyWCiemno(p, ja, imie, wyslij, komunikat) {
  const l = p.licytacja;
  const blok = el("div", "licytacja");
  blok.append(kartyLicytacji(l.karty));

  const info = el("div", "oferta");
  info.append(el("div", "oferta-kwota", "Oferty w ciemno · ujawnienie za"), ...timerZOpisem(l.pozostaloMs, 30_000));
  blok.append(info);

  const zlozyli = el("div", "row wrap");
  p.gracze.forEach((_, i) => {
    const zablokowany = l.blokady.some((b) => b.kogo === i);
    const stan = zablokowany ? "zablokowany" : l.zlozyli.includes(i) ? "złożył ✓" : "myśli…";
    zlozyli.append(el("span", "znacznik" + (l.zlozyli.includes(i) && !zablokowany ? " zlozyl" : ""), `${imie(i)}: ${stan}`));
  });
  blok.append(zlozyli);
  if (l.blokady.length) {
    blok.append(el("div", "note", l.blokady.map((b) => `Zablokowany: ${imie(b.kogo)} (Bloker gracza ${imie(b.kto)})`).join(" · ")));
  }

  if (ja < 0) return blok;
  const moja = p.gracze[ja];
  const akcje = el("div", "akcje");
  if (l.blokady.some((b) => b.kogo === ja)) {
    akcje.append(el("div", "note", "Jesteś zablokowany przy tej parze."));
  } else if (l.mojaOferta !== null) {
    akcje.append(el("div", "note", `Twoja oferta: ${zl(l.mojaOferta)} (ostateczna).`));
  } else if (moja.gotowka < 10) {
    akcje.append(el("div", "note", "Nie masz gotówki na ofertę."));
  } else {
    const form = el("form", "row");
    const pole = el("input");
    pole.id = "kwota";
    pole.type = "number";
    pole.inputMode = "numeric";
    pole.step = "10";
    pole.min = "10";
    pole.max = String(moja.gotowka);
    pole.placeholder = `Kwota (max ${moja.gotowka})`;
    const ok = el("button", "primary", "Zatwierdź ofertę");
    ok.type = "submit";
    form.append(pole, ok);
    form.onsubmit = (e) => {
      e.preventDefault();
      const kwota = Number(pole.value);
      if (!kwota) return komunikat("Wpisz kwotę");
      if (!confirm(`Złożyć ofertę ${zl(kwota)}? Nie można jej zmienić.`)) return;
      wyslij({ typ: "oferta", kwota });
    };
    akcje.append(form, el("div", "note", "Jedna oferta na parę, co 10 zł. Remis najwyższych ofert = dogrywka."));
  }
  akcje.append(przyciskBlokera(p, ja, imie, wyslij));
  blok.append(akcje);
  return blok;
}

function tabelaWiedzy(w, nazwaWlasciciela) {
  const karta = el("div", "wiedza");
  karta.style.setProperty("--kolor", KOLORY[w.kategoria]);
  const tytul = w.rodzaj === "specjalnosc" ? "Specjalność" : "Wspólna";
  karta.append(el("div", "wiedza-tytul", `${tytul}: ${NAZWY[w.kategoria]}${nazwaWlasciciela ? ` · od ${nazwaWlasciciela}` : ""}`));
  const lista = el("div", "wiedza-lista");
  for (const poz of w.pozycje) {
    const komorka = el("div", "wiedza-poz");
    komorka.append(el("span", null, `nr ${poz.nr}`), el("strong", null, String(poz.wartosc)));
    lista.append(komorka);
  }
  karta.append(lista);
  return karta;
}

function rysujWiedze(p, ja, imie, wyslij) {
  const blok = el("div", "card");
  blok.append(el("div", "label", "Twoje karty wiedzy (numer karty w kategorii → wartość)"));
  for (const w of p.mojaWiedza) {
    blok.append(tabelaWiedzy(w));
    if (panel && panel.pokaz === w.karta) {
      const wybor = el("div", "row wrap");
      p.gracze.forEach((_, i) => {
        if (i === ja) return;
        const juz = w.pokazanoKomu.includes(i);
        const b = el("button", null, juz ? `${imie(i)} ✓` : `Pokaż: ${imie(i)}`);
        b.disabled = juz;
        b.onclick = () => wyslij({ typ: "pokaz-wiedze", karta: w.karta, komu: [i] });
        wybor.append(b);
      });
      const zamknij = el("button", null, "Gotowe");
      zamknij.onclick = () => { panel = null; przerysuj(); };
      wybor.append(zamknij);
      blok.append(wybor);
    } else {
      const b = el("button", null, w.pokazanoKomu.length ? `Pokazana: ${w.pokazanoKomu.map(imie).join(", ")} · pokaż więcej` : "Pokaż tę kartę…");
      b.onclick = () => { panel = { pokaz: w.karta }; przerysuj(); };
      blok.append(b);
    }
  }
  if (p.pokazanaWiedza.length) {
    blok.append(el("div", "label", "Karty pokazane przez innych"));
    for (const w of p.pokazanaWiedza) blok.append(tabelaWiedzy(w, imie(w.od)));
  }
  return blok;
}

let odliczanie = null;
function odliczaj(pasek, sekundy, pozostaloMs, calosc) {
  cancelAnimationFrame(odliczanie);
  const krok = () => {
    const zostalo = Math.max(0, pozostaloMs - (performance.now() - otrzymano));
    pasek.style.width = `${Math.min(100, (zostalo / calosc) * 100)}%`;
    pasek.classList.toggle("malo", zostalo < 3_000);
    sekundy.textContent = `${Math.ceil(zostalo / 1000)} s`;
    if (zostalo > 0) odliczanie = requestAnimationFrame(krok);
  };
  krok();
}

function przerysuj() {
  if (!ostatni) return;
  const { stan, wyslij, komunikat } = ostatni;
  const zachowane = otrzymano;
  const uplynelo = performance.now() - zachowane;
  for (const etap of [stan.partia?.licytacja, stan.partia?.przygotowanie, stan.partia?.przerwa, stan.partia?.wynik]) {
    if (etap) etap.pozostaloMs = Math.max(0, etap.pozostaloMs - uplynelo);
  }
  rysujGre(stan, wyslij, komunikat);
}

// Stół testowy: skróty gospodarza. Serwer i tak sprawdza, czy wolno.
function rysujSkroty(p, wyslij) {
  const panel = el("div", "card skroty");
  panel.append(el("div", "label", "Skróty testowe"));
  const rzad = el("div", "row wrap");
  const runda = p.przerwa?.runda ?? p.runda;
  const przyciski = [
    ["⏩ Dalej", { typ: "test-dalej" }, false],
    ["Do rundy 2", { typ: "test-runda", runda: 2 }, runda >= 2],
    ["Do rundy 3", { typ: "test-runda", runda: 3 }, runda >= 3],
    ["Zakończ partię", { typ: "test-koniec" }, false],
  ];
  for (const [tekst, akcja, wylaczony] of przyciski) {
    const b = el("button", null, tekst);
    b.disabled = wylaczony;
    b.onclick = () => wyslij(akcja);
    rzad.append(b);
  }
  panel.append(rzad);
  panel.append(el("div", "note", "Pominięte karty trafiają do losowych graczy za 50."));
  return panel;
}
