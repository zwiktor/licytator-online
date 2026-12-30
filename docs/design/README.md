# Design v1 – pakiet do kodowania

Stan na 30.12.2026. Ten folder to wszystko, czego potrzeba, żeby przebudować klienta (`public/`) według designu. Nie ma tu kodu gry – tylko dane (tokeny, teksty) i opisy.

## Źródła prawdy

| Co | Gdzie |
|---|---|
| Wszystkie ekrany i stany (16:9, telefon w poziomie 844×390, telefon w pionie 390×844) | mockup, iteracja 7: https://claude.ai/artifact/Jp1WTss3z3ZupCqJHjv668 |
| Ruch, dźwięk, panele, skróty klawiszowe | prototyp animacji: https://claude.ai/artifact/17Bw5qGmtXKZR3xDTcALVg – **wzór ruchu i zachowania, nie wyglądu**: karty, ikony i układ bierz z mockupu |
| Wygląd elementów w każdym stanie | stany interfejsu: https://claude.ai/artifact/LogwwR2LnNSxY13MNFxEh4 |
| Zasady i uzasadnienia (paleta, typografia, komponenty) | projekt Claude: `claude/licytator-design-system.md` |
| Zasady gry | `docs/zasady-online.md` (przebicia +10/+20/+50, Bloker, wiedza, bufor 1 s, ankieta w wersji 2 – scalone 30.12.2026) – wygrywa nad designem |

Gdy mockup i ten folder się różnią, wygrywa ten folder (jest nowszy z definicji: zmiana designu = zmiana tutaj).

## Decyzje Wiktora (zamknięte)

- 29.12: kierunek V2 „Ciepły stół”, paleta kategorii A, gra bez wspólnego ekranu, „Zmniejsz ruch” tylko z ustawień systemu.
- 30.12: bramka 1 dla PR #14, #15, #16 (scalone); ankieta w wersji 2; kolorystyka zatwierdzona; **Bloker w czerwieni**: gotowy = pełna czerwień #C62828 z białą dłonią „stop” (iteracja 8) (`tokeny.json → kolor.bloker`, zob. `$uwaga`); zablokowany gracz = obwódka #FF6B6B i znak ⊘; **karty bez ilustracji** – tylko szablon (`karta.md`); bufor 1 s po zmianie ceny („Ktoś Cię uprzedził”).

## Pliki

| Plik | Zawartość |
|---|---|
| `tokeny.json` | kolory, typografia, odstępy, promienie, rozmiary celów, czasy animacji – jedyne źródło liczb dla CSS |
| `teksty.json` | wszystkie napisy interfejsu z kluczami (pl); zmienne w `{nawiasach}`; formy neutralne płciowo. Sprawdzone skryptem: każdy z 671 napisów mockupu (iteracja 7) ma klucz albo jest daną (nazwa karty, kategorii, pseudonim) |
| `ekrany.md` | lista ekranów i stanów: co widać, skąd dane (pola widoku serwera), czego jeszcze brakuje w serwerze |
| `komponenty.md` | komponenty z wariantami i stanami, wymiary w trzech układach |
| `karta.md` | szablon karty bez ilustracji, wariant pełny i kompaktowy, rewers, karta Blokera |
| `implementacja.md` | responsywność, rozsadzenie graczy, zdarzenia → ruch/dźwięk/komunikat, kontrakt błędów, zachowania (bufor, Bloker, runda 2, panele, połączenie, ankieta, ustawienia), dostępność, grafiki |
| `plan-wdrozenia.md` | kolejność PR-ów, kryteria akceptacji, testy |
| `zrodla/` | zatwierdzone kopie mockupu (`mockup.html`) i prototypu (`prototyp.html`) z iteracji 7, skrypty `testy-mockupu.py` i `sprawdz-teksty.py` (Python + Playwright, uruchamiane z katalogu repozytorium) |

## Jak pracować z tym folderem

1. Kod czyta liczby z `tokeny.json` (np. wygenerowany `public/tokeny.css` – to już kod, osobny PR).
2. Kod nie ma napisów na sztywno: bierze je z `teksty.json` po kluczu.
3. Każdy ekran z `ekrany.md` ma w PR zrzut przy 360 px (pion) i 844×390 (poziom); recenzent designu porównuje z mockupem.
4. Zmiana designu najpierw tutaj, potem w kodzie.
