import { cecha, scenariusz, oczekuj } from "../support/scenariusz.js";
import { naCsv } from "../../scripts/csv.mjs";

cecha("Eksport ankiet do CSV", () => {
  scenariusz("Gdy eksportuję ankiety, wtedy dostaję CSV ze średnikami, polskimi znakami i bezpiecznymi cudzysłowami", () => {
    const csv = naCsv([{ id: 1, najlepsze: 'Blef; "żółw"', zmiana: null }]);
    oczekuj.equal(csv, '\uFEFF"id";"najlepsze";"zmiana"\r\n"1";"Blef; ""żółw""";""\r\n');
  });
  scenariusz("Gdy w bazie nie ma ankiet, wtedy plik jest pusty", () => {
    oczekuj.equal(naCsv([]), "\uFEFF");
  });
});
