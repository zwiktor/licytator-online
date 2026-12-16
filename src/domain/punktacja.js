// Domena: punktacja końcowa partii (jak na arkuszu wyników). Czysta funkcja.
//
//   wynikPartii(stanPartii, rzut) → { rzut, gracze: [{ gotowka, karty, egipt, polinezja,
//                                    unikaty, suma, liczby }], zwyciezcy: [miejsca] }
//
// Wynik = gotówka + wartości kart (tabela scenariusza) + premie końcowe.
// Jeden wspólny rzut k6 dla wszystkich (decyzja 2026-12-16).
// Zwycięzca: najwyższy wynik; przy remisie więcej gotówki; pełny remis – wszyscy remisujący.

import { karta, KATEGORIE } from "./dane/karty.js";
import { SCENARIUSZE } from "./dane/scenariusze.js";
import { PREMIA_EGIPTU, STAWKA_POLINEZJI, MNOZNIK_UNIKATOW } from "./dane/zasady.js";

// Kwota z tabeli według liczby kart kategorii (0 kart → 0).
const wgLiczby = (tabela, n) => (n > 0 ? tabela[Math.min(n, tabela.length) - 1] : 0);

export function wynikPartii(stan, rzut) {
  const wartosci = SCENARIUSZE[stan.scenariusz].wartosci;

  const gracze = stan.gracze.map((g) => {
    const liczby = Object.fromEntries(KATEGORIE.map((kat) => [kat, 0]));
    let karty = 0;
    for (const lot of g.kolekcja) {
      const { kategoria, nr } = karta(lot);
      liczby[kategoria] += 1;
      karty += wartosci[kategoria][nr - 1];
    }
    const egipt = wgLiczby(PREMIA_EGIPTU, liczby.egipt);
    const polinezja = wgLiczby(STAWKA_POLINEZJI, liczby.polinezja) * g.kolekcja.length;
    const unikaty = wgLiczby(MNOZNIK_UNIKATOW, liczby.unikaty) * rzut;
    return {
      gotowka: g.gotowka,
      karty,
      egipt,
      polinezja,
      unikaty,
      suma: g.gotowka + karty + egipt + polinezja + unikaty,
      liczby,
    };
  });

  const najlepsza = Math.max(...gracze.map((g) => g.suma));
  const naGorze = gracze.map((g, i) => ({ ...g, i })).filter((g) => g.suma === najlepsza);
  const najwiecejGotowki = Math.max(...naGorze.map((g) => g.gotowka));
  const zwyciezcy = naGorze.filter((g) => g.gotowka === najwiecejGotowki).map((g) => g.i);

  return { rzut, gracze, zwyciezcy };
}
