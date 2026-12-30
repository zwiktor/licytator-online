// Fundament klienta designu v1 (docs/design/plan-wdrozenia.md, krok 1).
// Pliki w public/ są generowane z docs/design/ poleceniem `npm run tokeny`. Ten test pilnuje,
// że ktoś go uruchomił po zmianie designu, i że nowe moduły biorą napisy z teksty.json.

import { readFileSync, readdirSync } from "node:fs";
import { cecha, scenariusz, oczekuj } from "../support/scenariusz.js";
import { zbudujCss, zbudujIkony, plikiCzcionek } from "../../scripts/tokeny.mjs";
import { utworzT } from "../../public/teksty.js";
import { kluczeWKodzie, napisyNaSztywno, napisyWHtml } from "../support/napisy.js";

const repo = new URL("../../", import.meta.url);
const czytaj = (sciezka) => readFileSync(new URL(sciezka, repo), "utf8");
const tokeny = JSON.parse(czytaj("docs/design/tokeny.json"));
const teksty = JSON.parse(czytaj("docs/design/teksty.json"));
const AKTUALNE = "uruchom `npm run tokeny` i dodaj zmienione pliki";

cecha("Pliki generowane z designu są aktualne", () => {
  scenariusz("Gdy zmienią się tokeny, napisy albo grafiki mockupu, wtedy test przypomina o `npm run tokeny`", () => {
    oczekuj.ok(czytaj("public/tokeny.css") === zbudujCss(tokeny), `public/tokeny.css: ${AKTUALNE}`);
    oczekuj.ok(czytaj("public/teksty.json") === czytaj("docs/design/teksty.json"), `public/teksty.json: ${AKTUALNE}`);
    oczekuj.ok(czytaj("public/ikony.svg") === zbudujIkony(czytaj("docs/design/zrodla/mockup.html")), `public/ikony.svg: ${AKTUALNE}`);
  });

  scenariusz("Każda czcionka z tokenów jest w public/fonts (latin i latin-ext) razem z licencją", () => {
    const pliki = plikiCzcionek(tokeny);
    oczekuj.equal(pliki.length, 10, "Fraunces 700, 900 i Nunito Sans 400, 700, 800 w dwóch podzbiorach");
    for (const { plik } of pliki) {
      oczekuj.equal(readFileSync(new URL(`public/fonts/${plik}`, repo)).toString("latin1", 0, 4), "wOF2", plik);
      oczekuj.ok(czytaj("public/tokeny.css").includes(`url("/fonts/${plik}")`), `@font-face dla ${plik}`);
    }
    const licencje = readdirSync(new URL("public/fonts/", repo)).filter((f) => f.startsWith("OFL-"));
    oczekuj.deepEqual(licencje.sort(), ["OFL-fraunces.txt", "OFL-nunito-sans.txt"]);
  });
});

