// Trzy układy ekranu gry (docs/design/implementacja.md §1): pion, poziom (telefon) i 16x9 (komputer, tablet).
// Układ dzieli ekran na strefy; ich położenie jest w uklad.css. Skaluje się tylko stół, reszta ma stałe rozmiary.

// Baza stołu w px (z mockupu, po odjęciu stref). Środek i promienie obrusa oraz lewy górny róg karty – w tej bazie.
export const STOLY = {
  "16x9": { szer: 944, wys: 524, obrus: { x: 472, y: 322, rx: 260, ry: 120 }, karta: { x: 368, y: 12, skala: 0.55 } },
  poziom: { szer: 600, wys: 361, obrus: { x: 358, y: 207, rx: 190, ry: 80 }, karta: { x: 283, y: 6, skala: 0.4 } },
  pion: { szer: 374, wys: 524, obrus: { x: 187, y: 327, rx: 175, ry: 100 }, karta: { x: 119, y: 232, skala: 0.36 } },
};

const SKALA_MAKS = 1.5;
const SKALA_MIN_PION = 0.6;
const WYSOKOSC_TELEFONU = 500; // niższe okno poziome to telefon
const STOL_Z_KAFELKAMI = 380; // w pionie: niższy stół chowa kafelki przeciwników

export function wybierzUklad(szer, wys) {
  if (szer < wys) return "pion";
  return wys < WYSOKOSC_TELEFONU ? "poziom" : "16x9";
}

export function skalaStolu(uklad, szer, wys) {
  const baza = STOLY[uklad];
  const skala = Math.min(szer / baza.szer, wys / baza.wys, SKALA_MAKS);
  return uklad === "pion" ? Math.max(skala, SKALA_MIN_PION) : skala;
}

export const kafelkiPrzeciwnikow = (uklad, wysStolu) => uklad !== "pion" || wysStolu >= STOL_Z_KAFELKAMI;

const STREFY = ["stol", "naglowek", "czas", "cena", "przebicia", "bloker"];

// Buduje strefy w kontenerze i pilnuje układu przy zmianie okna.
// → { strefy: { naglowek, stol, … }, usun() }; zmiana(uklad) woła się na starcie i po każdej zmianie układu.
export function utworzUklad(kontener, zmiana = () => {}) {
  const ekran = document.createElement("div");
  ekran.className = "uklad";
  const strefy = Object.fromEntries(STREFY.map((nazwa) => {
    const strefa = document.createElement("div");
    strefa.className = `strefa-${nazwa}`;
    ekran.append(strefa);
    return [nazwa, strefa];
  }));
  const blok = document.createElement("div");
  blok.className = "stol-blok";
  strefy.stol.append(blok);
  kontener.replaceChildren(ekran);

  let uklad = null;
  const dopasuj = () => {
    const nowy = wybierzUklad(window.innerWidth, window.innerHeight);
    if (nowy !== uklad) {
      uklad = nowy;
      ekran.dataset.uklad = uklad;
      blok.style.width = `${STOLY[uklad].szer}px`;
      blok.style.height = `${STOLY[uklad].wys}px`;
      zmiana(uklad);
    }
    const { clientWidth, clientHeight } = strefy.stol;
    ekran.style.setProperty("--skala", skalaStolu(uklad, clientWidth, clientHeight));
    ekran.classList.toggle("bez-kafelkow", !kafelkiPrzeciwnikow(uklad, clientHeight));
  };
  // Obserwujemy też strefę stołu: zmienia wysokość, gdy strefa akcji urośnie (np. dwuwierszowa cena).
  const obserwator = new ResizeObserver(dopasuj);
  window.addEventListener("resize", dopasuj);
  window.addEventListener("orientationchange", dopasuj);
  // Mikrozadanie: wołający ma już zwrócone strefy, gdy pierwszy raz dostaje układ.
  queueMicrotask(() => {
    dopasuj();
    obserwator.observe(strefy.stol);
  });

  return {
    strefy: { ...strefy, stol: blok },
    usun() {
      obserwator.disconnect();
      window.removeEventListener("resize", dopasuj);
      window.removeEventListener("orientationchange", dopasuj);
      ekran.remove();
    },
  };
}
