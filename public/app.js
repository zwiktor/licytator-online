// Licytator online – klient. Cienki: wysyła akcje i pokazuje ekran pasujący do stanu z serwera.

import { utworzKoniec } from "/koniec.js";
import { utworzLobby } from "/lobby.js";
import { wybierzMiejsce } from "/lobby-model.js";
import { utworzRozlaczenie, zamknijOkna, zastosujRozmiar } from "/okno.js";
import { utworzPrzygotowanie } from "/przygotowanie.js";
import { utworzStart } from "/start.js";
import { utworzEkranLicytacji } from "/stol.js";
import { wczytajTeksty } from "/teksty.js";
import { ustawienie, zapiszUstawienie } from "/ustawienia.js";

const MS_BRAK_POLACZENIA = 1_500; // krótsze zerwania są niewidoczne

// Token gracza: localStorage, a gdy przeglądarka go nie daje (tryb prywatny) –
// sessionStorage, żeby odświeżenie karty nie zabierało miejsca przy stole.
function wezToken() {
  for (const magazyn of ["localStorage", "sessionStorage"]) {
    try {
      const m = window[magazyn];
      let token = m.getItem("licytator-token");
      if (!token) {
        token = crypto.randomUUID();
        m.setItem("licytator-token", token);
      }
      if (m.getItem("licytator-token") === token) return token;
    } catch {}
  }
  return crypto.randomUUID();
}

// Pseudonim z poprzedniej wersji gry (inny klucz) przechodzi do nowej.
function przeniesPseudonim() {
  try {
    const stary = localStorage.getItem("licytator-name");
    if (stary && !ustawienie("pseudonim")) zapiszUstawienie("pseudonim", stary);
  } catch {}
}

const parametry = new URLSearchParams(location.search);
// ?test=1: gospodarz widzi w lobby pole „Stół testowy” (skróty rozgrywki).
const testDozwolony = parametry.get("test") === "1";
const token = wezToken();
let kod = parametry.get("t")?.toUpperCase() || null;
if (kod && !/^[A-Z]{4}$/.test(kod)) kod = null;

let t = null;
let ws = null;
let stan = null;
let odebrany = 0;
let proby = 0;
let zegarPolaczenia = null;
let siadam = false; // „Utwórz stół” albo „Dołącz”: zajmij pierwsze wolne miejsce
let proszonyStan = null; // widok, na podstawie którego poszła prośba o miejsce: najwyżej jedna naraz
let ekran = null; // { nazwa, api }
let rozlaczenie = null;

// ---------- Ekrany ----------

const EKRANY = {
  start: (kontener) => utworzStart(kontener, { t, kod: kod ?? "", utworz, dolacz: (nowy) => usiadzPrzy(nowy) }),
  lobby: (kontener) => utworzLobby(kontener, { t, kod, wyslij, testDozwolony, opusc }),
  przygotowanie: (kontener) => utworzPrzygotowanie(kontener, { t, kod, wyslij }),
  licytacja: (kontener) => utworzEkranLicytacji(kontener, { t, wyslij }),
  koniec: (kontener) => utworzKoniec(kontener, { t, kod, wyslij, wyjdz }),
};

function ktoryEkran() {
  if (!stan) return "start";
  const p = stan.partia;
  if (stan.faza !== "partia" || !p) return stan.ty >= 0 ? "lobby" : "start";
  if (p.przygotowanie) return "przygotowanie";
  return p.licytacja || p.wynik || p.przerwa ? "licytacja" : "koniec";
}

function przelacz(nazwa) {
  if (ekran?.nazwa === nazwa) return ekran.api;
  rozlaczenie?.ukryj();
  rozlaczenie = null;
  zamknijOkna();
  ekran?.api?.usun();
  ekran = { nazwa, api: EKRANY[nazwa](document.getElementById("ekran")) };
  scrollTo(0, 0);
  return ekran.api;
}

function pokazStan() {
  // Trwa zajmowanie miejsca: pytanie poszło, odpowiedzią będzie miejsce przy stole albo błąd.
  if (siadam && stan.ty < 0) {
    if (!proszonyStan) usiadz();
    return;
  }
  siadam = false;
  const nazwa = ktoryEkran();
  const api = przelacz(nazwa);
  if (nazwa !== "start") api.pokaz(stan);
}

// ---------- Wejście do stołu ----------

// Stół założony w tej przeglądarce: po wyjściu z lobby gospodarz wraca na swoje miejsce.
const KLUCZ_GOSPODARZA = "licytator.gospodarz";
function zapamietajGospodarza(nowyKod) {
  try {
    localStorage.setItem(KLUCZ_GOSPODARZA, nowyKod);
  } catch {}
}
function czyMojStol(jaki) {
  try {
    return localStorage.getItem(KLUCZ_GOSPODARZA) === jaki;
  } catch {
    return false;
  }
}

async function utworz() {
  try {
    const odpowiedz = await fetch("/api/new", { method: "POST" });
    if (!odpowiedz.ok) throw new Error();
    const { kod: nowyKod } = await odpowiedz.json();
    zapamietajGospodarza(nowyKod);
    usiadzPrzy(nowyKod);
  } catch {
    bladStartu("polaczenie");
  }
}

