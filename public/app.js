// Licytator online – klient. Cienki: wysyła akcje, rysuje stan od serwera.

import { rysujGre } from "/gra.js";
import { utworzEkranLicytacji } from "/stol.js";
import { wczytajTeksty } from "/teksty.js";

const $ = (id) => document.getElementById(id);

// Token gracza: localStorage, a gdy przeglądarka go nie daje (tryb prywatny) –
// sessionStorage, żeby odświeżenie karty nie zabierało miejsca przy stole.
function getToken() {
  for (const magazyn of ["localStorage", "sessionStorage"]) {
    try {
      const m = window[magazyn];
      let t = m.getItem("licytator-token");
      if (!t) {
        t = crypto.randomUUID();
        m.setItem("licytator-token", t);
      }
      if (m.getItem("licytator-token") === t) return t;
    } catch {}
  }
  return crypto.randomUUID();
}

function getName() {
  try { return localStorage.getItem("licytator-name") || ""; } catch { return ""; }
}
function setName(n) {
  try { localStorage.setItem("licytator-name", n); } catch {}
}

const token = getToken();
const code = new URLSearchParams(location.search).get("t")?.toUpperCase() || null;
// ?test=1: gospodarz widzi w lobby przełącznik „Stół testowy” (skróty rozgrywki).
const trybTestowy = new URLSearchParams(location.search).get("test") === "1";
const sufiksTestu = trybTestowy ? "&test=1" : "";
let ws = null;
let state = null;
let retry = 0;

function toast(text) {
  const el = $("toast");
  el.textContent = text;
  el.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => (el.hidden = true), 2500);
}

function send(msg) {
  if (ws && ws.readyState === WebSocket.OPEN) ws.send(JSON.stringify({ ...msg, token }));
  else if (ekranLicytacji) ekranLicytacji.bezPolaczenia(); // także w pierwszych 1,5 s, zanim pojawi się okno
  else toast("Brak połączenia z serwerem");
}

// ---------- Ekrany designu v1 ----------
// Zastępują stare ekrany po kolei (docs/design/plan-wdrozenia.md). Na razie: rundy 1 i 2 z komunikatem przed rundą.
const MS_BRAK_POLACZENIA = 1500; // krótsze zerwania są niewidoczne
const teksty = wczytajTeksty().catch(() => null); // bez napisów zostaje stary ekran
let ekranLicytacji = null;
let zegarPolaczenia = null;

function pokazNowyEkran(t) {
  const p = state.faza === "partia" ? state.partia : null;
  const nowy = Boolean(t && p && p.runda <= 2 && (p.licytacja || p.wynik || p.przerwa));
  if (nowy !== Boolean(ekranLicytacji)) {
    $("app").hidden = nowy;
    $("ekran").hidden = !nowy;
    $("styl-stary").disabled = nowy; // stare style ogólne (button, body) nie mieszają się z nowymi
    if (nowy) ekranLicytacji = utworzEkranLicytacji($("ekran"), { t, wyslij: send });
    else {
      ekranLicytacji.usun();
      ekranLicytacji = null;
    }
    scrollTo(0, 0);
  }
  if (nowy) ekranLicytacji.pokaz(state);
  return nowy;
}

let zasadyPokazane = false;
function show(section) {
  for (const id of ["home", "lobby", "game"]) $(id).hidden = id !== section;
  // Instrukcja: otwarta przy pierwszym wejściu do lobby, potem gracz sam ją zwija i rozwija.
  $("zasady").hidden = section === "home";
  if (section === "lobby" && !zasadyPokazane) {
    $("zasady").open = true;
    zasadyPokazane = true;
  }
  if (section === "game" && $("zasady").dataset.gra !== "1") {
    $("zasady").open = false;
    $("zasady").dataset.gra = "1";
  }
}

// ---------- Ekran startowy ----------
function initHome() {
  show("home");
  $("btn-new").onclick = async () => {
    const res = await fetch("/api/new", { method: "POST" });
    if (!res.ok) return toast("Nie udało się utworzyć stołu. Spróbuj ponownie.");
    const { kod } = await res.json();
    location.search = "?t=" + kod + sufiksTestu;
  };
  $("form-join").onsubmit = (e) => {
    e.preventDefault();
    const c = $("join-code").value.trim().toUpperCase();
    if (/^[A-Z]{4}$/.test(c)) location.search = "?t=" + c + sufiksTestu;
    else toast("Kod ma 4 litery");
  };
}

