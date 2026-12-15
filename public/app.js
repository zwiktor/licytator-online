// Licytator online – klient. Cienki: wysyła akcje, rysuje stan od serwera.

const $ = (id) => document.getElementById(id);

function getToken() {
  let t = null;
  try { t = localStorage.getItem("licytator-token"); } catch {}
  if (!t) {
    t = crypto.randomUUID();
    try { localStorage.setItem("licytator-token", t); } catch {}
  }
  return t;
}

function getName() {
  try { return localStorage.getItem("licytator-name") || ""; } catch { return ""; }
}
function setName(n) {
  try { localStorage.setItem("licytator-name", n); } catch {}
}

const token = getToken();
const code = new URLSearchParams(location.search).get("t")?.toUpperCase() || null;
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
    const { code } = await res.json();
    location.search = "?t=" + code;
  };
  $("form-join").onsubmit = (e) => {
    e.preventDefault();
    const c = $("join-code").value.trim().toUpperCase();
    if (/^[A-Z]{4}$/.test(c)) location.search = "?t=" + c;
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
    send({ type: "hello" });
  };
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.type === "error") return toast(msg.message);
    if (msg.type === "state") {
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
  if (state.phase === "game") return show("game");
  show("lobby");

  const list = $("seats");
  list.innerHTML = "";
  state.seats.forEach((s, i) => {
    const li = document.createElement("li");
    li.className = "seat" + (i === state.you ? " mine" : "");
    const label = document.createElement("span");
    label.className = "seat-name";
    if (s) {
      label.textContent = s.name + (i === 0 ? " · gospodarz" : "");
      const dot = document.createElement("span");
      dot.className = "dot " + (s.online ? "on" : "off");
      dot.title = s.online ? "online" : "offline";
      li.append(dot);
    } else {
      label.textContent = `Miejsce ${i + 1} wolne`;
    }
    li.append(label);

    if (i === state.you) {
      const b = document.createElement("button");
      b.textContent = "Wstań";
      b.onclick = () => send({ type: "leave" });
      li.append(b);
    } else if (!s) {
      const b = document.createElement("button");
      b.textContent = "Usiądź";
      b.onclick = () => {
        const name = $("name").value.trim();
        if (!name) return toast("Wpisz pseudonim");
        setName(name);
        send({ type: "sit", seat: i, name });
      };
      li.append(b);
    }
    list.append(li);
  });

  const isHost = state.you === 0;
  const full = state.seats.every(Boolean);
  $("scenario").value = state.scenario;
  $("scenario").disabled = !isHost;
  $("btn-start").disabled = !isHost || !full;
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
  $("scenario").onchange = (e) => send({ type: "scenario", scenario: e.target.value });
  $("btn-start").onclick = () => send({ type: "start" });
  show("lobby");
  connect();
}

if (code && /^[A-Z]{4}$/.test(code)) initLobby();
else initHome();
