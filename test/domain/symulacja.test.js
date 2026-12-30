// Symulator: setki losowych pełnych partii (rundy 1–3) z losowymi graczami. Nie sprawdza strategii,
// tylko niezmienniki, które muszą zachodzić w każdej partii.

import { cecha, scenariusz, oczekuj } from "../support/scenariusz.js";
import { rozdaj, akcjaPartii, uplyw, nastepnyTermin, widokPartii } from "../../src/domain/partia.js";
import { generator } from "../../src/domain/losowosc.js";
import { GOTOWKA_STARTOWA, DOPLATA, CZAS_BUFORA_MS } from "../../src/domain/dane/zasady.js";

const PARTIE = 300;

function rozegrajPartie(ziarno) {
  const losuj = generator(ziarno * 7919 + 1);
  let stan = rozdaj({ scenariusz: String(1 + (ziarno % 3)), ziarno, teraz: 0 });
  let teraz = 0;
  let kroki = 0;
  const odrzucone = [];
  let premie = 0;
  let straty = 0;
  let ostatniaOferta = null; // chwila ostatniej zmiany ceny w bieżącej licytacji

  const wyciekiKwot = [];
  const bledyBezKodu = [];
  const przebiciaWBuforze = [];
  const zleRozliczone = [];
  const wyciekiZakrytej = [];
  while (!stan.koniecPartii && kroki++ < 20_000) {
    // Kilka losowych akcji botów, potem skok czasu.
    for (let i = 0; i < 3; i++) {
      const gracz = Math.floor(losuj() * 4);
      const r = losuj();
      let akcja;
      const widziana = widokPartii(stan, gracz, teraz).licytacja?.najwyzsza?.kwota ?? null;
      if (r < 0.4) akcja = { typ: "oferta", kwota: 50 * Math.floor(losuj() * 12) };
      // „Przebij”: zwykle z aktualną kwotą, czasem z nieaktualną (ktoś był szybszy).
      else if (r < 0.65) akcja = { typ: "przebij", nad: losuj() < 0.8 ? widziana : (widziana ?? 0) - 50 };
      else if (r < 0.75) akcja = { typ: "blokuj", cel: Math.floor(losuj() * 4) };
      else if (r < 0.8) akcja = { typ: "gotowy" };
      else akcja = { typ: "pokaz-wiedze", karta: Math.floor(losuj() * 2), komu: [Math.floor(losuj() * 4)] };
      const wynik = akcjaPartii(stan, gracz, akcja, teraz);
      if (wynik.blad) odrzucone.push(wynik.blad);
      if (wynik.blad && !wynik.kod) bledyBezKodu.push(wynik.blad);
      if (akcja.typ === "przebij" && !wynik.blad && teraz - (ostatniaOferta ?? -Infinity) < CZAS_BUFORA_MS) przebiciaWBuforze.push(teraz);
      if (wynik.zdarzenia.some((z) => z.typ === "oferta")) ostatniaOferta = teraz;
      if (stan.licytacja?.rodzaj === "ciemno" && wynik.zdarzenia.some((z) => "kwota" in z)) wyciekiKwot.push(wynik.zdarzenia);
      stan = wynik.stan;
    }
    const termin = nastepnyTermin(stan);
    teraz = losuj() < 0.5 ? termin : teraz + Math.floor(losuj() * 6_000);
    // Zakryta karta R3: nie może być w żadnym widoku ani zdarzeniu przed końcem licytacji.
    const l = stan.licytacja;
    const ostatnia = l && l.rodzaj !== "ciemno" ? l.oferty.at(-1) : null;
    const ileRozliczonych = stan.historia.length;
    if (l?.zakryta !== undefined) {
      const lot = l.karty[l.zakryta];
      const widok = widokPartii(stan, Math.floor(losuj() * 4), teraz);
      const tekst = JSON.stringify({ ...widok, mojaWiedza: [] });
      if (tekst.includes(`"lot":${lot},`) || tekst.includes(`"lot":${lot}}`)) wyciekiZakrytej.push({ lot, gdzie: "widok" });
    }
    const wynik = uplyw(stan, teraz);
    // Licytacja jawna: kartę zawsze bierze najwyższa oferta za swoją kwotę, także zablokowanego gracza.
    const wpis = wynik.stan.historia[ileRozliczonych];
    if (ostatnia && wpis && (wpis.zwyciezca !== ostatnia.gracz || wpis.cena !== ostatnia.kwota)) zleRozliczone.push(wpis);
    if (wynik.stan !== stan) ostatniaOferta = null; // nowy etap: bufor nie przechodzi na następną kartę
    for (const z of wynik.zdarzenia) {
      if (z.typ === "odkryta" && z.runda === 3 && z.karty.includes(stan.rundy[3][z.indeks][1])) wyciekiZakrytej.push({ gdzie: "zdarzenie" });
    }
    for (const z of wynik.zdarzenia) {
      if (z.typ === "premia-inkow") premie += z.kwota;
      if (z.typ === "strata-orientu") straty += z.straty.reduce((s, x) => s + x.kwota, 0);
    }
    stan = wynik.stan;
  }
  return { stan, kroki, premie, straty, wyciekiKwot, wyciekiZakrytej, bledyBezKodu, przebiciaWBuforze, zleRozliczone };
}

