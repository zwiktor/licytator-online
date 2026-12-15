// Licytator online – klient. Cienki: wysyła akcje, rysuje stan od serwera.

import { rysujGre } from "/gra.js";
import { wybierzToken } from "/token.js";

const $ = (id) => document.getElementById(id);

function getName() {
  try { return localStorage.getItem("licytator-name") || ""; } catch { return ""; }
}
function setName(n) {
  try { localStorage.setItem("licytator-name", n); } catch {}
}

const params = new URLSearchParams(location.search);
// Tryb testowy (?test=1): każda karta przeglądarki to osobny gracz.
const test = params.get("test") === "1";
const sufiksTestu = test ? "&test=1" : "";
const token = wybierzToken({
  test,
  lokalny: (() => { try { return localStorage; } catch { return null; } })(),
  sesyjny: (() => { try { return sessionStorage; } catch { return null; } })(),
  nowyId: () => crypto.randomUUID(),
});
const code = params.get("t")?.toUpperCase() || null;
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
  else toast("Brak połączenia z serwerem");
}

function show(section) {
  for (const id of ["home", "lobby", "game"]) $(id).hidden = id !== section;
}

// ---------- Ekran startowy ----------
function initHome() {
  show("home");
  $("btn-new").onclick = async () => {
    const res = await fetch("/api/new", { method: "POST" });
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
function connect() {
  const proto = location.protocol === "https:" ? "wss" : "ws";
  ws = new WebSocket(`${proto}://${location.host}/ws/${code}`);
  $("conn").textContent = "Łączenie…";
  ws.onopen = () => {
    retry = 0;
    $("conn").textContent = "Połączono";
    send({ typ: "witaj" });
  };
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.typ === "blad") return toast(msg.komunikat);
    if (msg.typ === "stan") {
      state = msg;
      render();
    }
  };
  ws.onclose = () => {
    $("conn").textContent = "Rozłączono, ponawiam…";
    setTimeout(connect, Math.min(1000 * 2 ** retry++, 10000));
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
        const name = $("name").value.trim() || (test ? `Gracz ${i + 1}` : "");
        if (!name) return toast("Wpisz pseudonim");
        if (!test) setName(name);
        send({ typ: "usiadz", miejsce: i, pseudonim: name });
      };
      li.append(b);
    }
    list.append(li);
  });

  const isHost = state.ty === 0;
  const full = state.miejsca.every(Boolean);
  $("scenario").value = state.scenariusz;
  $("scenario").disabled = !isHost;
  $("btn-start").disabled = !isHost || !full;
  $("host-note").textContent = isHost
    ? full ? "Wszyscy są. Możesz startować." : "Czekamy na czterech graczy."
    : "Scenariusz i start wybiera gospodarz (miejsce 1).";
}

function initLobby() {
  $("table-code").textContent = code;
  $("name").value = test ? "" : getName();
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
  show("lobby");
  connect();
}

if (test) pokazPasekTestu();
if (code && /^[A-Z]{4}$/.test(code)) initLobby();
else initHome();

// ---------- Tryb testowy ----------
function pokazPasekTestu() {
  const pasek = document.createElement("div");
  pasek.className = "pasek-testu";
  const opis = document.createElement("span");
  opis.textContent = "Tryb testowy: każda karta przeglądarki to osobny gracz.";
  pasek.append(opis);
  if (code) {
    const b = document.createElement("button");
    b.textContent = "Nowa karta gracza";
    b.onclick = () => window.open(location.href, "_blank");
    pasek.append(b);
  }
  document.querySelector("main").prepend(pasek);
}
