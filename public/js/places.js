// Places people ask for, all over Kenya, and how to understand what they type.
// The numbers are the middle of each place, rounded. They are only used to put the nearest spaces first.
import { AREAS, km } from './store.js';
const NAIROBI = {
    'City centre': [-1.286, 36.817],
    ...AREAS,
    Buruburu: [-1.29, 36.87],
    Donholm: [-1.295, 36.888],
    Eastleigh: [-1.275, 36.85],
    Gigiri: [-1.233, 36.805],
    Juja: [-1.1, 37.013],
    Kahawa: [-1.185, 36.93],
    Karen: [-1.319, 36.706],
    Kasarani: [-1.22, 36.9],
    Kiambu: [-1.171, 36.835],
    Kikuyu: [-1.246, 36.663],
    Kileleshwa: [-1.28, 36.785],
    Kitengela: [-1.473, 36.96],
    Langata: [-1.36, 36.74],
    Lavington: [-1.28, 36.77],
    Limuru: [-1.107, 36.643],
    Mlolongo: [-1.39, 36.94],
    Muthaiga: [-1.25, 36.83],
    Ngong: [-1.353, 36.67],
    Rongai: [-1.396, 36.75],
    Roysambu: [-1.218, 36.887],
    Ruaka: [-1.205, 36.78],
    Runda: [-1.215, 36.81],
    'South B': [-1.31, 36.835],
    'South C': [-1.32, 36.825],
    Syokimau: [-1.365, 36.93],
    'Tatu City': [-1.16, 36.89],
    Thika: [-1.033, 37.069],
    Utawala: [-1.285, 36.96],
  },
  TOWNS = {
    Mombasa: [-4.043, 39.668],
    Kisumu: [-0.092, 34.768],
    Nakuru: [-0.303, 36.08],
    Eldoret: [0.514, 35.27],
    Bomet: [-0.78, 35.34],
    Bungoma: [0.569, 34.558],
    Busia: [0.46, 34.111],
    Changamwe: [-4.026, 39.63],
    Diani: [-4.28, 39.59],
    Embu: [-0.539, 37.457],
    Garissa: [-0.453, 39.646],
    'Homa Bay': [-0.527, 34.457],
    Isiolo: [0.354, 37.582],
    Kajiado: [-1.852, 36.777],
    Kakamega: [0.282, 34.752],
    Kericho: [-0.368, 35.286],
    Kerugoya: [-0.499, 37.28],
    Kilifi: [-3.63, 39.85],
    Kisii: [-0.677, 34.78],
    Kitale: [1.019, 35.002],
    Kitui: [-1.367, 38.01],
    Lamu: [-2.269, 40.902],
    Lodwar: [3.119, 35.597],
    Machakos: [-1.518, 37.263],
    Malindi: [-3.218, 40.117],
    Marsabit: [2.328, 37.99],
    Meru: [0.047, 37.649],
    Migori: [-1.063, 34.473],
    Mtwapa: [-3.95, 39.745],
    'Murang’a': [-0.721, 37.152],
    Naivasha: [-0.717, 36.431],
    Namanga: [-2.545, 36.787],
    Nanyuki: [0.007, 37.073],
    Narok: [-1.078, 35.86],
    Nyahururu: [0.027, 36.363],
    Nyali: [-4.035, 39.72],
    Nyeri: [-0.42, 36.951],
    Siaya: [0.061, 34.288],
    Voi: [-3.396, 38.556],
    Webuye: [0.607, 34.77],
  },
  // other names for the same place
  ALSO = {
    'City centre': ['cbd', 'nairobi', 'town', 'downtown'],
    Rongai: ['ongata rongai'],
    'Athi River': ['mavoko'],
    Mombasa: ['msa'],
    Eldoret: ['eldy'],
    Diani: ['ukunda'],
    'Industrial Area': ['inda'],
  },
  WORDS = {
    Office: ['office', 'offices', 'ofis', 'desk'],
    Godown: ['godown', 'godowns', 'warehouse', 'warehouses', 'store', 'storage', 'yard'],
    Shop: ['shop', 'shops', 'retail', 'stall', 'duka'],
  },
  SMALL = new Set([
    'in',
    'at',
    'near',
    'the',
    'a',
    'an',
    'to',
    'for',
    'let',
    'rent',
    'space',
    'spaces',
    'around',
  ]);
