-- Ankiety ze stołu testowego (adres ?test=1) – do odfiltrowania w analizie.
ALTER TABLE ankiety ADD COLUMN testowy INTEGER NOT NULL DEFAULT 0;
