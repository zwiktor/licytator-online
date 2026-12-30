// Gdzie na stole stoją gracze, karta, dymki i wynik. Czyste obliczenia w px strefy stołu.
// 16x9 i poziom: współrzędne z mockupu w bazie, skalowane razem. Pion: wiersze liczone z wysokości,
// bo napisy nie maleją, a na niskich telefonach miejsce oddają postacie i karta.
//
// s – skala obrusa, karty i postaci; k – powiększenie napisów, plakietek i kafelków (1–1,5).
// Gracze są w kolejności od Ciebie zgodnie z ruchem wskazówek: Ty, lewa, góra, prawa.
// dymek.od: strona, z której wychodzi ogonek; x to środek dymka ("dol", "gora") albo jego krawędź przy ogonku.

const SKALA_MAKS = 1.5;
const POD_PLAKIETKA = 37; // odstęp od góry plakietki do kafelków
const WYS_KAFELKOW = 26;
const RZAD_KAFELKOW = 30;
const PION_Z_KAFELKAMI = 436; // niższy stół w pionie chowa kafelki przeciwników

const BAZY = {
  "16x9": {
    szer: 944, wys: 524, plakietka: 190,
    obrus: { x: 472, y: 322, rx: 260, ry: 120 }, karty: [{ x: 368, y: 12, skala: 0.55 }], para: [{ x: 247, y: 12, skala: 0.55 }, { x: 487, y: 12, skala: 0.55 }],
    wynik: { x: 517, y: 197, szer: 330, karty: [{ x: 232, y: 132, skala: 0.28 }] },
    wynikPary: { x: 562, y: 197, szer: 284, karty: [{ x: 210, y: 132, skala: 0.26 }, { x: 314, y: 132, skala: 0.26 }] },
    gracze: [
      { x: 592, y: 452, postac: 1, plakietka: 460, znacznik: "obok", dymek: { x: 516, y: 326, od: "prawo" } },
      { x: 262, y: 452, postac: 0.85, plakietka: 460, znacznik: "obok", dymek: { x: 326, y: 344, od: "lewo" } },
      { x: 132, y: 282, postac: 1, plakietka: 310, znacznik: "pod", dymek: { x: 132, y: 110, od: "dol" } },
      { x: 802, y: 210, postac: 1, plakietka: 238, znacznik: "pod", dymek: { x: 772, y: 30, od: "dol" } },
    ],
  },
  poziom: {
    szer: 600, wys: 361, plakietka: 172,
    obrus: { x: 358, y: 207, rx: 190, ry: 80 }, karty: [{ x: 283, y: 6, skala: 0.4 }], para: [{ x: 206, y: 6, skala: 0.285 }, { x: 320, y: 6, skala: 0.285 }],
    wynik: { x: 366, y: 102, szer: 236, karty: [{ x: 168, y: 87, skala: 0.2 }] },
    wynikPary: { x: 330, y: 102, szer: 260, karty: [] }, // na dwie karty obok panelu nie ma miejsca
    gracze: [
      { x: 462, y: 292, postac: 0.5, plakietka: 298, znacznik: "obok", dymek: { x: 395, y: 242, od: "prawo" } },
      { x: 240, y: 292, postac: 0.5, plakietka: 298, znacznik: "obok", dymek: { x: 233, y: 182, od: "dol" } },
      { x: 93, y: 206, postac: 0.55, plakietka: 214, znacznik: "pod", dymek: { x: 93, y: 90, od: "dol" } },
      { x: 528, y: 142, postac: 0.55, plakietka: 150, znacznik: "pod", dymek: { x: 538, y: 26, od: "dol" } },
    ],
  },
};

// Kolejność graczy na ekranie: miejsce Twoje, potem następne po kolei (osoba bez miejsca patrzy z miejsca 0).
export const kolejnoscMiejsc = (ty) => [0, 1, 2, 3].map((i) => (Math.max(ty, 0) + i) % 4);

// opis: { rzedy, znacznik, para, dymek } – ile rzędów kafelków ma każdy gracz, czy któryś przeciwnik ma znacznik,
// czy na stole leżą dwie karty i czy trzeba miejsca na Twój dymek.
export function rozmiescStol(uklad, szer, wys, k = 1, opis = {}) {
  return uklad === "pion" ? pion(szer, wys, k, opis) : zBazy(BAZY[uklad], szer, wys, k, opis);
}