cecha("Symulator pełnej partii", () => {
  scenariusz(`W ${PARTIE} losowych pełnych partiach żadna zasada nie zostaje złamana`, () => {
    for (let z = 0; z < PARTIE; z++) {
      const { stan, kroki, premie, straty, wyciekiKwot, wyciekiZakrytej, bledyBezKodu, przebiciaWBuforze, zleRozliczone } = rozegrajPartie(z);
      const opis = `partia z ziarnem ${z}`;

      oczekuj.equal(stan.koniecPartii, true, `${opis}: partia się kończy (${kroki} kroków)`);
      oczekuj.deepEqual(wyciekiZakrytej, [], `${opis}: zakryta karta wyciekła przed końcem licytacji`);
      oczekuj.deepEqual(bledyBezKodu, [], `${opis}: błąd bez kodu`);
      oczekuj.deepEqual(przebiciaWBuforze, [], `${opis}: przyjęte przebicie w buforze 1 s`);
      oczekuj.deepEqual(zleRozliczone, [], `${opis}: licytacja jawna rozliczona inaczej niż najwyższą ofertą`);
      // Wynik końcowy: suma = składniki, rzut 1–6, zwycięzcy mają najwyższy wynik.
      const w = stan.wynikKoncowy;
      oczekuj.ok(w.rzut >= 1 && w.rzut <= 6, `${opis}: rzut ${w.rzut}`);
      w.gracze.forEach((g, i) => {
        oczekuj.equal(g.suma, g.gotowka + g.karty + g.egipt + g.polinezja + g.unikaty, `${opis}: suma gracza ${i}`);
        oczekuj.equal(g.gotowka, stan.gracze[i].gotowka, `${opis}: gotówka gracza ${i}`);
      });
      const maks = Math.max(...w.gracze.map((g) => g.suma));
      oczekuj.ok(w.zwyciezcy.length >= 1 && w.zwyciezcy.every((i) => w.gracze[i].suma === maks), `${opis}: zwycięzcy`);
      oczekuj.deepEqual(wyciekiKwot, [], `${opis}: zdarzenie zdradziło kwotę oferty w ciemno`);
      for (const g of stan.gracze) {
        oczekuj.ok(g.gotowka >= 0, `${opis}: ujemna gotówka`);
        oczekuj.ok(["gotowy", "uzyty"].includes(g.bloker), `${opis}: zły stan Blokera`);
      }

      // Każda z 24 kart rund jest u dokładnie jednego gracza albo wyszła z gry.
      const rozdane = [...stan.gracze.flatMap((g) => g.kolekcja), ...stan.wyszly].sort((a, b) => a - b);
      oczekuj.deepEqual(rozdane, [...stan.rundy[1], ...stan.rundy[2].flat(), ...stan.rundy[3].flat()].sort((a, b) => a - b), `${opis}: karty rund 1–3`);
      oczekuj.equal(stan.historia.length, 16, `${opis}: 8 licytacji i 8 par`);

      // Bilans gotówki: start + dopłata − zapłacone + premie Inków − straty Orientu.
      const zaplacone = stan.historia.reduce((s, h) => s + (h.cena ?? 0), 0);
      const suma = stan.gracze.reduce((s, g) => s + g.gotowka, 0);
      oczekuj.equal(suma, 4 * (GOTOWKA_STARTOWA + 2 * DOPLATA) - zaplacone + premie - straty, `${opis}: bilans gotówki`);
    }
  });
});
