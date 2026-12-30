// Szukanie w kodzie klienta kluczy napisów i napisów wpisanych na sztywno. Proste wzorce, nie parser:
// wystarczą dla kodu w public/, a przykłady pilnuje test/klient/fundament.test.js.

// Napisy w kodzie ("…", '…', `…`) z pominięciem komentarzy. przed: tekst tuż przed napisem.
function literaly(kod) {
  const wzor = /\/\/[^\n]*|\/\*[\s\S]*?\*\/|"((?:[^"\\\n]|\\.)*)"|'((?:[^'\\\n]|\\.)*)'|`((?:[^`\\]|\\.)*)`/g;
  return [...kod.matchAll(wzor)]
    .map((m) => ({ tekst: m[1] ?? m[2] ?? m[3], przed: kod.slice(Math.max(0, m.index - 12), m.index) }))
    .filter((l) => l.tekst !== undefined);
}

// Klucze z wywołań t("a.b") i t(`a.b.${x}`); w drugim przypadku sprawdzamy, że istnieje grupa „a.b”.
export function kluczeWKodzie(kod) {
  return literaly(kod)
    .filter((l) => /(^|[^\w.$])t\(\s*$/.test(l.przed))
    .map(({ tekst }) => {
      const zmienna = tekst.indexOf("${");
      return zmienna === -1
        ? { klucz: tekst, grupa: false }
        : { klucz: tekst.slice(0, tekst.lastIndexOf(".", zmienna)), grupa: true };
    });
}

const KLAWISZE = new Set(["Enter", "Escape", "Tab"]); // nazwy klawiszy w obsłudze klawiatury, nie napisy

// Napisy dla gracza: polskie znaki, zdanie zaczęte wielką literą albo tekst, który jest już w teksty.json.
export function napisyNaSztywno(kod, teksty) {
  const znane = new Set();
  const zbierz = (x) => (typeof x === "string" ? znane.add(x) : Object.values(x).forEach(zbierz));
  zbierz(teksty);
  return literaly(kod)
    .map((l) => l.tekst)
    .filter((s) => !KLAWISZE.has(s))
    .filter((s) => /[ąćęłńóśźż]/i.test(s) || /(^|[^\w])[A-Z][a-z]+ /.test(s) || (/^[A-Z][a-z]/.test(s) && znane.has(s)));
}

// To samo dla HTML: teksty między znacznikami.
export function napisyWHtml(html) {
  return [...html.replace(/<!--[\s\S]*?-->|<(style|script)[\s\S]*?<\/\1>/g, "").matchAll(/>([^<>]*\p{L}{2,}[^<>]*)</gu)].map((m) => m[1].trim());
}