function zBazy(baza, szer, wys, k, { rzedy = [1, 1, 1, 1], znacznik = false, para = false, wynik: poLicytacji = false }) {
  const s = Math.min(szer / baza.szer, wys / baza.wys, SKALA_MAKS);
  const X = (x) => (szer - baza.szer * s) / 2 + x * s;
  const Y = (y) => (wys - baza.wys * s) / 2 + y * s;
  const prawyBrzegKarty = X(baza.karty[0].x + 378 * baza.karty[0].skala);
  const wynik = para ? baza.wynikPary : baza.wynik;
  // Poziom po licytacji pary: gdy masz dwa rzędy kafelków, stoisz wyżej, więc gracz z prawej i panel wyniku robią Ci miejsce.
  const ustepuje = baza === BAZY.poziom && para && poLicytacji && rzedy[0] > 1;
  const mala = (o) => ({ x: X(o.x), y: Y(o.y), skala: o.skala * s });

  return {
    s,
    obrus: { x: X(baza.obrus.x), y: Y(baza.obrus.y), rx: baza.obrus.rx * s, ry: baza.obrus.ry * s },
    karty: (para ? baza.para : baza.karty).map(mala),
    // Poziom: panel stoi dołem tuż nad plakietką gracza z prawej, bo jego wysokość zależy od tekstu.
    wynik: { x: X(wynik.x - (ustepuje ? 28 : 0)), y: baza === BAZY.poziom ? Y(baza.gracze[3].plakietka) - 5 : Y(wynik.y), szer: wynik.szer * (s < 1 ? s : k), karty: wynik.karty.map(mala) },
    kafelkiPrzeciwnikow: true,
    // „i” (44 px): po prawej stronie karty, a przy parze po lewej w połowie wysokości: z prawej siedzi gracz, u góry są przyciski.
    efekt: para ? { x: X(baza.para[0].x) - 52 * k, y: Y(baza.para[0].y + 528 * baza.para[0].skala * 0.45) } : { x: prawyBrzegKarty + 6, y: Y(baza.karty[0].y) },
    gracze: baza.gracze.map((g, i) => {
      // Gracz z prawej mieści się między kartą a kolumną akcji.
      const szerPlakietki = Math.min(baza.plakietka * Math.min(k, Math.max(s, 0.9)), i === 3 && !para ? szer - prawyBrzegKarty - 8 : Infinity);
      const polowa = szerPlakietki / 2;
      // Przy parze w poziomie siadasz bliżej środka, żeby kafelki gracza z prawej nie zasłaniały Ci głowy.
      const blizej = para && baza === BAZY.poziom && i === 0 ? 26 : 0;
      const x = Math.min(Math.max(X(g.x - blizej), polowa), szer - polowa);
      // Napisy nie maleją ze stołem, więc przy dolnej krawędzi plakietka podjeżdża w górę razem z postacią.
      // Pod graczem z lewej stoi w poziomie Bloker (44 px i odstęp), a po licytacji pary zaczyna się plakietka sąsiada.
      const podSpodem = baza === BAZY.poziom && i === 2 ? (para && poLicytacji ? 72 : 50) + (znacznik ? 26 : 0) : 0;
      // Przy parze w poziomie karty sięgają niżej, więc gracz z prawej siada trochę niżej.
      const nizej = para && baza === BAZY.poziom && i === 3 ? (ustepuje ? -22 : 16) * s : 0;
      const plakietkaY = Math.min(Y(g.plakietka) + nizej, wys - (podSpodem + POD_PLAKIETKA + WYS_KAFELKOW + (rzedy[i] - 1) * RZAD_KAFELKOW) * k);
      return {
        x,
        stopy: plakietkaY - (g.plakietka - g.y) * s,
        postac: g.postac * s,
        plakietka: { y: plakietkaY, szer: szerPlakietki },
        kafelki: { x, y: plakietkaY + POD_PLAKIETKA * k, maks: maksKafelkow(baza, i, para) * k, znacznik: g.znacznik },
        dymek: { x: X(g.dymek.x - (blizej && 14) + (para && baza === BAZY.poziom && !poLicytacji ? [0, 14, -14, 0][i] : 0)), y: Y(g.dymek.y) + (nizej || Math.min(0, plakietkaY - Y(g.plakietka))), od: g.dymek.od },
      };
    }),
  };
}

// Szerokość rzędu kafelków: gracze na dole mają więcej miejsca niż ich plakietka (stoi tam też znacznik).
const maksKafelkow = (baza, i, para) => (baza === BAZY.poziom ? [para ? 190 : 224, 200, 172, 172][i] : i < 2 ? 320 : 190);
export function maksRzedu(uklad, i, szer, k, para = false) {
  if (uklad === "pion") return i === 0 ? szer / k - 106 : Math.min(120, szer / k / 3 - 4);
  return maksKafelkow(BAZY[uklad], i, para);
}

// Niski telefon w pionie chowa kafelki przeciwników (widać je po dotknięciu gracza).
export const kafelkiPrzeciwnikow = (wys, k) => wys >= PION_Z_KAFELKAMI * k;

