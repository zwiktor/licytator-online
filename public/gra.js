// Ekran partii (runda 1). Tylko rysuje widok od serwera i wysyła akcje.
// Nie liczy reguł: przyciski podpowiadają kwoty, ale o ważności decyduje serwer.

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
  const etap = p.runda === 1
    ? `Runda 1 · karta ${Math.min(p.indeks + 1, 8)}/8`
    : `Runda ${p.runda}`;
  naglowek.append(el("div", "etap", etap), el("div", "scen", `Scenariusz ${p.scenariusz.nr}: ${p.scenariusz.nazwa}`));
  kontener.append(naglowek);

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
  if (p.licytacja) kontener.append(rysujLicytacje(p, ja, imie, wyslij, komunikat));
  else if (p.wynik) kontener.append(rysujWynik(p, imie));
  else if (p.runda > 1) {
    const karta = el("div", "card");
    karta.append(el("h2", null, "Runda 1 zakończona"), el("p", null, "Każdy dostał dopłatę 500 zł. Runda 2 (oferty w ciemno) powstaje w kolejnym kroku."));
    kontener.append(karta);
  }

  // Moja wiedza i wiedza pokazana przez innych
  kontener.append(rysujWiedze(p, ja, imie, wyslij));

  // Historia rundy
  if (p.historia.length) {
    const h = el("div", "card historia");
    h.append(el("div", "label", "Wyniki licytacji"));
    for (const x of p.historia) {
      const k = x.karty[0];
      const opis = x.zwyciezca === null ? "bez ofert, wychodzi z gry" : `${imie(x.zwyciezca)} za ${zl(x.cena)}`;
      const w = el("div", "historia-wiersz");
      const pasek = el("span", "kat", `${NAZWY[k.kategoria]} ${k.nr}`);
      pasek.style.background = KOLORY[k.kategoria];
      w.append(pasek, el("span", null, `${k.nazwa}: ${opis}`));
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
  const karta = el("div", "przedmiot");
  karta.style.setProperty("--kolor", KOLORY[k.kategoria]);
  const pas = el("div", "przedmiot-pas");
  pas.append(el("span", null, `${NAZWY[k.kategoria].toUpperCase()} ${k.nr}`), el("span", null, `LOT ${String(k.lot).padStart(2, "0")}`));
  karta.append(pas, el("div", "przedmiot-nazwa", k.nazwa));
  return karta;
}

function rysujLicytacje(p, ja, imie, wyslij, komunikat) {
  const l = p.licytacja;
  const blok = el("div", "licytacja");
  for (const k of l.karty) blok.append(kartaPrzedmiotu(k));

  const oferta = el("div", "oferta");
  oferta.append(l.najwyzsza
    ? el("div", "oferta-kwota", `${zl(l.najwyzsza.kwota)} · ${imie(l.najwyzsza.gracz)}`)
    : el("div", "oferta-kwota brak", "Brak ofert · od 50 zł"));
  const timer = el("div", "timer");
  const pasek = el("div", "timer-pasek");
  timer.append(pasek);
  const sekundy = el("div", "timer-s");
  oferta.append(timer, sekundy);
  blok.append(oferta);
  odliczaj(pasek, sekundy, l.pozostaloMs);

  if (l.blokady.length) {
    blok.append(el("div", "note", l.blokady.map((b) => `Zablokowany: ${imie(b.kogo)} (Bloker gracza ${imie(b.kto)})`).join(" · ")));
  }

  if (ja < 0) return blok;
  const moja = p.gracze[ja];
  const zablokowany = l.blokady.some((b) => b.kogo === ja);
  const prowadze = l.najwyzsza?.gracz === ja;
  const minimum = l.najwyzsza ? l.najwyzsza.kwota + 50 : 50;

  const akcje = el("div", "akcje");
  if (zablokowany) {
    akcje.append(el("div", "note", "Jesteś zablokowany w tej licytacji."));
  } else if (prowadze) {
    akcje.append(el("div", "note", "Twoja oferta prowadzi."));
  } else {
    const przyciski = el("div", "row");
    for (const kwota of [minimum, minimum + 50, minimum + 150]) {
      const b = el("button", "primary", zl(kwota));
      b.disabled = kwota > moja.gotowka;
      b.onclick = () => wyslij({ typ: "oferta", kwota });
      przyciski.append(b);
    }
    akcje.append(przyciski);
    const wlasna = el("form", "row");
    const pole = el("input");
    pole.id = "kwota";
    pole.type = "number";
    pole.inputMode = "numeric";
    pole.step = "50";
    pole.min = String(minimum);
    pole.max = String(moja.gotowka);
    pole.placeholder = "Inna kwota";
    const ok = el("button", null, "Licytuj");
    ok.type = "submit";
    wlasna.append(pole, ok);
    wlasna.onsubmit = (e) => {
      e.preventDefault();
      const kwota = Number(pole.value);
      if (!kwota) return komunikat("Wpisz kwotę");
      wyslij({ typ: "oferta", kwota });
    };
    akcje.append(wlasna);
  }

  if (moja.bloker === "gotowy" && !zablokowany) {
    if (panel === "blokuj") {
      const wybor = el("div", "row wrap");
      p.gracze.forEach((_, i) => {
        if (i === ja || l.blokady.some((b) => b.kogo === i)) return;
        const b = el("button", "blokuj", `Zablokuj ${imie(i)}`);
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
  blok.append(akcje);
  return blok;
}

function rysujWynik(p, imie) {
  const w = p.wynik;
  const blok = el("div", "licytacja");
  for (const k of w.karty) blok.append(kartaPrzedmiotu(k));
  const tekst = w.zwyciezca === null
    ? "Nikt nie licytował: karta wychodzi z gry."
    : `${imie(w.zwyciezca)} wygrywa za ${zl(w.cena)}.`;
  const karta = el("div", "card wynik");
  karta.append(el("h2", null, tekst));
  for (const e of w.efekty) {
    if (e.typ === "premia-inkow") karta.append(el("p", null, `Inkowie: ${imie(e.gracz)} dostaje ${zl(e.kwota)}.`));
    if (e.typ === "strata-orientu") karta.append(el("p", null, `Orient: pozostali tracą po ${zl(e.kwota)} (nie poniżej zera).`));
    if (e.typ === "odswiezenie-blokera") karta.append(el("p", null, `Słowianie: Bloker ${imie(e.gracz)} znów gotowy.`));
  }
  karta.append(el("div", "note", "Następna karta za chwilę…"));
  blok.append(karta);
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
function odliczaj(pasek, sekundy, pozostaloMs) {
  cancelAnimationFrame(odliczanie);
  const krok = () => {
    const zostalo = Math.max(0, pozostaloMs - (performance.now() - otrzymano));
    pasek.style.width = `${(zostalo / 10_000) * 100}%`;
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
  const pozostalo = stan.partia?.licytacja ? stan.partia.licytacja.pozostaloMs - (performance.now() - zachowane) : 0;
  if (stan.partia?.licytacja) stan.partia.licytacja.pozostaloMs = Math.max(0, pozostalo);
  rysujGre(stan, wyslij, komunikat);
}
