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
| Bloker | **pełna czerwień** `bloker.tlo` z białą dłonią „stop” (`HAND`) i białym napisem (kontrast 5,6:1) | Bloker gotowy; nieaktywny zawsze z powodem: „Bloker użyty”, „Bez blokad” (dogrywka), „Zablokowano” (blokada na Tobie) |

Minimum 44×44, odstęp ≥ 8 px. Przebicia: 16:9 180×44 kolumna (+50 u góry), poziom 122×44 kolumna (+50 u góry), pion 112×56 rząd (+50 z lewej). Zawsze +10 najbliżej kciuka.

Skróty (komputer): 1 = +10, 2 = +20, 5 = +50, B = Bloker (wybór celu), W = Wiedza, Esc = zamknij panel / anuluj wybór. Runda 2: ↑ / ↓ = ±10, Shift+↑ / Shift+↓ = ±50, Enter = „Złóż ofertę” (potem Enter = „Tak, złóż”, Esc = „Wróć”). Podpowiedź w `title`.

## Gracz

- **Postać:** stały kolor ubrania wg miejsca (`tokeny.json → postac`, `implementacja.md` §2); szara przy blokadzie, offline, poza dogrywką, czekaniu w lobby.
- **Plakietka:** imię · saldo; warianty: zwykła, zablokowana (`stan.blokada` 3 px + znak ⊘ – dłoń „stop” oznacza wyłącznie Blokera), cel Blokera (złota przerywana), wygrana (złota), offline (`wyszarzone`).
- **Znacznik** pod plakietką (ciemna kapsuła 22 px): „blokada: [imię]”, „poza dogrywką”, „offline”.
- **Kafelki** (26 px): najpierw **kafelek Blokera** (pełna czerwień z białą dłonią „stop” = gotowy; przygaszony do 45% = gotowy, ale gracz jest w tej licytacji zablokowany; szary z przekreśloną kłódką = użyty; złota obwódka = właśnie odnowiony). Zablokowany gracz nigdy nie ma pełnej czerwieni: tylko obwódka plakietki, szara postać i znacznik. Potem karty (symbol kategorii, liczba od 2). Zawijanie do 2 rzędów.
- **Dymek oferty** 32 px: zwykły, najwyższa (złota obwódka), zanikający (1,5 s), status ciemny („złożona ✓”).

## Strefa akcji

**Bufor 1 s:** po każdej zmianie ceny (cudze przebicie) przebicia są przygaszone przez `ruch.msBuforCeny` i już pokazują nowe ceny; pozostały czas podaje widok (`licytacja.buforMs`, `implementacja.md` §5). Przygaszone są tylko przebicia – Bloker, Wiedza i panele działają. Dotknięcie przygaszonego przycisku nic nie wysyła. „Ktoś Cię uprzedził” pojawia się tylko, gdy dotknięcie i tak dotarło (wyścig z opóźnieniem sieci).

W licytacji nie ma osobnej linii ceny: najwyższą ofertę i prowadzącego pokazują dymek i ceny na przyciskach (decyzja Wiktora 30.12.2026); czytnik ekranu dostaje „450 zł · prowadzi Bartek”. „Brak ofert · zacznij” i „Blokada na Tobie” stoją w miejscu komunikatu, a po licytacji „Sprzedane · 450 zł” zajmuje na telefonie miejsce paska czasu. Komunikat chwilowy (14 px, złoty): „Ktoś Cię uprzedził”, „Bartek: oferta zostaje w mocy”, „Słowianie: Bloker znów gotowy”, „Ten gracz jest już zablokowany.”. Jeden naraz – nowy zastępuje poprzedni; nigdy nie zasłania plakietek.

Timer: 16:9 pierścień r 40; telefon pasek 8 px + sekundy. < 3 s `stan.ostrzezenieCzasu`, 0 s `stan.czasZero`.

## Panele

Jeden układ dla Wiedzy, efektu kategorii, kart gracza i „Gra i ustawienia”: tytuł Fraunces 20–22 + „×” w prawym górnym rogu, nagłówek dwuliniowy, kreska, wiersze „nazwa … kwota”, stopka 14 px. 16:9: z lewej x 16–360 od y 118; poziom: x 57–347 od y 96; pion: arkusz y 344–642. Nigdy nie zasłania ceny, czasu, przebić ani Blokera.

Zakładki-ikony 44×44 z symbolem kategorii (wybrana: mocniejsza ramka, kreska pod spodem; ← → przełączają). Efekt otwarty z „Gra i ustawienia” ma strzałkę powrotu.

## Pola

Pole tekstowe 48 px, etykieta 14 px nad polem; błąd: obwódka 3 px `stan.blokada` + komunikat z „!” pod polem. Pole kwoty (runda 2) 20 px, obok −50 i −10. Pole wyboru: obszar 44×44, kwadrat 24 px.

