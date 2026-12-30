// Ekran startu: pseudonim, „Utwórz stół” albo kod i „Dołącz”. Błędy przy polach i informacje o stole.

import { el, przycisk } from "./elementy.js";
import { rysujKarte } from "./karta.js";
import { oknoUstawien } from "./okno.js";
import { ustawienie, zapiszUstawienie } from "./ustawienia.js";
import { utworzEkranPelny } from "./uklad.js";

const KARTY = [["orient", 0], ["egipt", 1]]; // ozdoba: [kategoria, numer nazwy w teksty.json]

// Kod błędu z serwera albo z formularza → gdzie i co pokazać (implementacja.md §4).
export function opiszBladStartu(kodBledu, t, { kod = "", nick = "" } = {}) {
  switch (kodBledu) {
    case "brakStolu": return { pole: "kod", tekst: t("blad.kod", { kod }) };
    case "pseudonimZajety": return { pole: "pseudonim", tekst: t("blad.pseudonimZajety", { nick, kod }) };
    case "pseudonimPusty":
    case "pseudonimZaDlugi": return { pole: "pseudonim", tekst: t("blad.pseudonimPusty") };
    case "stolPelny": return { pole: null, tekst: t("blad.pelnyDlugi", { kod, n: 4 }), rada: t("blad.pelnyRada") };
    case "trwaPartia": return { pole: null, tekst: t("blad.trwaPartia", { kod }), rada: t("blad.pelnyRada") };
    default: return { pole: null, tekst: t("blad.polaczenie"), rada: null };
  }
}

export function utworzStart(kontener, { t, kod = "", utworz, dolacz }) {
  const { ekran, usun } = utworzEkranPelny(kontener, "ekran-startu");
  const pole = (nazwa, atrybuty) => {
    const wejscie = Object.assign(el("input", "pole"), { type: "text", ...atrybuty });
    const blad = el("div", "blad-pola");
    blad.id = `blad-${nazwa}`;
    blad.setAttribute("role", "alert");
    return { wejscie, blad };
  };
  const pseudonim = pole("pseudonim", { maxLength: 20, autocomplete: "nickname", value: ustawienie("pseudonim") });
  const kodPole = pole("kod", { maxLength: 4, autocomplete: "off", value: kod, placeholder: t("start.kodPodpowiedz") });
  kodPole.wejscie.setAttribute("autocapitalize", "characters");
  kodPole.wejscie.spellcheck = false;
  kodPole.wejscie.classList.add("pole-kodu");
  pseudonim.wejscie.oninput = () => {
    zapiszUstawienie("pseudonim", pseudonim.wejscie.value.trim());
    pokazBlad(null);
  };
  kodPole.wejscie.oninput = () => {
    kodPole.wejscie.value = kodPole.wejscie.value.toUpperCase();
    pokazBlad(null);
  };

  const nick = () => pseudonim.wejscie.value.trim();
  const wpisanyKod = () => kodPole.wejscie.value.trim().toUpperCase();
  const utworzGuzik = przycisk("glowny", t("start.utworz"), {
    klik: () => {
      if (!nick()) return pokazBlad("pseudonimPusty");
      zajety(true);
      utworz();
    },
  });
  const dolaczGuzik = przycisk("drugorzedny", t("start.dolacz"));
  dolaczGuzik.type = "submit";
  const etykietaKodu = el("label", "etykieta", t("start.kod"));
  etykietaKodu.htmlFor = kodPole.wejscie.id = "kod-stolu"; // przycisk obok pola nie może siedzieć w etykiecie
  const formularz = el("form", "start-dolacz",
    el("div", "start-albo", t("start.albo")),
    etykietaKodu,
    el("div", "rzad", kodPole.wejscie, dolaczGuzik),
    kodPole.blad,
    el("div", "dopisek start-link", t("start.link")));
  formularz.onsubmit = (e) => {
    e.preventDefault();
    if (!nick()) return pokazBlad("pseudonimPusty");
    if (!/^[A-Z]{4}$/.test(wpisanyKod())) return pokazBlad("brakStolu");
    zajety(true);
    dolacz(wpisanyKod());
  };
  const informacja = el("div", "start-informacja");
  informacja.setAttribute("role", "alert");
  informacja.hidden = true;

  ekran.append(el("div", "pelny-tresc",
    el("div", "start-tytul", el("h1", null, t("start.tytul")), el("div", "dopisek", t("start.podtytul"))),
    przycisk("drugorzedny", t("start.ustawienia"), {
      klik: () => oknoUstawien(ekran, t, {
        pseudonim: pseudonim.wejscie.value,
        naPseudonim: (v) => {
          pseudonim.wejscie.value = v;
          pseudonim.wejscie.oninput();
        },
      }),
    }),
    el("div", "start-utworz", el("label", null, el("span", "etykieta", t("start.pseudonim")), pseudonim.wejscie), pseudonim.blad, utworzGuzik),
    formularz,
    informacja,
    el("div", "start-karty", ...KARTY.map(([kategoria, n]) => rysujKarte({ kategoria, nazwa: t(`start.karty.${n}`) }, 0.5, t)))));
  ekran.querySelector(".pelny-tresc > .przycisk").classList.add("start-ustawienia");
  ekran.querySelector(".start-karty").setAttribute("aria-hidden", "true");

  function zajety(tak) {
    utworzGuzik.disabled = dolaczGuzik.disabled = tak;
  }

  function pokazBlad(kodBledu) {
    zajety(false);
    const b = kodBledu ? opiszBladStartu(kodBledu, t, { kod: wpisanyKod(), nick: nick() }) : null;
    for (const [nazwa, p] of [["pseudonim", pseudonim], ["kod", kodPole]]) {
      const moj = b?.pole === nazwa;
      p.blad.textContent = moj ? b.tekst : "";
      p.wejscie.setAttribute("aria-invalid", String(moj));
      if (moj) {
        p.wejscie.setAttribute("aria-describedby", p.blad.id);
        p.wejscie.focus();
      } else p.wejscie.removeAttribute("aria-describedby");
    }
    informacja.hidden = !b || Boolean(b.pole);
    informacja.replaceChildren(...(b && !b.pole ? [el("div", null, b.tekst), b.rada ? el("div", "dopisek", b.rada) : ""] : []));
    ekran.classList.toggle("z-bledem", Boolean(b));
  }

  return { blad: pokazBlad, usun };
}
