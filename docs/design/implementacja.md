# Reguły implementacji klienta

Uzupełnienie `komponenty.md` i `ekrany.md` o to, czego mockup (sztywne plansze SVG) nie mówi: responsywność, zachowania, zdarzenia, dostępność. Wszystko tu jest decyzją designu v1; zmiana = zmiana tego pliku.

## 1. Responsywność

**Model:** klient buduje układ w CSS (flex/grid), **nie skaluje całej planszy**. Mockup podaje kolejność, proporcje i odstępy; minima z `tokeny.json` (tekst 16/14 px, cel 44 px, odstęp 8 px) obowiązują zawsze. Jako jeden blok skaluje się tylko **stół** (obrus, karta/karty, postacie, dymki): `transform: scale(s)` w dostępnej przestrzeni, `s = min(szer/W, wys/H)` dla bazy stołu danego układu, s ≤ 1,5. Plakietki, kafelki i strefa akcji mają stałe rozmiary px z tokenów. **Powiększenie z ekranem (decyzja Wiktora 30.12.2026):** w oknie większym niż wzorcowe (960×540, 844×390, 390×844) napisy, plakietki i przyciski też rosną, do 1,5 raza (`uklad.js → powiekszenie`); w mniejszym nie maleją.

**Wybór układu** (sprawdzany przy `resize` i `orientationchange`, okno viewport, nie ekran):

| Warunek | Układ |
|---|---|
| szerokość < wysokość | **pion** |
| szerokość ≥ wysokość i wysokość < 500 px | **poziom** (telefon) |
| pozostałe | **16:9** (komputer, tablet; przy 4:3 dodatkowa wysokość idzie na stół, strefy zostają w rogach) |

**Pion:** trzy strefy w kolumnie: pasek górny (koło, tytuł) – stół (`flex: 1`) – strefa akcji (stała: komunikat, pasek czasu, rząd przebić, rząd Blokera; w mockupie 156 px plus dolny bezpieczny obszar). Wysokość to `100dvh`, nie 844. Gdy na stół zostaje < 436 px (przeglądarka z paskiem adresu, np. 360×640): kafelki przeciwników chowają się (widać je po dotknięciu gracza), dymek zostaje. Poniżej 560 px wysokości w pionie: komunikat „Obróć telefon” nie jest pokazywany – zamiast tego strefa akcji zostaje, stół s ≥ 0,6.
**Poziom:** czas i przebicia w kolumnie z prawej (szer. 132 px + margines), Bloker w lewym dolnym rogu jak w 16:9 (decyzja Wiktora 30.12.2026), reszta to stół. Wysokość < 360 px: tytuł i koło w jednym wierszu 44 px.
**16:9:** strefy w rogach jak w mockupie (tytuł/koło/Wiedza lewy górny, timer prawy górny, akcje prawy dolny, Bloker lewy dolny), stół wyśrodkowany.

**Bezpieczne obszary:** kontener ma `padding: env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)` (plus 8 px). Współrzędne bezpieczne w tokenach dotyczą urządzenia wzorcowego i służą tylko testom mockupu.

**Przeglądarka:** v1 działa tylko w przeglądarce, z paskiem adresu (decyzja 30.12.2026). Wersji do zainstalowania (PWA) nie robimy; aplikacje na Androida i iOS są planowane później – stąd `env(safe-area-inset-*)` i `100dvh` już teraz.

**Zrzuty akceptacyjne** (każdy PR z ekranem): 360×640, 390×844, 412×915, 844×390, 1024×768, 1366×768, 1920×1080.

## 2. Rozsadzenie graczy

W kodzie miejsca liczy się od 0 (gospodarz = indeks 0); w tekstach i zasadach od 1 („Miejsce 1 to gospodarz”). To samo miejsce.