## Nakładki

Tylko komunikat przed rundą, rzut kostką, ustawienia startowe: `nakladka` + kremowy panel. Brak połączenia nie jest nakładką.

## Ankieta

Pasek pod tabelą wyników z pierwszym pytaniem (16:9 i telefon w poziomie: odpowiedzi słowami; pion: skala 1–5 z legendą „1 = bardzo słabo · 5 = bardzo dobrze”, bo słowa się nie mieszczą). Pierwsza odpowiedź otwiera kolejne pytania; „Pomiń ankietę” zawsze dostępne. Na 16:9 i w poziomie dwa pytania skali na stronę, w pionie jedno pytanie na ekran (licznik „pytanie n z 9”). Licznik liczy pytania widoczne dla gracza (9; 10, gdy jest pytanie o doświadczenie). Strony: 1 ocena + ponownie, 2 tempo + zrozumienie, 3 wpływ (+ doświadczenie za pierwszym razem), 4 co było niejasne (wielokrotny wybór, „Nic” odznacza resztę, kolejność losowa), 5 trzy pola otwarte do 500 znaków z licznikiem, potem „Dzięki”. Gdy gospodarz zacznie następną partię, niewysłana ankieta się zamyka (nic nie jest zapisywane – zasada w `docs/zasady-online.md`). „Następna partia” pyta o potwierdzenie, gdy ktoś jeszcze wypełnia ankietę.

Do kroku 9 pytania w kodzie klienta (`public/ankieta.js`) miały formy męskie („Czy chciałbyś…”, „rozumiałeś”, „zagrałeś”, „Co byś zmienił/dodał”) – do zamiany na neutralne z `teksty.json → ankieta.pytania`. Decyzja 30.12.2026: to nowa ankieta – wersja 2, zapisywana z numerem wersji.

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

## Zmiany po badaniu UX 8,4/10 (iteracja 8)

- **Znak Blokera:** dłoń „stop” (`HAND` w mockupie) na przycisku, kafelku i karcie postaci. Kłódka znikła; ⊘ zostaje tylko dla zablokowanego gracza.
- **+50:** ten sam kolor co +20 i +10, napis 21 px / 900 (ciemny wyglądał na wciśnięty).
- **Kafelki graczy jako cel dotyku:** rysunek 26 px, ale cała grupa „plakietka + kafelki” jednego gracza to jeden cel ≥ 44 px (otwiera „Karty gracza”).
- **O sobie w drugiej osobie:** „Wygrywasz parę”, „płacisz raz”, „Koniec partii · wygrywasz” (`wynik.wygrywasz*`, `koniec.tytulTy`); imię tylko u innych.
- **„myśli…”:** przygaszony dymek nad graczem, nie tekst przy timerze.
- **Brak połączenia:** stół przygaszony i zamrożony (szary pierścień timera, wyłączone akcje), okno na środku z `polaczenie.tytul`, `opis`, `stan`.
- **Dogrywka bez Ciebie:** zamiast wyłączonych przebić panel widza (`licytacja.widz*`), bez przycisków; „poza dogrywką” nie zasłania Twoich kafelków.
- **Wynik:** w każdym układzie ta sama lista efektów (np. `bloker.odnowionyTwoj`), bez aktywnych akcji w czasie wyniku.
- **Pion:** „Wiedza” u góry obok koła; dolny rząd to Bloker + główna akcja na szerokość 220 px („Złóż ofertę”).
- **Szczegóły bonusów:** jeden krótki format we wszystkich układach, zawsze z „Wróć do tabeli”.
- **Ankieta pod wynikiem:** słowa (nie 1–5) we wszystkich układach; w pionie siatka 2 × 3.
- **Tekst „Duży”:** ekrany wzorcowe w trzech układach (Wiedza, Efekt, Ankieta). Panel rośnie w pionie, szerokość bez zmian; brak miejsca → pasek przewijania i `wiedza.wiecej`; na telefonie w poziomie panel zajmuje całą wysokość z lewej.

## Iteracja 8.1–8.2

