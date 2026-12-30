// Domena: stół = lobby + partia. Łączy obie części i ustala kolejność:
// najpierw upływ czasu, potem akcja gracza. Serwer tylko woła te funkcje.

import { nowyStol, akcjaLobby, widokLobby, miejsceGracza } from "./lobby.js";
import { rozdaj, akcjaPartii, uplyw, nastepnyTermin, widokPartii } from "./partia.js";
import { generator } from "./losowosc.js";
import { SCENARIUSZE } from "./dane/scenariusze.js";
import { sprawdzOdpowiedzi, oczyscUrzadzenie, wersjaAnkiety } from "./ankieta.js";
import { WYGRANE_DO_MECZU, MAKS_PARTII, KWOTA_PUSTEJ_LICYTACJI_TESTOWEJ, CZAS_BUFORA_MS, EFEKTY_KATEGORII } from "./dane/zasady.js";

// Bot (podstawowy, do testów): na każdą kartę (R1) i parę (R2) jedna losowa oferta
// 100–300 co 50, złożona 1–4 s po odkryciu. W R2 przycięta do gotówki. Nie blokuje,
// w dogrywce nie podbija (plan jest jeden na kartę lub parę).
const BOT_KWOTY = [100, 150, 200, 250, 300];
const BOT_OPOZNIENIE_MS = [1_000, 4_000];

const AKCJE_LOBBY = new Set(["usiadz", "wstan", "scenariusz", "start", "dodaj-bota", "usun-bota", "testowy"]);
// Skróty stołu testowego (włączanego w lobby z adresu ?test=1). Tylko gospodarz.
const SKROTY_TESTOWE = new Set(["test-dalej", "test-runda", "test-koniec"]);
const MAKS_KROKOW_TESTU = 500;

// Podbijamy przy każdej zmianie kształtu zapisanego stanu.
export const WERSJA_STANU = 9; // 3: runda 3 i koniec partii; 4: mecz; 5: gotowość i przerwy; 6: przebicia +10/+20/+50, kwoty co 10; 7: bufor 1 s, efekty w historii; 8: oferta zablokowanego w mocy, bez pokazywania wiedzy; 9: lista losowanych w wyniku dogrywki

export function nowyStanStolu() {
  return { wersja: WERSJA_STANU, lobby: nowyStol(), partia: null, mecz: null };
}

// Stan zapisany przez starszą wersję gry: trwająca partia przepada (nie da się jej
// bezpiecznie dokończyć), ale gracze zostają na swoich miejscach w lobby.
export function wczytajStanStolu(zapisany) {
  if (!zapisany) return nowyStanStolu();
  if (zapisany.wersja === WERSJA_STANU) return zapisany;
  const nowy = nowyStanStolu();
  const miejsca = zapisany.lobby?.miejsca;
  if (Array.isArray(miejsca) && miejsca.length === nowy.lobby.miejsca.length) {
    nowy.lobby = { ...nowy.lobby, scenariusz: zapisany.lobby.scenariusz ?? nowy.lobby.scenariusz, miejsca };
  }
  return nowy;
}

// Rozlicza timery partii i zaplanowane oferty botów do chwili „teraz”, po kolei.
export function uplywStolu(stan, teraz) {
  let s = zaplanujBoty(stan);
  const zdarzenia = [];
  for (;;) {
    if (!s.partia) break;
    const tGry = nastepnyTermin(s.partia);
    const tBota = terminBotow(s);
    const t = Math.min(tGry ?? Infinity, tBota ?? Infinity);
    if (t === Infinity || t > teraz) break;
    if (tBota !== null && tBota <= (tGry ?? Infinity)) {
      s = wykonajBota(s, zdarzenia, teraz);
    } else {
      const wynik = uplyw(s.partia, teraz);
      s = { ...s, partia: wynik.stan };
      zdarzenia.push(...wynik.zdarzenia);
    }
    s = zaplanujBoty(s);
  }
  s = rozliczMecz(s, zdarzenia);
  return { stan: s, zdarzenia };
}

export function terminStolu(stan) {
  if (!stan.partia) return null;
  const tGry = nastepnyTermin(stan.partia);
  const tBota = terminBotow(stan);
  if (tGry === null) return tBota;
  if (tBota === null) return tGry;
  return Math.min(tGry, tBota);
}

