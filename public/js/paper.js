// Agreements: the words, the page you read on screen, and the same page as a real PDF file.
import { G } from './logo.js';
import { S } from './logo-stack.js';
import { prop, ksh, nice, state, change } from './store.js';
import { esc, stacked } from './ui.js';
import { title } from './card.js';
import { VERSION, LISTING, LEASE, AMEND } from './terms.js';
// A paper keeps its own copy of every word, so it never changes after it is sent.
// The admin sets only what was agreed; the terms are always the lawyer's.
export const make = (kind, id, { agreed = [], from = '', changes = null, of = '' } = {}) => {
  const p = prop(id),
    me = state().me;
  return {
    v: VERSION,
    terms: changes ? AMEND : kind === 'Lease' ? LEASE : LISTING,
    space: [
      ['Space', p ? title(p) : id],
      ['Size', p ? p.size.toLocaleString('en-KE') + ' sq ft' : 'To confirm'],
      ['Listing number', id],
    ],
    agreed: agreed.length
      ? agreed
      : [
          ['Rent asked', p?.rent ? ksh(p.rent) + ' a month' : 'To confirm'],
          ...(p?.service ? [['Service charge', ksh(p.service) + ' a month']] : []),
          ['Free from', p?.free ? nice(p.free) : 'Now'],
        ],
    from,
    changes,
    of,
    owner: p?.who || me.name || '',
  };
};
// signed papers from before get their words fixed now, so nothing that happens later can touch them
export const freeze = () => {
  if (state().deals.some((a) => a.sign && !a.body))
    change((s) => s.deals.forEach((a) => a.sign && (a.body ??= make(a.name, a.prop))));
};
const body = (a) => a.body || make(a.name, a.prop);
const parts = (a) => {
  const b = body(a);
  return b.changes
    ? [
        ['The space', 'rows', b.space],
        ['What changes', 'diff', b.changes],
        ['Terms', 'terms', b.terms],
      ]
    : [
        ['The space', 'rows', b.space],
        ['What we agreed', 'rows', [...b.agreed, ...(b.from ? [['Starts', nice(b.from)]] : [])]],
        ['Terms', 'terms', b.terms],
      ];
};
const who = (a) => a.sign?.name || body(a).owner || state().me.name || 'The owner';
const role = (a) => a.sign?.role || 'Owner';
// the page itself, used small on the shelf and large in the sheet
export const page = (a) =>
  `<div class="agr"><div class="d-top">${stacked(34)}<span class="d-no">${esc(a.prop)}</span></div><h3>${esc(a.name)}</h3><p class="d-st ${a.sign ? 'ok' : ''}">${a.sign ? 'Signed ' + nice(a.sign.at) : a.wait ? 'Waiting for Halisi' : 'For your signature'}</p><p class="wm">Draft terms. The lawyer sets the final words.</p><section><h4><i>1</i>Who it is between</h4><div class="d-two"><div><b>Halisi</b><span>Nairobi, Kenya</span></div><div><b>${esc(who(a))}</b><span>${esc(role(a))}</span></div></div></section>${parts(
    a,
  )
    .map(
      ([h, k, l], i) =>
        `<section><h4><i>${i + 2}</i>${h}</h4>${
          k === 'rows'
            ? `<dl>${l.map(([x, y]) => `<div><dt>${esc(x)}</dt><dd>${esc(y)}</dd></div>`).join('')}</dl>`
            : k === 'diff'
              ? `<div class="diff">${l.map(([x, y, z]) => `<div><b>${esc(x)}</b><s>${esc(y)}</s><span>${esc(z)}</span></div>`).join('')}</div>`
              : `<ol>${l.map(([x, y], j) => `<li><i>${i + 2}.${j + 1}</i><b>${esc(x)}</b><p>${esc(y)}</p></li>`).join('')}</ol>`
        }</section>`,
    )
    .join(
      '',
    )}<section><h4><i>${parts(a).length + 2}</i>Signatures</h4><div class="d-sig"><div><span class="hand">Halisi</span><b>For Halisi</b><span>Sent ${nice(a.at)}</span></div>${
    a.sign
      ? `<div>${a.sign.img ? `<img src="${a.sign.img}" alt="Signature of ${esc(a.sign.name)}">` : `<span class="hand">${esc(a.sign.name)}</span>`}<b>${esc(a.sign.name)}</b><span>${esc(role(a))}, ${nice(a.sign.at)}</span></div>`
      : `<div><span class="hand blank"></span><b>${esc(who(a))}</b><span>Not signed yet</span></div>`
  }</div>${a.sign?.code ? `<p class="d-code">Document code ${a.sign.code}. If one word changes, the code no longer fits.</p>` : ''}</section></div>`;
