// Pomocnicy do scenariuszy BDD po polsku, na wbudowanym node:test.
// Scenariusz czyta się jak zasadę gry: Zakładając → Gdy → Wtedy.

import { describe, test } from "node:test";

export const cecha = describe; // grupa scenariuszy, np. "Lobby stołu"
export const scenariusz = test; // pojedynczy scenariusz
export const doZrobienia = (nazwa) => test(nazwa, { todo: true }); // zatwierdzony, jeszcze bez kodu

export { strict as oczekuj } from "node:assert";
