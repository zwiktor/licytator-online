# Zasady w wersji online

Stan na 16 grudnia 2026. Zasady wersji pudełkowej (instrukcja) uzupełnione o decyzje Wiktora dla wersji online. Każda zasada ma scenariusz w `test/domain/` – nazwa pliku w nawiasie.

## Stół i mecz

- Stół ma 4 miejsca i 4-literowy kod. Miejsce 1 to gospodarz: wybiera scenariusz (1–3 albo losowy), dosadza i usuwa boty, startuje partię (`lobby.test.js`, `boty.test.js`).
- Tożsamość gracza to token w przeglądarce; po odświeżeniu gracz wraca na swoje miejsce. Gracz offline po prostu nie licytuje, gra nie czeka (`runda1.test.js`).
- Mecz trwa do 2 wygranych partii, najwyżej 5. Kolejną partię startuje gospodarz; scenariusz jest losowany spośród niezagranych (po zagraniu trzech – spośród wszystkich). Kilka osób z drugą wygraną w tej samej partii wygrywa mecz wspólnie. „Nowy mecz” wraca do lobby z tymi samymi graczami (`mecz.test.js`).

## Przebieg partii

1. **Rozdanie.** Talia 30 kart: 6 odłożonych, 8 na rundę 1, 4 pary na rundę 2, 4 pary na rundę 3 (kolejność z tasowania). Każdy dostaje 1000 zł, gotowego Blokera i 2 karty wiedzy jednego gracza ze scenariusza; przydział do miejsc jest losowy (`runda1.test.js`).
2. **Przygotowanie.** Minuta na karty wiedzy. Przycisk „Gotowy”; gdy gotowi są wszyscy, gra rusza od razu. Boty są gotowe od razu. W tym czasie nie można licytować ani blokować, można pokazać kartę wiedzy (`uwagi-z-testow.test.js`, `runda2.test.js`).
3. **Komunikat przed rundą (6 s).** Koniec poprzedniej rundy, dopłata 500 zł (przed rundami 2 i 3), opis następnej rundy. Po rundzie 3 od razu podsumowanie (`uwagi-z-testow.test.js`).
4. **Runda 1.** 8 kart po kolei, licytacja jawna (`runda1.test.js`).
5. **Runda 2.** 4 pary, oferty w ciemno, przy remisie dogrywka (`runda2.test.js`).
6. **Runda 3.** 4 pary, druga karta zakryta do końca licytacji, licytacja jawna jednej ceny za parę (`runda3.test.js`).
7. **Koniec partii.** Jeden wspólny rzut kostką, wynik końcowy, punkt meczu dla zwycięzcy (`punktacja.test.js`).

Po każdej licytacji przez 3 s widać wynik (kto wygrał, za ile, efekty), potem gra idzie dalej sama.

## Licytacja jawna (rundy 1 i 3, dogrywka)

- Jedyny przycisk to **„Przebij”**: cena + 50 zł; pierwsza oferta to 50 zł, w dogrywce kwota remisowa + 50.
- Gdy ktoś przebił szybciej, oferta jest odrzucana komunikatem „Ktoś Cię uprzedził” (`uwagi-z-testow.test.js`).
- Kwoty są wielokrotnościami 50, oferta nie może przekroczyć gotówki, nie przebija się własnej oferty.
- Każda przyjęta oferta odnawia timer do 10 s. Gdy timer dojdzie do zera, kartę bierze prowadzący i płaci bankowi. Karta bez ofert wychodzi z gry.
- Serwer rozlicza oferty w kolejności przyjęcia; spóźniony alarm rozlicza tylko zaległą licytację, kolejny etap dostaje pełny czas.

### Przebicia +10 / +20 / +50 zł (zatwierdzone 19.12.2026, czeka na wdrożenie)

Decyzja Wiktora z prac nad interfejsem: zamiast jednego przycisku „Przebij” (+50 zł) gracz ma trzy przyciski: **+10 zł, +20 zł i +50 zł**. Scenariusze: `test/domain/przebicia.test.js` (na razie `doZrobienia`). Do czasu wdrożenia obowiązuje zasada wyżej.

