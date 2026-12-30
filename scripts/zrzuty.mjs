// Zrzuty ekranów designu v1 i kryteria akceptacji, których nie sprawdzi `npm test` (potrzebna przeglądarka).
//   npm run zrzuty                 wszystkie widoki (test/podglad/widoki.js) we wszystkich rozmiarach → zrzuty/
//   npm run zrzuty -- runda-1      tylko widoki o tej nazwie lub jej początku
//   npm run zrzuty -- --serwer     sam serwer podglądu: http://localhost:4173/podglad.html?widok=runda-1
// Przeglądarka: `npx playwright install chromium` albo zainstalowana (PRZEGLADARKA=/ścieżka/do/chrome).

import { createServer } from "node:http";
import { mkdirSync, readFileSync, rmSync } from "node:fs";
import { extname } from "node:path";
import { fileURLToPath } from "node:url";
import { WIDOKI } from "../test/podglad/widoki.js";

// Rozmiary z docs/design/implementacja.md §1. obszar: bezpieczny obszar telefonu z wycięciem (tokeny: 844×390 i 390×844).
const ROZMIARY = [
  { szer: 360, wys: 640 },
  { szer: 390, wys: 844 },
  { szer: 390, wys: 844, nazwa: "390x844-wyciecie", obszar: { gora: 59, dol: 34 } },
  { szer: 412, wys: 915 },
  { szer: 844, wys: 390 },
  { szer: 844, wys: 390, nazwa: "844x390-wyciecie", obszar: { lewo: 47, prawo: 47, dol: 21 } },
  { szer: 932, wys: 430 }, // największe telefony: napisy powiększone
  { szer: 740, wys: 340, nazwa: "740x340-niski" }, // nagłówek w jednym wierszu
  { szer: 1024, wys: 768 },
  { szer: 1366, wys: 768 },
  { szer: 1920, wys: 1080 },
];
const CEL_MIN = 44;
const ODSTEP_MIN = 8;
const MARGINES = 8;

const PUBLIC = new URL("../public/", import.meta.url);
const TYPY = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".woff2": "font/woff2" };

function serwer() {
  return createServer((zadanie, odpowiedz) => {
    const sciezka = new URL(zadanie.url, "http://localhost").pathname;
    const widok = sciezka.match(/^\/podglad\/([\w-]+)\.json$/)?.[1];
    try {
      const tresc = widok ? JSON.stringify(WIDOKI[widok]()) : readFileSync(new URL(`.${sciezka}`, PUBLIC));
      odpowiedz.writeHead(200, { "content-type": `${TYPY[extname(sciezka)]}; charset=utf-8` }).end(tresc);
    } catch {
      odpowiedz.writeHead(404).end();
    }
  });
}

