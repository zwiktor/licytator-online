// Zmiany zasad z 29.12.2026 (decyzje Wiktora po badaniu UX).
// 1. Blokada prowadzącego: zablokowany nie licytuje dalej, ale jego oferta zostaje w mocy.
// 2. Pokazywanie kart wiedzy innym graczom na razie wyłączone.
// 3. Gracz widzi, z kim dzieli wspólną kartę wiedzy.
// 4. Bufor 1 s: przebicie w ciągu 1 s od zmiany ceny jest odrzucane komunikatem „Ktoś Cię uprzedził”
//    (gracz nie zapłaci więcej, niż widział na przycisku).
// Bramka 1 zaliczona 30.12.2026. Punkt 4 jest wdrożony, punkty 1–3 czekają jako doZrobienia.
// Przy wdrożeniu trzeba zmienić scenariusze, które opisują starą zasadę (lista w opisie PR).

import { cecha, scenariusz, doZrobienia, oczekuj } from "../support/scenariusz.js";
import { zakladajac, G } from "../support/partia.js";

cecha("Bloker: oferta zablokowanego prowadzącego zostaje w mocy", () => {
  doZrobienia(
    "Zakładając, że B prowadzi z 250 zł, gdy A blokuje B, wtedy B nadal prowadzi z 250 zł, a timer wraca do 10 s"
  );
  doZrobienia(
    "Zakładając zablokowanego B, gdy B próbuje przebić, wtedy dostaje błąd, bo w tej licytacji już nie licytuje"
  );
  doZrobienia(
    "Zakładając zablokowanego prowadzącego B z 250 zł, gdy nikt nie przebije przez 10 s, wtedy B bierze kartę i płaci 250 zł"
  );
  doZrobienia(
    "Zakładając zablokowanego prowadzącego B z 250 zł, gdy C przebija na 300 zł, wtedy prowadzi C, a B nie może odpowiedzieć"
  );
  doZrobienia(
    "Zakładając blokadę jedynego licytującego B, gdy nikt nie przebije, wtedy B bierze kartę za swoją ofertę (karta nie wychodzi z gry)"
  );
  doZrobienia(
    "Zakładając blokadę gracza, który nie prowadzi, wtedy najwyższa oferta i cena się nie zmieniają"
  );
});

cecha("Wiedza: bez pokazywania kart innym", () => {
  doZrobienia(
    "Zakładając przygotowanie albo licytację, gdy gracz wysyła akcję „pokaz-wiedze”, wtedy dostaje błąd i nikt nie widzi jego karty"
  );
  doZrobienia(
    "Zakładając dowolny moment partii, wtedy widok gracza nie zawiera kart wiedzy innych graczy (pole pokazanaWiedza znika lub jest puste)"
  );
});

cecha("Wiedza: wspólnik wspólnej karty", () => {
  doZrobienia(
    "Zakładając, że A i C mają tę samą wspólną kartę wiedzy, wtedy widok A podaje C jako wspólnika tej karty, a widok C podaje A"
  );
  doZrobienia(
    "Zakładając widok B, wtedy B widzi tylko swojego wspólnika, a nie to, kto dzieli wspólną kartę z kim wśród pozostałych"
  );
});

cecha("Licytacja: bufor 1 s po zmianie ceny", () => {
  const przebija = (nad) => ({ typ: "przebij", nad, podbicie: 50 });

  scenariusz("Zakładając, że B przebił 0,6 s temu, gdy A przebija, wtedy A dostaje „Ktoś Cię uprzedził”, a cena się nie zmienia", () => {
    const s = zakladajac().oferta("B", 200).mija(600).gdy("A", przebija(200));
    oczekuj.equal(s.blad, "Ktoś Cię uprzedził");
    oczekuj.equal(s.kod, "uprzedzil");
    const l = s.widok("C").licytacja;
    oczekuj.equal(l.cena, 200);
    oczekuj.deepEqual(l.najwyzsza, { gracz: G.B, kwota: 200 });
    oczekuj.equal(l.pozostaloMs, 9_400, "odrzucone przebicie nie odnawia timera");
    oczekuj.equal(l.buforMs, 400, "ani bufora");
  });

  scenariusz("Zakładając, że B przebił 1,2 s temu, gdy A przebija nad aktualną ceną, wtedy oferta A jest przyjęta", () => {
    const s = zakladajac().oferta("B", 200).mija(1_200).gdy("A", przebija(200));
    oczekuj.equal(s.blad, null);
    oczekuj.deepEqual(s.widok("C").licytacja.najwyzsza, { gracz: G.A, kwota: 250 });
  });

  scenariusz("Bufor trwa równo 1 s: po 999 ms przebicie odpada, po 1000 ms przechodzi", () => {
    const s = zakladajac().oferta("B", 200).mija(999).gdy("A", przebija(200));
    oczekuj.equal(s.kod, "uprzedzil");
    oczekuj.equal(s.mija(1).gdy("A", przebija(200)).blad, null);
  });

  scenariusz("Bufor działa też w dogrywce po przebiciu i w rundzie 3", () => {
    const d = zakladajac().doRundy2().oferta("A", 300).oferta("B", 300).ujawnij().mija(3_000);
    oczekuj.equal(d.gdy("A", przebija(null)).blad, null);
    oczekuj.equal(d.gdy("B", przebija(350)).kod, "uprzedzil");
    oczekuj.equal(d.mija(1_000).gdy("B", przebija(350)).blad, null);
    const r3 = zakladajac().doRundy3().gdy("A", przebija(null)).gdy("B", przebija(50));
    oczekuj.equal(r3.kod, "uprzedzil");
  });

  scenariusz("Zakładając bufor po przebiciu, wtedy widok podaje, do kiedy trwa bufor, żeby ekran mógł przygasić przyciski na 1 s", () => {
    const s = zakladajac().oferta("B", 200).mija(300);
    oczekuj.equal(s.widok("A").licytacja.buforMs, 700);
    oczekuj.equal(s.mija(700).widok("A").licytacja.buforMs, 0);
  });

  scenariusz("Zakładając blokadę prowadzącego (cena się nie zmienia), wtedy bufor nie startuje; nie startuje też przy nowej karcie ani starcie dogrywki", () => {
    const s = zakladajac().oferta("B", 200).mija(2_000).blokuje("A", "B");
    oczekuj.equal(s.widok("C").licytacja.buforMs, 0);
    oczekuj.equal(s.gdy("C", przebija(200)).blad, null, "po blokadzie można przebić od razu");

    s.mija(10_000 + 3_000);
    oczekuj.equal(s.stan.indeks, 1, "nowa karta");
    oczekuj.equal(s.widok("A").licytacja.buforMs, 0);
    oczekuj.equal(s.gdy("A", przebija(null)).blad, null);

    s.doRundy2().oferta("A", 300).oferta("D", 300).ujawnij().mija(3_000);
    oczekuj.equal(s.stan.licytacja.rodzaj, "dogrywka");
    oczekuj.equal(s.widok("A").licytacja.buforMs, 0);
    oczekuj.equal(s.gdy("A", przebija(null)).blad, null);
  });
});