export const GROUPS = [
  ['In and around Nairobi', Object.keys(NAIROBI)],
  ['Other towns', Object.keys(TOWNS)],
];
const AT = { ...TOWNS, ...NAIROBI };
const flat = (s) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[^a-z0-9 ]/g, '');
// how many letters are wrong, missing, extra or swapped
function wrong(a, b) {
  const d = [...Array(a.length + 1)].map((_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) {
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] !== b[j - 1]));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
  return d[a.length][b.length];
}
const slack = (n) => (n < 4 ? 0 : n < 6 ? 1 : n < 9 ? 2 : 3);
// Reads "godwn in embakassi". Gives the kind, the places that fit, and whether we had to guess.
export function understand(text, extra = []) {
  const words = flat(text)
      .split(/\s+/)
      .filter((w) => w && !SMALL.has(w)),
    names = [...new Set([...Object.keys(AT), ...extra])],
    called = (n) => [n, ...(ALSO[n] || [])].map(flat);
  let type = '',
    guess = false;
  const starts = (r) =>
    names.filter((n) => called(n).some((c) => c.startsWith(r) || c.split(' ').some((w) => w.startsWith(r))));
  let rest = words.filter((w, i) => {
    if (type) return true;
    const last = i === words.length - 1,
      t = Object.keys(WORDS).find((k) =>
        WORDS[k].some((x) => x === w || (last && w.length > 2 && x.startsWith(w))),
      );
    if (t && !(starts(w).length && !WORDS[t].includes(w))) type = t;
    else if (w.length > 3 && !starts(w).length) {
      const near = Object.keys(WORDS)
          .map((k) => [Math.min(...WORDS[k].map((x) => wrong(w, x))), k])
          .sort((a, b) => a[0] - b[0])[0],
        town = Math.min(...names.flatMap(called).map((c) => wrong(w, c)));
      if (near[0] <= Math.min(2, slack(w.length)) && near[0] < town) {
        type = near[1];
        guess = true;
      }
    }
    return !type;
  });
  rest = rest.join(' ');
  if (!rest) return { type, places: [], guess, rest };
  const exact = starts(rest).sort((a, b) => called(b).includes(rest) - called(a).includes(rest));
  if (exact.length) return { type, places: exact, guess, rest };
  const tight = rest.replace(/ /g, ''),
    close = names
      .map((n) => [
        Math.min(
          ...called(n).flatMap((c) => {
            const all = c.replace(/ /g, '');
            return [all, ...c.split(' ').filter((w) => w.length > 4), all.slice(0, tight.length)].map((x) =>
              wrong(tight, x),
            );
          }),
        ),
        n,
      ])
      .filter(([k]) => k <= slack(tight.length))
      .sort((a, b) => a[0] - b[0]);
  return {
    type,
    places: close
      .filter(([k]) => k <= close[0][0] + 1)
      .slice(0, 3)
      .map(([, n]) => n),
    guess: true,
    rest,
  };
}
// the spaces to offer when the place asked for has none: right kind first, then the nearest
export function instead(live, type, area) {
  const far = (p) => (AT[area] && AT[p.area] ? km(AT[area], AT[p.area]) : 9999);
  return [...live].sort((a, b) => (b.type === type) - (a.type === type) || far(a) - far(b));
}
export const nothing = (type, area) =>
  `${type ? `No ${type.toLowerCase()}` : 'Nothing'}${area ? ` in ${area}` : ''} right now`;
