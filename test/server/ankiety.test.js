// Scenariusze: zapis ankiety w bazie D1 (serwer).

import { cecha, scenariusz, oczekuj } from "../support/scenariusz.js";
import { zapiszAnkiete, wierszAnkiety } from "../../src/server/ankiety.js";

const rekord = {
  czas: Date.UTC(2026, 11, 18, 9, 0, 0), wersjaZasad: 5, scenariusz: "2", numerPartii: 1, wygral: true,
  wynik: 3650, miejsceWRankingu: 1, ludzie: 2, boty: 2, dlugoscPartiiMs: 754_400, urzadzenie: "abc12345",
  pominieta: false,
  odpowiedzi: { doswiadczenie: "0", ocena: 4, ponownie: 5, tempo: 3, zrozumienie: 4, wplyw: 2,
    niejasne: ["bloker", "runda2"], najlepsze: "Blef", zmiana: null, dodatek: "Czat" },
};

function bazaTestowa({ psuj = false } = {}) {
  const zapisy = [];
  return {
    zapisy,
    prepare(sql) {
      return { bind: (...w) => ({ run: async () => { if (psuj) throw new Error("limit"); zapisy.push({ sql, w }); } }) };
    },
  };
}

cecha("Zapis ankiety w bazie (serwer)", () => {
  scenariusz("Gdy gracz wysyła ankietę, wtedy w tabeli ankiety pojawia się jeden wiersz z odpowiedziami i kontekstem", async () => {
    const db = bazaTestowa();
    oczekuj.equal(await zapiszAnkiete(db, rekord, "stol-1"), true);
    oczekuj.equal(db.zapisy.length, 1);
    oczekuj.match(db.zapisy[0].sql, /^INSERT INTO ankiety/);
    const w = wierszAnkiety(rekord, "stol-1");
    oczekuj.equal(w[0], "2026-12-18T09:00:00.000Z");
    oczekuj.ok(w.includes("bloker,runda2"));
    oczekuj.ok(w.includes(754)); // długość partii w sekundach
    oczekuj.equal(w.at(-1), 0); // zwykły stół
    oczekuj.equal(wierszAnkiety({ ...rekord, testowy: true }, "s").at(-1), 1);
    const kolumny = db.zapisy[0].sql.match(/\(([^)]*)\)/)[1].split(", ");
    oczekuj.equal(kolumny.length, w.length);
  });

  scenariusz("Gdy baza D1 nie jest podłączona, wtedy zapis jest pomijany bez błędu", async () => {
    oczekuj.equal(await zapiszAnkiete(undefined, rekord, "stol-1"), false);
  });

  scenariusz("Gdy zapis w bazie się nie uda (np. limit dzienny), wtedy gra działa dalej bez wyjątku", async () => {
    oczekuj.equal(await zapiszAnkiete(bazaTestowa({ psuj: true }), rekord, "stol-1"), false);
  });
});
