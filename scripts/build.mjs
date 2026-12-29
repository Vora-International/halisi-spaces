// Joins the seven style sheets into one file and the front site's scripts into one, small and named by content.
// A name never changes meaning, so browsers may keep the file for a year. Writes the names into index.html and sw.js.
// Runs with: npm run pages. The portals keep their own plain files.
import { build, transform } from 'esbuild';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const pub = fileURLToPath(new URL('../public/', import.meta.url)),
  out = pub + 'a/',
  target = ['chrome100', 'safari15', 'firefox100'],
  CSS = ['base', 'spaces', 'home', 'phone', 'search', 'sheet', 'fresh'];
rmSync(out, { recursive: true, force: true });
mkdirSync(out);
const css = (
  await transform(CSS.map((n) => readFileSync(`${pub}css/${n}.css`, 'utf8')).join('\n'), {
    loader: 'css',
    minify: true,
    target,
  })
).code;
const style = `site-${createHash('sha256').update(css).digest('hex').slice(0, 8)}.css`;
writeFileSync(out + style, css);
// the site is one group of files, and the pages with a sign-in are another
const bundle = (names) =>
  build({
    entryPoints: names.map((n) => `${pub}js/${n}.js`),
    outdir: out,
    bundle: true,
    splitting: true,
    format: 'esm',
    minify: true,
    target,
    charset: 'utf8',
    entryNames: '[name]-[hash]',
    chunkNames: '[name]-[hash]',
    metafile: true,
    logLevel: 'warning',
  });
const PORTALS = ['owner', 'admin', 'team', 'manage', 'login'],
  made = [await bundle(['app']), await bundle(PORTALS)].flatMap((r) => Object.entries(r.metafile.outputs)),
  name = (p) => p.split('/').pop();
// the file for a page, and the ones it needs at once
const needs = (n) => {
  const [file, info] = made.find(([, o]) => o.entryPoint?.endsWith(`js/${n}.js`)),
    all = new Set([name(file)]),
    add = (o) =>
      o.imports
        .filter((i) => i.kind === 'import-statement' && !all.has(name(i.path)))
        .forEach((i) => {
          all.add(name(i.path));
          add(made.find(([f]) => name(f) === name(i.path))[1]);
        });
  add(info);
  return [...all];
};
const early = (n) =>
  needs(n)
    .map((f) => `<link rel="modulepreload" href="/a/${f}">`)
    .join('');
const swap = (file, pairs) => {
  let s = readFileSync(pub + file, 'utf8');
  for (const [a, b] of pairs) {
    if (!a.test(s)) throw new Error(`${file} changed, not found: ${a}`);
    s = s.replace(a, b);
  }
  writeFileSync(pub + file, s);
};
swap('index.html', [
  [
    /<!--built-->.*?<!--\/built-->/s,
    `<!--built--><link rel="stylesheet" href="/a/${style}">${early('app')}<!--/built-->`,
  ],
  [
    /<script type="module" src="[^"]*"><\/script>/,
    `<script type="module" src="/a/${needs('app')[0]}"></script>`,
  ],
]);
for (const p of PORTALS)
  swap(p + '.html', [
    [/<!--built-->.*?<!--\/built-->/s, `<!--built-->${early(p)}<!--/built-->`],
    [
      /<script type="module" src="[^"]*"><\/script>/,
      `<script type="module" src="/a/${needs(p)[0]}"></script>`,
    ],
  ]);
const all = readdirSync(out).sort();
swap('sw.js', [
  [/const BUILT=\[[^\]]*\];/, `const BUILT=[${all.map((n) => `'a/${n}'`).join(',')}];`],
  [
    /halisi-spaces-[\w]+/,
    `halisi-spaces-${createHash('sha256').update(all.join()).digest('hex').slice(0, 8)}`,
  ],
]);
console.log(all.map((n) => `${n} ${(readFileSync(out + n).length / 1024).toFixed(1)} KB`).join('\n'));
