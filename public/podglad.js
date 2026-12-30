// Podgląd ekranu bez serwera: podglad.html?widok=<nazwa> rysuje zapisany widok gracza tym samym kodem co gra.
// Widoki (/podglad/<nazwa>.json) podaje tylko `npm run zrzuty`; na produkcji strona jest pusta.

import { wczytajTeksty } from "./teksty.js";
import { utworzUklad } from "./uklad.js";
import { rysujStol } from "./stol.js";

const nazwa = new URLSearchParams(location.search).get("widok") ?? "";
const odpowiedz = /^[\w-]+$/.test(nazwa) ? await fetch(`/podglad/${nazwa}.json`) : null;
if (odpowiedz?.ok) {
  const [stan, t] = await Promise.all([odpowiedz.json(), wczytajTeksty()]);
  document.title = t("start.tytul");
  const { strefy } = utworzUklad(document.getElementById("ekran"), (uklad) => rysujStol(strefy, stan, t, uklad));
  await document.fonts.ready;
  document.body.dataset.gotowe = "tak";
}
