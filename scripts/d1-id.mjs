// Wstawia do wrangler.jsonc ID bazy D1 "licytator", odczytane z konta (wrangler d1 list --json na stdin).
import { readFileSync, writeFileSync } from "node:fs";

const wejscie = readFileSync(0, "utf8");
let lista;
try {
  lista = JSON.parse(wejscie);
} catch {
  console.error("Nie udało się odczytać listy baz D1. Najczęściej token Cloudflare nie ma uprawnienia Account → D1 → Edit.");
  process.exit(1);
}
const baza = lista.find((b) => b.name === "licytator");
if (!baza) {
  console.error("Brak bazy D1 o nazwie „licytator” na koncie Cloudflare");
  process.exit(1);
}
const plik = "wrangler.jsonc";
const tresc = readFileSync(plik, "utf8").replace("00000000-0000-0000-0000-000000000000", baza.uuid);
writeFileSync(plik, tresc);
console.log("Baza D1 licytator:", baza.uuid);