- „Ty” zawsze na dole (16:9: x 600; pion: z lewej, postać tej samej wielkości co inne, obok plakietka, pod nią kafelki, nad głową dymek; poziom: dolny prawy). Pozostali **w kolejności miejsc zgodnie z ruchem wskazówek zegara** od Ciebie: następne miejsce po lewej, potem góra, potem prawa (16:9: Dawid-pozycja → Bartek-pozycja → Celina-pozycja; pion: kolumny od lewej).
- Kolor ubrania wg **miejsca** (indeks 0–3 → `tokeny.json → postac.ubranie[i]`), nie imienia (mockup przypisuje kolory imionom – w kodzie liczy się miejsce). Skóra i włosy też wg miejsca (dane w tokenach), bez znaczenia w grze.
- Pseudonim do 20 znaków: plakietka nie zmienia czcionki; tekst skracany z „…” do szerokości plakietki, pełne imię w panelu „Karty gracza” i w `aria-label`.

## 3. Zdarzenia → ruch, dźwięk, komunikat

Klient reaguje na `zdarzenia[]` z odpowiedzi serwera, **tylko na żywo**. Po ponownym połączeniu (pełny stan) nic się nie odtwarza – rysuje się stan końcowy.

| `typ` | Ruch (`tokeny.ruch`) | Dźwięk | Komunikat |
|---|---|---|---|
| `oferta` (cudza) | dymek wyskakuje, poprzedni zanika, cena błyska, timer złota poświata; bufor 1 s | cudze przebicie | – |
| `oferta` (Twoja) | to samo | własne | – |
| `oferta-w-ciemno` | dymek „złożona ✓” | własne (Twoja) / – | – |
| `blokada` | znak ⊘ wskakuje, plakietka drga, postać szarzeje, znacznik zjeżdża | blokada | „{imie}: oferta zostaje w mocy” gdy zablokowany prowadził |
| `ujawnienie` | dymki odwracają się na kwoty | – | – |
| `dogrywka` | remisujący pulsują | – | – |
| `losowanie` | obwódka krąży i staje | krok losowania, wygrana | – |
| `wygrana` | karta leci do zwycięzcy, kafelek wyskakuje, saldo odlicza | wygrana (Twoja) / – | – |
| `odkryta` | nowa karta / para wchodzi z obrotem; w rundzie 3 druga karta jako rewers | – | – |
| `odkryta-zakryta` | rewers obraca się na awers | – | `wynik.odkryta` |
| `wyszla` | karta zanika i odjeżdża ze stołu | – | `wynik.nikt` |
| `remis` (koniec partii) | remisujący wiersze złote | – | `koniec.remis` |
| `koniec-rundy` | – | – | `komunikat.koniecRundy` (nakładka przed kolejną rundą) |
| `gotowy` | ✓ przy plakietce w przygotowaniu / lobby | – | – |
| `punkty-meczu` | punkt meczu wskakuje w wierszu | – | – |
| `premia-inkow` | „+X zł” unosi się, saldo dolicza | gotówka w górę | – |
| `strata-orientu` | „−X zł” nad pozostałymi | gotówka w dół | – |
| `odswiezenie-blokera` | kafelek Blokera złota fala | – | „Słowianie: Bloker znów gotowy” (Twój) |
| `rozdanie` (start partii) | bez animacji: rysuje się przygotowanie | – | – |
| `przerwa`, `doplata` | nakładka komunikatu, „+500 zł” nad plakietkami | gotówka w górę | – |
| `koniec-partii` | kostka (3 s, licznik lokalny, raz na partię), potem tabela | kostka | – |
| `koniec-meczu` | wiersze tabeli po kolei | wygrana | – |
| błąd `uprzedzil` | przycisk wciska się | odrzucenie | „Ktoś Cię uprzedził” |

Kostka: serwer nie ma fazy kostki; klient pokazuje ją 3 s przy pierwszym widoku `koniec-partii` w tej sesji (flaga w pamięci). Przy ograniczeniu ruchu kostka i losowanie pokazują od razu wynik (bez migania, przenikanie 150 ms).

## 4. Kontrakt błędów

