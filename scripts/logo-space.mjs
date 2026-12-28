// Opens the space between the letters of the name. Run once on the master letters: node scripts/logo-space.mjs 4.5
import { readFileSync, writeFileSync } from 'node:fs';
const f = new URL('../public/js/logo.js', import.meta.url),
  T = +process.argv[2];
let s = readFileSync(f, 'utf8');
if (s.includes('// spaced')) throw new Error('already spaced');
const G = JSON.parse(s.match(/export const G=(\{.*?\});/)[1]);
const shapes = (d) =>
  d.match(/M[^M]*/g).map((p) => {
    const c = [...p.matchAll(/([MLHVQCZ])([^MLHVQCZ]*)/g)].map((m) => [
      m[1],
      (m[2].match(/-?\d*\.?\d+/g) || []).map(Number),
    ]);
    const xs = c.flatMap(([k, n]) =>
      k === 'V' || k === 'Z' ? [] : k === 'H' ? n : n.filter((_, i) => i % 2 === 0),
    );
    return { c, a: Math.min(...xs), b: Math.max(...xs) };
  });
const open = (d) => {
  const S = shapes(d),
    L = [];
  // shapes that stand over each other are one letter: a bowl and its hole, an i and its dot
  for (const p of [...S].sort((x, y) => x.a - y.a)) {
    const g = L.find((g) => p.a < g.b - 1 && p.b > g.a + 1);
    g
      ? (g.p.push(p), (g.b = Math.max(g.b, p.b)), (g.a = Math.min(g.a, p.a)))
      : L.push({ a: p.a, b: p.b, p: [p] });
  }
  L.sort((x, y) => x.a - y.a);
  const at = (p) => L.findIndex((g) => g.p.includes(p)) * T,
    r = (n) => +n.toFixed(2);
  const out = S.map((p) =>
    p.c
      .map(
        ([k, n]) => k + n.map((v, i) => r(k === 'H' || (k !== 'V' && i % 2 === 0) ? v + at(p) : v)).join(' '),
      )
      .join(''),
  ).join('');
  return [out, (L.length - 1) * T, L.length];
};
for (const k of ['word', 'spaces', 'rent']) {
  const [d, w, n] = open(G[k]);
  G[k] = d;
  G[k + 'W'] = +(G[k + 'W'] + w).toFixed(1);
  console.log(k, n, 'letters');
}
s = s
  .replace(/export const G=\{.*?\};/, 'export const G=' + JSON.stringify(G) + '; // spaced ' + T)
  .replace("const x=86,pw=product?G[product+'W']+20:0", "const x=94,pw=product?G[product+'W']+27:0")
  .replace('${x+G.wordW+20}', '${x+G.wordW+27}');
writeFileSync(f, s);
