// Zamienia wynik `wrangler d1 execute --json` (stdin) na CSV (stdout), z BOM dla Excela.
import { readFileSync } from "node:fs";
import { naCsv } from "./csv.mjs";

const wynik = JSON.parse(readFileSync(0, "utf8"));
const wiersze = (Array.isArray(wynik) ? wynik : [wynik]).flatMap((r) => r.results ?? []);
process.stdout.write(naCsv(wiersze));