Serwer odpowiada `{typ:"blad", kod, komunikat}` (zawsze oba pola). Klient pokazuje tekst z `teksty.json` po `kod` (mapa poniżej); brak lub nieznany kod → `komunikat` z serwera. Scenariusze: `test/domain/widok-designu.test.js` i `test/server/stol.test.js`. Po `brakStolu` serwer zamyka połączenie (kod 4404), a klient go nie ponawia.

| `kod` | Klucz tekstu | Gdzie |
|---|---|---|
| `uprzedzil` | `licytacja.uprzedzil` | komunikat chwilowy + dźwięk i wibracja odrzucenia |
| `juzZablokowany` | `bloker.juzZablokowany` | komunikat chwilowy, wybór celu trwa |
| `zablokowany` | `bloker.naTobieInfo` | komunikat chwilowy |
| `prowadzisz` | `licytacja.prowadziszInfo` | komunikat chwilowy |
| `brakGotowki` | `licytacja.brakGotowkiInfo` | komunikat chwilowy |
| `blokerUzyty`, `dogrywkaBezBlokad` | `bloker.uzyty`, `bloker.dogrywka` | komunikat chwilowy |
| `brakStolu`, `stolPelny`, `trwaPartia` | `blad.kod`, `blad.stolPelny`, `blad.trwaPartia` | ekran startu |
| `pseudonimZajety`, `pseudonimPusty`, `pseudonimZaDlugi` | `blad.pseudonimZajety`, `blad.pseudonimPusty` (oba ostatnie) | pole pseudonimu |
| inne | tekst serwera | komunikat chwilowy |

## 5. Zachowania

**Komunikat chwilowy:** nad linią ceny, 14 px złoto, jeden naraz (nowy zastępuje), widoczny 2,5 s; `role="status"`, `aria-live="polite"`.
**Bufor 1 s:** działa po każdej zmianie ceny, czyli po każdej **cudzej ofercie** (blokada prowadzącego ceny nie zmienia – jego oferta zostaje w mocy; obecne `partia.js`, gdzie cena może wzrosnąć przez blokadę, zmienia się w kroku 0a). Nie startuje przy nowej karcie ani starcie dogrywki. Pole widoku `licytacja.buforMs` = pozostały czas w chwili wysłania widoku; klient odlicza je lokalnie od chwili odebrania. Autor ostatniej oferty dostaje 0. Domena i tak odrzuca spóźnione przebicie kodem `uprzedzil`. W buforze przyciski przebić i skróty 1/2/5 nic nie wysyłają; Bloker, Wiedza i panele działają.
**Wybór celu Blokera:** czas biegnie; gdy licytacja skończy się w trakcie, wybór się zamyka bez blokady. Klawiatura: B otwiera, ←/→ lub Tab przechodzi między celami, Enter blokuje, Esc anuluje.
**Runda 2 – oferta w ciemno:** pole startuje od 10 zł (pierwsza kwota) albo ostatniej wpisanej w tej parze; pole edytowalne z klawiatury (tylko cyfry, zaokrąglenie w dół do 10). +50/+20/+10 i −50/−10 przycinają do [10, saldo]; przycisk, który nic by nie zmienił, jest nieaktywny. Potwierdzenie „Oferta jest ostateczna” zamyka się bez złożenia, gdy czas minie albo gracz dostanie blokadę (komunikat `bloker.naTobieInfo`).
**Panele:**

| Sytuacja | Panel |
|---|---|
| nowa karta / para | zostaje otwarty; Wiedza podświetla nowy wiersz; „i” (efekt) przełącza się na kategorię nowej karty |
| wynik licytacji, komunikat przed rundą, koniec partii | zamyka się |
| wybór celu Blokera | zostaje (nie zasłania celów: 16:9 i poziom z lewej, pion – arkusz pod graczami) |
| treść dłuższa niż panel | panel przewija się w środku (`overflow-y: auto`), nagłówek i × stałe |

