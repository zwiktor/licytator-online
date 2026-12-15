# Licytator online

Wersja online aukcyjnej gry karcianej **Licytator** dla 4 graczy, do testów z szerszą pulą osób. Gracze wchodzą przez link, bez konta i instalacji, głównie z telefonu.

Specyfikacja: https://claude.ai/artifact/6P2ATyHmaPezt88BgDn3Sg

## Stan

- [x] Lobby: nowy stół z 4-literowym kodem, link do skopiowania, 4 miejsca, pseudonim, wybór scenariusza, start przez gospodarza
- [x] Powrót do miejsca po odświeżeniu (token w przeglądarce)
- [ ] Logika partii: rozdanie, rundy 1–3, licytacja z timerem 10 s, ślepe oferty 30 s, Bloker
- [ ] Efekty kategorii i podsumowanie wyniku
- [ ] Dane z testów i ankieta

## Architektura

- `src/domain/`: reguły gry jako czyste funkcje, pokryte scenariuszami w `test/`.
- `src/server/worker.js`: Cloudflare Worker. Każdy stół to jeden Durable Object (`Table`), który trzyma stan i połączenia WebSocket. Serwer jest źródłem prawdy i wysyła każdemu graczowi tylko jego widok.
- `public/`: klient (HTML, CSS, JS bez kroku budowania).

Zasady pracy (BDD, TDD, bramki zatwierdzania, agenci): `CLAUDE.md`. Słownik pojęć: `docs/slownik.md`.

## Testy

```bash
npm test
```

Scenariusze są po polsku i czyta się je jak zasady gry. Nie wymagają instalowania pakietów (Node 22+).
- `wrangler.jsonc`: konfiguracja wdrożenia.

## Uruchomienie lokalnie

Potrzebny Node.js 22 lub nowszy.

```bash
npm install
npm run dev
```

Gra działa wtedy pod http://localhost:8787. Kilku graczy można zasymulować w kilku kartach przeglądarki (w trybie incognito, żeby miały różne tokeny).

## Wdrożenie

Jednorazowo:

1. Załóż darmowe konto na https://dash.cloudflare.com (karta nie jest potrzebna).
2. Zaloguj narzędzie: `npx wrangler login`.
3. Wdróż: `npm run deploy`. Gra będzie pod adresem `https://licytator.<twoja-subdomena>.workers.dev`.

Automatycznie z GitHuba (bez ręcznego wdrażania):

1. W Cloudflare utwórz API token z szablonu „Edit Cloudflare Workers”.
2. W repozytorium na GitHubie dodaj sekrety `CLOUDFLARE_API_TOKEN` i `CLOUDFLARE_ACCOUNT_ID` (Settings → Secrets and variables → Actions).
3. Każdy PR uruchamia testy, a scalenie do `main` wdraża grę po zielonych testach (`.github/workflows/deploy.yml`).

## Limity darmowego planu

Durable Objects w planie Workers Free: 100 000 żądań dziennie, wiadomości WebSocket liczone w proporcji 20:1, 5 GB danych. Jedna partia to kilkaset wiadomości, więc na testy wystarczy z dużym zapasem.
