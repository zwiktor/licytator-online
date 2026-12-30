// Trzy układy ekranu gry (docs/design/implementacja.md §1): pion, poziom (telefon) i 16x9 (komputer, tablet).
// Układ dzieli ekran na strefy; ich położenie jest w uklad.css, a rozmieszczenie stołu w stol-geometria.js.

const WYSOKOSC_TELEFONU = 500; // niższe okno poziome to telefon
const POWIEKSZENIE_MAKS = 1.5;
// Okna, dla których mockup podaje rozmiary. Na większych rośnie wszystko, na mniejszych napisy i przyciski zostają.
const OKNO_WZORCOWE = { "16x9": [960, 540], poziom: [844, 390], pion: [390, 844] };

export function wybierzUklad(szer, wys) {
  if (szer < wys) return "pion";
  return wys < WYSOKOSC_TELEFONU ? "poziom" : "16x9";
}

// Powiększenie napisów, plakietek i przycisków razem z ekranem: 1–1,5 (decyzja Wiktora z 30.12.2026).
export function powiekszenie(uklad, szer, wys) {
  const [w, h] = OKNO_WZORCOWE[uklad];
  return Math.min(Math.max(1, Math.min(szer / w, wys / h)), POWIEKSZENIE_MAKS);
}

const STREFY = ["stol", "naglowek", "czas", "komunikat", "cena", "przebicia", "glowna", "bloker"];

// Buduje strefy w kontenerze i pilnuje układu przy zmianie okna.
// zmiana({ uklad, szer, wys, k }) woła się na starcie i po każdej zmianie: wymiary strefy stołu i powiększenie.
export function utworzUklad(kontener, zmiana = () => {}) {
  const ekran = document.createElement("div");
  ekran.className = "uklad";
  const strefy = Object.fromEntries(STREFY.map((nazwa) => {
    const strefa = document.createElement("div");
    strefa.className = `strefa-${nazwa}`;
    ekran.append(strefa);
    return [nazwa, strefa];
  }));
  kontener.replaceChildren(ekran);

  let ostatni = "";
  const dopasuj = () => {
    const uklad = wybierzUklad(window.innerWidth, window.innerHeight);
    const k = powiekszenie(uklad, window.innerWidth, window.innerHeight);
    ekran.dataset.uklad = uklad;
    ekran.style.setProperty("--k", k);
    const { clientWidth: szer, clientHeight: wys } = strefy.stol;
    const klucz = [uklad, szer, wys, k].join();
    if (klucz === ostatni) return;
    ostatni = klucz;
    zmiana({ uklad, szer, wys, k });
  };
  // Obserwujemy też strefę stołu: zmienia wysokość np. po zmianie bezpiecznego obszaru.
  const obserwator = new ResizeObserver(dopasuj);
  window.addEventListener("resize", dopasuj);
  window.addEventListener("orientationchange", dopasuj);

  return {
    ekran,
    strefy,
    start() {
      dopasuj();
      obserwator.observe(strefy.stol);
    },
    usun() {
      obserwator.disconnect();
      window.removeEventListener("resize", dopasuj);
      window.removeEventListener("orientationchange", dopasuj);
      ekran.remove();
    },
  };
}

// Ekran bez stołu (start, lobby, przygotowanie, koniec): sam wybór układu i powiększenie.
export function utworzEkranPelny(kontener, klasa) {
  const ekran = document.createElement("div");
  ekran.className = `pelny ${klasa}`;
  kontener.replaceChildren(ekran);
  const dopasuj = () => {
    const uklad = wybierzUklad(window.innerWidth, window.innerHeight);
    ekran.dataset.uklad = uklad;
    ekran.style.setProperty("--k", powiekszenie(uklad, window.innerWidth, window.innerHeight));
  };
  window.addEventListener("resize", dopasuj);
  window.addEventListener("orientationchange", dopasuj);
  dopasuj();
  return {
    ekran,
    usun() {
      window.removeEventListener("resize", dopasuj);
      window.removeEventListener("orientationchange", dopasuj);
      ekran.remove();
    },
  };
}
