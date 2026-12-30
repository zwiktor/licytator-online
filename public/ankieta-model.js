// Ankieta po partii: strony, szkic i odpowiedzi do wysłania. Czyste funkcje, bez DOM; poprawność sprawdza serwer.
// Brzmienie pytań i odpowiedzi jest w teksty.json → ankieta. Zmiana pytań = nowa WERSJA tu i w src/domain/ankieta.js.

export const WERSJA = 2;
export const SKALE = ["ocena", "ponownie", "tempo", "zrozumienie", "wplyw"];
export const TEKSTY = ["najlepsze", "zmiana", "dodatek"];
export const MAKS_TEKSTU = 500;

// Kody domeny w tej samej kolejności co ankieta.odpowiedzi.* w teksty.json.
export const KODY = {
  ...Object.fromEntries(SKALE.map((pole) => [pole, [1, 2, 3, 4, 5]])),
  doswiadczenie: ["0", "1-2", "3-5", "wiecej"],
  niejasne: ["licytacja", "runda2", "runda3", "bloker", "wiedza", "efekty", "punktacja", "nic"],
};

const pytania = (zDoswiadczeniem) => [...SKALE, ...(zDoswiadczeniem ? ["doswiadczenie"] : []), "niejasne", ...TEKSTY];

export const ilePytan = (szkic) => pytania(szkic.pytajDosw).length;

// Strona, na której stoi pytanie nr `od` (od zera). W pionie jedno pytanie na ekran, pola tekstowe razem.
export function strona(szkic, pion) {
  const wszystkie = pytania(szkic.pytajDosw);
  const nr = (pole) => wszystkie.indexOf(pole);
  const skale = wszystkie.slice(0, nr("niejasne"));
  const paczki = [...(pion ? skale.map((p) => [p]) : [skale.slice(0, 2), skale.slice(2, 4), skale.slice(4)]), ["niejasne"], TEKSTY];
  const i = paczki.findLastIndex((p) => nr(p[0]) <= szkic.od);
  return { pola: paczki[i], od: nr(paczki[i][0]) + 1, do: nr(paczki[i].at(-1)) + 1, z: wszystkie.length, nastepna: i + 1 < paczki.length ? nr(paczki[i + 1][0]) : null };
}

// losuj: Math.random z zewnątrz. Kolejność opcji „Co było niejasne?” jest losowa, „Nic” zawsze na końcu.
export function nowySzkic(klucz, { pytajDosw, losuj }) {
  const kolejnosc = KODY.niejasne.slice(0, -1);
  for (let i = kolejnosc.length - 1; i > 0; i--) {
    const j = Math.floor(losuj() * (i + 1));
    [kolejnosc[i], kolejnosc[j]] = [kolejnosc[j], kolejnosc[i]];
  }
  return { klucz, od: 0, pytajDosw, kolejnosc: [...kolejnosc, "nic"], odp: { niejasne: [] } };
}

// Dotknięcie zaznaczonej odpowiedzi ją cofa; „Nic” i pozostałe wykluczają się.
export function zaznacz(odp, pole, kod) {
  if (pole !== "niejasne") return { ...odp, [pole]: odp[pole] === kod ? null : kod };
  const bylo = odp.niejasne.includes(kod);
  if (kod === "nic") return { ...odp, niejasne: bylo ? [] : ["nic"] };
  const bez = odp.niejasne.filter((x) => x !== "nic" && x !== kod);
  return { ...odp, niejasne: bylo ? bez : [...bez, kod] };
}

export function doWyslania(odp) {
  return { ...odp, niejasne: odp.niejasne.length ? odp.niejasne : null };
}