cecha("Tokeny jako zmienne CSS", () => {
  const css = zbudujCss(tokeny);
  const zmienne = Object.fromEntries([...css.matchAll(/^ {2}(--[\w-]+): (.+);$/gm)].map((m) => [m[1], m[2]]));

  scenariusz("Nazwa zmiennej to ścieżka w tokeny.json złączona myślnikami, a tablice mają indeks", () => {
    oczekuj.equal(zmienne["--kolor-stol"], "#4A3B2E");
    oczekuj.equal(zmienne["--kolor-kategoria-egipt-ciemny"], "#30261A");
    oczekuj.equal(zmienne["--postac-ubranie-0"], "#1F6FA8");
  });

  scenariusz("Wymiary mają px, czasy ms, a wagi, krycia, warstwy i wysokości linii są bez jednostki", () => {
    oczekuj.equal(zmienne["--rozmiar-celDotykuMin"], "44px");
    oczekuj.equal(zmienne["--typografia-tytul-px-16x9"], "24px");
    oczekuj.equal(zmienne["--odstep-m"], "16px");
    oczekuj.equal(zmienne["--fokus-obrys"], "3px");
    oczekuj.equal(zmienne["--efekty-cienKarty-dy"], "6px");
    oczekuj.equal(zmienne["--ruch-msBuforCeny"], "1000ms");
    oczekuj.equal(zmienne["--ruch-msWynik-1"], "900ms");
    oczekuj.equal(zmienne["--ruch-krycieBlokeraZablokowanego"], "0.45");
    oczekuj.equal(zmienne["--typografia-tytul-waga"], "900");
    oczekuj.equal(zmienne["--typografia-czcionki-wysokoscLinii-tresc"], "1.35");
    oczekuj.equal(zmienne["--kolor-nakladka-krycie"], "0.7");
    oczekuj.equal(zmienne["--warstwa-panel"], "4");
  });

  scenariusz("Rodzina czcionki ma od razu czcionki zapasowe, a krzywe ruchu działają w animacjach", () => {
    oczekuj.equal(zmienne["--typografia-tytul-rodzina"], '"Fraunces", Georgia, "Times New Roman", serif');
    oczekuj.equal(zmienne["--ruch-krzywe-wejscie"], "cubic-bezier(.2,.8,.2,1)");
  });

  scenariusz("Opisy i uwagi dla ludzi nie trafiają do CSS", () => {
    for (const [nazwa, wartosc] of Object.entries(zmienne)) {
      oczekuj.ok(!nazwa.includes("$"), nazwa);
      oczekuj.ok(!/[ąćęłńóśźż]|undefined|\[object/i.test(wartosc), `${nazwa}: ${wartosc}`);
    }
    oczekuj.ok(!("--kolor-bloker-ikona" in zmienne));
  });
});

cecha("Ikony z mockupu", () => {
  const svg = czytaj("public/ikony.svg");
  const symbole = Object.fromEntries([...svg.matchAll(/<symbol id="([^"]+)" viewBox="([^"]+)">([\s\S]*?)<\/symbol>/g)].map((m) => [m[1], { viewBox: m[2], tresc: m[3] }]));

  scenariusz("Są wszystkie znaki designu: kategorie, Bloker, blokada, wspólnik, przyciski, kostka i postać", () => {
    oczekuj.deepEqual(Object.keys(symbole), [
      "egipt", "inkowie", "slowianie", "polinezja", "orient", "unikaty",
      "bloker", "blokada", "wspolnik", "ustawienia", "zamknij", "wroc",
      "kostka-1", "kostka-2", "kostka-3", "kostka-4", "kostka-5", "kostka-6", "postac",
    ]);
  });

  scenariusz("Znaki są w siatce 24 px i biorą kolor z tekstu, a postać – ze zmiennych miejsca", () => {
    for (const [id, { viewBox, tresc }] of Object.entries(symbole)) {
      if (id === "postac") {
        for (const v of ["--ubranie", "--skora", "--wlosy"]) oczekuj.ok(tresc.includes(`var(${v})`), v);
        continue;
      }
      oczekuj.equal(viewBox, "0 0 24 24", id);
      oczekuj.ok(tresc.includes("currentColor"), id);
      const kolory = tresc.match(/#[0-9A-F]{6}/gi) ?? [];
      oczekuj.deepEqual(kolory, id.startsWith("kostka") ? ["#FFFFFF"] : [], id);
    }
    oczekuj.ok(!/undefined|NaN|data-/.test(svg));
  });

  scenariusz("Kostka ma tyle oczek, ile wynosi rzut", () => {
    for (let n = 1; n <= 6; n++) oczekuj.equal(symbole[`kostka-${n}`].tresc.match(/<circle/g).length, n);
  });
});

cecha("Napisy z teksty.json", () => {
  const t = utworzT(teksty);

  scenariusz("Napis bierze się po kluczu, a zmienne w nawiasach zastępują wartości", () => {
    oczekuj.equal(t("licytacja.uprzedzil"), "Ktoś Cię uprzedził");
    oczekuj.equal(t("licytacja.przebij", { o: 50, cena: 500 }), "+50 → 500\u00a0zł", "spacja niełamliwa przed zł");
    oczekuj.equal(t("ankieta.odpowiedzi.ocena.4"), "Bardzo dobrze", "element listy po indeksie");
    oczekuj.equal(t("licytacja.cena", { cena: 0, imie: "$& {cena}" }), "0\u00a0zł · prowadzi $& {cena}", "wartości wstawiane dosłownie");
  });

  scenariusz("Brak klucza albo zmiennej nie psuje ekranu: widać klucz lub nazwę zmiennej", () => {
    oczekuj.equal(t("nie.ma.takiego"), "nie.ma.takiego");
    oczekuj.equal(t("licytacja"), "licytacja", "grupa to nie napis");
    oczekuj.equal(t("licytacja.przebij", { o: 50 }), "+50 → {cena}\u00a0zł");
  });

  const pliki = readdirSync(new URL("public/", repo)).filter((f) => f.endsWith(".js"));

  scenariusz("Każdy klucz użyty w kodzie klienta istnieje w teksty.json", () => {
    for (const plik of pliki) {
      for (const { klucz, grupa } of kluczeWKodzie(czytaj(`public/${plik}`))) {
        const wartosc = klucz.split(".").reduce((o, k) => o?.[k], teksty);
        oczekuj.equal(typeof wartosc, grupa ? "object" : "string", `${plik}: ${klucz}`);
      }
    }
  });

  scenariusz("Wykrywanie kluczy i napisów na sztywno działa na przykładach", () => {
    oczekuj.deepEqual(kluczeWKodzie('t("a.b", { x }); t(`efekt.opis.${k}`); el.at("c.d"); // t("z.z")'), [
      { klucz: "a.b", grupa: false }, { klucz: "efekt.opis", grupa: true },
    ]);
    oczekuj.deepEqual(napisyNaSztywno('// Komentarz ze spacją\nel("div", "row wrap", "Twoja oferta"); x = `Zostało ${s} s`; y = "Dalej"; k = "Enter"; u = "http://a.pl";', teksty),
      ["Twoja oferta", "Zostało ${s} s", "Dalej"]);
    oczekuj.deepEqual(napisyWHtml("<!-- <p>stare</p> --><p>Kod <b>stołu</b></p><p> </p>"), ["Kod", "stołu"]);
  });

  // Lista maleje z każdym krokiem i ma być pusta po kroku 9. Nowe moduły nie mogą się na niej znaleźć.
  scenariusz("Liczba napisów na sztywno w starym kliencie nie rośnie, a nowe moduły nie mają ich wcale", () => {
    const zapisane = JSON.parse(czytaj("test/klient/napisy-na-sztywno.json"));
    const teraz = {};
    for (const plik of pliki) {
      const ile = napisyNaSztywno(czytaj(`public/${plik}`), teksty).length;
      if (ile) teraz[plik] = ile;
    }
    for (const plik of readdirSync(new URL("public/", repo)).filter((f) => f.endsWith(".html"))) {
      const ile = napisyWHtml(czytaj(`public/${plik}`)).length;
      if (ile) teraz[plik] = ile;
    }
    oczekuj.deepEqual(teraz, zapisane, "nowy napis dodaj do docs/design/teksty.json; po usunięciu napisów zmniejsz liczbę w napisy-na-sztywno.json");
  });
});
