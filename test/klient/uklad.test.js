// Układy ekranu gry (docs/design/implementacja.md §1). Tu tylko obliczenia; położenie elementów,
// bezpieczne obszary i cele dotyku sprawdza w przeglądarce `npm run zrzuty`.

import { cecha, scenariusz, oczekuj } from "../support/scenariusz.js";
import { STOLY, wybierzUklad, skalaStolu, kafelkiPrzeciwnikow } from "../../public/uklad.js";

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

cecha("Skala stołu", () => {
  scenariusz("Stół mieści się w wolnym miejscu z zachowaniem proporcji", () => {
    const { szer, wys } = STOLY["16x9"];
    oczekuj.equal(skalaStolu("16x9", szer, wys), 1);
    oczekuj.equal(skalaStolu("16x9", szer * 1.2, wys * 2), 1.2);
    oczekuj.equal(skalaStolu("16x9", szer * 2, wys * 0.8), 0.8);
  });

  scenariusz("Stół nie rośnie ponad 1,5, a w pionie nie maleje poniżej 0,6", () => {
    oczekuj.equal(skalaStolu("16x9", 5_000, 5_000), 1.5);
    oczekuj.equal(skalaStolu("pion", 344, 100), 0.6);
    oczekuj.ok(skalaStolu("poziom", 300, 100) < 0.6, "minimum dotyczy tylko pionu");
  });

  scenariusz("W pionie kafelki przeciwników znikają, gdy na stół zostaje mniej niż 380 px", () => {
    oczekuj.equal(kafelkiPrzeciwnikow("pion", 379), false);
    oczekuj.equal(kafelkiPrzeciwnikow("pion", 380), true);
    oczekuj.equal(kafelkiPrzeciwnikow("poziom", 200), true);
  });
});
