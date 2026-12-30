// Podgląd ekranu bez serwera: podglad.html?widok=<nazwa> rysuje zapisany widok gracza tym samym kodem co gra.
// Widoki (/podglad/<nazwa>.json) podaje tylko `npm run zrzuty`; na produkcji strona jest pusta.
// Widok: { ekran?, opcje?, ustawienia?, stan, potem?, blad?, rozlaczony?, panel?, poPanelu? } – stan z serwera i to, co wydarzyło się po stronie gracza.

import { wczytajTeksty } from "./teksty.js";
import { utworzEkranLicytacji } from "./stol.js";
import { utworzKoniec } from "./koniec.js";
import { utworzStart } from "./start.js";
import { utworzLobby } from "./lobby.js";
import { utworzPrzygotowanie } from "./przygotowanie.js";
import { zastosujRozmiar } from "./okno.js";
import { zapiszUstawienie } from "./ustawienia.js";

const EKRANY = { start: utworzStart, lobby: utworzLobby, przygotowanie: utworzPrzygotowanie, koniec: utworzKoniec, licytacja: utworzEkranLicytacji };

const nazwa = new URLSearchParams(location.search).get("widok") ?? "";
const odpowiedz = /^[\w-]+$/.test(nazwa) ? await fetch(`/podglad/${nazwa}.json`) : null;
if (odpowiedz?.ok) {
  const [{ ekran: nazwaEkranu = "licytacja", opcje, ustawienia, stan, potem, blad, rozlaczony, panel, poPanelu }, t] = await Promise.all([odpowiedz.json(), wczytajTeksty()]);
  document.title = t("start.tytul");
  await Promise.all([...document.fonts].map((czcionka) => czcionka.load())); // szerokości napisów liczą się od razu
  for (const [co, wartosc] of Object.entries(ustawienia ?? { rozmiar: "normalny" })) zapiszUstawienie(co, wartosc);
  zastosujRozmiar();
  const ekran = EKRANY[nazwaEkranu](document.getElementById("ekran"), { t, ...opcje, wyslij: (akcja) => console.log("akcja", JSON.stringify(akcja)) });
  if (stan) ekran.pokaz(stan);
  if (potem) ekran.pokaz(potem);
  if (rozlaczony) ekran.polaczenie(false);
  // panel: klawisz („w”, „b”) albo lista przycisków do dotknięcia po kolei (selektory CSS)
  if (Array.isArray(panel)) for (const s of panel) document.querySelector(s)?.click();
  else if (panel) document.dispatchEvent(new KeyboardEvent("keydown", { key: panel }));
  if (poPanelu) ekran.pokaz(poPanelu);
  if (blad) ekran.blad(blad); // po panelu: odmowa może przyjść w trakcie wyboru celu
  window.ekranLicytacji = ekran; // do testów w przeglądarce (scripts/zrzuty.mjs)
  document.body.dataset.gotowe = "tak";
}