- **Wyłączony Bloker – jeden słownik:** „Pod blokadą” (jesteś zablokowany w tej licytacji), „Nie w dogrywce”, „Bloker użyty”.
- **Pseudonim do 20 znaków:** plakietka skraca imię z „…” i zawsze zostawia całe saldo; etykieta blokady skraca imię; „Ania (ty)” przy braku miejsca → „Ty”. Pełna nazwa w „Karty gracza” i w `aria-label`. Szerokość liczy się z rozmiaru tekstu (0,5 × rozmiar na znak, 16 px marginesu).
- **Tryb „Duży” na stole:** napisy do 16 px rosną o 2 px (plakietki, etykiety, kafelki); przyciski (w tym przebicia) bez zmian; etykiety blokady szersze o 20% tam, gdzie jest miejsce (16:9, telefon w poziomie). Panele: w pionie arkusz od góry ekranu nad graczami, na telefonie w poziomie panel szeroki na stół – cała wiedza bez przewijania; jeśli coś się nie mieści, „jeszcze N ↓”.
- **Remis i prowadzenie:** własny dymek zawsze widoczny (pion: nad Twoją postacią, jak u innych).
- **Wynik:** jeden zapis „Sprzedane · {kwota} zł” i plakietka „−{kwota} zł” pod saldem zwycięzcy we wszystkich układach.
- **Ankieta pod wynikiem:** 16:9 i telefon w poziomie – pierwsze pytanie od razu w pasku; pion – przycisk „Wypełnij ankietę” (świadoma różnica: brak miejsca na pionową skalę pod tabelą).
- **Telefon w poziomie:** przebicia 132 × 44, napis 16 px (+50: 900), margines ≥ 8 px przy kwotach 4-cyfrowych.

## Uwagi po teście rundy 1 na telefonach (Wiktor, 30.12.2026)

Te decyzje są nowsze niż mockup:

- **Telefon w poziomie:** Bloker w lewym dolnym rogu, tak samo jak w 16:9. Panele otwierają się nad nim.
- **Pion:** Twoja postać ma tę samą wielkość co inne, kafelki stoją przy niej pod plakietką, a dymek wychodzi znad głowy.
- **Bez linii ceny w licytacji** (we wszystkich układach): dymek i przyciski mówią to samo.
- **Wybór celu Blokera (krok 4):** dotykasz gracza na stole (postać, plakietka, kafelki). „Anuluj” stoi w miejscu Blokera, a „Wybierz gracza do blokady” w miejscu komunikatu. Otwarcie Wiedzy zamyka wybór. Wybór kończy dopiero odpowiedź serwera: gdy ktoś był szybszy, można wskazać innego gracza.
- **Bez kafelka wspólnika:** kto zna Twoją wspólną kartę, widać tylko w panelu Wiedza.

## Decyzje z kroku 5 (30.12.2026)

- **Telefon w poziomie:** nagłówek w jednym wierszu (koło, Wiedza, tytuł 16 px), bo panel stoi teraz między nim a Blokerem. Panel „Gra i ustawienia” ma tam tylko scenariusz, postęp, kategorie i przełączniki.
- **Karty gracza** otwiera dotknięcie całego gracza (postać, plakietka, kafelki), także siebie („Twoje karty”).
- **Cena przy otwartym panelu:** w 16:9 i w poziomie panel może zasłonić dymek prowadzącego, więc na ten czas w miejscu komunikatu stoi „450 zł · prowadzi Bartek”.
- **„i”** stoi po prawej stronie karty we wszystkich układach.
- **Dźwięki licytacji** powstały razem z przełącznikami (w planie był to krok 10), żeby przełączniki działały od razu.

## Decyzje z kroku 6 (30.12.2026)

- **Dogrywka i odsłonięcie:** kwoty przegranych zostają w dymkach do pierwszego przebicia w dogrywce, potem dymek ma tylko prowadzący. Pamięta je klient; po odświeżeniu strony panel widza mówi tylko „Twoja oferta nie weszła do dogrywki”.
- **Para kart:** „i” otwiera efekty obu kart w zakładkach (zmiana po uwagach z 30.12.2026). W poziomie tytuł rundy stoi pod przyciskami, a wynik nie pokazuje małych kart (lecą od razu do zwycięzcy).
- **Niski telefon w pionie (< 436 px stołu):** poza dogrywką mówi sama szara postać, bez znacznika.
- **Enter** w polu kwoty tylko pyta „Oferta jest ostateczna”; składa dopiero drugi Enter albo „Tak, złóż”. Przytrzymany Enter i podwójne dotknięcie nic nie składają („Tak, złóż” działa po 450 ms).
- **„Skróty”** na stole testowym: w poziomie w prawym górnym rogu.


## Decyzje z kroków 7–8 (30.12.2026)