// ---------- Boty ----------

function miejscaBotow(stan) {
  return stan.lobby.miejsca.flatMap((m, i) => (m?.bot ? [i] : []));
}

// Na każdą nową licytację każdy bot dostaje jeden plan: kwotę i chwilę oferty.
function zaplanujBoty(stan) {
  const l = stan.partia?.licytacja;
  if (!l || !stan.ziarnoBotow) return stan;
  const klucz = `${stan.partia.runda}:${stan.partia.indeks}`;
  if (stan.boty?.klucz === klucz) return stan;
  const plany = miejscaBotow(stan).map((gracz) => {
    const [z0, z1, z2, z3] = stan.ziarnoBotow;
    const losuj = generator([z0 ^ (stan.partia.runda * 97 + stan.partia.indeks), z1 ^ (gracz + 1), z2, z3]);
    let kwota = BOT_KWOTY[Math.floor(losuj() * BOT_KWOTY.length)];
    const [od, doMs] = BOT_OPOZNIENIE_MS;
    const kiedy = l.start + od + Math.floor(losuj() * (doMs - od + 1));
    // Oferta w ciemno: przycięta do gotówki (co 50); bez 50 w kieszeni bot nie oferuje.
    let zrobiony = false;
    if (l.rodzaj === "ciemno") {
      kwota = Math.min(kwota, Math.floor(stan.partia.gracze[gracz].gotowka / 50) * 50);
      if (kwota < 50) zrobiony = true;
    }
    return { gracz, kwota, kiedy, zrobiony };
  });
  return { ...stan, boty: { klucz, plany } };
}

function terminBotow(stan) {
  if (!stan.partia?.licytacja || !stan.boty) return null;
  const czekajace = stan.boty.plany.filter((p) => !p.zrobiony).map((p) => p.kiedy);
  return czekajace.length ? Math.min(...czekajace) : null;
}

function wykonajBota(stan, zdarzenia, teraz) {
  const plany = stan.boty.plany.map((p) => ({ ...p }));
  const plan = plany.filter((p) => !p.zrobiony).sort((a, b) => a.kiedy - b.kiedy)[0];
  plan.zrobiony = true;
  // Zasady sprawdza domena partii: za mało gotówki, blokada albo za niska kwota = brak oferty.
  const wynik = akcjaPartii(stan.partia, plan.gracz, { typ: "oferta", kwota: plan.kwota }, plan.kiedy);
  if (!wynik.blad) zdarzenia.push(...wynik.zdarzenia);
  // Bufor taki sam jak po ofercie człowieka: 1 s od chwili, gdy gracze widzą nową cenę („teraz”),
  // a nie od zaplanowanej chwili oferty, która przy spóźnionym alarmie już minęła.
  const l = wynik.stan.licytacja;
  if (!wynik.blad && l.rodzaj !== "ciemno") l.koniecBufora = teraz + CZAS_BUFORA_MS;
  return { ...stan, partia: wynik.stan, boty: { ...stan.boty, plany } };
}

