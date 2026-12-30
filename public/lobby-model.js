// Lobby: z widoku serwera robi opis miejsc, scenariusza i przycisku startu. Czysta funkcja, bez DOM.

import { odmiana } from "./teksty.js";

const SCENARIUSZE = ["1", "2", "3", "random"];

export function opiszLobby(stan, t, { kod, testDozwolony = false }) {
  const { miejsca, ty, scenariusz } = stan;
  const gospodarz = ty === 0;
  const brakuje = miejsca.filter((m) => !m).length;
  const nazwa = (nr) => t(`lobby.nazwy.${nr}`);
  const klucz = scenariusz === "random" ? "losowy" : scenariusz;
  const pelna = scenariusz === "random" ? t("lobby.losowy") : t("lobby.scenariuszKrotko", { nr: scenariusz, nazwa: nazwa(scenariusz) });
  const kto = miejsca[0]?.pseudonim ?? t("lobby.gospodarz");
  return {
    tytul: t("lobby.tytul", { kod }),
    info: t(gospodarz ? "lobby.gospodarzInfo" : "lobby.graczInfo"),
    miejsca: miejsca.map((m, i) => (m ? {
      miejsce: i,
      imie: i === ty ? t("wspolne.ty", { imie: m.pseudonim }) : m.pseudonim,
      rola: !m.online ? t("polaczenie.offline") : i === 0 ? t("lobby.gospodarz") : m.bot ? t("lobby.bot") : t("lobby.gracz"),
      gospodarz: i === 0 && m.online,
      szary: !m.online,
      akcja: m.bot && gospodarz ? { napis: t("lobby.usunBota"), wyslij: { typ: "usun-bota", miejsce: i } } : null,
    } : {
      miejsce: i,
      wolne: t("lobby.wolne"),
      akcja: gospodarz ? { napis: t("lobby.dodajBota"), wyslij: { typ: "dodaj-bota", miejsce: i } } : null,
    })),
    scenariusz: {
      // Gospodarz wybiera przyciskami; pozostali widzą pełną nazwę.
      wybor: gospodarz ? SCENARIUSZE.map((nr) => ({
        nr,
        napis: nr === "random" ? t("lobby.losowy") : t("lobby.scenariuszKrotko", { nr, nazwa: nazwa(nr).split(" ")[0] }),
        wybrany: nr === scenariusz,
      })) : null,
      nazwa: gospodarz ? null : pelna,
      opis: t(`lobby.opisy.${klucz}`),
      opisKrotko: t(`lobby.opisy.${klucz}krotko`.replace("losowykrotko", "losowyKrotko")),
    },
    testowy: gospodarz && testDozwolony ? { wlaczony: Boolean(stan.testowy) } : null,
    plakietkaTestu: Boolean(stan.testowy),
    start: gospodarz ? {
      gotowy: brakuje === 0,
      brakuje: brakuje === 0 ? null : brakuje === 1 ? t("lobby.brakujeGracza") : t("lobby.brakujeGraczy", { n: brakuje, graczy: odmiana(t, "gracz", brakuje) }),
      brakujeKrotko: brakuje === 0 ? null : t("lobby.brakujeKrotko", { n: brakuje, graczy: odmiana(t, "gracz", brakuje) }),
    } : null,
    czekamy: gospodarz ? null : t("lobby.czekamy", { imie: kto }),
  };
}