- **Runda 3:** wynik zaczyna się od „Odkryta karta: {nazwa}”, a odkryta karta stoi obok pierwszej (16:9 i pion).
- **Ekrany bez stołu** (`pelny.css`): start, lobby i przygotowanie. Przewijają się tylko na najmniejszych telefonach i przy tekście „Duży”; pilnuje tego `npm run zrzuty`.
- **Wejście do stołu:** „Utwórz stół” i „Dołącz” sadzają od razu na pierwszym wolnym miejscu. Link `/?t=KOD` otwiera start z wpisanym kodem. Kto ma link do trwającej partii i nie siedzi przy stole, ogląda ją jak dotąd.
- **Błędy na starcie:** pseudonim i kod przy swoim polu; pełny stół, trwająca partia i brak połączenia w osobnej ramce.
- **„Opuść stół”** ma każdy, także gospodarz (zmiana po uwagach z 30.12.2026).
- **Lobby w pionie i w poziomie:** bez zdania „Jesteś gospodarzem…”, rola stoi pod imieniem.
- **Przygotowanie:** panel Wiedza jest otwarty od razu, efekt kategorii zajmuje jego miejsce, a po zamknięciu wraca Wiedza. „Gotowe ✓” dotknięte drugi raz cofa gotowość; podwójne dotknięcie (do 0,5 s) nie.
- **Ustawienia** z ekranu startu: pseudonim, dźwięk, wibracje, rozmiar tekstu, język (na razie tylko polski).
- **Tekst „Duży” w poziomie:** panel szerszy (380 px), ale kończy się nad Blokerem.
- **„jeszcze N ↓”** stoi w nagłówku panelu, gdy treść się nie mieści.
- **Dołączanie:** gdy kilka osób siada naraz, klient ponawia prośbę dopiero na świeżym widoku stołu. Kto wpisze kod stołu z trwającą partią, zostaje na starcie z wyjaśnieniem.
- **Telefon w poziomie, wygrana para z dwoma rzędami kafelków:** gracz z prawej i panel wyniku odsuwają się od Twojej postaci.

## Decyzje z kroku 9 (30.12.2026)

- **Kostka:** 1,2 s toczenia, potem wynik, razem 3 s. Tabeli nie ma w tym czasie na ekranie ani dla czytnika. Po odświeżeniu strony rzut pokazuje się jeszcze raz.
- **Kolejność w tabeli:** zwycięzcy na górze, potem malejąco według sumy.
- **Ostatnia partia meczu:** najpierw tabela tej partii i ankieta, a zamiast „Następna partia” wszyscy mają „Wynik meczu”. Z wyniku meczu można wrócić do tabeli.
- **„Wyjdź do startu”** po meczu nie zwalnia miejsca przy stole (zasady nie pozwalają wstać po starcie); gospodarz może zacząć nowy mecz, a gracz wraca, otwierając link.
- **Szczegóły bonusów:** Ty pierwszy; własne Orienty podane po kolei („Orient: inni −50 i −100”).
- **Ankieta:** w pionie pasek ma tylko „Wypełnij ankietę” i „Pomiń”. Dotknięcie zaznaczonej odpowiedzi ją cofa. Szkic wraca po odświeżeniu na tę samą stronę.
- **Telefon w poziomie:** „Wróć do wyniku” stoi u góry z prawej.
- **Stary klient usunięty** (`gra.js`, `style.css`). Jedyny napis poza `teksty.json` to nazwa gry w `<title>`.
- **Równa suma:** gdy o wygranej zdecydowała gotówka, pod tabelą stoi krótkie wyjaśnienie (`koniec.rownaSuma`).
- **Akcja bez sieci** na ekranach poza stołem od razu pokazuje „Brak połączenia”.

## Uwagi Wiktora po krokach 5–9 (30.12.2026)

- **„i” przy parze:** 16:9 i poziom z lewej strony kart w połowie ich wysokości, pion pod kartami z prawej. Przy zakrytej karcie tylko efekt odkrytej.
- **Zakładki w panelach:** sztywne 44 × 44 px, odstęp 12 px, znak wyboru wewnątrz kafelka (cień pod spodem wyglądał jak drugi kafelek).
- **Ankieta:** „Wróć do wyniku” na każdej stronie; odpowiedzi zostają w szkicu.
- **Bez zmian:** po meczu „Wyjdź do startu” nie zwalnia miejsca; oglądanie partii przez link zostaje; „450 zł · prowadzi Bartek” przy otwartym panelu zostaje.

## Decyzje z kroku 10 (30.12.2026)

- **Losowanie:** fanfarę na wynik słyszą wszyscy; po zwykłej licytacji tylko zwycięzca.
- **Kostka:** 9 stuknięć o różnej wysokości, ostatnie z mocniejszą wibracją.
- **Powrót połączenia** brzmi tak samo na każdym ekranie, a włączony przełącznik od razu daje próbkę.
- **Koniec partii i meczu:** wiersz zwycięzcy i punkt meczu wyskakują, partie meczu wchodzą po kolei. Raz na partię.
- **„Ogranicz ruch” w systemie:** nic nie trwa dłużej niż 150 ms, kostka i losowanie pokazują od razu wynik.