// srodowisko: { teraz, ziarno } – ziarno potrzebne tylko przy starcie partii.
// srodowisko.kod (opcjonalnie): kod stołu do komunikatów błędów.
// srodowisko.ziarnoBotow (opcjonalnie): osobne 128 bitów dla botów, niezależne od talii.
export function akcjaStolu(stan, token, akcja, { teraz, ziarno, ziarnoBotow: ziarnoDlaBotow, kod }) {
  const czas = uplywStolu(stan, teraz);
  let s = czas.stan;
  const zdarzenia = [...czas.zdarzenia];
  const blad = (kod, komunikat) => ({ stan: s, blad: komunikat, kod, zdarzenia });

  if (String(token).startsWith("bot:")) return blad("zlyToken", "Niepoprawny token");
  if (akcja?.typ === "witaj") return { stan: s, blad: null, zdarzenia };

  if (akcja?.typ === "kolejna-partia" || akcja?.typ === "nowy-mecz") {
    if (miejsceGracza(s.lobby, token) !== 0) return blad("tylkoGospodarz", "Decyduje gospodarz (miejsce 1)");
    if (!s.mecz || !s.partia?.koniecPartii) return blad("przedKoncemPartii", "Partia jeszcze trwa");
    if (akcja.typ === "nowy-mecz") {
      if (!s.mecz.koniec) return blad("meczTrwa", "Mecz jeszcze trwa");
      s = { ...s, lobby: { ...s.lobby, faza: "lobby" }, partia: null, mecz: null, boty: null };
      zdarzenia.push({ typ: "nowy-mecz" });
      return { stan: s, blad: null, zdarzenia };
    }
    if (s.mecz.koniec) return blad("poMeczu", "Mecz się skończył");
    // Kolejny scenariusz: losowo spośród niezagranych, a gdy zagrano wszystkie – spośród wszystkich.
    const wszystkie = Object.keys(SCENARIUSZE);
    const niezagrane = wszystkie.filter((nr) => !s.mecz.zagrane.includes(nr));
    const pula = niezagrane.length ? niezagrane : wszystkie;
    const scenariusz = pula[Math.floor(generator(ziarno)() * pula.length)];
    s = {
      ...s,
      partia: botyGotowe(s.lobby, rozdaj({ scenariusz, ziarno, teraz }), teraz),
      mecz: { ...s.mecz, zagrane: [...s.mecz.zagrane, scenariusz], rozliczona: false },
      boty: null,
      ziarnoBotow: ziarnoDlaBotow ?? ziarnoBotow(ziarno),
    };
    s = zaplanujBoty(s);
    zdarzenia.push({ typ: "rozdanie", scenariusz });
    return { stan: s, blad: null, zdarzenia };
  }

  if (SKROTY_TESTOWE.has(akcja?.typ)) {
    if (!s.lobby.testowy) return blad("nieTestowy", "To nie jest stół testowy");
    if (miejsceGracza(s.lobby, token) !== 0) return blad("tylkoGospodarz", "Decyduje gospodarz (miejsce 1)");
    if (!s.partia) return blad("przedPartia", "Partia jeszcze się nie zaczęła");
    if (s.partia.koniecPartii) return blad("poPartii", "Partia się skończyła");
    if (akcja.typ === "test-dalej") {
      const w = krokTestowy(s, teraz, null);
      return { stan: w.stan, blad: null, zdarzenia: [...zdarzenia, ...w.zdarzenia] };
    }
    let gotowe;
    if (akcja.typ === "test-runda") {
      const cel = akcja.runda;
      if (cel !== 2 && cel !== 3) return blad("zlaRunda", "Można przejść do rundy 2 albo 3");
      if (s.partia.runda >= cel) return blad("zlaRunda", "Ta runda już trwa albo minęła");
      gotowe = (st) => st.partia.runda >= cel || st.partia.koniecPartii;
    } else {
      gotowe = (st) => st.partia.koniecPartii;
    }
    const losuj = generator(ziarno);
    for (let i = 0; i < MAKS_KROKOW_TESTU && !gotowe(s); i++) {
      const w = krokTestowy(s, teraz, losuj);
      s = w.stan;
      zdarzenia.push(...w.zdarzenia);
    }
    return { stan: s, blad: null, zdarzenia };
  }

  if (AKCJE_LOBBY.has(akcja?.typ)) {
    const wynik = akcjaLobby(s.lobby, token, akcja, { kod });
    if (wynik.blad) return blad(wynik.kod, wynik.blad);
    s = { ...s, lobby: wynik.stan };
    zdarzenia.push(...wynik.zdarzenia);
    if (akcja.typ === "start") {
      s.partia = botyGotowe(s.lobby, rozdaj({ scenariusz: s.lobby.scenariusz, ziarno, teraz }), teraz);
      s.ziarnoBotow = ziarnoDlaBotow ?? ziarnoBotow(ziarno);
      s.mecz = {
        wygrane: s.lobby.miejsca.map(() => 0),
        partie: [], // { scenariusz, zwyciezcy, sumy }
        zagrane: [s.partia.scenariusz],
        rozliczona: false,
        koniec: false,
        zwyciezcy: null,
      };
      s = zaplanujBoty(s);
      zdarzenia.push({ typ: "rozdanie", scenariusz: s.partia.scenariusz });
    }
    return { stan: s, blad: null, zdarzenia };
  }

  if (!s.partia) return blad("przedPartia", "Partia jeszcze się nie zaczęła");
  const gracz = miejsceGracza(s.lobby, token);
  if (gracz === -1) return blad("nieSiedzisz", "Nie siedzisz przy stole");

  if (akcja?.typ === "ankieta" || akcja?.typ === "ankieta-pomin") {
    if (!s.partia.koniecPartii) return blad("przedKoncemPartii", "Ankieta będzie po partii");
    if (s.partia.ankiety?.[gracz]) return blad("ankietaWyslana", "Ankieta już wysłana");
    let odpowiedzi = null;
    if (akcja.typ === "ankieta") {
      const spr = sprawdzOdpowiedzi(akcja.odpowiedzi);
      if (spr.blad) return blad("zlaAnkieta", spr.blad);
      odpowiedzi = spr.odpowiedzi;
    }
    const status = akcja.typ === "ankieta" ? "wyslana" : "pominieta";
    s = { ...s, partia: { ...s.partia, ankiety: { ...s.partia.ankiety, [gracz]: status } } };
    zdarzenia.push({
      typ: "ankieta",
      prywatne: true, // tylko do bazy, nigdy do graczy
      rekord: { ...kontekstAnkiety(s, gracz, teraz), wersjaAnkiety: wersjaAnkiety(akcja.wersja), urzadzenie: oczyscUrzadzenie(akcja.urzadzenie), pominieta: !odpowiedzi, odpowiedzi },
    });
    return { stan: s, blad: null, zdarzenia };
  }
  const wynik = akcjaPartii(s.partia, gracz, akcja, teraz);
  if (wynik.blad) return blad(wynik.kod, wynik.blad);
  return { stan: { ...s, partia: wynik.stan }, blad: null, zdarzenia: [...zdarzenia, ...wynik.zdarzenia] };
}

