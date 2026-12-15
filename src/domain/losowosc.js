// Domena: losowość z ziarnem. Ta sama wartość ziarna daje zawsze ten sam
// przebieg (tasowanie, rzut k6), więc każdą partię da się odtworzyć w teście.

// mulberry32: mały, szybki generator 32-bitowy.
export function generator(ziarno) {
  let a = ziarno >>> 0;
  return function losuj() {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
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
