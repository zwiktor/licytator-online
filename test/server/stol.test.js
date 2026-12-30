// Scenariusze: odpowiedzi serwera przy stole (klasa Table z worker.js).
// Kontrakt błędów: docs/design/implementacja.md §4.

import { cecha, scenariusz, oczekuj } from "../support/scenariusz.js";
import { stolSerwera } from "../support/cloudflare.js";

const bledy = (gracz) => gracz.odebrane.filter((w) => w.typ === "blad");

cecha("Serwer: odpowiedź błędu z kodem", () => {
  scenariusz("Zakładając błąd akcji, wtedy tylko nadawca dostaje {typ, kod, komunikat}", async () => {
    const stol = stolSerwera();
    const ania = stol.polacz("a");
    const bartek = stol.polacz("b");
    await ania.wyslij({ typ: "usiadz", miejsce: 0, pseudonim: "Ania" });
    await bartek.wyslij({ typ: "usiadz", miejsce: 1, pseudonim: "ania" });
    oczekuj.deepEqual(bledy(bartek), [{ typ: "blad", kod: "pseudonimZajety", komunikat: "Ten pseudonim jest już przy stole" }]);
    oczekuj.deepEqual(bledy(ania), []);
  });

  scenariusz("Zakładając wiadomość, której nie da się odczytać, albo brak tokenu, wtedy błąd też ma kod", async () => {
    const gracz = stolSerwera().polacz(undefined);
    await gracz.surowe("{nie json");
    await gracz.wyslij({ typ: "witaj" });
    oczekuj.deepEqual(bledy(gracz), [
      { typ: "blad", kod: "zlaWiadomosc", komunikat: "Niepoprawna wiadomość" },
      { typ: "blad", kod: "brakTokenu", komunikat: "Brak tokenu gracza" },
    ]);
  });

  scenariusz("Status ankiet innych graczy dostaje tylko gospodarz", async () => {
    const stol = stolSerwera();
    const ania = stol.polacz("a");
    const bartek = stol.polacz("b");
    await ania.wyslij({ typ: "usiadz", miejsce: 0, pseudonim: "Ania" });
    await bartek.wyslij({ typ: "usiadz", miejsce: 1, pseudonim: "Bartek" });
    for (const miejsce of [2, 3]) await ania.wyslij({ typ: "dodaj-bota", miejsce });
    for (const akcja of [{ typ: "testowy", wlaczony: true }, { typ: "start" }, { typ: "test-koniec" }]) await ania.wyslij(akcja);
    oczekuj.deepEqual(ania.odebrane.at(-1).partia.wypelniajaAnkiete, [1]);
    oczekuj.equal(bartek.odebrane.at(-1).partia.wypelniajaAnkiete, null);
    await bartek.wyslij({ typ: "ankieta-pomin" });
    oczekuj.deepEqual(ania.odebrane.at(-1).partia.wypelniajaAnkiete, []);
  });
});