// ---------- Połączenie ze stołem ----------
async function connect() {
  const t = await teksty;
  const proto = location.protocol === "https:" ? "wss" : "ws";
  ws = new WebSocket(`${proto}://${location.host}/ws/${code}`);
  $("conn").textContent = "Łączenie…";
  ws.onopen = () => {
    clearTimeout(zegarPolaczenia);
    $("conn").textContent = "Połączono";
    send({ typ: "witaj" });
  };
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.typ === "blad" && msg.kod === "brakStolu") {
      // Stołu nie ma: bez ponawiania połączenia, wracamy na ekran startowy z wyjaśnieniem.
      ws.onclose = null;
      initHome();
      $("home-blad").textContent = `${msg.komunikat}. Sprawdź kod.`;
      $("home-blad").hidden = false;
      $("join-code").value = code;
      return;
    }
    if (msg.typ === "blad") return ekranLicytacji ? ekranLicytacji.blad(msg) : toast(msg.komunikat);
    if (msg.typ === "stan") {
      state = msg;
      ekranLicytacji?.polaczenie(true);
      retry = 0;
      if (!pokazNowyEkran(t)) render();
    }
  };
  ws.onclose = () => {
    $("conn").textContent = "Rozłączono, ponawiam…";
    if (!retry) zegarPolaczenia = setTimeout(() => ekranLicytacji?.polaczenie(false), MS_BRAK_POLACZENIA);
    setTimeout(connect, retry++ < 5 ? 1000 : 3000);
  };
}

function render() {
  if (state.faza === "partia") {
    show("game");
    return rysujGre(state, send, toast);
  }
  show("lobby");

  const list = $("seats");
  list.innerHTML = "";
  state.miejsca.forEach((s, i) => {
    const li = document.createElement("li");
    li.className = "seat" + (i === state.ty ? " mine" : "");
    const label = document.createElement("span");
    label.className = "seat-name";
    if (s) {
      label.textContent = s.pseudonim + (i === 0 ? " · gospodarz" : "");
      const dot = document.createElement("span");
      dot.className = "dot " + (s.online ? "on" : "off");
      dot.title = s.online ? "online" : "offline";
      li.append(dot);
    } else {
      label.textContent = `Miejsce ${i + 1} wolne`;
    }
    li.append(label);

    if (i === state.ty) {
      const b = document.createElement("button");
      b.textContent = "Wstań";
      b.onclick = () => send({ typ: "wstan" });
      li.append(b);
    } else if (!s) {
      const b = document.createElement("button");
      b.textContent = "Usiądź";
      b.onclick = () => {
        const name = $("name").value.trim();
        if (!name) return toast("Wpisz pseudonim");
        setName(name);
        send({ typ: "usiadz", miejsce: i, pseudonim: name });
      };
      li.append(b);
      if (state.ty === 0 && i > 0) {
        const bot = document.createElement("button");
        bot.textContent = "Dosiądź bota";
        bot.onclick = () => send({ typ: "dodaj-bota", miejsce: i });
        li.append(bot);
      }
    } else if (s.bot && state.ty === 0) {
      const b = document.createElement("button");
      b.textContent = "Usuń bota";
      b.onclick = () => send({ typ: "usun-bota", miejsce: i });
      li.append(b);
    }
    list.append(li);
  });

  const isHost = state.ty === 0;
  const full = state.miejsca.every(Boolean);
  $("scenario").value = state.scenariusz;
  $("scenario").disabled = !isHost;
  $("btn-start").disabled = !isHost || !full;
  $("test-wrap").hidden = !(trybTestowy && isHost);
  $("test-toggle").checked = Boolean(state.testowy);
  $("test-badge").hidden = !state.testowy;
  $("host-note").textContent = isHost
    ? full ? "Wszyscy są. Możesz startować." : "Czekamy na czterech graczy."
    : "Scenariusz i start wybiera gospodarz (miejsce 1).";
}

function initLobby() {
  $("table-code").textContent = code;
  $("name").value = getName();
  $("btn-copy").onclick = async () => {
    try {
      await navigator.clipboard.writeText(location.href);
      toast("Link skopiowany");
    } catch {
      toast(location.href);
    }
  };
  $("scenario").onchange = (e) => send({ typ: "scenariusz", scenariusz: e.target.value });
  $("btn-start").onclick = () => send({ typ: "start" });
  $("test-toggle").onchange = (e) => send({ typ: "testowy", wlaczony: e.target.checked });
  show("lobby");
  connect();
}

if (code && /^[A-Z]{4}$/.test(code)) initLobby();
else initHome();
