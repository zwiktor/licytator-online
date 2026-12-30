// Zapis ankiety w bazie D1. Błąd bazy nigdy nie zatrzymuje gry.

const KOLUMNY = [
  "czas", "stol", "urzadzenie", "wersja_zasad", "scenariusz", "numer_partii", "wygral", "wynik",
  "miejsce_w_rankingu", "ludzie", "boty", "dlugosc_partii_s", "pominieta", "doswiadczenie", "ocena",
  "ponownie", "tempo", "zrozumienie", "wplyw", "niejasne", "najlepsze", "zmiana", "dodatek", "testowy",
  "wersja_ankiety",
];

export function wierszAnkiety(rekord, stol) {
  const o = rekord.odpowiedzi ?? {};
  return [
    new Date(rekord.czas).toISOString(), stol ?? null, rekord.urzadzenie, rekord.wersjaZasad,
    rekord.scenariusz, rekord.numerPartii, rekord.wygral ? 1 : 0, rekord.wynik, rekord.miejsceWRankingu,
    rekord.ludzie, rekord.boty,
    rekord.dlugoscPartiiMs == null ? null : Math.round(rekord.dlugoscPartiiMs / 1000),
    rekord.pominieta ? 1 : 0, o.doswiadczenie ?? null, o.ocena ?? null, o.ponownie ?? null, o.tempo ?? null,
    o.zrozumienie ?? null, o.wplyw ?? null, o.niejasne ? o.niejasne.join(",") : null,
    o.najlepsze ?? null, o.zmiana ?? null, o.dodatek ?? null, rekord.testowy ? 1 : 0, rekord.wersjaAnkiety,
  ];
}

// Zwraca true, gdy zapis się udał. Brak bazy albo błąd → false, bez wyjątku.
export async function zapiszAnkiete(db, rekord, stol) {
  if (!db) return false;
  try {
    const sql = `INSERT INTO ankiety (${KOLUMNY.join(", ")}) VALUES (${KOLUMNY.map(() => "?").join(", ")})`;
    await db.prepare(sql).bind(...wierszAnkiety(rekord, stol)).run();
    return true;
  } catch (e) {
    console.error("Nie udało się zapisać ankiety", e?.message);
    return false;
  }
}
