-- Ankiety po partii (odpowiedzi + kontekst partii). Jeden wiersz = jedna ankieta jednego gracza.
CREATE TABLE IF NOT EXISTS ankiety (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  czas TEXT NOT NULL,              -- ISO 8601 (UTC)
  stol TEXT,
  urzadzenie TEXT,                 -- anonimowy identyfikator urządzenia
  wersja_zasad INTEGER,
  scenariusz TEXT,
  numer_partii INTEGER,
  wygral INTEGER,                  -- 0/1
  wynik INTEGER,
  miejsce_w_rankingu INTEGER,
  ludzie INTEGER,
  boty INTEGER,
  dlugosc_partii_s INTEGER,
  pominieta INTEGER NOT NULL,      -- 0/1
  doswiadczenie TEXT,
  ocena INTEGER,
  ponownie INTEGER,
  tempo INTEGER,
  zrozumienie INTEGER,
  wplyw INTEGER,
  niejasne TEXT,                   -- lista po przecinku
  najlepsze TEXT,
  zmiana TEXT,
  dodatek TEXT
);
