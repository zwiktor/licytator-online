// Koniec partii i meczu: tabele, bonusy, zakupy, wynik meczu i strony ankiety.

import { readFileSync } from "node:fs";
import { cecha, scenariusz, oczekuj } from "../support/scenariusz.js";
import { WIDOKI } from "../podglad/widoki.js";
import { utworzT } from "../../public/teksty.js";
import { kluczPartii, opiszBonusy, opiszKostke, opiszMecz, opiszWartosci, opiszWynik, opiszZakupy, wymien } from "../../public/koniec-model.js";
import { doWyslania, ilePytan, nowySzkic, strona, zaznacz } from "../../public/ankieta-model.js";
import { sprawdzOdpowiedzi } from "../../src/domain/ankieta.js";

const napis = utworzT(JSON.parse(readFileSync(new URL("../../docs/design/teksty.json", import.meta.url), "utf8")));
const t = (...a) => napis(...a).replaceAll("\u00a0", " ");
const stan = (nazwa) => WIDOKI[nazwa]().stan;
const liczba = (kwota) => Number(kwota.replace("−", "-").replace(/[^\d-]/g, ""));

cecha("Koniec partii: tabela", () => {
  scenariusz("Wiersze idą od najwyższej sumy, zwycięzca jest złoty, a gotówka, karty i bonusy dają sumę", () => {
    for (const widok of ["koniec-gospodarz", "koniec-gracz"]) {
      const { wiersze } = opiszWynik(stan(widok), t);
      oczekuj.deepEqual(wiersze.map((w) => w.zloty), [true, false, false, false]);
      for (const w of wiersze) oczekuj.equal(liczba(w.gotowka) + liczba(w.wartosc) + liczba(w.bonusy), liczba(w.suma));
      const sumy = wiersze.map((w) => liczba(w.suma));
      oczekuj.deepEqual(sumy, [...sumy].sort((a, b) => b - a));
    }
  });

  scenariusz("Tytuł mówi o sobie w drugiej osobie, a przy remisie wymienia wszystkich z punktem", () => {
    oczekuj.equal(opiszWynik(stan("koniec-gospodarz"), t).tytul, "Koniec partii · wygrywasz");
    oczekuj.equal(opiszWynik(stan("koniec-gracz"), t).tytul, "Koniec partii · wygrywa Ania");
    const remis = opiszWynik(stan("koniec-remis"), t);
    oczekuj.equal(remis.tytul, "Remis: Ania i Bartek – punkt meczu dla każdego");
    oczekuj.deepEqual(remis.wiersze.filter((w) => w.zloty).map((w) => w.imie), ["Ania (ty)", "Bartek"]);
    oczekuj.equal(remis.mecz, "Mecz do 2 wygranych: Ania 1 · Bartek 1 · pozostali 0");
  });

  scenariusz("Równa suma i jeden zwycięzca: ekran mówi, że zdecydowała gotówka", () => {
    const s = stan("koniec-gospodarz");
    const w = s.partia.wynikKoncowy;
    const gracze = w.gracze.map((g, i) => (i === 1 ? { ...g, suma: w.gracze[0].suma } : g));
    oczekuj.equal(opiszWynik({ ...s, partia: { ...s.partia, wynikKoncowy: { ...w, gracze } } }, t).gotowkaDecyduje, true);
    oczekuj.equal(opiszWynik(s, t).gotowkaDecyduje, false);
    oczekuj.equal(opiszWynik(stan("koniec-remis"), t).gotowkaDecyduje, false);
  });

  scenariusz("O potwierdzenie następnej partii pytamy tylko gospodarza i tylko, gdy ktoś jeszcze wypełnia ankietę", () => {
    oczekuj.equal(opiszWynik(stan("koniec-potwierdzenie"), t).potwierdzenie, "Bartek i Celina wypełniają ankietę.");
    oczekuj.equal(opiszWynik(stan("koniec-gospodarz"), t).potwierdzenie, null);
    oczekuj.equal(opiszWynik(stan("koniec-gracz"), t).potwierdzenie, null);
    oczekuj.equal(wymien(t, ["Ania", "Bartek", "Celina"]), "Ania, Bartek i Celina");
  });

  scenariusz("Kostka mówi, ile dały Twoje Unikaty; bez Unikatów i dla widza tylko wynik", () => {
    const s = stan("koniec-gospodarz");
    const { rzut, gracze } = s.partia.wynikKoncowy;
    oczekuj.equal(opiszKostke(s, t).twoje, `Twoje Unikaty: ${gracze[0].unikaty / rzut} zł × ${rzut} = +${gracze[0].unikaty} zł`);
    oczekuj.equal(opiszKostke({ ...s, ty: 2 }, t).twoje, null);
    oczekuj.equal(opiszKostke({ ...s, ty: -1 }, t).twoje, null);
  });

  scenariusz("Klucz partii różni się między stołami i partiami, a dla każdego gracza jest ten sam", () => {
    const s = stan("koniec-gospodarz");
    oczekuj.equal(kluczPartii(s, "TUMI"), kluczPartii(stan("koniec-gracz"), "TUMI"));
    oczekuj.notEqual(kluczPartii(s, "TUMI"), kluczPartii(s, "KOTA"));
    oczekuj.notEqual(kluczPartii(s, "TUMI"), kluczPartii({ ...s, mecz: { ...s.mecz, numerPartii: 2 } }, "TUMI"));
  });
});