// Działa w przeglądarce: zwraca listę złamanych kryteriów na bieżącym ekranie.
function sprawdzEkran({ CEL_MIN, ODSTEP_MIN, MARGINES, obszar }) {
  const problemy = [];
  const E = 0.5; // zaokrąglenia
  const granice = {
    lewo: (obszar.lewo ?? 0) + MARGINES, gora: (obszar.gora ?? 0) + MARGINES,
    prawo: innerWidth - (obszar.prawo ?? 0) - MARGINES, dol: innerHeight - (obszar.dol ?? 0) - MARGINES,
  };
  const opis = (e) => `„${(e.getAttribute("aria-label") ?? e.textContent).trim() || e.className}”`;
  // Tekst ucięty wielokropkiem kończy się tam, gdzie ucina go rodzic.
  const prostokat = (e) => {
    const ucina = e.parentElement && getComputedStyle(e).display === "inline" && getComputedStyle(e.parentElement).textOverflow === "ellipsis" ? e.parentElement : e;
    return ucina.getBoundingClientRect();
  };
  const poza = (r) => r.left < granice.lewo - E || r.top < granice.gora - E || r.right > granice.prawo + E || r.bottom > granice.dol + E;

  // Treść wysunięta poza przewijany panel jest dostępna po przewinięciu.
  const przewijane = (e) => {
    const pelny = e.closest(".pelny");
    if (pelny && !e.closest(".nakladka") && pelny.scrollHeight > pelny.clientHeight + 1 && prostokat(e).bottom > granice.dol) return true;
    const okno = e.closest(".panel-tresc, .okno-tresc");
    return okno && okno !== e && (prostokat(e).bottom > prostokat(okno).bottom + 1 || prostokat(e).top < prostokat(okno).top - 1);
  };
  // Okno „Brak połączenia” zasłania wszystko celowo.
  const rozlaczony = document.querySelector(".rozlaczenie");
  // Treść: elementy z własnym tekstem, przyciski i wszystko na stole.
  // Pod nakładką (komunikat przed rundą) nic nie da się dotknąć ani przeczytać, więc liczy się tylko ona.
  const nakladka = [...document.querySelectorAll(".nakladka")].at(-1); // okno na oknie: liczy się górne
  const podNakladka = (e) => Boolean(nakladka) && !nakladka.contains(e);
  const cenaWidoczna = Boolean(document.querySelector(".wynik-licytacji")); // w licytacji napis tylko dla czytnika
  const widoczne = [...document.querySelectorAll(":is(.uklad, .pelny) *")].filter((e) => e.checkVisibility({ visibilityProperty: true }) && prostokat(e).width > 0 && !przewijane(e) && !podNakladka(e) && !e.matches(".tylko-czytnik") && !e.closest(".start-karty")
    && (!e.closest(".strefa-cena") || cenaWidoczna));
  const zTekstem = widoczne.filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()));
  // Panel może zasłonić to, co leży na stole (graczy, kartę, „i”), więc tych przycisków wtedy nie sprawdzamy.
  const podPanelem = (e) => {
    const p = document.querySelector(".panel");
    if (!p || !e.closest(".strefa-stol")) return false;
    const r = prostokat(e), q = prostokat(p);
    return r.left < q.right + ODSTEP_MIN && q.left < r.right + ODSTEP_MIN && r.top < q.bottom + ODSTEP_MIN && q.top < r.bottom + ODSTEP_MIN;
  };
  // Pole wyboru dotyka się całą etykietą.
  const przyciski = widoczne.filter((e) => e.matches("button, a, select, textarea, input:not(label input), label:has(input)") && !podPanelem(e));
  const tresc = new Set([...zTekstem, ...przyciski, ...(nakladka ? [] : document.querySelectorAll(".plakietka, .dymek, .kafelek, .karta-stolu svg, .panel-wyniku, .panel"))]);
  for (const e of tresc) if (poza(prostokat(e))) problemy.push(`${opis(e)} wychodzi poza bezpieczny obszar`);

  for (const e of zTekstem) {
    if (!e.ownerSVGElement && !e.matches(".dymek") && e.scrollWidth > e.clientWidth + 1 && !["inline", "contents"].includes(getComputedStyle(e).display) && getComputedStyle(e).textOverflow !== "ellipsis") problemy.push(`${opis(e)} nie mieści tekstu`);
    // Pismo na ekranie: SVG karty skaluje się przez viewBox, strefy przez zoom.
    if (e.closest(".karta-mala")) continue; // lecąca karta przy wyniku: nazwa jest obok w panelu
    const skala = e.ownerSVGElement ? e.getScreenCTM().a : e.currentCSSZoom ?? 1;
    if (parseFloat(getComputedStyle(e).fontSize) * (e.ownerSVGElement ? skala : 1) < 13.9) problemy.push(`${opis(e)} ma tekst poniżej 14 px`);
  }
  const strefaKomunikatu = document.querySelector(".strefa-komunikat");
  if (strefaKomunikatu && strefaKomunikatu.scrollHeight > strefaKomunikatu.clientHeight + 1) problemy.push("komunikat się nie mieści");
  przyciski.forEach((a, i) => {
    const r = prostokat(a);
    if (r.width < CEL_MIN - E || r.height < CEL_MIN - E) problemy.push(`${opis(a)} ma ${Math.round(r.width)}×${Math.round(r.height)}, minimum ${CEL_MIN}×${CEL_MIN}`);
    // Na wierzchu: dotknięcie środka i rogów trafia w ten przycisk.
    if (!rozlaczony) for (const [x, y] of [[0.5, 0.5], [0.1, 0.2], [0.9, 0.8]]) {
      const trafiony = document.elementFromPoint(r.left + r.width * x, r.top + r.height * y);
      if (!a.contains(trafiony)) { problemy.push(`${opis(a)} jest zasłonięty`); break; }
    }
    for (const b of przyciski.slice(i + 1)) {
      const q = prostokat(b);
      const odstep = Math.max(q.left - r.right, r.left - q.right, q.top - r.bottom, r.top - q.bottom);
      if (odstep < ODSTEP_MIN - E) problemy.push(`${opis(a)} i ${opis(b)}: odstęp ${Math.round(odstep)} px, minimum ${ODSTEP_MIN}`);
    }
  });
  // Napisy stref nie nachodzą na przyciski ani na kartę.
  // Panel (Wiedza, wybór celu) może zasłonić stół, ale nigdy ceny, czasu, przebić i Blokera.
  const panel = document.querySelector(".panel");
  const strefy = zTekstem.filter((e) => e.closest(".strefa-cena, .strefa-czas, .strefa-przebicia, .strefa-bloker, .strefa-naglowek"));
  if (panel) for (const e of strefy) {
    const r = prostokat(e), q = prostokat(panel);
    if (r.left < q.right - 1 && q.left < r.right - 1 && r.top < q.bottom - 1 && q.top < r.bottom - 1) problemy.push(`panel zasłania ${opis(e)}`);
  }
  const pozaPanelem = (e) => !e.closest(".panel, .rozlaczenie");
  const przeszkody = [...przyciski, ...(nakladka ? [] : document.querySelectorAll(".karta-stolu svg, .panel-wyniku, .plakietka, .dymek, .kafelek, .status-gracza"))].filter(pozaPanelem);
  // Cel Blokera leży na graczach; czy dotknięcie trafia we właściwego, sprawdza osobna kontrola niżej.
  const czyj = (e) => e.closest("[data-gracz]")?.dataset.gracz;
  const swojCel = (a, b) => (a.matches(".cel") && czyj(b)) || (b.matches(".cel") && czyj(a));
  for (const e of new Set([...zTekstem, ...przeszkody].filter(pozaPanelem))) {
    const r = prostokat(e);
    for (const p of przeszkody) {
      if (p === e || p.contains(e) || e.contains(p) || swojCel(e, p)) continue;
      const q = prostokat(p);
      if (r.left < q.right - 1 && q.left < r.right - 1 && r.top < q.bottom - 1 && q.top < r.bottom - 1) problemy.push(`${opis(e)} nachodzi na ${opis(p)}`);
    }
  }
  // Wybór celu Blokera: dotknięcie plakietki, każdego kafelka i postaci trafia w tego gracza. Pomyłki nie da się cofnąć.
  if (document.querySelector(".wybor-celu")) {
    const cele = new Set([...document.querySelectorAll(".cel")].map(czyj));
    for (const e of document.querySelectorAll(".scena .plakietka, .scena .kafelek, .scena .status-gracza, .scena .postac")) {
      if (!cele.has(czyj(e))) continue;
      const r = prostokat(e);
      const ulamki = e.matches(".postac") ? [[0.5, 0.2], [0.5, 0.5], [0.5, 0.85], [0.15, 0.9], [0.85, 0.9]] : [[0.5, 0.5], [0.08, 0.15], [0.92, 0.15], [0.08, 0.85], [0.92, 0.85]];
      for (const [fx, fy] of ulamki) {
        const w = document.elementFromPoint(r.left + r.width * fx, r.top + r.height * fy)?.closest(".cel");
        if (!w || czyj(w) !== czyj(e)) { problemy.push(`dotknięcie „${e.getAttribute("aria-label") ?? e.textContent.trim() ?? ""}” (${e.classList[0]}) gracza ${czyj(e)} trafia w ${w ? `gracza ${czyj(w)}` : "nic"}`); break; }
      }
    }
  }
  // Strefy tam, gdzie w mockupie: [ułamek szerokości, ułamek wysokości] środka strefy, od–do.
  if (document.querySelector(".uklad")) {
    const MIEJSCA = {
      pion: { naglowek: [0, 1, 0, 0.15], cena: [0, 1, 0.6, 0.85], czas: [0, 1, 0.65, 0.93], przebicia: [0, 1, 0.7, 0.95], bloker: [0, 1, 0.8, 1] },
      poziom: { naglowek: [0, 0.5, 0, 0.3], bloker: [0, 0.25, 0.8, 1], cena: [0.75, 1, 0.15, 0.7], czas: [0.75, 1, 0.3, 0.95], przebicia: [0.75, 1, 0.55, 1] },
      "16x9": { naglowek: [0, 0.3, 0, 0.2], czas: [0.8, 1, 0, 0.2], cena: [0.6, 1, 0.5, 0.85], przebicia: [0.75, 1, 0.65, 1], bloker: [0, 0.3, 0.85, 1] },
    };
    for (const [strefa, [x0, x1, y0, y1]] of Object.entries(MIEJSCA[document.querySelector(".uklad").dataset.uklad])) {
      if (nakladka || (strefa === "cena" && !cenaWidoczna) || (strefa === "czas" && cenaWidoczna)) continue;
      if (getComputedStyle(document.querySelector(`.strefa-${strefa}`)).display === "none") continue;
      const r = prostokat(document.querySelector(`.strefa-${strefa}`));
      const x = (r.left + r.width / 2) / innerWidth, y = (r.top + r.height / 2) / innerHeight;
      if (x < x0 || x > x1 || y < y0 || y > y1) problemy.push(`strefa ${strefa} jest w złym miejscu (${Math.round(x * 100)}%, ${Math.round(y * 100)}%)`);
    }
  }
  const strona = document.documentElement;
  // Ekrany bez stołu mogą się przewijać tylko na najmniejszych telefonach i przy tekście „Duży”.
  const pelny = document.querySelector(".pelny");
  const ciasno = innerHeight < (innerWidth > innerHeight ? 380 : 700) || strona.dataset.rozmiar === "duzy";
  if (pelny && pelny.scrollWidth > pelny.clientWidth) problemy.push("ekran przewija się w bok");
  if (pelny && !ciasno && pelny.scrollHeight > pelny.clientHeight + 1) problemy.push(`ekran się przewija o ${pelny.scrollHeight - pelny.clientHeight} px`);
  if (strona.scrollWidth > innerWidth || strona.scrollHeight > innerHeight) problemy.push("strona się przewija");
  return [...new Set(problemy)];
}

