import { cecha, scenariusz, oczekuj } from "../support/scenariusz.js";
import { generator, potasuj, rzutK6 } from "../../src/domain/losowosc.js";

cecha("Losowość z ziarnem", () => {
  scenariusz("To samo ziarno daje to samo tasowanie", () => {
    const talia = Array.from({ length: 30 }, (_, i) => i);
    oczekuj.deepEqual(potasuj(talia, generator(42)), potasuj(talia, generator(42)));
  });

  scenariusz("Tasowanie nie gubi ani nie dubluje kart", () => {
    const talia = Array.from({ length: 30 }, (_, i) => i);
    const wynik = potasuj(talia, generator(7));
    oczekuj.deepEqual([...wynik].sort((a, b) => a - b), talia);
    oczekuj.deepEqual(talia, Array.from({ length: 30 }, (_, i) => i)); // wejście nietknięte
  });

  scenariusz("Rzut k6 daje tylko wyniki 1–6 i wszystkie się pojawiają", () => {
    const losuj = generator(1);
    const wyniki = new Set(Array.from({ length: 600 }, () => rzutK6(losuj)));
    oczekuj.deepEqual([...wyniki].sort(), [1, 2, 3, 4, 5, 6]);
  });
});

cecha("Losowość odporna na odgadnięcie ziarna", () => {
  scenariusz("Ziarno ma 128 bitów: cztery liczby 32-bitowe", () => {
    const talia = Array.from({ length: 30 }, (_, i) => i);
    const a = potasuj(talia, generator([1, 2, 3, 4]));
    oczekuj.deepEqual(a, potasuj(talia, generator([1, 2, 3, 4])));
    oczekuj.notDeepEqual(a, potasuj(talia, generator([1, 2, 3, 5])), "zmiana ostatniego słowa zmienia tasowanie");
    oczekuj.notDeepEqual(a, potasuj(talia, generator([2, 2, 3, 4])), "zmiana pierwszego słowa zmienia tasowanie");
  });

  scenariusz("Pojedyncza liczba jako ziarno nadal działa w testach", () => {
    const talia = Array.from({ length: 30 }, (_, i) => i);
    oczekuj.deepEqual(potasuj(talia, generator(42)), potasuj(talia, generator(42)));
  });
});