export function widokStolu(stan, token, online, teraz) {
  const lobby = widokLobby(stan.lobby, token, online);
  const m = stan.mecz;
  return {
    ...lobby,
    efekty: EFEKTY_KATEGORII, // kwoty do okna efektu także w lobby
    partia: stan.partia
      ? {
        ...widokPartii(stan.partia, lobby.ty, teraz),
        ankieta: statusAnkiety(stan, lobby.ty),
        wypelniajaAnkiete: lobby.ty === 0 ? wypelniajaAnkiete(stan) : null, // tylko gospodarz
      }
      : null,
    mecz: m && {
      wygrane: m.wygrane,
      partie: m.partie.map((p) => ({ ...p, nazwa: SCENARIUSZE[p.scenariusz].nazwa })),
      numerPartii: m.zagrane.length,
      koniec: m.koniec,
      zwyciezcy: m.zwyciezcy,
      doWygranej: WYGRANE_DO_MECZU,
    },
  };
}

// Boty są gotowe od razu po rozdaniu.
function botyGotowe(lobby, partia, teraz) {
  return lobby.miejsca.reduce(
    (p, m, i) => (m?.bot ? akcjaPartii(p, i, { typ: "gotowy" }, teraz).stan : p),
    partia
  );
}

// ---------- Mecz ----------

// Po końcu partii: punkt dla każdego zwycięzcy (remis = punkt dla każdego z remisujących).
// Mecz kończy się, gdy ktoś ma 2 wygrane; kilka osób naraz = wspólne zwycięstwo.
function rozliczMecz(stan, zdarzenia) {
  const m = stan.mecz;
  if (!m || m.rozliczona || !stan.partia?.koniecPartii) return stan;
  const { zwyciezcy, gracze } = stan.partia.wynikKoncowy;
  const wygrane = m.wygrane.map((w, i) => w + (zwyciezcy.includes(i) ? 1 : 0));
  const partie = [...m.partie, { scenariusz: stan.partia.scenariusz, zwyciezcy, sumy: gracze.map((g) => g.suma) }];
  let koniec = false;
  let zwyciezcyMeczu = null;
  const zDwiema = wygrane.flatMap((w, i) => (w >= WYGRANE_DO_MECZU ? [i] : []));
  if (zDwiema.length) {
    koniec = true;
    zwyciezcyMeczu = zDwiema;
  } else if (partie.length >= MAKS_PARTII) {
    // Przy 4 graczach i 5 partiach ktoś zawsze ma 2 wygrane; zabezpieczenie na wszelki wypadek.
    const maks = Math.max(...wygrane);
    koniec = true;
    zwyciezcyMeczu = wygrane.flatMap((w, i) => (w === maks ? [i] : []));
  }
  zdarzenia.push({ typ: "punkty-meczu", wygrane });
  if (koniec) zdarzenia.push({ typ: "koniec-meczu", zwyciezcy: zwyciezcyMeczu });
  return { ...stan, mecz: { ...m, wygrane, partie, rozliczona: true, koniec, zwyciezcy: zwyciezcyMeczu } };
}