Zostaje bez zmian: nie przebija się własnej oferty, oferta nie może przekroczyć gotówki, każda przyjęta oferta odnawia timer do 10 s, przy równoczesnych ofertach druga jest odrzucona.

Wątpliwości do rozstrzygnięcia przed kodem (bramka 1):
1. Krok kwot: wielokrotności 10 zamiast 50? (`KROK_KWOTY`, `MIN_PODBICIE` w `src/domain/dane/zasady.js`).
2. Pierwsza oferta na kartę: czy to kwota z klikniętego przycisku (10, 20 albo 50 zł), czy zostaje cena wywoławcza 50 zł?
3. Dogrywka: od kwoty remisowej + wybrane przebicie (10, 20 lub 50)?
4. Runda 2 (oferty w ciemno): oferty co 10 zł i minimum 10 zł? Wtedy próg „mogą złożyć ofertę” spada z 50 do 10 zł.
5. Boty: zostają przy ofertach 100–300 zł co 50?
6. Stół testowy: pusta licytacja nadal kosztuje 50 zł?
7. Wersja pudełkowa (monety 50 i 100): zmiana tylko online czy też przy stole?
8. Ankieta zapisuje wersję zasad – czy podbić numer wersji po wdrożeniu?

## Oferty w ciemno (runda 2)

- Każdy składa jedną ostateczną ofertę (od 50 zł do swojej gotówki, co 50). Przed ujawnieniem widać tylko, kto już złożył.
- Ujawnienie po 30 s albo wcześniej, gdy oferty złożyli wszyscy, którzy mogą (niezablokowani, z co najmniej 50 zł – także offline) (`uwagi-z-testow.test.js`).
- Najwyższa oferta wygrywa obie karty i płaci raz. Para bez ofert wychodzi z gry.
- **Dogrywka** przy remisie najwyższych ofert: licytacja jawna tylko remisujących, od kwoty remisowej + 50, timer 10 s. Gdy nikt nie przebije, losowanie między remisującymi; zwycięzca płaci kwotę remisową.

## Bloker

- Raz na partię wyklucza wybranego gracza z bieżącej licytacji. Nie można blokować siebie ani gracza, którego zablokował już ktoś inny („Ten gracz jest już zablokowany przez innego gracza”). Zablokowany nie licytuje i nie blokuje.
- **Licytacja jawna:** blokada odnawia timer do 10 s i nie cofa licytacji – **cena zostaje**. Kolejna oferta musi przebić cenę. Gdy nikt nie przebije, kartę bierze najlepsza oferta niezablokowanego gracza za swoją kwotę; gdy takiej nie ma, karta wychodzi z gry (`bloker-cena.test.js`).
- **Runda 2:** blokada tylko w czasie zbierania ofert, bez zmiany timera; oferta zablokowanego nie liczy się i nie jest ujawniana. W dogrywce blokować nie można.
- Wygrana karta Słowian odnawia użytego Blokera (dwie karty Słowian naraz – jedno odnowienie). Nowa runda Blokera nie odnawia.

## Efekty kart

| Kategoria | Kiedy | Efekt |
|---|---|---|
| Egipt | koniec partii | premia 0 / 200 / 400 / 800 / 1600 zł za 1–5 kart |
| Inkowie | od razu | +50 / 100 / 200 / 400 / 800 zł za 1.–5. kartę w kolekcji |
| Słowianie | od razu | użyty Bloker znów gotowy |
| Polinezja | koniec partii | stawka 50 / 100 / 150 / 200 / 250 zł (wg liczby kart Polinezji) × wszystkie karty w kolekcji |
| Orient | od razu | każdy inny traci 50 / 100 / 150 / 200 / 250 zł (1.–5. karta), do banku, nie poniżej zera |
| Unikaty | koniec partii | 100 / 200 / 300 / 400 / 500 zł × jeden wspólny rzut kostką |

