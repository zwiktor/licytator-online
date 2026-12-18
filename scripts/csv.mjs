// Wiersze (obiekty) → CSV: średnik jako separator (polski Excel), cudzysłowy wokół każdej wartości.
export function naCsv(wiersze) {
  if (!wiersze.length) return "\uFEFF";
  const kolumny = Object.keys(wiersze[0]);
  const pole = (v) => `"${v === null || v === undefined ? "" : String(v).replace(/"/g, '""')}"`;
  const linie = [kolumny.map(pole).join(";"), ...wiersze.map((w) => kolumny.map((k) => pole(w[k])).join(";"))];
  return "\uFEFF" + linie.join("\r\n") + "\r\n";
}