// Osobny strumień losowości dla botów, wyprowadzony z ziarna partii.
function ziarnoBotow(ziarno) {
  const losuj = generator(ziarno);
  return [0, 1, 2, 3].map(() => Math.floor(losuj() * 4294967296) >>> 0);
}

// Ankieta: "do-wypelnienia" | "wyslana" | "pominieta" dla człowieka przy stole po partii, inaczej null.
function statusAnkiety(stan, gracz) {
  const p = stan.partia;
  if (!p?.koniecPartii || gracz < 0 || stan.lobby.miejsca[gracz]?.bot) return null;
  return p.ankiety?.[gracz] ?? "do-wypelnienia";
}

// Miejsca innych ludzi z niewysłaną ankietą: gospodarz widzi je przed następną partią.
function wypelniajaAnkiete(stan) {
  if (!stan.partia?.koniecPartii) return null;
  return [1, 2, 3].filter((gracz) => statusAnkiety(stan, gracz) === "do-wypelnienia");
}

// Kontekst partii dopisywany do ankiety (gracz go nie wpisuje).
function kontekstAnkiety(stan, gracz, teraz) {
  const p = stan.partia;
  const w = p.wynikKoncowy;
  const sumy = w.gracze.map((g) => g.suma);
  const boty = stan.lobby.miejsca.filter((m) => m?.bot).length;
  const ludzie = stan.lobby.miejsca.filter((m) => m && !m.bot).length;
  return {
    czas: teraz,
    wersjaZasad: WERSJA_STANU,
    testowy: Boolean(stan.lobby.testowy),
    scenariusz: p.scenariusz,
    numerPartii: stan.mecz?.zagrane.length ?? 1,
    wygral: w.zwyciezcy.includes(gracz),
    wynik: sumy[gracz],
    miejsceWRankingu: 1 + sumy.filter((x) => x > sumy[gracz]).length,
    ludzie,
    boty,
    dlugoscPartiiMs: Number.isFinite(p.rozdana) && Number.isFinite(p.zakonczona) ? p.zakonczona - p.rozdana : null,
  };
}

// Jeden krok skrótu testowego: kończy bieżący etap tak, jakby minął jego czas.
// Z „losuj”: pustą licytację (jawną albo w ciemno) wygrywa losowy gracz za cenę wywoławczą.
function krokTestowy(stan, teraz, losuj) {
  let s = stan;
  const zdarzenia = [];
  const l = s.partia.licytacja;
  if (losuj && l && l.rodzaj !== "dogrywka" && l.oferty.length === 0) {
    const kolejnosc = [0, 1, 2, 3];
    for (let i = kolejnosc.length - 1; i > 0; i--) {
      const j = Math.floor(losuj() * (i + 1));
      [kolejnosc[i], kolejnosc[j]] = [kolejnosc[j], kolejnosc[i]];
    }
    for (const g of kolejnosc) {
      const w = akcjaPartii(s.partia, g, { typ: "oferta", kwota: KWOTA_PUSTEJ_LICYTACJI_TESTOWEJ }, teraz);
      if (!w.blad) {
        s = { ...s, partia: w.stan };
        zdarzenia.push(...w.zdarzenia);
        break;
      }
    }
  }
  const partia = structuredClone(s.partia);
  const etap = partia.przygotowanie ?? partia.przerwa ?? partia.licytacja ?? partia.wynik;
  if (etap) etap.koniec = teraz;
  const w = uplywStolu({ ...s, partia }, teraz);
  return { stan: w.stan, zdarzenia: [...zdarzenia, ...w.zdarzenia] };
}
