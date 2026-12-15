// Symulator: setki losowych partii rund 1 i 2 z losowymi graczami. Nie sprawdza strategii,
// tylko niezmienniki, które muszą zachodzić w każdej partii.

import { cecha, scenariusz, oczekuj } from "../support/scenariusz.js";
import { rozdaj, akcjaPartii, uplyw, nastepnyTermin } from "../../src/domain/partia.js";
import { generator } from "../../src/domain/losowosc.js";
import { GOTOWKA_STARTOWA, DOPLATA } from "../../src/domain/dane/zasady.js";

const PARTIE = 300;

function rozegrajRundy12(ziarno) {
  const losuj = generator(ziarno * 7919 + 1);
  let stan = rozdaj({ scenariusz: String(1 + (ziarno % 3)), ziarno, teraz: 0 });
  let teraz = 0;
  let kroki = 0;
  const odrzucone = [];
  let premie = 0;
  let straty = 0;

  const wyciekiKwot = [];
  while (stan.runda < 3 && kroki++ < 10_000) {
    // Kilka losowych akcji botów, potem skok czasu.
    for (let i = 0; i < 3; i++) {
      const gracz = Math.floor(losuj() * 4);
      const r = losuj();
      let akcja;
      if (r < 0.7) akcja = { typ: "oferta", kwota: 50 * Math.floor(losuj() * 12) };
      else if (r < 0.8) akcja = { typ: "blokuj", cel: Math.floor(losuj() * 4) };
      else akcja = { typ: "pokaz-wiedze", karta: Math.floor(losuj() * 2), komu: [Math.floor(losuj() * 4)] };
      const wynik = akcjaPartii(stan, gracz, akcja, teraz);
      if (wynik.blad) odrzucone.push(wynik.blad);
      if (stan.licytacja?.rodzaj === "ciemno" && wynik.zdarzenia.some((z) => "kwota" in z)) wyciekiKwot.push(wynik.zdarzenia);
      stan = wynik.stan;
    }
    const termin = nastepnyTermin(stan);
    teraz = losuj() < 0.5 ? termin : teraz + Math.floor(losuj() * 6_000);
    const wynik = uplyw(stan, teraz);
    for (const z of wynik.zdarzenia) {
      if (z.typ === "premia-inkow") premie += z.kwota;
      if (z.typ === "strata-orientu") straty += z.straty.reduce((s, x) => s + x.kwota, 0);
    }
    stan = wynik.stan;
  }
  return { stan, kroki, premie, straty, wyciekiKwot };
}

cecha("Symulator rund 1 i 2", () => {
  scenariusz(`W ${PARTIE} losowych partiach (rundy 1–2) żadna zasada nie zostaje złamana`, () => {
    for (let z = 0; z < PARTIE; z++) {
      const { stan, kroki, premie, straty, wyciekiKwot } = rozegrajRundy12(z);
      const opis = `partia z ziarnem ${z}`;

      oczekuj.equal(stan.runda, 3, `${opis}: rundy 1 i 2 się kończą (${kroki} kroków)`);
      oczekuj.deepEqual(wyciekiKwot, [], `${opis}: zdarzenie zdradziło kwotę oferty w ciemno`);
      for (const g of stan.gracze) {
        oczekuj.ok(g.gotowka >= 0, `${opis}: ujemna gotówka`);
        oczekuj.ok(["gotowy", "uzyty"].includes(g.bloker), `${opis}: zły stan Blokera`);
      }

      // Każda z 16 kart rund 1 i 2 jest u dokładnie jednego gracza albo wyszła z gry.
      const rozdane = [...stan.gracze.flatMap((g) => g.kolekcja), ...stan.wyszly].sort((a, b) => a - b);
      oczekuj.deepEqual(rozdane, [...stan.rundy[1], ...stan.rundy[2].flat()].sort((a, b) => a - b), `${opis}: karty rund 1–2`);
      oczekuj.equal(stan.historia.length, 12, `${opis}: 8 licytacji i 4 pary`);

      // Bilans gotówki: start + dopłata − zapłacone + premie Inków − straty Orientu.
      const zaplacone = stan.historia.reduce((s, h) => s + (h.cena ?? 0), 0);
      const suma = stan.gracze.reduce((s, g) => s + g.gotowka, 0);
      oczekuj.equal(suma, 4 * (GOTOWKA_STARTOWA + 2 * DOPLATA) - zaplacone + premie - straty, `${opis}: bilans gotówki`);
    }
  });
});
