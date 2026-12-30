-- Wersja pytań ankiety: 1 = do 30.12.2026, 2 = pytania neutralne płciowo. Wyników z różnych wersji nie łączymy.
ALTER TABLE ankiety ADD COLUMN wersja_ankiety INTEGER NOT NULL DEFAULT 1;