Po wygranej: najpierw płatność, potem efekty kart po kolei (w parze w kolejności kart). W rundzie 3 najpierw odkrywa się zakrytą kartę – także gdy para wychodzi z gry.

## Wynik

Gotówka + wartości zdobytych kart (tabela scenariusza) + premie. Przy równym wyniku wygrywa więcej gotówki; pełny remis – punkt meczu dla każdego z remisujących.

## Informacja ukryta

Gracz widzi tylko: swoje karty wiedzy i karty pokazane mu przez innych, odkryte karty, gotówkę i Blokery wszystkich. Do końca partii nie widać wartości pozostałych kart, kart odłożonych, nieodkrytych kart i zakrytej karty rundy 3, cudzych kwot w ciemno ani rzutu kostką. Tabela wartości 30 kart pojawia się po rundzie 3 (bez wskazania kart odłożonych).

## Boty testowe

Na każdą kartę i parę jedna losowa oferta 100–300 zł (co 50) po 1–4 s od odkrycia; w rundzie 2 przycięta do gotówki. Nie blokują, nie pokazują wiedzy, w dogrywce nie przebijają.

## Ankieta po partii

Decyzje Wiktora z 17–18.12.2026. Testy: `test/domain/ankieta.test.js` i `test/server/ankiety.test.js`.

- Ankieta pojawia się po każdej partii, pod arkuszem wyników. Widzą ją tylko ludzie, boty nie.
- Wszystkie pytania są nieobowiązkowe. „Pomiń” zapisuje samo pominięcie, żeby było widać, ile osób odpowiada.
- Pytania:
  - doświadczenie (tylko w pierwszej ankiecie na danym urządzeniu);
  - skale 1–5: ocena, ponownie, tempo, zrozumienie, wpływ;
  - „co było niejasne” (wielokrotny wybór, opcje w losowej kolejności, „nic” wyklucza resztę);
  - trzy pytania otwarte do 500 znaków: najlepsze, zmiana, dodatek.
- Jeden gracz wysyła jedną ankietę na partię. Gospodarz nie czeka na ankiety, żeby zacząć kolejną partię.
- Kontekst partii dopisuje się sam: scenariusz, numer partii, wygrana, wynik, miejsce w rankingu, liczba ludzi i botów, długość partii, wersja zasad.
- Anonimowość: zapisujemy losowy identyfikator urządzenia. Pseudonimu i tokenu gracza nie zapisujemy.
- Zapis trafia do bazy D1 `licytator`, tabela `ankiety` (`migrations/`). Błąd bazy nie zatrzymuje gry.
- Eksport: GitHub → Actions → „Eksport ankiet” → Run workflow. Wynik to plik `ankiety.csv` (średniki, UTF-8) w sekcji Artifacts.

## Stół testowy

Decyzje Wiktora z 18.12.2026. Testy: `test/domain/tryb-testowy.test.js`.

- **Włączanie:** gospodarz otwiera grę z `?test=1` w adresie i w lobby zaznacza „Stół testowy”. Tryb można zmienić tylko w lobby. Wszyscy widzą plakietkę „STÓŁ TESTOWY”.
- **Kto i gdzie:** skróty działają tylko na stole testowym i tylko dla gospodarza. Serwer odrzuca je w każdym innym przypadku.
- **„Dalej”:** kończy bieżący etap tak, jakby minął jego czas. Dotyczy przygotowania, przerwy, licytacji (rozstrzyganej złożonymi ofertami, a dogrywka bez podbicia losowaniem) i ekranu wyniku.
- **„Do rundy 2”, „Do rundy 3”, „Zakończ partię”:** pomijają licytacje.
  - Pustą licytację wygrywa losowy gracz, który ma co najmniej 50, i płaci 50. Gdy nikt nie ma 50, karta wychodzi z gry.
  - Efekty kart, dopłaty, rzut k6, punkt w meczu i ankieta działają normalnie.
  - Losowanie jest powtarzalne dla ziarna.
- **Ankiety:** odpowiedzi ze stołu testowego mają w bazie `testowy = 1`.