Panele są niemodalne (`role="dialog"`, `aria-modal="false"`); przy otwarciu fokus na tytuł, przy zamknięciu wraca na przycisk, który otworzył; Esc zamyka.
**Połączenie:** stan „Brak połączenia” pokazuje się 1,5 s po `close` (krótkie zerwania niewidoczne); ponowienie co 1 s, potem co 3 s. Po powrocie komunikat `polaczenie.wrocilo` (2,5 s). Gdy stół nie istnieje → ekran startu z `blad.kod`. Lokalnie zostają: otwarty panel, szkic oferty w ciemno (dopóki trwa ta para), szkic ankiety (`sessionStorage`).
**Ankieta:** odpowiedzi zbierane lokalnie (`sessionStorage`), wysyłane przy „Wyślij” lub „Pomiń ankietę”; odświeżenie strony zachowuje szkic do czasu następnej partii. Indeks odpowiedzi w `teksty.json → ankieta.odpowiedzi.*` = kod domeny w tej samej kolejności (`doswiadczenie`: `0`, `1-2`, `3-5`, `wiecej`; `niejasne`: 7 kodów domeny + ostatnia „Nic” = `nic`).
**Ustawienia** (`localStorage`): `licytator.dzwiek` (domyślnie `true`), `licytator.wibracje` (`true`), `licytator.rozmiar` (`normalny` | `duzy`; „Duży” = `font-size` ×1,25 w panelach, ankiecie, lobby i ustawieniach; na stole napisy do 16 px rosną o 2 px (plakietki, linia ceny, etykiety, kafelki), karty i przyciski (w tym przebicia) bez zmian; panele rosną w pionie, a gdy brak miejsca – przewijają się w środku z „jeszcze N ↓”; pseudonimy skracane z „…” (`komponenty.md`, iteracja 8.1–8.2); akceptacja: zrzuty każdego panelu i ankiety w trybie „Duży” w 360×640 i 844×390 bez uciętych słów i bez przewijania w poziomie), `licytator.pseudonim`.
**Kwoty:** liczby bez separatora tysięcy („1370 zł”), spacja zwykła niełamliwa przed „zł”, minus to U+2212 („−50 zł”).
**Start:** wstęp fabularny z obecnego klienta znika w v1 (jest w „Jak grać” → Cel).

## 6. Dostępność

- Fokus: `tokeny.json → fokus` na każdym elemencie interaktywnym; kolejność Tab: koło → Wiedza → gracze (plakietki) → przebicia (+10, +20, +50) → Bloker; panel otwarty – jego zawartość.
- Linia ceny (w licytacji niewidoczna, tylko dla czytnika) `aria-live="polite"` (czytana najwyżej co 2 s), timer bez `aria-live` (dostępny jako `aria-label` „{s} sekund”).
- Ikony i kafelki mają etykiety z `teksty.json → a11y`.
- `prefers-reduced-motion`: przenikanie ≤ 150 ms, liczby od razu, bez drgań i obrotów.

## 7. Grafiki

Wszystkie grafiki są wektorowe i przenosi się je **1:1 z mockupu** (`docs/design/zrodla/mockup.html`): `GLYPH` (symbole kategorii), `HAND` (dłoń „stop”, znak Blokera od iteracji 8 – kłódka `LOCK` wypadła), `PAIR` (wspólnik), `NOGO` (⊘), `GEAR` (koło zębate), `DIE` (kostka), `CLOSEX` (×), `BACKX` (←), `fig` (postać), `card`/`cardBack` (karta, `karta.md`), obrus (elipsa `kolor.panel`), cień karty i winieta (`tokeny.json → efekty`). Znaki i postać są w `public/ikony.svg` (`<symbol>` w siatce 24 px; `npm run tokeny` rysuje je funkcjami mockupu, więc geometria jest ta sama). Użycie: `<svg><use href="/ikony.svg#bloker"/></svg>`; kolor z `color`, a dla `postac` ze zmiennych `--ubranie`, `--skora`, `--wlosy` (np. `--ubranie: var(--postac-ubranie-0)`). Karta, rewers i obrus powstają w HTML i CSS w kroku 3 (`karta.md`), cień i winieta z tokenów.