cecha("Koniec partii: szczegóły", () => {
  scenariusz("Bonusy zaczynają się od Ciebie, a ich składniki dają kwotę z tabeli", () => {
    const s = stan("koniec-gracz");
    const opis = opiszBonusy(s, t);
    oczekuj.equal(opis.length, 4);
    oczekuj.ok(opis[0].naglowek.startsWith("Bartek (ty)"));
    [1, 0, 2, 3].forEach((i, n) => {
      const g = s.partia.wynikKoncowy.gracze[i];
      const skladniki = opis[n].naKoniec.split(" · ").filter((x) => x.includes("+")).map((x) => Number(x.split("+").at(-1)));
      oczekuj.equal(skladniki.reduce((a, b) => a + b, 0), g.egipt + g.polinezja + g.unikaty);
    });
  });

  scenariusz("Efekty z gry: Inkowie, własny Orient i straty przez Orienty innych zgadzają się z historią", () => {
    const [ania, , celina] = opiszBonusy(stan("koniec-gospodarz"), t);
    oczekuj.equal(ania.wGrze, "W grze: Orient: inni −50 i −100, Orienty innych −50");
    oczekuj.ok(celina.wGrze.includes("Orient: inni −50"));
  });

  scenariusz("Karty i ceny: para to jeden zakup, a wiersz „Razem” sumuje ceny, wartości i różnice", () => {
    const s = stan("koniec-gospodarz");
    const o = opiszZakupy(s, t, 0);
    oczekuj.deepEqual(o.wiersze.map((w) => w.runda), ["R1", "R1", "R2", "R3"]);
    oczekuj.equal(o.wiersze[2].kategorie.length, 2);
    const suma = (f) => o.wiersze.reduce((x, w) => x + liczba(f(w)), 0);
    oczekuj.equal(liczba(o.razem.cena), suma((w) => w.cena));
    oczekuj.equal(liczba(o.razem.wartosc), s.partia.wynikKoncowy.gracze[0].karty);
    oczekuj.equal(liczba(o.razem.roznica.tekst), suma((w) => w.roznica.tekst));
    const bez = { ...s, partia: { ...s.partia, historia: [] } };
    oczekuj.deepEqual([opiszZakupy(bez, t, 0).wiersze, opiszZakupy(bez, t, 0).razem], [[], null]);
  });

  scenariusz("Wartości: 6 kategorii po 5 kart, podświetlone tylko Twoje; widz nie ma podświetlonych", () => {
    const s = stan("koniec-gospodarz");
    const o = opiszWartosci(s, t);
    oczekuj.deepEqual(o.map((k) => k.karty.length), [5, 5, 5, 5, 5, 5]);
    oczekuj.equal(o.flatMap((k) => k.karty).filter((x) => x.moja).length, s.partia.gracze[0].kolekcja.length);
    oczekuj.ok(!opiszWartosci(stan("koniec-obserwator"), t).some((k) => k.karty.some((x) => x.moja)));
  });
});

