// Dźwięki i wibracje (docs/design/komponenty.md → Dźwięk i wibracje): Web Audio, bez plików.
// graj("wlasne") nic nie robi, gdy gracz wyłączył dźwięk albo przeglądarka go jeszcze nie pozwala.

import { wlaczone } from "./ustawienia.js";

const MIN_ODSTEP_CUDZYCH_MS = 300; // tokeny: ruch.dzwiek
// Ton: [Hz albo [od, do] (losowo), początek w s, długość w s, kształt fali, głośność].
const DZWIEKI = {
  cudze: { tony: [[880, 0, 0.08, "triangle", 0.08]] },
  wlasne: { tony: [[660, 0, 0.08, "triangle", 0.08], [990, 0.08, 0.08, "triangle", 0.08]], wibracja: 15 },
  tykniecie: { tony: [[1200, 0, 0.05, "square", 0.04]], wibracja: 30 },
  wygrana: { tony: [[523, 0, 0.12, "sine", 0.1], [659, 0.12, 0.12, "sine", 0.1], [784, 0.24, 0.2, "sine", 0.1]] },
  odrzucenie: { tony: [[180, 0, 0.18, "sawtooth", 0.06]], wibracja: [20, 40, 20] },
  blokada: { tony: [[220, 0, 0.15, "square", 0.05]] },
  losowanie: { tony: [[700, 0, 0.04, "triangle", 0.06]] },
  kostka: { tony: [[[300, 500], 0, 0.04, "square", 0.04]], wibracja: 5 },
  kostkaStaje: { tony: [[[300, 500], 0, 0.04, "square", 0.04]], wibracja: 20 },
  wgore: { tony: [[1320, 0, 0.07, "sine", 0.07], [1760, 0.07, 0.1, "sine", 0.07]] },
  wdol: { tony: [[330, 0, 0.15, "sine", 0.08]] },
};

let audio = null;
let ostatnieCudze = -Infinity;

// Przeglądarka pozwala na dźwięk dopiero po dotknięciu strony.
if (typeof document !== "undefined") {
  const obudz = () => {
    try {
      audio ??= new AudioContext();
      if (audio.state !== "running") audio.resume();
    } catch {}
  };
  // Safari na iPhonie uznaje za dotknięcie dopiero koniec dotyku.
  for (const zdarzenie of ["pointerdown", "touchend", "click", "keydown"]) document.addEventListener(zdarzenie, obudz, { passive: true });
}

export function graj(nazwa) {
  const { tony, wibracja } = DZWIEKI[nazwa];
  if (nazwa === "cudze") {
    if (performance.now() - ostatnieCudze < MIN_ODSTEP_CUDZYCH_MS) return;
    ostatnieCudze = performance.now();
  }
  if (wibracja && wlaczone("wibracje")) navigator.vibrate?.(wibracja);
  if (!audio || audio.state !== "running" || !wlaczone("dzwiek")) return;
  for (const [hz, od, ile, fala, glosnosc] of tony) {
    const start = audio.currentTime + od;
    const zrodlo = audio.createOscillator();
    const poziom = audio.createGain();
    zrodlo.type = fala;
    zrodlo.frequency.value = Array.isArray(hz) ? hz[0] + Math.random() * (hz[1] - hz[0]) : hz;
    poziom.gain.setValueAtTime(glosnosc, start);
    poziom.gain.exponentialRampToValueAtTime(0.0001, start + ile);
    zrodlo.connect(poziom).connect(audio.destination);
    zrodlo.start(start);
    zrodlo.stop(start + ile);
  }
}

// Po włączeniu przełącznika od razu słychać (albo czuć), co włączył.
export function wyprobuj(nazwa) {
  if (nazwa === "wibracje") navigator.vibrate?.(30);
  else graj("wlasne");
}

const stracilem = (zdarzenia, ty) => zdarzenia.some((z) => z.typ === "strata-orientu" && z.straty.some((x) => x.gracz === ty && x.kwota > 0));

// Gotówka po fanfarze, pół sekundy później: premia Inków zwycięzcy albo strata przez Orient po losowaniu.
export function dzwiekGotowki(zdarzenia, ty) {
  if (zdarzenia.some((z) => z.typ === "premia-inkow" && z.gracz === ty)) return "wgore";
  return zdarzenia.some((z) => z.typ === "losowanie") && stracilem(zdarzenia, ty) ? "wdol" : null;
}

// Co zagrać po stanie z serwera: najważniejsze zdarzenie dla tego gracza (albo null).
export function dzwiekZdarzen(zdarzenia, ty) {
  const jest = (typ, warunek = () => true) => zdarzenia.some((z) => z.typ === typ && warunek(z));
  const ja = (z) => z.gracz === ty;
  if (jest("wygrana", ja)) return "wygrana";
  if (jest("losowanie")) return "wygrana"; // wynik losowania słyszą wszyscy
  if (stracilem(zdarzenia, ty)) return "wdol";
  if (jest("doplata")) return "wgore";
  if (jest("blokada")) return "blokada";
  if (jest("oferta", ja) || jest("oferta-w-ciemno", ja) || jest("gotowy", ja)) return "wlasne";
  if (jest("oferta")) return "cudze";
  return null;
}
