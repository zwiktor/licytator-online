// Ankieta po partii (klient). Tylko rysuje i wysyła; poprawność sprawdza serwer.
// Szkic odpowiedzi żyje poza DOM, bo widok przerysowuje się przy każdej wiadomości z serwera.

const SKALE = [
  ["ocena", "Jak oceniasz tę partię?", ["Bardzo słabo", "Słabo", "Przeciętnie", "Dobrze", "Bardzo dobrze"]],
  ["ponownie", "Czy chciałbyś zagrać ponownie?", ["Na pewno nie", "Raczej nie", "Nie wiem", "Raczej tak", "Na pewno tak"]],
  ["tempo", "Tempo licytacji było…", ["Zdecydowanie za wolne", "Trochę za wolne", "W sam raz", "Trochę za szybkie", "Zdecydowanie za szybkie"]],
  ["zrozumienie", "Na ile rozumiałeś, co dzieje się w grze?", ["Prawie nic", "Niewiele", "Częściowo", "Większość", "Wszystko"]],
];
const WPLYW = ["wplyw", "Twój wynik zależał bardziej od…", ["Głównie szczęścia", "Raczej szczęścia", "Po równo", "Raczej moich decyzji", "Głównie moich decyzji"]];
const DOSWIADCZENIE = [["0", "0"], ["1-2", "1–2"], ["3-5", "3–5"], ["wiecej", "więcej"]];
const NIEJASNE = [
  ["licytacja", "Licytacja"], ["runda2", "Runda 2 (w ciemno)"], ["runda3", "Runda 3 (zakryta karta)"],
  ["bloker", "Bloker"], ["wiedza", "Karty wiedzy"], ["efekty", "Efekty kategorii"], ["punktacja", "Punktacja"],
];
const TEKSTY = [["najlepsze", "Co było najlepsze?"], ["zmiana", "Co byś zmienił?"], ["dodatek", "Co byś dodał do tej gry?"]];
const KLUCZ_DOSW = "licytator-ankieta-doswiadczenie";
const KLUCZ_URZ = "licytator-urzadzenie";

let szkic = null; // { klucz, odp, kolejnosc, pytajDosw, wezel }

const el = (tag, cls, tekst) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (tekst !== undefined) e.textContent = tekst;
  return e;
};

function pamiec(klucz, wartosc) {
  try {
    if (wartosc === undefined) return localStorage.getItem(klucz);
    localStorage.setItem(klucz, wartosc);
  } catch {}
  return null;
}

// Anonimowy identyfikator urządzenia: łączy ankiety jednej osoby, nie mówi, kto to jest.
function urzadzenie() {
  let id = pamiec(KLUCZ_URZ);
  if (!id) {
    id = crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
    pamiec(KLUCZ_URZ, id);
  }
  return id;
}

function potasuj(lista) {
  const t = [...lista];
  for (let i = t.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [t[i], t[j]] = [t[j], t[i]];
  }
  return t;
}

// status: "do-wypelnienia" | "wyslana" | "pominieta" | null; klucz: rozróżnia partie.
export function rysujAnkiete(status, klucz, wyslij) {
  if (status !== "do-wypelnienia") szkic = null; // kolejna partia zacznie od pustej ankiety
  if (!status || status === "pominieta") return null;
  if (status === "wyslana") {
    const k = el("div", "card ankieta");
    k.append(el("h2", null, "Dzięki za odpowiedzi!"));
    k.append(el("div", "note", "Pomogą nam ulepszyć grę."));
    return k;
  }
  if (szkic?.klucz !== klucz) {
    szkic = { klucz, odp: { niejasne: [] }, kolejnosc: potasuj(NIEJASNE), pytajDosw: !pamiec(KLUCZ_DOSW), wezel: null };
  }
  // Ten sam węzeł przy każdym przerysowaniu: wpisywany tekst i fokus zostają.
  if (!szkic.wezel) szkic.wezel = zbuduj(wyslij);
  const aktywny = document.activeElement;
  if (aktywny && szkic.wezel.contains(aktywny)) {
    const zaznaczenie = [aktywny.selectionStart, aktywny.selectionEnd];
    queueMicrotask(() => {
      aktywny.focus({ preventScroll: true });
      if (zaznaczenie[0] != null) aktywny.setSelectionRange(...zaznaczenie);
    });
  }
  szkic.wyslij = wyslij;
  return szkic.wezel;
}

