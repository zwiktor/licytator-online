// Podgląd ekranu bez serwera: podglad.html?widok=<nazwa> rysuje zapisany widok gracza tym samym kodem co gra.
// Widoki (/podglad/<nazwa>.json) podaje tylko `npm run zrzuty`; na produkcji strona jest pusta.
// Widok: { stan, potem?, blad?, rozlaczony?, panel? } – stan z serwera i to, co wydarzyło się po stronie gracza.

import { wczytajTeksty } from "./teksty.js";
import { utworzEkranLicytacji } from "./stol.js";

const nazwa = new URLSearchParams(location.search).get("widok") ?? "";
const odpowiedz = /^[\w-]+$/.test(nazwa) ? await fetch(`/podglad/${nazwa}.json`) : null;
if (odpowiedz?.ok) {
  const [{ stan, potem, blad, rozlaczony, panel }, t] = await Promise.all([odpowiedz.json(), wczytajTeksty()]);
  document.title = t("start.tytul");
  await Promise.all([...document.fonts].map((czcionka) => czcionka.load())); // szerokości napisów liczą się od razu
  const ekran = utworzEkranLicytacji(document.getElementById("ekran"), { t, wyslij: (akcja) => console.log("akcja", JSON.stringify(akcja)) });
  ekran.pokaz(stan);
  if (potem) ekran.pokaz(potem);
  if (rozlaczony) ekran.polaczenie(false);
  // panel: klawisz („w”, „b”) albo lista przycisków do dotknięcia po kolei (selektory CSS)
  if (Array.isArray(panel)) for (const s of panel) document.querySelector(s).click();
  else if (panel) document.dispatchEvent(new KeyboardEvent("keydown", { key: panel }));
  if (blad) ekran.blad(blad); // po panelu: odmowa może przyjść w trakcie wyboru celu
  window.ekranLicytacji = ekran; // do testów w przeglądarce (scripts/zrzuty.mjs)
  document.body.dataset.gotowe = "tak";
}