function pion(szer, wys, k, { rzedy = [1, 1, 1, 1], znacznik = false, para = false, dymek = true }) {
  const DYMEK = 42 * k; // z ogonkiem
  const PLAKIETKA = 48 * k;
  const TY_X = 50 * k; // środek Twojej postaci: mieści się nad nią dymek
  const blok = PLAKIETKA + (6 + rzedy[0] * RZAD_KAFELKOW - 4) * k; // Twoja plakietka i kafelki pod nią
  const zKafelkami = kafelkiPrzeciwnikow(wys, k);
  const podKartami = para && dymek ? 44 * k : 0; // przy parze Twój dymek stoi pod kartami
  const podPlakietka = (zKafelkami ? Math.max(...rzedy.slice(1)) * RZAD_KAFELKOW - 4 + (znacznik ? 28 : 0) : znacznik ? 22 : 0) * k;
  const stale = DYMEK + 6 * k + PLAKIETKA + 6 * k + podPlakietka + (zKafelkami ? 20 : 12) * k + blok + podKartami;
  // Twój dymek stoi z lewej strony karty; para zajmuje całą szerokość.
  const obokKarty = para ? (szer - 24) / 280 : (szer / 2 - TY_X - 50 * k) / 68;
  const wolne = wys - stale; // 254 = postać 64 + karta 190
  // Para na niskim ekranie: najpierw maleją postacie, bo nazwy na dwóch wąskich kartach muszą zostać czytelne.
  const s = Math.min(Math.max(wolne / 254 < 0.75 && para ? (wolne < 160 ? 0.35 : 0.5) : wolne / 254, para ? 0.35 : 0.6), SKALA_MAKS, obokKarty);
  const sKarty = para ? Math.min(Math.max((wolne - 64 * s) / 190, 0.6), obokKarty) : s;

  const x = (v) => (v * szer) / 374; // kolumny na całą szerokość
  const stopy = DYMEK + 64 * s;
  const plakietkaY = stopy + 6 * k;
  const kafelkiY = plakietkaY + PLAKIETKA + 6 * k;
  const twojaY = wys - blok;
  const srodekY = (kafelkiY + podPlakietka + twojaY - podKartami) / 2;
  const szerKarty = 378 * 0.36 * sKarty;
  const kartyX = para ? [szer / 2 - szerKarty - 4, szer / 2 + 4] : [szer / 2 - szerKarty / 2];
  const szerPlakietki = Math.min(116 * k, (szer - 16) / 3);

  // Ty: postać tej samej wielkości co inne, obok niej plakietka, a pod plakietką kafelki.
  const twojaLewa = TY_X + 34 * s + 6 * k;
  const twojaSzer = Math.min(150 * k, szer - twojaLewa);
  const twojeStopy = twojaY + Math.min(80 * k, 64 * s + 2 * k); // dymek nad głową nie zachodzi na plakietkę
  const ty = {
    x: twojaLewa + twojaSzer / 2,
    postacX: TY_X,
    stopy: twojeStopy,
    postac: 0.45 * s,
    plakietka: { y: twojaY, szer: twojaSzer },
    kafelki: { x: twojaLewa, y: twojaY + PLAKIETKA + 6 * k, maks: maksRzedu("pion", 0, szer, k) * k, znacznik: "obok", odLewej: true },
    dymek: { x: TY_X, y: twojeStopy - 64 * s - DYMEK, od: "dol" },
  };
  const przeciwnicy = [1, 3, 5].map((n) => ({
    x: (n * szer) / 6,
    stopy,
    postac: 0.45 * s,
    plakietka: { y: plakietkaY, szer: szerPlakietki },
    kafelki: { x: (n * szer) / 6, y: kafelkiY, maks: maksRzedu("pion", 1, szer, k) * k, znacznik: "pod" },
    dymek: { x: (n * szer) / 6, y: 0, od: "dol" },
  }));
  return {
    s,
    obrus: { x: szer / 2, y: srodekY, rx: x(175), ry: Math.min(100 * s, (twojaY - kafelkiY - podPlakietka) / 2 + 8 * k) },
    karty: kartyX.map((x) => ({ x, y: srodekY - (528 * 0.36 * sKarty) / 2, skala: 0.36 * sKarty })),
    wynik: { x: szer / 2, y: srodekY, szer: Math.min(330 * k, szer - 16), karty: [] },
    kafelkiPrzeciwnikow: zKafelkami,
    // Para zajmuje całą szerokość, więc „i” stoi pod nią z prawej, w wierszu Twojej plakietki.
    efekt: para ? { x: szer - 44 * k, y: twojaY + 2 * k } : { x: kartyX[0] + szerKarty + 6, y: srodekY - (528 * 0.36 * sKarty) / 2 },
    gracze: [ty, ...przeciwnicy],
  };
}

// Ile rzędów zajmą kafelki o tych szerokościach, gdy odstęp to 4 px.
export function rzedyKafelkow(szerokosci, maks) {
  let rzedy = 1;
  let zajete = 0;
  for (const w of szerokosci) {
    if (zajete && zajete + 4 + w > maks) {
      rzedy += 1;
      zajete = w;
    } else zajete += (zajete ? 4 : 0) + w;
  }
  return rzedy;
}
