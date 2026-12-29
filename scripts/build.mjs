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
const { metafile } = await build({
  entryPoints: [pub + 'js/app.js'],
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
const files = Object.entries(metafile.outputs),
  name = (p) => p.split('/').pop(),
  [app, info] = files.find(([, o]) => o.entryPoint?.endsWith('js/app.js')),
  first = info.imports.filter((i) => i.kind === 'import-statement').map((i) => name(i.path));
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
    `<!--built--><link rel="stylesheet" href="a/${style}">${[name(app), ...first].map((n) => `<link rel="modulepreload" href="a/${n}">`).join('')}<!--/built-->`,
  ],
  [/<script type="module" src="[^"]*"><\/script>/, `<script type="module" src="a/${name(app)}"></script>`],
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
