// Domena: losowość z ziarnem. Ta sama wartość ziarna daje zawsze ten sam
// przebieg (tasowanie, rzut k6), więc każdą partię da się odtworzyć w teście.

// Ziarno: cztery liczby 32-bitowe (128 bitów), żeby nie dało się go odgadnąć
// przeszukaniem z odkrytych kart. Pojedyncza liczba (wygodna w testach)
// jest rozwijana do czterech słów przez splitmix32.
export function generator(ziarno) {
  const slowa = Array.isArray(ziarno) ? ziarno.map((x) => x >>> 0) : rozwin(ziarno >>> 0);
  if (slowa.length !== 4) throw new Error("Ziarno to 4 liczby 32-bitowe");
  let [a, b, c, d] = slowa;
  // sfc32
  const losuj = function () {
    a >>>= 0; b >>>= 0; c >>>= 0; d >>>= 0;
    let t = (a + b) | 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) | 0;
    c = (c << 21) | (c >>> 11);
    d = (d + 1) | 0;
    t = (t + d) | 0;
    c = (c + t) | 0;
    return (t >>> 0) / 4294967296;
  };
  for (let i = 0; i < 12; i++) losuj(); // rozgrzanie
  return losuj;
}

function rozwin(x) {
  const wynik = [];
  for (let i = 0; i < 4; i++) {
    x = (x + 0x9e3779b9) | 0;
    let z = x;
    z = Math.imul(z ^ (z >>> 16), 0x85ebca6b);
    z = Math.imul(z ^ (z >>> 13), 0xc2b2ae35);
    wynik.push((z ^ (z >>> 16)) >>> 0);
  }
  return wynik;
}

// Fisher–Yates; zwraca nową tablicę, nie zmienia wejścia.
export function potasuj(lista, losuj) {
  const wynik = lista.slice();
  for (let i = wynik.length - 1; i > 0; i--) {
    const j = Math.floor(losuj() * (i + 1));
    [wynik[i], wynik[j]] = [wynik[j], wynik[i]];
  }
  return wynik;
}

export function rzutK6(losuj) {
  return 1 + Math.floor(losuj() * 6);
}