// a short code made from exactly these words
export const codeOf = async (a) => {
  try {
    const b = await crypto.subtle.digest(
      'SHA-256',
      new TextEncoder().encode(JSON.stringify([a.name, a.prop, a.at, body(a)])),
    );
    return [...new Uint8Array(b)]
      .slice(0, 5)
      .map((x) => x.toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase();
  } catch {
    return '';
  }
};
// ---- PDF, written by hand so nothing has to be downloaded ----
const n2 = (v) => +v.toFixed(2);
// svg path to pdf drawing orders, moved and scaled. y is turned upside down
const draw = (d, x, y, k) => {
  let o = '',
    X = 0,
    Y = 0,
    sx = 0,
    sy = 0;
  const P = (a, b) => `${n2(x + a * k)} ${n2(y - b * k)}`;
  for (const [, c, r] of d.matchAll(/([MLHVQCZ])([^MLHVQCZ]*)/g)) {
    const n = (r.match(/-?\d*\.?\d+/g) || []).map(Number);
    if (c === 'Z') {
      o += 'h ';
      X = sx;
      Y = sy;
    } else if (c === 'H') for (const v of n) o += P((X = v), Y) + ' l ';
    else if (c === 'V') for (const v of n) o += P(X, (Y = v)) + ' l ';
    else if (c === 'Q')
      for (let i = 0; i < n.length; i += 4) {
        const [a, b, e, f] = n.slice(i, i + 4);
        o += `${P(X + ((a - X) * 2) / 3, Y + ((b - Y) * 2) / 3)} ${P(e + ((a - e) * 2) / 3, f + ((b - f) * 2) / 3)} ${P(e, f)} c `;
        X = e;
        Y = f;
      }
    else if (c === 'C')
      for (let i = 0; i < n.length; i += 6) {
        o += `${P(n[i], n[i + 1])} ${P(n[i + 2], n[i + 3])} ${P(n[i + 4], n[i + 5])} c `;
        X = n[i + 4];
        Y = n[i + 5];
      }
    else
      for (let i = 0; i < n.length; i += 2) {
        X = n[i];
        Y = n[i + 1];
        if (c === 'M' && !i) [sx, sy] = [X, Y];
        o += P(X, Y) + (c === 'M' && !i ? ' m ' : ' l ');
      }
  }
  return o + 'f\n';
};
const photo = (src) =>
  new Promise((ok) => {
    if (!src) return ok(null);
    const i = new Image();
    i.onload = () => {
      const c = document.createElement('canvas');
      c.width = i.width;
      c.height = i.height;
      const g = c.getContext('2d');
      g.fillStyle = '#fff';
      g.fillRect(0, 0, c.width, c.height);
      g.drawImage(i, 0, 0);
      ok({ w: c.width, h: c.height, d: atob(c.toDataURL('image/jpeg', 0.92).split(',')[1]) });
    };
    i.onerror = () => ok(null);
    i.src = src;
  });
export async function pdf(a) {
  const g = document.createElement('canvas').getContext('2d'),
    W = 595,
    H = 842,
    M = 58,
    INK = '0.078 0.071 0.102',
    MUTE = '0.42 0.4 0.47',
    JAC = '0.353 0.247 0.816',
    safe = (t) =>
      String(t)
        .replace(/[’‘]/g, "'")
        .replace(/[“”]/g, '"')
        .replace(/[^\x20-\x7e\xa0-\xff]/g, '?'),
    q = (t) => safe(t).replace(/([\\()])/g, '\\$1'),
    wide = (t, s, b) => {
      g.font = `${b ? 'bold ' : ''}${s}px Helvetica, Arial, sans-serif`;
      return g.measureText(safe(t)).width;
    },
    sig = await photo(a.sign?.img),
    pages = [];
  let c = '',
    y = 0;
  const text = (t, x, yy, s, o = {}) => {
      if (o.right) x -= wide(t, s, o.b);
      c += `BT /${o.i ? 'I' : o.b ? 'B' : 'R'} ${s} Tf ${o.c || INK} rg ${n2(x)} ${n2(yy)} Td (${q(t)}) Tj ET\n`;
    },
    rule = (yy, x0 = M, x1 = W - M) =>
      (c += `0.88 0.87 0.91 RG 0.8 w ${x0} ${n2(yy)} m ${x1} ${n2(yy)} l S\n`),
    fresh = () => {
      if (c) pages.push(c);
      c = `${JAC} rg 0 ${H - 6} ${W} 6 re f\n`;
      y = H - 60;
    },
    para = (t, x, w, s, lead, o = {}) => {
      let l = '';
      for (const word of safe(t).split(' ')) {
        if (l && wide(l + ' ' + word, s, o.b) > w) {
          text(l, x, y, s, o);
          y -= lead;
          l = word;
        } else l = l ? l + ' ' + word : word;
      }
      text(l, x, y, s, o);
      y -= lead;
    };
  fresh();
  const k = 34 / S.base,
    top = H - 44;
  c += `${INK} rg ` + draw(G.posts, M - 3 * (34 / 58), top + 3 * (34 / 58), 34 / 58);
  c += `${JAC} rg ` + draw(G.beacon, M - 3 * (34 / 58), top + 3 * (34 / 58), 34 / 58);
  c += `${INK} rg ` + draw(S.a, M + 34 + 30 * k, top, k) + `${JAC} rg ` + draw(S.b, M + 34 + 30 * k, top, k);
  text(a.sign ? 'Signed ' + nice(a.sign.at) : 'For signature', W - M, top - 20, 9, { right: 1, c: MUTE });
  y = top - 84;
  text(a.name, M, y, 27, { b: 1 });
  y -= 21;
  text('Draft terms. The lawyer sets the final words.', M, y, 9.5, { c: JAC, b: 1 });
  let no = 0;
  const head = (t, need = 90) => {
    y -= 34;
    if (y < need + 70) fresh();
    text(++no + '.', M, y, 14, { b: 1, c: JAC });
    text(t, M + 24, y, 14, { b: 1 });
    y -= 10;
    rule(y);
  };
  const mid = W / 2 + 10;
  head('Who it is between');
  y -= 20;
  for (const [x, t, u] of [
    [M, 'Halisi', 'Nairobi, Kenya'],
    [mid, who(a), role(a)],
  ]) {
    text(t, x, y, 12, { b: 1 });
    text(u, x, y - 14, 9.5, { c: MUTE });
  }
  y -= 18;
  for (const [h, k_, l] of parts(a)) {
    head(h);
    if (k_ === 'rows')
      for (const [x, t] of l) {
        if (y < 90) fresh();
        y -= 19;
        text(x, M, y, 10.5, { c: MUTE });
        if (wide(t, 10.5, 1) > 300) {
          y -= 15;
          para(t, M + 24, W - 2 * M - 24, 10.5, 14.5);
        } else text(t, W - M, y, 10.5, { right: 1, b: 1 });
        y -= 8;
        rule(y);
      }
    else if (k_ === 'diff')
      for (const [x, f_, t] of l) {
        if (y < 130) fresh();
        y -= 20;
        text(x, M, y, 10.5, { b: 1 });
        y -= 15;
        para('Was: ' + f_, M, W - 2 * M, 10, 14, { c: MUTE });
        para('Now: ' + t, M, W - 2 * M, 10.5, 14, { b: 1 });
        rule(y + 4);
      }
    else {
      y -= 22;
      l.forEach(([x, t], i) => {
        if (y < 120) fresh();
        text(`${no}.${i + 1}`, M, y, 10, { c: JAC, b: 1 });
        text(x, M + 34, y, 11, { b: 1 });
        y -= 15.5;
        para(t, M + 34, W - 2 * M - 34, 10.5, 15.5);
        y -= 9;
      });
    }
  }
  head('Signatures', 140);
  y -= 74;
  let im = '';
  if (sig) {
    const w = Math.min(170, (52 * sig.w) / sig.h),
      h = (w * sig.h) / sig.w;
    c += `q ${n2(w)} 0 0 ${n2(h)} ${mid} ${n2(y + 5)} cm /Im Do Q\n`;
    im = `/XObject << /Im 5 0 R >>`;
  } else if (a.sign) text(a.sign.name, mid, y + 8, 17, { i: 1, c: '0.15 0.25 0.49' });
  text('Halisi', M, y + 8, 17, { i: 1, c: '0.15 0.25 0.49' });
  rule(y, M, mid - 24);
  rule(y, mid, W - M);
  for (const [x, t, u] of [
    [M, 'For Halisi', 'Sent ' + nice(a.at)],
    [mid, who(a), a.sign ? `${role(a)}, signed ${nice(a.sign.at)}` : 'Not signed yet'],
  ]) {
    text(t, x, y - 15, 10.5, { b: 1 });
    text(u, x, y - 29, 9.5, { c: MUTE });
  }
  pages.push(c);
  const code = a.sign?.code || (await codeOf(a)),
    obj = [
      '<< /Type /Catalog /Pages 2 0 R >>',
      `<< /Type /Pages /Count ${pages.length} /Kids [${pages.map((_, i) => `${6 + i * 2} 0 R`).join(' ')}] >>`,
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
      '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
      sig
        ? `<< /Type /XObject /Subtype /Image /Width ${sig.w} /Height ${sig.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${sig.d.length} >>\nstream\n${sig.d}\nendstream`
        : '<< >>',
    ];
  pages.forEach((p, i) => {
    c = '';
    text(`Halisi Spaces, ${a.prop}${code ? '   Document code ' + code : ''}`, M, 32, 8, { c: MUTE });
    text(`Page ${i + 1} of ${pages.length}`, W - M, 32, 8, { right: 1, c: MUTE });
    p += c;
    obj.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Contents ${7 + i * 2} 0 R /Resources << /Font << /R 3 0 R /B 4 0 R /I << /Type /Font /Subtype /Type1 /BaseFont /Times-Italic /Encoding /WinAnsiEncoding >> >> ${im} >> >>`,
      `<< /Length ${p.length} >>\nstream\n${p}\nendstream`,
    );
  });
  let f = '%PDF-1.4\n%\xe2\xe3\xcf\xd3\n';
  const at = obj.map((o, i) => {
    const w = f.length;
    f += `${i + 1} 0 obj\n${o}\nendobj\n`;
    return w;
  });
  const x = f.length;
  f += `xref\n0 ${obj.length + 1}\n0000000000 65535 f \n${at.map((o) => String(o).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size ${obj.length + 1} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF`;
  return new Blob([Uint8Array.from(f, (ch) => ch.charCodeAt(0))], { type: 'application/pdf' });
}
