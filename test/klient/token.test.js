import { cecha, scenariusz, oczekuj } from "../support/scenariusz.js";
import { wybierzToken } from "../../public/token.js";

// Prosty magazyn w pamięci zamiast localStorage/sessionStorage.
function magazyn(dane = {}) {
  return {
    getItem: (k) => (k in dane ? dane[k] : null),
    setItem: (k, v) => { dane[k] = String(v); },
  };
}
const zepsuty = { getItem() { throw new Error("brak dostępu"); }, setItem() { throw new Error("brak dostępu"); } };

let licznik = 0;
const nowyId = () => `id-${++licznik}`;

cecha("Tożsamość gracza w przeglądarce", () => {
  scenariusz("Zwykły tryb: ten sam token we wszystkich kartach przeglądarki", () => {
    const lokalny = magazyn();
    const a = wybierzToken({ test: false, lokalny, sesyjny: magazyn(), nowyId });
    const b = wybierzToken({ test: false, lokalny, sesyjny: magazyn(), nowyId });
    oczekuj.equal(a, b);
  });

  scenariusz("Tryb testowy: każda karta przeglądarki to osobny gracz", () => {
    const lokalny = magazyn();
    const karta1 = magazyn();
    const karta2 = magazyn();
    const a = wybierzToken({ test: true, lokalny, sesyjny: karta1, nowyId });
    const b = wybierzToken({ test: true, lokalny, sesyjny: karta2, nowyId });
    oczekuj.notEqual(a, b);
    oczekuj.equal(wybierzToken({ test: true, lokalny, sesyjny: karta1, nowyId }), a, "odświeżenie karty zostawia gracza");
  });

  scenariusz("Tryb testowy nie nadpisuje zwykłego tokenu gracza", () => {
    const lokalny = magazyn();
    const zwykly = wybierzToken({ test: false, lokalny, sesyjny: magazyn(), nowyId });
    wybierzToken({ test: true, lokalny, sesyjny: magazyn(), nowyId });
    oczekuj.equal(wybierzToken({ test: false, lokalny, sesyjny: magazyn(), nowyId }), zwykly);
  });

  scenariusz("Bez localStorage token trafia do sessionStorage", () => {
    const sesyjny = magazyn();
    const a = wybierzToken({ test: false, lokalny: zepsuty, sesyjny, nowyId });
    oczekuj.equal(wybierzToken({ test: false, lokalny: zepsuty, sesyjny, nowyId }), a);
  });

  scenariusz("Bez żadnego magazynu gracz i tak dostaje token", () => {
    oczekuj.ok(wybierzToken({ test: false, lokalny: zepsuty, sesyjny: zepsuty, nowyId }));
  });
});