function zbuduj() {
  const odp = szkic.odp;
  const k = el("div", "card ankieta");
  k.append(el("h2", null, "Krótka ankieta (ok. 30 s)"));
  k.append(el("div", "note", "Wszystkie pytania są nieobowiązkowe, a odpowiedzi anonimowe."));

  if (szkic.pytajDosw) k.append(pytanieWyboru("Ile partii Licytatora zagrałeś przed tą?", DOSWIADCZENIE, "doswiadczenie"));
  for (const s of SKALE) k.append(pytanieSkali(...s));

  const nj = el("div", "pytanie");
  nj.append(el("div", "pytanie-tresc", "Co było niejasne? (możesz zaznaczyć kilka)"));
  const opcje = el("div", "opcje");
  const przyciski = [];
  const odswiez = () => przyciski.forEach(([w, b]) => b.classList.toggle("wybrana", odp.niejasne.includes(w)));
  for (const [w, etykieta] of [...szkic.kolejnosc, ["nic", "Nic"]]) {
    const b = el("button", "opcja", etykieta);
    b.type = "button";
    b.onclick = () => {
      if (w === "nic") odp.niejasne = odp.niejasne.includes("nic") ? [] : ["nic"];
      else {
        const bez = odp.niejasne.filter((x) => x !== "nic");
        odp.niejasne = bez.includes(w) ? bez.filter((x) => x !== w) : [...bez, w];
      }
      odswiez();
    };
    przyciski.push([w, b]);
    opcje.append(b);
  }
  nj.append(opcje);
  k.append(nj);

  k.append(pytanieSkali(...WPLYW));

  for (const [pole, tresc] of TEKSTY) {
    const p = el("label", "pytanie");
    p.append(el("div", "pytanie-tresc", tresc));
    const t = el("textarea");
    t.rows = 2;
    t.maxLength = 500;
    t.placeholder = "nieobowiązkowe";
    t.oninput = () => (odp[pole] = t.value);
    p.append(t);
    k.append(p);
  }

  const dol = el("div", "row");
  const wyslijB = el("button", "primary", "Wyślij");
  wyslijB.type = "button";
  wyslijB.onclick = () => {
    const odpowiedzi = { ...odp, niejasne: odp.niejasne.length ? odp.niejasne : null };
    szkic.wyslij({ typ: "ankieta", odpowiedzi, urzadzenie: urzadzenie() });
    if (szkic.pytajDosw) pamiec(KLUCZ_DOSW, "1");
  };
  const pominB = el("button", null, "Pomiń");
  pominB.type = "button";
  pominB.onclick = () => szkic.wyslij({ typ: "ankieta-pomin", urzadzenie: urzadzenie() });
  dol.append(wyslijB, pominB);
  k.append(dol);
  return k;
}

function pytanieWyboru(tresc, opcje, pole) {
  const p = el("div", "pytanie");
  p.append(el("div", "pytanie-tresc", tresc));
  const rzad = el("div", "opcje");
  const przyciski = opcje.map(([w, etykieta]) => {
    const b = el("button", "opcja", etykieta);
    b.type = "button";
    b.onclick = () => {
      szkic.odp[pole] = szkic.odp[pole] === w ? null : w;
      przyciski.forEach((x, i) => x.classList.toggle("wybrana", szkic.odp[pole] === opcje[i][0]));
    };
    rzad.append(b);
    return b;
  });
  p.append(rzad);
  return p;
}

// Skala 1–5: numerowane przyciski, opisy skrajne pod spodem i opis wybranej odpowiedzi.
function pytanieSkali(pole, tresc, etykiety) {
  const p = el("div", "pytanie");
  p.append(el("div", "pytanie-tresc", tresc));
  const rzad = el("div", "skala");
  const wybrana = el("div", "skala-wybrana", " ");
  const przyciski = etykiety.map((etykieta, i) => {
    const b = el("button", "opcja", String(i + 1));
    b.type = "button";
    b.setAttribute("aria-label", etykieta);
    b.onclick = () => {
      szkic.odp[pole] = szkic.odp[pole] === i + 1 ? null : i + 1;
      przyciski.forEach((x, j) => x.classList.toggle("wybrana", szkic.odp[pole] === j + 1));
      wybrana.textContent = szkic.odp[pole] ? etykiety[szkic.odp[pole] - 1] : " ";
    };
    rzad.append(b);
    return b;
  });
  const krance = el("div", "skala-krance");
  krance.append(el("span", null, etykiety[0]), el("span", null, etykiety[4]));
  p.append(rzad, krance, wybrana);
  return p;
}
