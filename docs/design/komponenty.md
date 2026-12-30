# Komponenty

Wymiary w px dla układów 16:9 (baza 960×540, skalowana) / poziom 844×390 / pion 390×844. Kolory to klucze z `tokeny.json`.

## Przyciski

| Wariant | Wygląd | Użycie |
|---|---|---|
| Główny | `akcent.akcja`, tekst `tekst.naPanelu`, obrys 3 px | +10, +20, „Złóż ofertę”, „Następna partia”, „Gotowe” |
| +50 | `przycisk.plus50` (ciemne tło, złoty napis i obrys) | tylko +50 – inny niż +10/+20 i niż stan wybrany |
| Drugorzędny | `przycisk.drugorzedny` | Wiedza, Jak grać, Anuluj, Wróć, Pomiń |
| Wciśnięty / otwarty | `akcent.wcisniety`, tekst biały | otwarty panel, „Gotowe ✓”, wybrana odpowiedź |
| Nieaktywny | `przycisk.nieaktywny`, powód w napisie („brak gotówki”, „Bez blokad”, „Bloker użyty”) | |
| Bloker | **pełna czerwień** `bloker.tlo` z białą kłódką i białym napisem (kontrast 5,6:1) | Bloker gotowy; nieaktywny zawsze z powodem: „Bloker użyty”, „Bez blokad” (dogrywka), „Zablokowano” (blokada na Tobie) |

Minimum 44×44, odstęp ≥ 8 px. Przebicia: 16:9 180×44 kolumna (+50 u góry), poziom 122×44 kolumna (+50 u góry), pion 112×56 rząd (+50 z lewej). Zawsze +10 najbliżej kciuka.

Skróty (komputer): 1 = +10, 2 = +20, 5 = +50, B = Bloker (wybór celu), W = Wiedza, Esc = zamknij panel / anuluj wybór. Runda 2: ↑ / ↓ = ±10, Shift+↑ / Shift+↓ = ±50, Enter = „Złóż ofertę” (potem Enter = „Tak, złóż”, Esc = „Wróć”). Podpowiedź w `title`.

## Gracz

- **Postać:** stały kolor ubrania (Bartek niebieski, Celina czerwony, Dawid zielony, Ania fioletowy); szara przy blokadzie, offline, poza dogrywką, czekaniu w lobby.
- **Plakietka:** imię · saldo; warianty: zwykła, zablokowana (`stan.blokada` 3 px + znak ⊘ – kłódka oznacza wyłącznie Blokera), cel Blokera (złota przerywana), wygrana (złota), offline (`wyszarzone`).
- **Znacznik** pod plakietką (ciemna kapsuła 22 px): „blokada: [imię]”, „poza dogrywką”, „offline”.
- **Kafelki** (26 px): najpierw **kafelek Blokera** (pełna czerwień z białą kłódką = gotowy; przygaszony do 45% = gotowy, ale gracz jest w tej licytacji zablokowany; szary z przekreśloną kłódką = użyty; złota obwódka = właśnie odnowiony). Kafelek „W” stoi zaraz po kafelku Blokera. Zablokowany gracz nigdy nie ma pełnej czerwieni: tylko obwódka plakietki, szara postać i znacznik, potem **„W”** przy wspólniku (przerywana obwódka), potem karty (symbol kategorii, liczba od 2). Zawijanie do 2 rzędów.
- **Dymek oferty** 32 px: zwykły, najwyższa (złota obwódka), zanikający (1,5 s), status ciemny („złożona ✓”).

## Strefa akcji

**Bufor 1 s:** po każdej zmianie ceny (cudze przebicie) przebicia są przygaszone przez `ruch.msBuforCeny` i już pokazują nowe ceny; koniec bufora podaje widok serwera. Przygaszone są tylko przebicia – Bloker, Wiedza i panele działają. Dotknięcie przygaszonego przycisku nic nie wysyła. „Ktoś Cię uprzedził” pojawia się tylko, gdy dotknięcie i tak dotarło (wyścig z opóźnieniem sieci).

Linia ceny 16 px nad przyciskami: „450 zł · prowadzi Bartek”, „… · prowadzisz”, „Brak ofert · zacznij”, „Remis 450 zł · dogrywka”, „Brak połączenia · łączę…”. Nad nią (14 px, złoty) komunikat chwilowy: „Ktoś Cię uprzedził”, „Bartek: oferta zostaje w mocy”, „Słowianie: Bloker znów gotowy”, „Ten gracz jest już zablokowany.”. Jeden naraz – nowy zastępuje poprzedni; nigdy nie zasłania plakietek.