async function zrobZrzuty(filtr) {
  const { chromium } = await import("playwright");
  const katalog = new URL("../zrzuty/", import.meta.url);
  rmSync(katalog, { recursive: true, force: true });
  mkdirSync(katalog, { recursive: true });

  const nazwy = Object.keys(WIDOKI).filter((n) => !filtr || n.startsWith(filtr));
  if (!nazwy.length) throw new Error(`Nie ma widoku „${filtr}”. Są: ${Object.keys(WIDOKI).join(", ")}`);
  const http = serwer().listen(0);
  const adres = `http://localhost:${http.address().port}`;
  const przegladarka = await chromium.launch({
    executablePath: process.env.PRZEGLADARKA || undefined,
    args: ["--no-proxy-server"], // serwer jest lokalny
  });
  let ile = 0;
  let zle = 0;
  try {
    for (const { szer, wys, nazwa = `${szer}x${wys}`, obszar = {} } of ROZMIARY) {
      const kontekst = await przegladarka.newContext({ viewport: { width: szer, height: wys }, deviceScaleFactor: szer < 1000 ? 2 : 1, reducedMotion: "reduce" });
      for (const widok of nazwy) {
        const strona = await kontekst.newPage();
        const problemy = [];
        strona.on("pageerror", (e) => problemy.push(`błąd: ${e.message}`));
        strona.on("response", (o) => { if (o.status() >= 400 && !o.url().endsWith("favicon.ico")) problemy.push(`brak pliku ${o.url()}`); });
        await strona.goto(`${adres}/podglad.html?widok=${widok}`);
        await strona.waitForSelector("body[data-gotowe]", { timeout: 10_000 });
        // Przeglądarka na komputerze nie ma wycięcia: podajemy je tak, jak zrobiłby to telefon.
        await strona.evaluate((o) => {
          for (const [bok, px] of Object.entries(o)) document.querySelector(".uklad, .pelny").style.setProperty(`--obszar-${bok}`, `${px}px`);
          return new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        }, obszar);
        problemy.push(...await strona.evaluate(sprawdzEkran, { CEL_MIN, ODSTEP_MIN, MARGINES, obszar }));
        await strona.screenshot({ path: fileURLToPath(new URL(`${widok}--${nazwa}.png`, katalog)) });
        await strona.close();
        ile += 1;
        if (problemy.length) {
          zle += 1;
          console.log(`✗ ${widok} ${nazwa}`);
          for (const p of problemy) console.log(`    ${p}`);
        }
      }
      await kontekst.close();
    }
  } finally {
    await przegladarka.close();
    http.close();
  }
  console.log(`${ile} zrzutów w zrzuty/, z problemami: ${zle}`);
  if (zle) process.exitCode = 1;
}

const argument = process.argv[2];
if (argument === "--serwer") serwer().listen(4173, () => console.log("Podgląd: http://localhost:4173/podglad.html?widok=" + Object.keys(WIDOKI)[0]));
else await zrobZrzuty(argument);
