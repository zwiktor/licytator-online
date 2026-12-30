// Scenariusze: porzucone stoły znikają po 30 dniach bez ruchu (decyzja Wiktora z 30.12.2026).

import { cecha, scenariusz, oczekuj } from "../support/scenariusz.js";
import { serwer } from "../support/cloudflare.js";

const DZIEN = 24 * 60 * 60 * 1_000;

// Ruch zapisuje się raz na dobę, więc serwer dolicza dobę zapasu: alarm stoi 31 dni po zapisie.
// Serwer z zegarem: dzien(n) przestawia czas, budzik() dzwoni tak jak Cloudflare, w chwili alarmu.
async function zZegarem(scenariusz) {
  const prawdziwy = Date.now;
  let teraz = 1_800_000_000_000;
  Date.now = () => teraz;
  try {
    const s = serwer();
    const kod = await s.nowyStol();
    const o = s.obiekt(kod);
    await scenariusz({
      s, kod, o,
      mija: (ms) => { teraz += ms; },
      async budzik() {
        teraz = Math.max(teraz, o.alarm);
        o.alarm = null;
        await o.stol.alarm();
      },
      dniDoAlarmu: () => (o.alarm - teraz) / DZIEN,
    });
  } finally {
    Date.now = prawdziwy;
  }
}
const siada = (gracz, miejsce, pseudonim) => gracz.wyslij({ typ: "usiadz", miejsce, pseudonim });

cecha("Serwer: porzucone stoły", () => {
  scenariusz("Zakładając stół w lobby, gdy przez 30 dni nikt nic nie robi, wtedy stół znika, a jego kod to znowu „Nie ma stołu”", () =>
    zZegarem(async ({ s, kod, o, budzik, dniDoAlarmu }) => {
      await siada(await s.polacz(kod, "a"), 0, "Ania");
      oczekuj.equal(dniDoAlarmu(), 31);
      o.uspij();
      await budzik();
      oczekuj.equal(o.pamiec.size, 0);
      oczekuj.equal(o.alarm, null);
      oczekuj.equal((await s.polacz(kod, "b")).odebrane[0].kod, "brakStolu");
      oczekuj.equal(o.pamiec.size, 0, "próba wejścia nie odtwarza stołu");
    }));

  scenariusz("Zakładając, że ktoś wszedł po 20 dniach, wtedy 30 dni liczy się od nowa i miejsca przy stole zostają", () =>
    zZegarem(async ({ s, kod, o, mija, budzik, dniDoAlarmu }) => {
      await siada(await s.polacz(kod, "a"), 0, "Ania");
      mija(20 * DZIEN);
      o.uspij();
      await (await s.polacz(kod, "a")).wyslij({ typ: "witaj" });
      oczekuj.equal(dniDoAlarmu(), 31);
      mija(29 * DZIEN);
      await o.stol.alarm(); // za wcześnie
      oczekuj.equal(o.pamiec.get("stol").lobby.miejsca[0].pseudonim, "Ania");
      oczekuj.equal(dniDoAlarmu(), 2);
      await budzik();
      oczekuj.equal(o.pamiec.size, 0);
    }));

  scenariusz("Zakładając partię porzuconą w trakcie, wtedy najpierw dogrywa się sama do końca, a stół znika dopiero 30 dni po ostatnim ruchu gracza", () =>
    zZegarem(async ({ s, kod, o, budzik, dniDoAlarmu }) => {
      const ania = await s.polacz(kod, "a");
      await siada(ania, 0, "Ania");
      for (const miejsce of [1, 2, 3]) await ania.wyslij({ typ: "dodaj-bota", miejsce });
      await ania.wyslij({ typ: "start" });
      oczekuj.ok(dniDoAlarmu() < 1, "alarm pilnuje gry, nie sprzątania");
      for (let i = 0; i < 2_000 && !o.pamiec.get("stol").partia.koniecPartii; i++) await budzik();
      oczekuj.ok(o.pamiec.get("stol").partia.koniecPartii);
      oczekuj.ok(dniDoAlarmu() > 30 && dniDoAlarmu() <= 31);
      await budzik();
      oczekuj.equal(o.pamiec.size, 0);
    }));

  scenariusz("Zakładając kartę przeglądarki otwartą przez 30 dni bez ruchu, wtedy dostaje błąd „brakStolu” i zamknięte połączenie", () =>
    zZegarem(async ({ s, kod, budzik }) => {
      const ania = await s.polacz(kod, "a");
      await siada(ania, 0, "Ania");
      await budzik();
      oczekuj.equal(ania.odebrane.at(-1).kod, "brakStolu");
      oczekuj.equal(ania.zamkniete.kod, 4404);
    }));

  scenariusz("Zakładając ruch tuż przed upływem doby od zapisu, wtedy stół i tak żyje pełne 30 dni od tego ruchu", () =>
    zZegarem(async ({ s, kod, o, mija, budzik }) => {
      mija(DZIEN - 1);
      await siada(await s.polacz(kod, "a"), 0, "Ania"); // za wcześnie na nowy zapis ruchu
      mija(30 * DZIEN - 1);
      await o.stol.alarm();
      oczekuj.ok(o.pamiec.has("stol"));
      await budzik();
      oczekuj.equal(o.pamiec.size, 0);
    }));

  scenariusz("Zakładając stół sprzed tej zmiany (bez zapisanego ruchu), wtedy pierwszy alarm zaczyna odliczanie, a stół znika mimo usypiania", () =>
    zZegarem(async ({ o, budzik }) => {
      o.pamiec.delete("ruch");
      o.uspij();
      await o.stol.alarm();
      oczekuj.ok(o.pamiec.has("ruch"));
      o.uspij();
      await budzik();
      oczekuj.equal(o.pamiec.size, 0);
    }));

  scenariusz("Ruch zapisuje się najwyżej raz na dobę, a nie przy każdej wiadomości", () =>
    zZegarem(async ({ s, kod, o, mija }) => {
      const ania = await s.polacz(kod, "a");
      const start = o.pamiec.get("ruch");
      mija(DZIEN - 1);
      await ania.wyslij({ typ: "witaj" });
      oczekuj.equal(o.pamiec.get("ruch"), start);
      mija(1);
      await ania.wyslij({ typ: "witaj" });
      oczekuj.equal(o.pamiec.get("ruch"), start + DZIEN);
    }));
});