function usiadzPrzy(nowyKod) {
  siadam = true;
  proszonyStan = null;
  proby = 0;
  if (nowyKod !== kod || !stan || ws?.readyState !== WebSocket.OPEN) {
    kod = nowyKod;
    stan = null;
    history.pushState(null, "", `/?t=${kod}${testDozwolony ? "&test=1" : ""}`);
    polacz();
  } else usiadz();
}

function usiadz() {
  const miejsce = wybierzMiejsce(stan.miejsca, czyMojStol(kod));
  proszonyStan = stan;
  // Bez wolnego miejsca i w trakcie partii też pytamy serwer: to on mówi, dlaczego się nie da.
  wyslij({ typ: "usiadz", miejsce, pseudonim: ustawienie("pseudonim").trim() });
}

function opusc() {
  wyslij({ typ: "wstan" });
  wyjdz();
}

// Po meczu: miejsce przy stole zostaje (gospodarz może zacząć nowy mecz), wychodzi tylko ta przeglądarka.
function wyjdz() {
  rozlacz();
  kod = null;
  stan = null;
  history.pushState(null, "", testDozwolony ? "/?test=1" : "/");
  przelacz("start");
}

function bladStartu(kodBledu) {
  siadam = false;
  przelacz("start").blad(kodBledu);
}

// ---------- Połączenie ze stołem ----------

function wyslij(akcja) {
  if (ws?.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ ...akcja, token }));
  else if (ekran?.nazwa === "licytacja") ekran.api.bezPolaczenia(); // także w pierwszych 1,5 s, zanim pojawi się okno
  else polaczenie(false); // akcja nie przepada po cichu
}

function rozlacz() {
  clearTimeout(zegarPolaczenia);
  if (!ws) return;
  ws.onopen = ws.onmessage = ws.onclose = null;
  ws.close();
  ws = null;
}

function polacz() {
  rozlacz();
  const adres = `${location.protocol === "https:" ? "wss" : "ws"}://${location.host}/ws/${kod}`;
  ws = new WebSocket(adres);
  ws.onopen = () => {
    proszonyStan = null;
    wyslij({ typ: "witaj" });
  };
  ws.onmessage = (zdarzenie) => {
    const wiadomosc = JSON.parse(zdarzenie.data);
    if (wiadomosc.typ === "stan") {
      clearTimeout(zegarPolaczenia);
      stan = wiadomosc;
      odebrany = performance.now();
      proby = 0;
      polaczenie(true);
      pokazStan();
    } else if (wiadomosc.typ === "blad") blad(wiadomosc);
  };
  ws.onclose = () => {
    if (!proby) zegarPolaczenia = setTimeout(() => polaczenie(false), MS_BRAK_POLACZENIA);
    setTimeout(polaczPonownie, proby++ < 5 ? 1_000 : 3_000, ws);
  };
}

function polaczPonownie(poprzednie) {
  if (ws !== poprzednie) return; // w międzyczasie wybrano inny stół albo wyjście
  const zegar = zegarPolaczenia; // odliczanie do okna „Brak połączenia” biegnie od pierwszego zerwania
  zegarPolaczenia = null;
  polacz();
  zegarPolaczenia = zegar;
}

function polaczenie(jest) {
  if (ekran?.nazwa === "licytacja") return ekran.api.polaczenie(jest);
  if (jest) {
    rozlaczenie?.ukryj();
    rozlaczenie = null;
  } else if (!ekran || (ekran.nazwa === "start" && (siadam || !stan))) bladStartu("polaczenie"); // stół się nie otworzył
  else if (ekran?.api?.ekran && !rozlaczenie) {
    rozlaczenie = utworzRozlaczenie(ekran.api.ekran, t);
    rozlaczenie.pokaz(odebrany);
  }
}

function blad(wiadomosc) {
  if (wiadomosc.kod === "brakStolu") {
    // Stołu nie ma: bez ponawiania połączenia, wracamy na ekran startowy z wyjaśnieniem.
    rozlacz();
    stan = null;
    return bladStartu("brakStolu");
  }
  if (siadam) {
    if (wiadomosc.kod === "miejsceZajete") {
      // Ktoś był szybszy: próbujemy dalej dopiero na świeżym widoku stołu.
      const swiezy = stan !== proszonyStan;
      proszonyStan = null;
      if (swiezy) usiadz();
      return;
    }
    if (wiadomosc.kod === "trwaPartia") {
      // Zostajemy na starcie z wyjaśnieniem; partię można obejrzeć, otwierając link.
      rozlacz();
      stan = null;
    }
    return bladStartu(wiadomosc.kod);
  }
  if (ekran?.nazwa === "licytacja") ekran.api.blad(wiadomosc);
}

// ---------- Start ----------

addEventListener("popstate", () => location.reload());
przeniesPseudonim();
zastosujRozmiar();
t = await wczytajTeksty();
document.title = t("start.tytul");
if (kod) polacz();
else przelacz("start");
