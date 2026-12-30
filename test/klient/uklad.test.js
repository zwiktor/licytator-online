// Układy ekranu gry (docs/design/implementacja.md §1). Tu tylko obliczenia; położenie elementów,
// bezpieczne obszary i cele dotyku sprawdza w przeglądarce `npm run zrzuty`.

import { cecha, scenariusz, oczekuj } from "../support/scenariusz.js";
import { wybierzUklad, powiekszenie } from "../../public/uklad.js";
import { kolejnoscMiejsc, maksRzedu, rozmiescStol, rzedyKafelkow } from "../../public/stol-geometria.js";

cecha("Wybór układu według okna", () => {
  scenariusz("Rozmiary akceptacyjne dostają pion, poziom albo 16:9", () => {
    const oczekiwane = {
      "360x640": "pion", "390x844": "pion", "412x915": "pion",
      "844x390": "poziom",
      "1024x768": "16x9", "1366x768": "16x9", "1920x1080": "16x9",
    };
    for (const [rozmiar, uklad] of Object.entries(oczekiwane)) {
      oczekuj.equal(wybierzUklad(...rozmiar.split("x").map(Number)), uklad, rozmiar);
    }
  });

  scenariusz("Na granicy: kwadrat nie jest pionem, a poziom kończy się na wysokości 500 px", () => {
    oczekuj.equal(wybierzUklad(600, 600), "16x9");
    oczekuj.equal(wybierzUklad(599, 600), "pion");
    oczekuj.equal(wybierzUklad(900, 499), "poziom");
    oczekuj.equal(wybierzUklad(900, 500), "16x9");
  });
});

cecha("Powiększenie razem z ekranem (decyzja z 30.12.2026)", () => {
  scenariusz("Na oknie wzorcowym i mniejszym napisy i przyciski mają rozmiar z designu, na większym rosną do 1,5 raza", () => {
    oczekuj.equal(powiekszenie("16x9", 960, 540), 1);
    oczekuj.equal(powiekszenie("pion", 360, 640), 1);
    oczekuj.equal(powiekszenie("16x9", 1440, 810), 1.5);
    oczekuj.equal(powiekszenie("16x9", 3840, 2160), 1.5);
    oczekuj.equal(powiekszenie("16x9", 1200, 2000), 1.25, "decyduje ciaśniejszy wymiar");
  });
});

cecha("Rozsadzenie graczy", () => {
  scenariusz("Ty na dole, dalej kolejne miejsca zgodnie z ruchem wskazówek zegara", () => {
    oczekuj.deepEqual(kolejnoscMiejsc(0), [0, 1, 2, 3]);
    oczekuj.deepEqual(kolejnoscMiejsc(2), [2, 3, 0, 1]);
    oczekuj.deepEqual(kolejnoscMiejsc(-1), [0, 1, 2, 3], "osoba bez miejsca patrzy z miejsca 1");
  });
});

cecha("Rozmieszczenie stołu", () => {
  // Strefa stołu w oknach akceptacyjnych: [układ, szerokość, wysokość, powiększenie].
  const STREFY = {
    "360x640": ["pion", 344, 392, 1], "390x844": ["pion", 374, 596, 1], "412x915": ["pion", 396, 650, 1.05],
    "740x340": ["poziom", 584, 324, 1], "844x390": ["poziom", 688, 374, 1], "844x390 z wycięciem": ["poziom", 594, 353, 1],
    "1024x768": ["16x9", 1008, 752, 1.07], "1920x1080": ["16x9", 1904, 1064, 1.5],
  };
  const opisy = [{}, { rzedy: [2, 2, 1, 2] }, { rzedy: [1, 1, 2, 1], znacznik: true }, { para: true }, { para: true, znacznik: true, rzedy: [2, 1, 1, 1] }];

  for (const [okno, [uklad, szer, wys, k]] of Object.entries(STREFY)) {
    scenariusz(`${okno}: karty, plakietki i kafelki mieszczą się na stole i nie nachodzą na siebie`, () => {
      for (const opis of opisy) {
        const g = rozmiescStol(uklad, szer, wys, k, opis);
        const wysPlakietki = (uklad === "pion" ? 48 : 30) * k;
        const plakietki = g.gracze.map((x) => ({
          l: x.x - x.plakietka.szer / 2, p: x.x + x.plakietka.szer / 2, g: x.plakietka.y, d: x.plakietka.y + wysPlakietki,
        }));
        const karty = g.karty.map((q) => ({ l: q.x, p: q.x + 378 * q.skala, g: q.y, d: q.y + 528 * q.skala }));
        const wszystko = [...karty, ...plakietki];
        for (const r of wszystko) oczekuj.ok(r.l >= -0.5 && r.p <= szer + 0.5 && r.g >= -0.5 && r.d <= wys + 0.5, JSON.stringify(r));
        wszystko.forEach((a, i) => wszystko.slice(i + 1).forEach((b) => {
          oczekuj.ok(a.p <= b.l + 0.5 || b.p <= a.l + 0.5 || a.d <= b.g + 0.5 || b.d <= a.g + 0.5, `${JSON.stringify(a)} i ${JSON.stringify(b)}`);
        }));
        const [ty] = g.gracze;
        const rzedy = opis.rzedy?.[0] ?? 1;
        oczekuj.ok(ty.kafelki.y + (rzedy * 30 - 4) * k <= wys + 0.5, "Twoje kafelki nie wychodzą dołem");
      }
    });
  }

  scenariusz("W pionie Twoja postać jest tak duża jak inne, dymek wychodzi znad jej głowy, a kafelki stoją przy niej pod plakietką", () => {
    for (const [szer, wys, k] of [[344, 420, 1], [374, 624, 1], [396, 680, 1.05]]) {
      const g = rozmiescStol("pion", szer, wys, k);
      const [ty, inny] = g.gracze;
      oczekuj.equal(ty.postac, inny.postac);
      oczekuj.equal(ty.dymek.x, ty.postacX);
      oczekuj.equal(ty.dymek.od, "dol");
      oczekuj.ok(Math.abs(ty.stopy - ty.dymek.y - (inny.stopy - inny.dymek.y)) < 0.5, "ten sam odstęp dymka od postaci");
      oczekuj.ok(ty.dymek.x + 46 * k <= g.karty[0].x, "dymek obok karty");
      oczekuj.ok(ty.kafelki.y > ty.plakietka.y && Math.abs(ty.kafelki.x - (ty.x - ty.plakietka.szer / 2)) < 0.5);
    }
  });

  scenariusz("Na niskim telefonie w pionie znikają kafelki przeciwników, na wyższym zostają", () => {
    oczekuj.equal(rozmiescStol("pion", 344, 435).kafelkiPrzeciwnikow, false);
    oczekuj.equal(rozmiescStol("pion", 344, 436).kafelkiPrzeciwnikow, true);
  });

  scenariusz("Kafelki zawijają się do następnego rzędu, gdy brakuje szerokości", () => {
    oczekuj.equal(rzedyKafelkow([26, 26, 26, 26], 116), 1);
    oczekuj.equal(rzedyKafelkow([26, 26, 26, 26], 115), 2);
    oczekuj.equal(rzedyKafelkow([26], 10), 1);
    oczekuj.ok(maksRzedu("pion", 1, 344, 1) < 120);
  });
});