Timer: 16:9 pierścień r 40; telefon pasek 8 px + sekundy. < 3 s `stan.ostrzezenieCzasu`, 0 s `stan.czasZero`.

## Panele

Jeden układ dla Wiedzy, efektu kategorii, kart gracza i „Gra i ustawienia”: tytuł Fraunces 20–22 + „×” w prawym górnym rogu, nagłówek dwuliniowy, kreska, wiersze „nazwa … kwota”, stopka 14 px. 16:9: z lewej x 16–360 od y 118; poziom: x 57–347 od y 96; pion: arkusz y 344–642. Nigdy nie zasłania ceny, czasu, przebić ani Blokera.

Zakładki-ikony 44×44 z symbolem kategorii (wybrana: mocniejsza ramka, kreska pod spodem; ← → przełączają). Efekt otwarty z „Gra i ustawienia” ma strzałkę powrotu.

## Pola

Pole tekstowe 48 px, etykieta 14 px nad polem; błąd: obwódka 3 px `stan.blokada` + komunikat z „!” pod polem. Pole kwoty (runda 2) 20 px, obok −50 i −10. Pole wyboru: obszar 44×44, kwadrat 24 px.

## Nakładki

Tylko komunikat przed rundą, rzut kostką, ustawienia startowe: `nakladka` + kremowy panel. Brak połączenia nie jest nakładką.

## Ankieta

Pasek pod tabelą wyników z pierwszym pytaniem (16:9 i telefon w poziomie: odpowiedzi słowami; pion: skala 1–5 z legendą „1 = bardzo słabo · 5 = bardzo dobrze”, bo słowa się nie mieszczą). Pierwsza odpowiedź otwiera kolejne pytania; „Pomiń ankietę” zawsze dostępne. Na 16:9 i w poziomie dwa pytania skali na stronę, w pionie jedno pytanie na ekran (licznik „pytanie n z 9”). Licznik liczy pytania widoczne dla gracza (9; 10, gdy jest pytanie o doświadczenie). Strony: 1 ocena + ponownie, 2 tempo + zrozumienie, 3 wpływ (+ doświadczenie za pierwszym razem), 4 co było niejasne (wielokrotny wybór, „Nic” odznacza resztę, kolejność losowa), 5 trzy pola otwarte do 500 znaków z licznikiem, potem „Dzięki”. Gdy gospodarz zacznie następną partię, niewysłana ankieta się zamyka (tak działa dziś kod klienta; czy wysyłać zaznaczone odpowiedzi – pytanie do Wiktora). „Następna partia” pyta o potwierdzenie, gdy ktoś jeszcze wypełnia ankietę.

Pytania w kodzie klienta (`public/ankieta.js`) mają formy męskie („Czy chciałbyś…”, „rozumiałeś”, „zagrałeś”, „Co byś zmienił/dodał”) – do zamiany na neutralne z `teksty.json → ankieta.pytania`. Zmiana treści pytań zmienia narzędzie badawcze: przy wdrożeniu podbić wersję ankiety (decyzja Wiktora).

## Dźwięk i wibracje (Web Audio, bez plików; przełączniki „Dźwięk” i „Wibracje”)

| Zdarzenie | Dźwięk | Wibracja |
|---|---|---|
| Cudze przebicie | 880 Hz trójkąt 80 ms, najwyżej co 300 ms | – |
| Twoje przebicie, gotowość, powrót połączenia | 660 → 990 Hz trójkąt, 2 × 80 ms | 15 ms |
| Ostatnie 3 s (tylko gdy nie prowadzisz) | 1200 Hz prostokąt 50 ms co 1 s | 30 ms |
| Wygrana licytacja, wynik losowania | 523 → 659 → 784 Hz sinus | – |
| Ktoś Cię uprzedził | 180 Hz piła 180 ms | 20 · 40 · 20 ms |
| Blokada | 220 Hz prostokąt 150 ms | – |
| Krok losowania | 700 Hz trójkąt 40 ms | – |
| Kostka | 300–500 Hz prostokąt 40 ms × 9 | 5 ms × 9, 20 ms na końcu |
| Gotówka w górę / w dół | 1320 → 1760 Hz / 330 Hz | – |

Głośność 0,04–0,1, zanik wykładniczy. Prototyp (`SFX` w kodzie) jest wzorem.

## Ruch i dźwięk

Czasy w `tokeny.json → ruch`. Ruch nie blokuje przebijania. Ograniczenie ruchu tylko z ustawienia systemu. Dźwięk cudzego przebicia najwyżej co 300 ms; tykanie ostatnich 3 s tylko, gdy nie prowadzisz.