cecha("Koniec meczu", () => {
  scenariusz("Zwycięzca meczu, wygrane każdego i historia partii z wynikiem zwycięzcy", () => {
    const o = opiszMecz(stan("mecz-gracz"), t);
    oczekuj.equal(o.tytul, "Koniec meczu · wygrywa Ania");
    oczekuj.deepEqual(o.gracze.map((g) => g.wygrane), ["2 wygrane", "1 wygrana", "0 wygranych", "0 wygranych"]);
    oczekuj.deepEqual(o.partie.map((p) => [p.scenariusz, p.zwyciezca, p.wynik]), [["1 · Biedna", "Ania", "2880 zł"], ["2 · Klasyczna", "Bartek", "2840 zł"], ["3 · Bogata", "Ania", "3460 zł"]]);
    oczekuj.equal(o.gospodarz, false);
    oczekuj.equal(opiszMecz(stan("mecz-gospodarz"), t).tytul, "Koniec meczu · wygrywasz");
  });

  scenariusz("Druga wygrana kilku osób w tej samej partii to wspólna wygrana", () => {
    const o = opiszMecz(stan("mecz-wspolny"), t);
    oczekuj.equal(o.tytul, "Koniec meczu · wspólna wygrana");
    oczekuj.deepEqual(o.gracze.map((g) => g.zloty), [true, true, false, false]);
    oczekuj.equal(o.partie[2].zwyciezca, "Ania i Bartek (remis)");
  });
});

cecha("Ankieta: strony i odpowiedzi", () => {
  const strony = (szkic, pion) => {
    const lista = [];
    for (let od = 0; od !== null;) {
      const s = strona({ ...szkic, od }, pion);
      lista.push(s);
      od = s.nastepna;
    }
    return lista;
  };

  scenariusz("Szeroki ekran ma 5 stron, pion jedno pytanie skali na stronę; liczniki pokrywają wszystkie pytania", () => {
    for (const pytajDosw of [false, true]) {
      const szkic = nowySzkic("x", { pytajDosw, losuj: () => 0 });
      oczekuj.equal(ilePytan(szkic), pytajDosw ? 10 : 9);
      oczekuj.equal(strony(szkic, false).length, 5);
      oczekuj.equal(strony(szkic, true).length, pytajDosw ? 8 : 7);
      for (const pion of [false, true]) {
        const s = strony(szkic, pion);
        oczekuj.deepEqual(s.flatMap((x) => x.pola).length, ilePytan(szkic));
        s.forEach((x, i) => oczekuj.equal(x.od, i ? s[i - 1].do + 1 : 1));
        oczekuj.equal(s.at(-1).do, ilePytan(szkic));
      }
    }
  });

  scenariusz("Po obrocie telefonu widać stronę z tym samym pytaniem", () => {
    const szkic = { ...nowySzkic("x", { pytajDosw: false, losuj: () => 0 }), od: 3 }; // „zrozumienie” w pionie
    oczekuj.deepEqual(strona(szkic, true).pola, ["zrozumienie"]);
    oczekuj.deepEqual(strona(szkic, false).pola, ["tempo", "zrozumienie"]);
  });

  scenariusz("„Nic” odznacza resztę, reszta odznacza „Nic”, a drugie dotknięcie cofa odpowiedź", () => {
    let odp = { niejasne: [] };
    for (const [kod, wynik] of [["bloker", ["bloker"]], ["wiedza", ["bloker", "wiedza"]], ["nic", ["nic"]], ["efekty", ["efekty"]], ["efekty", []]]) {
      odp = zaznacz(odp, "niejasne", kod);
      oczekuj.deepEqual(odp.niejasne, wynik);
    }
    odp = zaznacz(odp, "ocena", 4);
    oczekuj.equal(odp.ocena, 4);
    oczekuj.equal(zaznacz(odp, "ocena", 4).ocena, null);
  });

  scenariusz("Domena przyjmuje każdą ankietę z ekranu, także pustą; „Nic” stoi na końcu losowej kolejności", () => {
    const szkic = nowySzkic("x", { pytajDosw: true, losuj: () => 0.5 });
    oczekuj.equal(szkic.kolejnosc.at(-1), "nic");
    oczekuj.equal(new Set(szkic.kolejnosc).size, 8);
    oczekuj.equal(sprawdzOdpowiedzi(doWyslania(szkic.odp)).blad, null);
    const pelna = { ocena: 5, ponownie: 1, tempo: 3, zrozumienie: 4, wplyw: 2, doswiadczenie: "1-2", niejasne: ["bloker"], najlepsze: "Blef" };
    oczekuj.equal(sprawdzOdpowiedzi(doWyslania(pelna)).blad, null);
  });
});
