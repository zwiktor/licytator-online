// Stałe zasad (instrukcja gry i specyfikacja online). Kwoty do strojenia po testach.

export const GOTOWKA_STARTOWA = 1000;
export const DOPLATA = 500; // przed rundą 2 i przed rundą 3
export const MIN_OFERTA = 10; // najniższa oferta (decyzja 19.12.2026)
export const MIN_PODBICIE = 10;
export const KROK_KWOTY = 10; // oferty są wielokrotnościami 10
export const PRZEBICIA = [10, 20, 50]; // przyciski przebicia w licytacji jawnej
export const DOMYSLNE_PRZEBICIE = 50; // gdy klient nie poda przebicia (starsze wersje ekranu)
export const KWOTA_PUSTEJ_LICYTACJI_TESTOWEJ = 50; // stół testowy: skróty pomijające licytację

export const CZAS_PRZYGOTOWANIA_MS = 60_000; // minuta po rozdaniu: karty wiedzy, plan
export const CZAS_PRZERWY_MS = 6_000; // komunikat przed każdą rundą: koniec poprzedniej, dopłata, opis
export const CZAS_LICYTACJI_MS = 10_000; // timer licytacji jawnej (także dogrywki)
export const CZAS_BUFORA_MS = 1_000; // po zmianie ceny przebicia są odrzucane (decyzja 30.12.2026)
export const CZAS_OFERT_W_CIEMNO_MS = 30_000; // runda 2: zawsze pełne 30 s
export const CZAS_WYNIKU_MS = 3_000; // ekran wyniku licytacji, potem gra idzie dalej sama

export const LICZBA_ODLOZONYCH = 6;
export const KART_W_RUNDZIE = 8;

// Efekty natychmiastowe: kwota zależy od liczby kart kategorii w kolekcji (1.–5.).
export const PREMIA_INKOW = [50, 100, 200, 400, 800];
export const STRATA_ORIENTU = [50, 100, 150, 200, 250];

// Premie końcowe (koniec partii), według liczby kart kategorii w kolekcji (1.–5.).
export const PREMIA_EGIPTU = [0, 200, 400, 800, 1600];
export const STAWKA_POLINEZJI = [50, 100, 150, 200, 250]; // × liczba WSZYSTKICH kart w kolekcji
export const MNOZNIK_UNIKATOW = [100, 200, 300, 400, 500]; // × wspólny rzut k6

// Kwoty efektów do paneli na ekranie: pozycja i = i + 1 kart kategorii.
export const EFEKTY_KATEGORII = {
  egipt: PREMIA_EGIPTU,
  inkowie: PREMIA_INKOW,
  slowianie: [], // odnowienie Blokera, bez kwot
  polinezja: STAWKA_POLINEZJI,
  orient: STRATA_ORIENTU,
  unikaty: MNOZNIK_UNIKATOW,
};

// Mecz: do 2 wygranych partii, najwyżej 5 partii.
export const WYGRANE_DO_MECZU = 2;
export const MAKS_PARTII = 5;
