// Ekran licytacji w designie v1: licytacja jawna, oferty w ciemno, dogrywka i komunikat przed rundą. Rysuje opis z stol-model.js w układzie z uklad.js.
// Stół rysuje się od nowa przy każdym stanie, a strefa akcji ma stałe przyciski: stan, który przyjdzie
// w trakcie dotknięcia, nie może podmienić przycisku pod palcem. Z tego samego powodu cele Blokera to stałe
// przyciski leżące na graczach, a nie sami gracze.

import { el, ikona, przycisk } from "./elementy.js";
import { rysujKarte } from "./karta.js";
import { kafelkiPrzeciwnikow, maksRzedu, rozmiescStol, rzedyKafelkow } from "./stol-geometria.js";
import { opiszStol, tekstBledu, PRZEBICIA } from "./stol-model.js";
import { kategorieZeStolu } from "./panel-model.js";
import { utworzUklad } from "./uklad.js";
import { utworzRozlaczenie } from "./okno.js";
import { utworzPanele } from "./panel.js";
import { utworzOferte } from "./oferta.js";
import { dzwiekGotowki, dzwiekZdarzen, graj } from "./dzwiek.js";

const MS_KOMUNIKAT = 2_500; // tokeny: ruch.msKomunikat
const MS_ZANIK_DYMKA = 1_500; // tokeny: ruch.msDymekZanik
const MS_OCZEKIWANIA = 1_000; // drugie dotknięcie przed odpowiedzią serwera nic nie wysyła
const MS_SALDO = 900; // tokeny: ruch.msWynik[1]
const MS_NA_UKLAD = 100; // zmiana wysokości stołu przychodzi najpóźniej w następnej klatce
const MS_LOSOWANIE = 1_300; // tokeny: ruch.msLosowanie
const MS_ODKRYCIE = 420; // tokeny: ruch.msOdkrycie
const MS_LOT = 450; // tokeny: ruch.msWynik[0]
const OSTATNIE_SEKUNDY_MS = 3_000;
const KRZYWA_LOTU = "cubic-bezier(.5,0,.3,1)"; // tokeny: ruch.krzywe.lot
const spokojnie = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export function utworzEkranLicytacji(kontener, { wyslij, t }) {
  let stan = null;
  let poprzedni = null; // poprzedni stan: salda do odliczania
  let wybieram = false; // trwa wybór celu Blokera
  let blokadaWyslana = 0; // do kiedy drugie dotknięcie celu nic nie wysyła; cudzy stan tego nie skraca
  let wcisniety = null; // ostatnio dotknięte przebicie
  let opis = null;
  let okno = null; // { uklad, szer, wys, k }
  let odebrany = 0; // chwila nadejścia stanu: od niej liczą się czas i bufor
  let ostatnieZdarzenia = [];
  let czekam = 0; // do kiedy czekamy na odpowiedź po własnym przebiciu
  let polaczony = true;
  let zanika = null; // poprzednia oferta: { miejsce, tekst, do }
  let klatka = null;
  let ujawnione = null; // oferty w ciemno z ostatniego wyniku: { para, oferty }, potrzebne w dogrywce
  let zegaryLosowania = [];
  let losowanie = null; // trwające krążenie: { nowy: stan do pokazania na końcu, od }
  let tyknieta = null; // ostatnio pokazana sekunda
  let zegarKomunikatu = null;

  const uklad = utworzUklad(kontener, (nowe) => {
    okno = nowe;
    // Nowy stan może zmienić wysokość stołu (pion: po wygranej znikają przyciski). Rysujemy wtedy drugi raz
    // z tymi samymi zdarzeniami, żeby nie skasować animacji, które właśnie ruszyły.
    if (stan) rysuj(performance.now() - odebrany < MS_NA_UKLAD ? ostatnieZdarzenia : []);
  });
  const { strefy, ekran } = uklad;
  ekran.dataset.tryb = "przebicia"; // układ strefy akcji, zanim przyjdzie pierwsza licytacja

  // ---------- Stałe elementy ----------
  const tytul = el("div", "tytul-rundy");
  const plakietkaTestu = el("div", "plakietka-testu", t("test.plakietka"));
  const wiedza = przycisk("drugorzedny", t("wiedza.przycisk"), { klik: () => otworzPanel({ nazwa: "wiedza" }) });
  const kolo = przycisk("drugorzedny", ikona("ustawienia"), { etykieta: t("a11y.ustawienia"), klik: () => otworzPanel({ nazwa: "gra" }) });
  const efekt = przycisk("drugorzedny", "i", { klik: () => otworzPanel({ nazwa: "efekt", kategorie: kategorieZeStolu(stan.partia) }) });
  efekt.classList.add("przycisk-efekt");
  const miejsceEfektu = el("div", "miejsce-efektu", efekt); // przycisk rośnie z ekranem, położenie jest w px
  const skroty = przycisk("drugorzedny", t("test.skroty"), { klik: () => otworzPanel({ nazwa: "skroty" }) });
  const przyciskiNaglowka = el("div", "naglowek-przyciski", kolo, wiedza);
  skroty.classList.add("skroty");
  strefy.naglowek.append(tytul, plakietkaTestu, przyciskiNaglowka);

  const sekundy = el("div", "czas-sekundy");
  const czas = el("div", "czas", el("div", "czas-pasek"), sekundy);
  czas.setAttribute("role", "timer");
  strefy.czas.append(czas);

  const komunikat = el("div", "komunikat");
  komunikat.setAttribute("role", "status");
  komunikat.setAttribute("aria-live", "polite");
  const cenaKwota = el("span", "cena-kwota");
  const cenaReszta = el("span", "cena-reszta");
  const liniaCeny = el("div", "linia-ceny", cenaKwota, cenaReszta);
  liniaCeny.setAttribute("aria-live", "polite");
  strefy.komunikat.append(komunikat);
  strefy.cena.append(liniaCeny);
  const ogloszenie = el("div", "tylko-czytnik"); // wynik licytacji dla czytnika ekranu, raz
  ogloszenie.setAttribute("role", "status");
  ekran.append(ogloszenie);

  const przebicia = Object.fromEntries(PRZEBICIA.map((o) => {
    const krotko = el("span", "przebicie-o");
    const reszta = el("span", "przebicie-reszta");
    const guzik = przycisk("glowny", [krotko, reszta], { klik: () => przebij(o) });
    guzik.classList.add(`przebicie-${o}`);
    guzik.title = t(`klawisze.plus${o}`);
    strefy.przebicia.append(guzik);
    return [o, { guzik, krotko, reszta }];
  }));

  const blokerNapis = el("span");
  const bloker = przycisk("bloker", [ikona("bloker"), blokerNapis], { klik: () => (wybieram ? zakonczWybor() : zacznijWybor()) });
  bloker.title = t("klawisze.bloker");
  strefy.bloker.append(bloker);

  const scena = el("div", "scena"); // tu stół rysuje się od nowa
  // Gracz na stole to przycisk: zwykle otwiera „Karty gracza”, a przy wyborze celu Blokera wskazuje cel.
  const polaGraczy = [0, 1, 2, 3].map((n) => {
    const pole = el("button", "cel", el("span", "cel-pole"), el("span", "cel-pole cel-postac"), el("span", "cel-pole"));
    pole.type = "button";
    pole.onclick = () => (wybieram ? wskaz(opis.bloker.cele[n - 1]) : otworzPanel({ nazwa: "karty", miejsce: opis.gracze[n].miejsce }));
    return pole;
  });
  const cele = polaGraczy.slice(1);
  const warstwaGraczy = el("div", "scena cele", ...polaGraczy);
  strefy.stol.append(scena, warstwaGraczy, el("div", "scena", miejsceEfektu));

  const panele = utworzPanele(ekran, {
    t,
    wyslij,
    stan: () => stan,
    naZmiane: (panel) => {
      for (const [guzik, nazwa] of [[kolo, "gra"], [wiedza, "wiedza"], [skroty, "skroty"], [efekt, "efekt"]]) {
        const otwarty = nazwa === "gra" ? panel?.nazwa === "gra" || Boolean(panel?.zGry) : panel?.nazwa === nazwa && !panel.zGry;
        guzik.setAttribute("aria-expanded", String(otwarty));
      }
      if (!komunikat.classList.contains("wazny")) ustawTekst(komunikat, tekstInfo());
    },
  });

  const oferta = utworzOferte(strefy, {
    t,
    zloz(kwota) {
      if (!polaczony || performance.now() < czekam) return;
      czekam = performance.now() + MS_OCZEKIWANIA;
      wyslij({ typ: "oferta", kwota });
    },
    naZmiane: () => {
      ekran.classList.toggle("potwierdzam", oferta.potwierdzam);
      koniecKomunikatu();
    },
  });

  // Komunikat przed rundą: nakładka na stole bez karty.
  const przerwaTytul = el("h2", "przerwa-tytul");
  const przerwaLinie = el("div", "przerwa-linie");
  const przerwaStart = el("div", "przerwa-start");
  const przerwa = el("div", "nakladka", el("div", "nakladka-panel", przerwaTytul, przerwaLinie, przerwaStart));
  przerwaTytul.id = "przerwa-tytul";
  przerwaTytul.tabIndex = -1;
  przerwa.setAttribute("role", "dialog");
  przerwa.setAttribute("aria-labelledby", przerwaTytul.id);

  const rozlaczenie = utworzRozlaczenie(ekran, t);

  // ---------- Akcje ----------
  const zostaloMs = (ms) => Math.max(0, ms - (performance.now() - odebrany));
  const wBuforze = () => zostaloMs(stan.partia.licytacja?.buforMs ?? 0) > 0;

  function przebij(o) {
    const l = stan?.partia.licytacja;
    if (!l || !opis.przebicia || !polaczony || wybieram || przebicia[o].guzik.disabled || wBuforze() || performance.now() < czekam) return;
    wcisniety = przebicia[o].guzik;
    czekam = performance.now() + MS_OCZEKIWANIA;
    wyslij({ typ: "przebij", nad: l.cena, podbicie: o });
  }

  // Wybór celu: dotykasz gracza na stole. Czas biegnie dalej, przebicia czekają, „Anuluj” stoi w miejscu Blokera.
  function zacznijWybor() {
    if (!opis?.bloker?.cele?.length || !polaczony) return;
    panele.zamknij();
    wybieram = true;
    koniecKomunikatu();
    rysujAkcje();
    cele.find((c) => c.getAttribute("aria-disabled") !== "true")?.focus({ preventScroll: true });
  }

  function zakonczWybor() {
    if (!wybieram) return;
    const mialFokus = cele.includes(document.activeElement);
    wybieram = false;
    blokadaWyslana = 0;
    koniecKomunikatu();
    rysujAkcje();
    if (mialFokus) (bloker.disabled ? wiedza : bloker).focus({ preventScroll: true });
  }

  function wskaz(cel) {
    if (!cel || !wybieram || !polaczony || performance.now() < blokadaWyslana) return;
    if (cel.zajety) return pokazKomunikat(t("bloker.juzKrotko")); // wybór trwa, Bloker niezużyty
    blokadaWyslana = performance.now() + MS_OCZEKIWANIA;
    wyslij({ typ: "blokuj", cel: cel.miejsce }); // wybór zamyka dopiero stan z serwera: ktoś mógł być szybszy
  }

  function otworzPanel(panel) {
    zakonczWybor();
    panele.przelacz(panel);
  }

  function klawisz(e) {
    // Przytrzymany Enter nie klika kolejnych przycisków: nie zablokuje gracza ani nie potwierdzi oferty.
    if (e.repeat && e.key === "Enter" && e.target.closest?.(".uklad button")) e.preventDefault();
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || !polaczony || opis?.przerwa) return;
    if (!wybieram && oferta.klawisz(e)) return;
    if (e.target.matches?.("input[type=text]") && e.key !== "Escape") return; // pisanie kwoty to nie skróty
    const o = PRZEBICIA.find((x) => t(`klawisze.plus${x}`) === e.key);
    if (o) przebij(o);
    else if (e.key === "Escape") wybieram ? zakonczWybor() : panele.zamknij();
    else if (wybieram && ["ArrowLeft", "ArrowRight"].includes(e.key)) {
      e.preventDefault();
      const teraz = cele.indexOf(document.activeElement);
      const nastepny = e.key === "ArrowRight" ? teraz + 1 : teraz < 0 ? 2 : teraz + 2;
      cele[nastepny % 3].focus({ preventScroll: true });
    }
    else if (e.key.toUpperCase() === t("klawisze.wiedza")) stan?.ty >= 0 && otworzPanel({ nazwa: "wiedza" });
    else if (e.key.toUpperCase() === t("klawisze.bloker")) wybieram ? zakonczWybor() : zacznijWybor();
  }
  document.addEventListener("keydown", klawisz);

  // Otwarty panel może zasłonić dymek prowadzącego: wtedy cenę mówi komunikat (w pionie dymki są nad panelem).
  const cenaPrzyPanelu = () => (ekran.dataset.panel && okno?.uklad !== "pion" ? opis?.cena ?? "" : "");
  const tekstInfo = () => (wybieram ? t("bloker.wybierz") : oferta.potwierdzam ? t("ciemno.ostateczna") : opis?.info ? (okno?.uklad === "poziom" ? opis.info.krotko : opis.info.tekst) : cenaPrzyPanelu());

  function pokazKomunikat(tekst) {
    komunikat.textContent = tekst;
    komunikat.classList.add("wazny");
    clearTimeout(zegarKomunikatu);
    zegarKomunikatu = setTimeout(koniecKomunikatu, MS_KOMUNIKAT);
  }

  function koniecKomunikatu() {
    clearTimeout(zegarKomunikatu);
    komunikat.classList.remove("wazny");
    ustawTekst(komunikat, tekstInfo());
  }

  // ---------- Rysowanie ----------
  function rysuj(zdarzenia = []) {
    if (!okno) return;
    const jest = (typ) => zdarzenia.find((z) => z.typ === typ);
    ekran.classList.toggle("wynik-licytacji", Boolean(opis.wynik));
    tytul.textContent = opis.tytul;
    plakietkaTestu.hidden = !stan.testowy;
    wiedza.hidden = stan.ty < 0; // osoba bez miejsca nic nie wie
    skroty.hidden = !(stan.testowy && stan.ty === 0);
    const miejsceSkrotow = okno.uklad === "poziom" ? ekran : przyciskiNaglowka; // w poziomie: prawy górny róg
    if (skroty.parentNode !== miejsceSkrotow) miejsceSkrotow.append(skroty);
    ekran.classList.toggle("ze-skrotami", !skroty.hidden);
    rysujStol(jest);
    rysujAkcje(jest("oferta"));
    if (opis.przerwa) {
      ustawTekst(przerwaTytul, opis.przerwa.tytul);
      przerwaLinie.replaceChildren(...opis.przerwa.linie.map((l) => el("div", null, l)));
      if (!przerwa.isConnected) {
        ekran.append(przerwa);
        ustawBezczynnosc();
        przerwaTytul.focus({ preventScroll: true });
      }
    } else if (przerwa.isConnected) {
      przerwa.remove();
      ustawBezczynnosc();
    }
    tykaj();
  }

  // Pod oknem „Brak połączenia” i pod komunikatem przed rundą nic nie da się wybrać, także z klawiatury.
  function ustawBezczynnosc() {
    for (const strefa of Object.values(strefy)) strefa.inert = !polaczony || przerwa.isConnected;
  }

  function rysujAkcje(nowaOferta) {
    ekran.classList.toggle("wybor-celu", wybieram);
    ustawPolaGraczy();
    const trwa = Boolean(opis.akcja);
    // W czasie wyniku układ strefy akcji zostaje, tylko znika: stół nie skacze.
    const klucz = `${stan.partia.runda}:${stan.partia.indeks}`;
    if (!trwa) oferta.pokaz({ tryb: null }, klucz, false);
    else {
      ekran.dataset.tryb = opis.akcja.tryb ?? "";
      if (oferta.pokaz(opis.akcja, klucz, wybieram) && opis.akcja.tryb === "opis") pokazKomunikat(t("bloker.naTobieInfo"));
    }
    ekran.classList.toggle("potwierdzam", oferta.potwierdzam);
    strefy.przebicia.classList.toggle("ukryta", !trwa);
    strefy.glowna.classList.toggle("ukryta", !trwa);
    strefy.bloker.classList.toggle("ukryta", !trwa || !opis.bloker);
    if (!komunikat.classList.contains("wazny")) ustawTekst(komunikat, tekstInfo());
    liniaCeny.setAttribute("aria-live", trwa ? "polite" : "off"); // odliczania po licytacji czytnik nie powtarza co sekundę
    ustawTekst(ogloszenie, opis.wynik ? [opis.wynik.tytul, ...opis.wynik.linie].join(". ") : "");
    if (!trwa) return; // linię ceny z wynikiem i odliczaniem ustawia tykaj()
    ustawCene(opis.cena);
    if (nowaOferta) animuj(czas, "odnowiony");
    if (opis.bloker) {
      ustawTekst(blokerNapis, wybieram ? t("bloker.anuluj") : opis.bloker.napis);
      bloker.classList.toggle("przycisk-bloker", !wybieram);
      bloker.classList.toggle("przycisk-drugorzedny", wybieram);
      bloker.disabled = opis.bloker.wylaczony;
    }
    if (!opis.przebicia) return;
    for (const { o, krotko, reszta, zaMalo, wylaczone } of opis.przebicia) {
      const p = przebicia[o];
      p.krotko.textContent = krotko;
      p.reszta.textContent = reszta;
      p.guzik.classList.toggle("za-malo", zaMalo);
      p.guzik.disabled = wylaczone || wybieram;
    }
  }

  // Etykiety pól graczy: „Karty gracza Bartek” albo „Zablokuj: Bartek”. Siebie nie da się zablokować.
  function ustawPolaGraczy() {
    polaGraczy.forEach((pole, n) => {
      const cel = wybieram ? opis.bloker.cele[n - 1] : null;
      pole.disabled = wybieram && !cel;
      pole.setAttribute("aria-label", cel ? cel.etykieta : t("a11y.kartyGracza", { imie: opis.gracze[n].pseudonim }));
      pole.setAttribute("aria-disabled", String(Boolean(cel?.zajety)));
    });
  }

  // „450 zł · prowadzi Bartek”: na telefonie w poziomie kwota i reszta są w osobnych wierszach.
  function ustawCene(tekst) {
    const [kwota, ...reszta] = tekst.split(t("wspolne.sep"));
    ustawTekst(cenaKwota, kwota); // bez zmian nic nie wpisujemy: czytnik ekranu by to powtarzał
    ustawTekst(cenaReszta, reszta.join(t("wspolne.sep")));
  }

  function rysujStol(jest) {
    const { uklad: nazwa, szer, wys, k } = okno;
    const para = opis.karty.length > 1;
    ekran.classList.toggle("para", para);
    const g = rozmiescStol(nazwa, szer, wys, k, {
      rzedy: opis.gracze.map((x, i) => rzedyKafelkow(
        [...(i < (nazwa === "pion" ? 1 : 2) && x.znacznik ? [szerZnacznika(x, i)] : []), ...x.kafelki.map(szerKafelka)],
        maksRzedu(nazwa, i, szer, k, para),
      )),
      znacznik: opis.gracze.slice(1).some(maZnacznik),
      para,
      wynik: Boolean(opis.wynik),
      dymek: Boolean(mojDymek()) || opis.akcja?.tryb === "przebicia",
    });
    const elementy = [umiesc(el("div", "obrus"), { left: g.obrus.x - g.obrus.rx, top: g.obrus.y - g.obrus.ry, width: 2 * g.obrus.rx, height: 2 * g.obrus.ry })];

    opis.gracze.forEach((gracz, i) => elementy.push(rysujPostac(gracz, g.gracze[i], jest)));
    if (opis.wynik) elementy.push(...rysujWynik(g, jest));
    else {
      opis.karty.forEach((przedmiot, i) => {
        const karta = polozKarte(przedmiot, g.karty[i]);
        if (jest("odkryta")) karta.classList.add("wchodzi");
        elementy.push(karta);
      });
    }
    opis.gracze.forEach((gracz, i) => elementy.push(...rysujGracza(gracz, g.gracze[i], i > 0 && !g.kafelkiPrzeciwnikow, jest)));
    scena.replaceChildren(...elementy);
    ustawCele(g);
    // „i” przy karcie: efekt jej kategorii, a przy parze obu kategorii w zakładkach.
    warstwaGraczy.hidden = !opis.akcja;
    efekt.hidden = !opis.akcja;
    if (!efekt.hidden) {
      const nazwy = kategorieZeStolu(stan.partia).map((kat) => t(`kategoria.mianownik.${kat}`));
      efekt.setAttribute("aria-label", t("a11y.efekt", { kategoria: nazwy.length > 1 ? t("wspolne.i", { lista: nazwy[0], ostatni: nazwy[1] }) : nazwy[0] }));
      umiesc(miejsceEfektu, { left: g.efekt.x, top: g.efekt.y });
    }

    // Gdy „Ania (ty)” się nie mieści, zostaje „Ty” (komponenty.md, iteracja 8.1).
    for (const imie of strefy.stol.querySelectorAll(".plakietka-imie[data-krotko]")) {
      if (imie.scrollWidth > imie.clientWidth) imie.textContent = imie.dataset.krotko;
    }
  }

  // Cel to trzy pola dotyku jednego przycisku: plakietka (co najmniej 44 px), kafelki dokładnie tam, gdzie są,
  // i sylwetka postaci. Postacie leżą najniżej, więc przy styku dwóch graczy wygrywa kafelek albo plakietka.
  function ustawCele(g) {
    const stol = strefy.stol.getBoundingClientRect();
    opis.gracze.forEach(({ miejsce }, n) => {
      const { x, postacX = x, stopy, postac, plakietka } = g.gracze[n];
      const wysPlakietki = (okno.uklad === "pion" ? 48 : 30) * okno.k;
      const wys = Math.max(wysPlakietki, 44);
      const szer = plakietka.szer - 3 * okno.k; // w pionie plakietki stoją gęściej niż 8 px
      // Zapas do 44 px: w poziomie gracz z lewej ma go nad plakietką, a dolny pod nią, bo stoją blisko siebie.
      const zapas = wys - wysPlakietki;
      const nad = okno.uklad === "poziom" && n === 2 ? zapas : okno.uklad === "poziom" && n === 1 ? 0 : zapas / 2;
      const [left, top] = [x - szer / 2, plakietka.y - nad];
      const cel = polaGraczy[n];
      cel.dataset.gracz = miejsce;
      cel.style.setProperty("--nad", px(nad));
      cel.style.setProperty("--pod", px(zapas - nad));
      umiesc(cel, { left, top, width: szer, height: wys });
      const [, polePostaci, poleKafelkow] = cel.children;
      const w = 148 * postac;
      umiesc(polePostaci, { left: postacX - w / 2 - left, top: stopy - 142 * postac - top, width: w, height: 142 * postac });
      const pod = scena.querySelector(`.pod-plakietka[data-gracz="${miejsce}"]`)?.getBoundingClientRect();
      poleKafelkow.hidden = !pod;
      if (pod) umiesc(poleKafelkow, { left: pod.left - stol.left - left, top: pod.top - stol.top - top, width: pod.width, height: pod.height });
    });
  }

  const polozKarte = (przedmiot, { x, y, skala }, klasa = "") => umiesc(el("div", `karta-stolu ${klasa}`, rysujKarte(przedmiot, skala, t)), { left: x, top: y });

  function rysujPostac({ miejsce, szary }, g, jest) {
    const postac = ikona("postac");
    postac.setAttribute("class", `postac${szary ? " szara" : ""}${jest("blokada")?.kogo === miejsce ? " szarzeje" : ""}`);
    for (const co of ["ubranie", "skora", "wlosy"]) postac.style.setProperty(`--${co}`, `var(--postac-${co}-${miejsce})`);
    const w = 148 * g.postac;
    postac.dataset.gracz = miejsce;
    return umiesc(postac, { left: (g.postacX ?? g.x) - w / 2, top: g.stopy - 142 * g.postac, width: w, height: 144 * g.postac });
  }

  function rysujGracza(gracz, g, bezKafelkow, jest) {
    const wygrana = jest("wygrana")?.gracz === gracz.miejsce ? jest("wygrana") : null;
    const imie = el("span", "plakietka-imie", gracz.imie);
    if (gracz.krotko !== gracz.imie) imie.dataset.krotko = gracz.krotko;
    const saldo = el("span", "plakietka-saldo", gracz.saldo);
    const wlasnieZablokowany = jest("blokada")?.kogo === gracz.miejsce;
    const plakietka = el("div", `plakietka plakietka-${gracz.stan}${gracz.miejsce === stan.ty ? "" : " plakietka-cel"}${jest("dogrywka")?.gracze.includes(gracz.miejsce) ? " pulsuje" : ""}${wlasnieZablokowany ? " drga" : ""}`, gracz.stan === "zablokowany" ? ikona("blokada") : null, imie, saldo);
    plakietka.style.width = `${g.plakietka.szer / okno.k}px`;
    plakietka.title = gracz.imie;
    plakietka.dataset.gracz = gracz.miejsce;
    const elementy = [naSrodku(plakietka, g.x, g.plakietka.y)];
    const przedtem = poprzedni?.partia.gracze[gracz.miejsce].gotowka;
    if ((jest("wygrana") || jest("wyszla")) && przedtem !== undefined && przedtem !== gracz.gotowka) odliczSaldo(saldo, przedtem, gracz.gotowka);
    const zmiana = zmianaZEfektu(gracz.miejsce, jest);
    if (zmiana && !spokojnie()) {
      elementy.push(naSrodku(el("div", `zmiana-salda ${zmiana < 0 ? "minus" : ""}`,
        `${zmiana < 0 ? "−" : "+"}${t("wspolne.kwota", { kwota: Math.abs(zmiana) })}`), g.x, g.plakietka.y - 26 * okno.k));
    }

    const { znacznik } = gracz;
    const status = maZnacznik(gracz) && el("div", `status-gracza${wlasnieZablokowany ? " zjezdza" : ""}`, tekstZnacznika(znacznik));
    const kafelki = el("div", "kafelki", ...gracz.kafelki.map((x) => rysujKafelek(x, Boolean(wygrana))));
    kafelki.style.maxWidth = `${g.kafelki.maks / okno.k}px`;
    const obok = g.kafelki.znacznik === "obok";
    if (obok && status) kafelki.prepend(status);
    const pod = el("div", `pod-plakietka ${obok ? "obok" : ""}`, g.kafelki.znacznik === "pod" ? status || null : null, bezKafelkow ? null : kafelki);
    pod.dataset.gracz = gracz.miejsce;
    if (pod.childElementCount) {
      const miejsce = naSrodku(pod, g.kafelki.x, g.kafelki.y);
      miejsce.classList.toggle("od-lewej", Boolean(g.kafelki.odLewej));
      elementy.push(miejsce);
    }

    const dymekGracza = gracz === opis.gracze[0] ? mojDymek() : gracz.dymek;
    if (dymekGracza) {
      const dymek = rysujDymek(dymekGracza.tekst, dymekGracza.rodzaj, g.dymek);
      if (jest("oferta") || jest("oferta-w-ciemno")?.gracz === gracz.miejsce || jest("ujawnienie")) dymek.classList.add("wskakuje");
      elementy.push(dymek);
    } else if (zanika?.miejsce === gracz.miejsce && performance.now() < zanika.do && !opis.wynik) {
      elementy.push(rysujDymek(zanika.tekst, "zanika", g.dymek));
    }
    return elementy;
  }

  // Własna blokada na telefonie jest już opisana w komunikacie, więc nie powtarzamy jej pod plakietką.
  // Na niskim telefonie w pionie „poza dogrywką” mówi sama szara postać.
  const ciasno = () => okno.uklad === "pion" && !kafelkiPrzeciwnikow(okno.wys, okno.k);
  // Tam też Twoja przegrana kwota jest już w panelu widza.
  const mojDymek = () => (opis.akcja?.tryb === "widz" && ciasno() ? null : opis.gracze[0].dymek);
  const maZnacznik = ({ znacznik, miejsce, stan: s }) => Boolean(znacznik) && !(znacznik.poza && ciasno()) && !(s === "zablokowany" && miejsce === stan.ty && okno.uklad !== "16x9");
  const tekstZnacznika = (z) => (z.dlugi && okno.uklad === "16x9" ? z.dlugi : z.tekst);
  const szerZnacznika = (gracz) => (maZnacznik(gracz) ? Math.min(220, tekstZnacznika(gracz.znacznik).length * 7.4 + 20) : 0);

  // Ile gracz dostał albo stracił przez efekt kupionej karty: napis unosi się nad plakietką.
  function zmianaZEfektu(miejsce, jest) {
    const inkowie = jest("premia-inkow");
    if (inkowie?.gracz === miejsce) return inkowie.kwota;
    return -(jest("strata-orientu")?.straty.find((x) => x.gracz === miejsce)?.kwota ?? 0);
  }

  const szerKafelka = ({ rodzaj, n }) => (rodzaj === "karty" && n > 1 ? 42 : 26); // tokeny: rozmiar.kafelek

  function rysujKafelek({ rodzaj, stan: stanKafelka, kategoria, n, nowy, etykieta }, wlasnie) {
    const k = el("div", `kafelek kafelek-${rodzaj} ${stanKafelka ?? ""} ${nowy ? "nowy" : ""} ${nowy && wlasnie ? "wskakuje" : ""}`,
      ikona(rodzaj === "karty" ? kategoria : rodzaj), n > 1 ? el("span", null, String(n)) : null);
    if (kategoria) k.style.setProperty("--kolor", `var(--kolor-kategoria-${kategoria}-kolor)`);
    k.setAttribute("role", "img");
    k.setAttribute("aria-label", etykieta);
    return k;
  }

  function rysujDymek(tekst, klasa, { x, y, od }) {
    const d = el("div", `dymek dymek-${klasa}`, tekst);
    const wezel = el("div", `miejsce-dymka od-${od}`, d);
    return umiesc(wezel, { left: x, top: y });
  }

  function rysujWynik(g, jest) {
    const { tytul: naglowek, linie: pelne, linieKrotko } = opis.wynik;
    const linie = (okno.uklad === "poziom" && linieKrotko) || pelne;
    const panel = el("div", "panel-wyniku", el("div", "panel-wyniku-tytul", naglowek), ...linie.map((l) => el("div", null, l)));
    panel.style.width = `${g.wynik.szer / okno.k}px`;
    const elementy = [umiesc(el("div", "miejsce-wyniku", panel), { left: g.wynik.x, top: g.wynik.y })];
    const ruch = !spokojnie();
    const odkryta = jest("odkryta-zakryta") && ruch ? 1 : null; // druga karta pary odwraca się z rewersu na awers
    opis.karty.forEach((przedmiot, i) => {
      const skad = g.karty[i];
      const dokad = g.wynik.karty[i];
      if (dokad) {
        const { x, y, skala } = dokad;
        const karta = polozKarte(przedmiot, dokad, "karta-mala");
        if (i === odkryta) odwroc(karta, skala);
        if (ruch && (jest("wygrana") || jest("wyszla") || jest("ujawnienie"))) {
          const powrot = `translate(${skad.x - x}px, ${skad.y - y}px) scale(${skad.skala / skala})`;
          karta.animate([{ transform: powrot }, { transform: "none" }], { duration: MS_LOT, easing: KRZYWA_LOTU })
            .finished.then(() => jest("wygrana") && lecDoZwyciezcy(karta, g, dokad, 700), () => {});
        }
        if (jest("wyszla")) karta.classList.add("wychodzi");
        elementy.push(karta);
      } else if (jest("wygrana") && ruch) {
        // Nie ma miejsca na kartę obok wyniku, więc leci do zwycięzcy.
        const karta = polozKarte(przedmiot, skad, "karta-mala");
        karta.style.zIndex = 3;
        if (i === odkryta) odwroc(karta, skad.skala);
        lecDoZwyciezcy(karta, g, skad, odkryta ? 2 * MS_ODKRYCIE : 0);
        elementy.push(karta);
      }
    });
    return elementy;
  }

  function odwroc(karta, skala) {
    const awers = karta.firstElementChild;
    const rewers = rysujKarte({ zakryta: true }, skala, t);
    rewers.style.position = "absolute";
    rewers.style.inset = "0";
    karta.append(rewers);
    const pol = MS_ODKRYCIE / 2;
    const obrot = (stopnie) => ({ transform: `perspective(900px) rotateY(${stopnie}deg)` });
    rewers.animate([obrot(0), obrot(90)], { duration: pol, delay: 150, fill: "both", easing: "ease-in" }).finished.then(() => rewers.remove(), () => {});
    awers.animate([obrot(-90), obrot(0)], { duration: pol, delay: 150 + pol, fill: "backwards", easing: "ease-out" });
  }

  // Losowanie po dogrywce bez przebicia: obwódka krąży między remisującymi i staje na zwycięzcy.
  // Dopiero potem (dalej) rysuje się wynik, więc nic nie zdradza zwycięzcy wcześniej.
  function losuj({ gracze, zwyciezca }, dalej) {
    const KROKI = 9;
    const n = gracze.length;
    ekran.classList.add("losuje");
    zegaryLosowania = Array.from({ length: KROKI + 1 }, (_, i) => setTimeout(() => {
      if (i === KROKI) return dalej();
      const kto = gracze[(gracze.indexOf(zwyciezca) + (KROKI - 1 - i) * (n - 1)) % n];
      for (const p of scena.querySelectorAll(".plakietka")) p.classList.toggle("wylosowany", Number(p.dataset.gracz) === kto);
      graj("losowanie");
    }, (i / KROKI) ** 1.6 * MS_LOSOWANIE));
  }

  function lecDoZwyciezcy(karta, g, { x, y, skala }, delay) {
    const cel = g.gracze[opis.gracze.findIndex((gracz) => gracz.miejsce === stan.partia.wynik?.zwyciezca)];
    if (!cel) return;
    const mala = 0.08 / skala;
    const przesun = `translate(${cel.kafelki.x - x - 189 * 0.08}px, ${cel.kafelki.y - y}px) scale(${mala})`;
    karta.animate([{ transform: "none", opacity: 1 }, { opacity: 1, offset: 0.7 }, { transform: przesun, opacity: 0 }], { duration: MS_LOT * 1.5, delay, easing: KRZYWA_LOTU, fill: "forwards" });
  }

  function odliczSaldo(wezel, od, doKwoty) {
    if (spokojnie()) return;
    const start = performance.now();
    const krok = () => {
      const postep = Math.min(1, (performance.now() - start) / MS_SALDO);
      wezel.textContent = t("wspolne.kwota", { kwota: Math.round((od + (doKwoty - od) * postep) / 10) * 10 });
      if (postep < 1) requestAnimationFrame(krok);
    };
    krok();
  }

  const px = (v) => `${Math.round(v * 100) / 100}px`;
  const umiesc = (e, polozenie) => {
    for (const [bok, v] of Object.entries(polozenie)) e.style[bok] = px(v);
    return e;
  };
  // Napisy rosną z ekranem (--k): powiększa się zawartość, a położenie zostaje w px strefy.
  const naSrodku = (e, x, y) => umiesc(el("div", "na-srodku", e), { left: x, top: y });

  function animuj(e, klasa) {
    e.classList.remove(klasa);
    void e.offsetWidth; // ponowne uruchomienie animacji CSS
    e.classList.add(klasa);
  }

  // ---------- Czas ----------
  const czekaNaMnie = (l) => (l.rodzaj === "ciemno" ? l.czekamyNa.includes(stan.ty) : Boolean(opis.przebicia) && l.najwyzsza?.gracz !== stan.ty);

  function tykaj() {
    cancelAnimationFrame(klatka);
    const krok = () => {
      if (!stan || !polaczony) return;
      const l = stan.partia.licytacja;
      if (stan.partia.przerwa) {
        ustawTekst(przerwaStart, t("komunikat.start", { s: Math.ceil(zostaloMs(stan.partia.przerwa.pozostaloMs) / 1000) }));
      } else if (l) {
        const ms = zostaloMs(l.pozostaloMs);
        const s = Math.ceil(ms / 1000);
        czas.style.setProperty("--zostalo", ms / l.czasMs);
        czas.classList.toggle("ostatnie", ms > 0 && ms < OSTATNIE_SEKUNDY_MS);
        czas.classList.toggle("koniec", ms === 0);
        // Ostatnie 3 s tyka tylko temu, kto może jeszcze coś zrobić.
        if (s !== tyknieta && s > 0 && s <= 3 && tyknieta === s + 1 && czekaNaMnie(l)) graj("tykniecie");
        tyknieta = s;
        ustawTekst(sekundy, t("licytacja.sekundy", { s }));
        czas.setAttribute("aria-label", t("a11y.timer", { s }));
        const bufor = wBuforze();
        if (bufor !== strefy.przebicia.classList.contains("bufor")) {
          strefy.przebicia.classList.toggle("bufor", bufor);
          for (const { guzik } of Object.values(przebicia)) guzik.setAttribute("aria-disabled", String(bufor));
        }
      } else {
        const s = Math.ceil(zostaloMs(stan.partia.wynik.pozostaloMs) / 1000);
        czas.style.setProperty("--zostalo", 0);
        czas.classList.remove("ostatnie");
        czas.classList.add("koniec");
        ustawTekst(sekundy, t("licytacja.wynik"));
        const dalej = opis.wynik.sprzedane ?? t("licytacja.dalej", { s });
        if (liniaCeny.dataset.tekst !== dalej) ustawCene(dalej);
        liniaCeny.dataset.tekst = dalej;
      }
      if (!l || zostaloMs(l.pozostaloMs) > 0) klatka = requestAnimationFrame(krok);
    };
    if (stan.partia.licytacja) delete liniaCeny.dataset.tekst;
    krok();
  }
  const ustawTekst = (e, tekst) => { if (e.textContent !== tekst) e.textContent = tekst; };

  function przyjmij(nowy) {
    const zdarzenia = polaczony && stan ? nowy.zdarzenia ?? [] : [];
    const poprzednia = stan?.partia.licytacja?.najwyzsza;
    const przebicie = zdarzenia.find((z) => z.typ === "oferta");
    if (przebicie && poprzednia && poprzednia.gracz !== przebicie.gracz) {
      zanika = { miejsce: poprzednia.gracz, tekst: t("wspolne.kwota", { kwota: poprzednia.kwota }), do: performance.now() + MS_ZANIK_DYMKA };
    } else if (!nowy.partia.licytacja) zanika = null;
    poprzedni = stan;
    stan = nowy;
    odebrany = performance.now();
    czekam = 0;
    const para = `${stan.partia.runda}:${stan.partia.indeks}`;
    if (stan.partia.wynik?.oferty) ujawnione = { para, oferty: stan.partia.wynik.oferty };
    opis = opiszStol(stan, t, { oferty: ujawnione?.para === para ? ujawnione.oferty : null });
    const nowaKarta = poprzedni?.partia.runda !== stan.partia.runda || poprzedni?.partia.indeks !== stan.partia.indeks;
    if (!opis.akcja) panele.zamknij();
    else if (nowaKarta) panele.nowaKarta(kategorieZeStolu(stan.partia));
    // Koniec licytacji (także gdy od razu weszła następna karta), blokada na Tobie albo Bloker użyty.
    if (!opis.bloker?.cele?.length || nowaKarta) zakonczWybor();
    ostatnieZdarzenia = zdarzenia;
    rysuj(zdarzenia);
    panele.odswiez();
    const dzwiek = dzwiekZdarzen(zdarzenia, stan.ty);
    if (dzwiek) graj(dzwiek);
    const gotowka = dzwiekGotowki(zdarzenia, stan.ty);
    if (gotowka) setTimeout(graj, 500, gotowka);
    const blokada = zdarzenia.find((z) => z.typ === "blokada");
    const prowadzi = stan.partia.licytacja?.najwyzsza?.gracz;
    if (blokada && blokada.kogo === prowadzi) pokazKomunikat(t(okno?.uklad === "poziom" ? "bloker.ofertaWaznaKrotko" : "bloker.ofertaWMocy", { imie: stan.miejsca[blokada.kogo].pseudonim }));
  }

  uklad.start();

  return {
    // Nowy stan z serwera. Zdarzenia (animacje) tylko na żywo: po powrocie połączenia rysuje się stan końcowy.
    pokaz(nowy) {
      const { wynik: nowyWynik, runda, indeks } = nowy.partia;
      if (losowanie && nowyWynik && !nowy.zdarzenia?.length && runda === losowanie.nowy.partia.runda && indeks === losowanie.nowy.partia.indeks) {
        // Ten sam wynik, zmienił się np. ktoś online: krążenie trwa, a na końcu pokaże najnowszy stan.
        losowanie = { nowy: { ...nowy, zdarzenia: losowanie.nowy.zdarzenia }, od: performance.now() };
        return;
      }
      losowanie = null;
      zegaryLosowania.forEach(clearTimeout); // dalsza gra przerywa krążenie
      ekran.classList.remove("losuje");
      const los = polaczony && stan && nowy.zdarzenia?.find((z) => z.typ === "losowanie");
      if (!los || spokojnie()) return przyjmij(nowy);
      losowanie = { nowy, od: performance.now() };
      cancelAnimationFrame(klatka);
      losuj(los, () => {
        ekran.classList.remove("losuje");
        const { nowy: ostatni, od } = losowanie;
        losowanie = null;
        const { wynik } = ostatni.partia;
        const pozostaloMs = Math.max(0, wynik.pozostaloMs - (performance.now() - od));
        przyjmij({ ...ostatni, partia: { ...ostatni.partia, wynik: { ...wynik, pozostaloMs } } });
      });
    },
    bezPolaczenia: () => pokazKomunikat(t("polaczenie.brak")),
    blad(wiadomosc) {
      czekam = 0;
      blokadaWyslana = 0;
      pokazKomunikat(tekstBledu(wiadomosc, t));
      if (wiadomosc.kod !== "uprzedzil") return;
      graj("odrzucenie");
      if (wcisniety) animuj(wcisniety, "odrzucony");
    },
    // Krótkie zerwania (do 1,5 s) są niewidoczne; opóźnieniem zarządza app.js.
    polaczenie(jest) {
      if (jest === polaczony) return;
      polaczony = jest;
      ekran.classList.toggle("rozlaczony", !jest);
      ustawBezczynnosc();
      panele.wstrzymaj(!jest);
      if (jest) {
        rozlaczenie.ukryj();
        if (stan) tykaj();
        pokazKomunikat(t("polaczenie.wrocilo"));
        graj("wlasne");
        return;
      }
      zakonczWybor();
      cancelAnimationFrame(klatka);
      czas.classList.remove("ostatnie");
      czas.classList.add("koniec");
      rozlaczenie.pokaz(odebrany);
    },
    usun() {
      document.removeEventListener("keydown", klawisz);
      cancelAnimationFrame(klatka);
      clearTimeout(zegarKomunikatu);
      zegaryLosowania.forEach(clearTimeout);
      rozlaczenie.ukryj();
      uklad.usun();
    },
  };
}
