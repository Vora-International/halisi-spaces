// The space as a building, drawn at its real scale. A bigger number is a bigger building, and then a different one:
// a container, a lock-up store, a steel godown. A kiosk, a shop, a showroom. A room, a floor, an office block.
// It is a flat drawing: points in metres are turned a little and written as SVG. No 3D engine.
const INK = '#14121a',
  JAC = '#5a3fd0',
  GLASS = '#cfe0ee',
  // top, front and side of a thing. The light comes from the upper right, so the side is the dark one
  STEEL = ['#f1eff6', '#dcd8e6', '#2d2a37'],
  WALL = ['#faf9fc', '#eceaf2', '#c9c5d6'],
  BLUE = ['#7a63e0', '#6a50d8', '#4630ab'],
  CARD = ['#ecd9bd', '#dcc39d', '#bfa37b'],
  GREY = ['#e2dfea', '#cbc7d6', '#a39eb2'];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// what stands at this size
export function kind(size, type) {
  if (type === 'Godown')
    return size < 140
      ? ['box', 'Small container']
      : size <= 200
        ? ['box', '20 ft container']
        : size <= 400
          ? ['box', '40 ft container']
          : size < 2000
            ? ['store', 'Lock-up store']
            : size < 15000
              ? ['steel', 'Steel godown']
              : ['steel', 'Large godown'];
  if (type === 'Shop')
    return size <= 150
      ? ['kiosk', 'Kiosk']
      : size < 1500
        ? ['shop', 'Shop']
        : size < 6000
          ? ['shop', 'Showroom']
          : ['block', size < 20000 ? 'Shopping block' : 'Mall'];
  return size <= 400
    ? ['room', 'One room']
    : size < 6000
      ? ['room', 'Office floor']
      : ['block', size < 25000 ? 'Office block' : 'Office tower'];
}
export function built(size, type, fresh) {
  const [k, name] = kind(size, type),
    m2 = size * 0.0929;
  let out = '',
    x0 = 1e9,
    x1 = -1e9,
    y0 = 1e9,
    y1 = -1e9;
  // metres to paper
  const P = (x, y, z = 0) => {
    const a = x * 0.819 - y * 0.574,
      b = -(x * 0.287 + y * 0.41 + z * 0.866);
    x0 = Math.min(x0, a);
    x1 = Math.max(x1, a);
    y0 = Math.min(y0, b);
    y1 = Math.max(y1, b);
    return `${a.toFixed(2)} ${b.toFixed(2)}`;
  };
  const path = (d, fill, line = 'none', w = 1, more = '') =>
      (out += `<path d="${d}" fill="${fill}" stroke="${line}" stroke-width="${w}" ${more}/>`),
    face = (pts, fill, line, w, more) =>
      path('M' + pts.map((q) => P(...q)).join('L') + 'z', fill, line, w, more),
    lines = (list, c, w = 1, more = '') =>
      list.length && path(list.map(([a, b]) => `M${P(...a)}L${P(...b)}`).join(''), 'none', c, w, more),
    // flat panels on the two walls we can see
    front = (x, z, a, c, fill, line, w, y = 0) =>
      face(
        [
          [x, y, z],
          [x + a, y, z],
          [x + a, y, z + c],
          [x, y, z + c],
        ],
        fill,
        line,
        w,
      ),
    side = (y, z, b, c, fill, line, w, x = 0) =>
      face(
        [
          [x, y, z],
          [x, y + b, z],
          [x, y + b, z + c],
          [x, y, z + c],
        ],
        fill,
        line,
        w,
      ),
    top = (x, y, z, a, b, fill, line, w) =>
      face(
        [
          [x, y, z],
          [x + a, y, z],
          [x + a, y + b, z],
          [x, y + b, z],
        ],
        fill,
        line,
        w,
      ),
    box = (x, y, z, a, b, c, [t, f, s], line, w) => {
      side(y, z, b, c, s, line, w, x);
      front(x, z, a, c, f, line, w, y);
      top(x, y, z + c, a, b, t, line, w);
    },
    // evenly spaced marks, as many as fit
    marks = (len, step) => {
      const n = Math.max(1, Math.round(len / step));
      return [...Array(n + 1)].map((_, i) => (len * i) / n);
    },
    shade = (a, b, h) => {
      const s = h * 0.55,
        t = h * 0.2;
      face(
        [
          [0, 0],
          [a, 0],
          [a + s, t],
          [a + s, b + t],
          [s, b + t],
          [0, b],
        ],
        'rgba(27,20,64,.17)',
      );
    };
  // ---- things people know the size of
  const wheel = (x, y, r) => {
      const c = P(x, y, r).split(' ');
      out += `<ellipse cx="${c[0]}" cy="${c[1]}" rx="${(r * 0.82).toFixed(2)}" ry="${(r * 0.95).toFixed(2)}" fill="${INK}"/><ellipse cx="${c[0]}" cy="${c[1]}" rx="${(r * 0.38).toFixed(2)}" ry="${(r * 0.44).toFixed(2)}" fill="#bbb6c8"/>`;
    },
    person = (x, y, coat = JAC) => {
      const [a, b] = P(x, y).split(' ').map(Number);
      P(x, y, 1.8);
      out += `<g transform="translate(${a} ${b})"><ellipse rx=".42" ry=".16" cx=".12" fill="rgba(20,18,26,.16)"/><path d="M-.2 0L-.15-.78H.17L.22 0H.06L.01-.62L-.05 0z" fill="${INK}"/><path d="M-.25-.72Q-.27-1.28 0-1.28T.27-.72z" fill="${coat}"/><circle cy="-1.42" r=".135" fill="#6b4632"/></g>`;
    },
    car = (x, y, c = GREY) => {
      face(
        [
          [x, y],
          [x + 4.5, y],
          [x + 5, y + 0.3],
          [x + 5, y + 2],
          [x, y + 1.8],
        ],
        'rgba(20,18,26,.13)',
      );
      box(x, y, 0.35, 4.3, 1.75, 0.55, c);
      box(x + 0.9, y + 0.12, 0.9, 2.3, 1.5, 0.52, [c[0], '#3b3748', '#26232f']);
      wheel(x + 0.85, y, 0.34);
      wheel(x + 3.45, y, 0.34);
    },
    lorry = (x, y) => {
      face(
        [
          [x, y],
          [x + 9, y],
          [x + 10.4, y + 0.6],
          [x + 10.4, y + 2.9],
          [x, y + 2.4],
        ],
        'rgba(20,18,26,.13)',
      );
      box(x + 2.2, y, 0.95, 6.6, 2.4, 2.5, WALL);
      lines(
        marks(6.6, 1.1).map((i) => [
          [x + 2.2 + i, y, 0.95],
          [x + 2.2 + i, y, 3.45],
        ]),
        '#d6d2e0',
        0.6,
      );
      box(x, y + 0.05, 0.55, 2, 2.3, 2.1, BLUE);
      side(y + 0.25, 1.55, 1.9, 0.85, '#26232f', 'none', 0, x);
      front(x + 0.35, 1.55, 1, 0.8, '#26232f', 'none', 0, y + 0.05);
      wheel(x + 1, y, 0.5);
      wheel(x + 6.5, y, 0.5);
      wheel(x + 7.7, y, 0.5);
    },
    tree = (x, y, h = 5) => {
      const [a, b] = P(x, y).split(' ').map(Number);
      P(x, y, h);
      const r = h * 0.27;
      out += `<ellipse cx="${a + r * 0.6}" cy="${b}" rx="${r * 1.1}" ry="${r * 0.35}" fill="rgba(20,18,26,.11)"/><path d="M${a} ${b}V${b - h * 0.45}" stroke="#6f5a4c" stroke-width="2" fill="none"/><circle cx="${a}" cy="${b - h * 0.58}" r="${r}" fill="#6f9a7c"/><circle cx="${a + r * 0.28}" cy="${b - h * 0.65}" r="${r * 0.66}" fill="#8db497"/>`;
    };
  const shutter = (x, w, h, up = 0) => {
    front(x, 0, w, h, '#1d1a25');
    front(x, h * up, w, h * (1 - up), JAC, INK, 0.7);
    lines(
      marks(h * (1 - up), 0.32)
        .slice(1, -1)
        .map((i) => [
          [x, 0, h * up + i],
          [x + w, 0, h * up + i],
        ]),
      'rgba(255,255,255,.28)',
      0.6,
    );
  };
  let L,
    W,
    H, // to the top of the wall
    gap = 2; // room kept in front for people and cars
  // ---- the buildings
  if (k === 'box') {
    W = 2.44;
    L = m2 / W;
    H = 2.6;
    shade(L, W, H);
    box(0, 0, 0, L, W, H, BLUE, INK, 1);
    lines(
      marks(L, 0.3)
        .slice(1, -1)
        .map((i) => [
          [i, 0, 0.16],
          [i, 0, H - 0.16],
        ]),
      'rgba(20,18,26,.32)',
      1,
    );
    lines(
      marks(L, 0.6)
        .slice(1, -1)
        .map((i) => [
          [i, 0.1, H],
          [i, W - 0.1, H],
        ]),
      'rgba(20,18,26,.14)',
      1,
    );
    // the doors, with their locking bars
    lines(
      [
        [
          [0, W / 2, 0.1],
          [0, W / 2, H - 0.1],
        ],
      ],
      INK,
      1.2,
    );
    lines(
      [0.35, 0.95, 1.49, 2.09].map((y) => [
        [0, y, 0.12],
        [0, y, H - 0.12],
      ]),
      '#cfc7f7',
      1.4,
    );
    lines(
      [0.35, 1.49].map((y) => [
        [0, y, 1.1],
        [0, y + 0.5, 1.1],
      ]),
      '#cfc7f7',
      1.8,
    );
    person(Math.min(L * 0.7, 4.4), -1.1, INK);
  } else if (k === 'store') {
    W = Math.sqrt(m2 / 1.6);
    L = m2 / W;
    H = 3.7;
    shade(L, W, H);
    box(0, 0, 0, L, W, H, WALL, INK, 1);
    // an iron roof with a little fall to the front
    face(
      [
        [-0.3, -0.5, H],
        [L + 0.3, -0.5, H],
        [L + 0.3, W + 0.2, H + 0.9],
        [-0.3, W + 0.2, H + 0.9],
      ],
      STEEL[0],
      INK,
      1,
    );
    face(
      [
        [-0.02, 0, H],
        [-0.02, W, H],
        [-0.02, W, H + 0.85],
      ],
      WALL[2],
    );
    lines(
      marks(L + 0.6, 0.55)
        .slice(1, -1)
        .map((i) => [
          [i - 0.3, -0.5, H],
          [i - 0.3, W + 0.2, H + 0.9],
        ]),
      '#cdc8da',
      0.7,
    );
    face(
      [
        [-0.3, -0.5, H],
        [L + 0.3, -0.5, H],
        [L + 0.3, -0.5, H - 0.16],
        [-0.3, -0.5, H - 0.16],
      ],
      '#bdb8cb',
      INK,
      0.7,
    );
    const n = Math.max(1, Math.floor(L / 4.4)),
      s = L / n;
    for (let i = 0; i < n; i++) shutter(i * s + (s - 3) / 2, 3, 2.8, i === (n > 1 ? 1 : 0) ? 0.62 : 0);
    if (W > 5) for (const y of marks(W, 4).slice(0, -1)) side(y + 1.2, 2.1, 1.2, 0.8, '#4b475a', INK, 0.6);
    person(L * 0.62, -1.4, INK);
    if (L > 9) {
      car(L * 0.12, -4.2);
      gap = 5.2;
    }
  } else if (k === 'steel') {
    W = Math.sqrt(m2 / 1.5);
    L = m2 / W;
    H = clamp(5 + W / 9, 5.5, 10);
    const spans = Math.ceil(W / 32),
      w = W / spans,
      rise = clamp(w * 0.13, 1.6, 4),
      R = H + rise,
      n = clamp(Math.round(L / 6.5), 4, 11), // bays
      b = L / n,
      shut = Math.max(1, Math.round(n * 0.38)), // bays with their sheets on
      cut = shut * b,
      rib = Math.max(0.6, L / 70);
    shade(L, W, H);
    top(0, 0, 0, L, W, '#e7e4ee', INK, 1);
    // inside: the far wall, then goods, then the frame bay by bay towards us
    side(0, 0, W, H, '#dedae8', 'none', 0, L);
    front(cut, 0, L - cut, H, '#d3cfdf', 'none', 0, W);
    const tall = Math.min(4, Math.floor((H - 1.2) / 1.25));
    for (let i = n - 1; i >= shut; i--) {
      const x = i * b,
        deep = Math.min(w, 30);
      for (let y = deep - 2.6, r = 0; y > 1.8; y -= 3.4, r++)
        for (let a = Math.floor((b - 1.6) / 1.5) - 1; a >= 0; a--) {
          const up = 1 + ((i * 7 + r * 5 + a * 3) % tall);
          box(
            x + 0.8 + a * 1.5,
            y,
            0,
            1.25,
            1.5,
            up * 1.25,
            (i + r + a) % 5 ? CARD : BLUE,
            'rgba(20,18,26,.3)',
            0.5,
          );
          lines(
            [...Array(up - 1)].map((_, j) => [
              [x + 0.8 + a * 1.5, y, (j + 1) * 1.25],
              [x + 2.05 + a * 1.5, y, (j + 1) * 1.25],
            ]),
            'rgba(20,18,26,.28)',
            0.5,
          );
        }
      const f = x + b;
      lines(
        [
          [
            [f, 0, 0],
            [f, 0, H],
          ],
          [
            [f, 0, H],
            [f, w / 2, R],
          ],
        ],
        i === n - 1 ? '#4630ab' : JAC,
        i === n - 1 ? 2.4 : 3,
      );
      lines(
        [0.2, 0.4, 0.6, 0.8, 1].map((t) => [
          [x, (w / 2) * t, H + rise * t],
          [f, (w / 2) * t, H + rise * t],
        ]),
        '#7a63e0',
        1.3,
      );
    }
    lines(
      [0.36, 0.7, 1].map((t) => [
        [cut, 0, H * t],
        [L, 0, H * t],
      ]),
      '#7a63e0',
      1.5,
    );
    // roofs from the far span to the near one
    for (let s = spans - 1; s >= 0; s--) {
      const y = s * w,
        slope = (a, c, ya, yb, za, zb) => {
          face(
            [
              [a, ya, za],
              [c, ya, za],
              [c, yb, zb],
              [a, yb, zb],
            ],
            ya < yb && za < zb ? STEEL[0] : '#dfdbe8',
            INK,
            1,
          );
          lines(
            marks(c - a, rib)
              .slice(1, -1)
              .map((i) => [
                [a + i, ya, za],
                [a + i, yb, zb],
              ]),
            '#cbc6d8',
            0.6,
          );
        };
      slope(-0.3, L + 0.3, y + w / 2, y + w + 0.2, R, H);
      slope(-0.3, s ? L + 0.3 : cut, y - 0.2, y + w / 2, H, R);
      face(
        [
          [0, y, 0],
          [0, y + w, 0],
          [0, y + w, H],
          [0, y + w / 2, R],
          [0, y, H],
        ],
        STEEL[2],
        INK,
        1,
      );
      lines(
        marks(w, Math.max(0.5, w / 34))
          .slice(1, -1)
          .map((i) => [
            [0, y + i, 0],
            [0, y + i, H + rise * (1 - Math.abs(i / (w / 2) - 1))],
          ]),
        'rgba(255,255,255,.13)',
        0.7,
      );
    }
    front(0, 0, cut, H, STEEL[1], INK, 1);
    lines(
      marks(cut, rib)
        .slice(1, -1)
        .map((i) => [
          [i, 0, 0],
          [i, 0, H],
        ]),
      '#c3bed1',
      0.6,
    );
    const dw = Math.min(4, b * 0.62),
      dh = Math.min(4.4, H * 0.7);
    for (let i = 0; i < shut; i++) shutter(i * b + (b - dw) / 2, dw, dh, i === shut - 1 ? 0.6 : 0);
    // the near frame, over everything
    lines(
      [...Array(n - shut + 1)].map((_, i) => [
        [cut + i * b, 0, 0],
        [cut + i * b, 0, H],
      ]),
      JAC,
      3,
    );
    person(cut * 0.96, -2, INK);
    lorry(cut + b * 0.5, -5.2);
    if (L > 38) lorry(cut + b * 0.5 + 14, -5.2);
    gap = 7;
  } else if (k === 'kiosk' || k === 'shop') {
    W = Math.sqrt(m2 / (k === 'kiosk' ? 1.3 : 1.4));
    L = m2 / W;
    H = k === 'kiosk' ? 2.7 : size < 1500 ? 3.8 : 5;
    shade(L, W, H);
    box(0, 0, 0, L, W, H, k === 'kiosk' ? BLUE : WALL, INK, 1);
    if (k === 'kiosk') {
      front(0.3, 1.05, L - 0.6, 1.1, '#26232f', INK, 0.8);
      // what is on the shelf
      for (let i = 0; i * 0.32 + 0.6 < L - 0.4; i++)
        front(0.45 + i * 0.32, 1.12, 0.2, 0.3 + (i % 3) * 0.1, ['#ecd9bd', '#cfc7f7', '#e0704a'][i % 3]);
      box(0.2, -0.32, 0.93, L - 0.4, 0.32, 0.1, WALL, INK, 0.7);
      side(0.35, 0.05, 0.85, 2, '#4630ab', INK, 0.8);
    } else {
      // the parapet hides a flat roof
      top(0.25, 0.25, H, L - 0.5, W - 0.5, '#d9d5e2');
      if (L > 7) box(L * 0.6, W * 0.55, H, 1.6, 1.1, 0.9, GREY, INK, 0.6);
      front(0, H - 0.95, L, 0.95, JAC, INK, 0.8);
      const n = Math.max(2, Math.round(L / 2.6)),
        s = (L - 0.5) / n,
        gh = H - 1.55;
      for (let i = 0; i < n; i++) {
        const x = 0.25 + i * s,
          door = i === Math.floor(n / 2);
        front(x + 0.1, door ? 0 : 0.4, s - 0.2, door ? gh + 0.4 : gh, GLASS, INK, 0.9);
        lines(
          [
            [
              [x + s * 0.28, 0, door ? 0.3 : 0.7],
              [x + s * 0.62, 0, gh * 0.95],
            ],
          ],
          'rgba(255,255,255,.75)',
          2,
        );
        if (door)
          lines(
            [
              [
                [x + s / 2, 0, 0],
                [x + s / 2, 0, gh + 0.4],
              ],
            ],
            INK,
            0.9,
          );
      }
      if (W > 4)
        for (const y of marks(W, 3.4).slice(0, -1)) side(y + 0.9, 1.2, 1.5, 1.2, '#9fb4c6', INK, 0.7);
    }
    // a striped awning over the front
    const ah = k === 'kiosk' ? 2.35 : H - 1,
      ad = k === 'kiosk' ? 0.8 : 1.3,
      drop = k === 'kiosk' ? 0.3 : 0.55;
    if (size < 3000) {
      marks(L, k === 'kiosk' ? 0.32 : 0.6).forEach((a, i, l) => {
        if (i === l.length - 1) return;
        const c = i % 2 ? '#fff' : k === 'kiosk' ? '#e0704a' : '#7a63e0';
        face(
          [
            [a, 0, ah],
            [l[i + 1], 0, ah],
            [l[i + 1], -ad, ah - drop],
            [a, -ad, ah - drop],
          ],
          c,
        );
        face(
          [
            [a, -ad, ah - drop],
            [l[i + 1], -ad, ah - drop],
            [l[i + 1], -ad, ah - drop - 0.18],
            [a, -ad, ah - drop - 0.18],
          ],
          c,
        );
      });
      face(
        [
          [0, 0, ah],
          [L, 0, ah],
          [L, -ad, ah - drop],
          [0, -ad, ah - drop],
        ],
        'none',
        INK,
        0.8,
      );
    }
    person(L * 0.78, -1.7, INK);
    if (size >= 700) {
      person(L * 0.86, -1.9);
      car(L * 0.06, -4.6, BLUE);
      gap = 5.6;
      if (L > 15) car(L * 0.06 + 6, -4.6);
    }
  } else if (k === 'room') {
    W = Math.sqrt(m2 / 1.5);
    L = m2 / W;
    H = 2.8;
    shade(L, W, 0.6);
    box(0, 0, -0.25, L, W, 0.25, ['#f3eee6', '#c9c5d6', '#aaa5b9'], INK, 1);
    // the two far walls, with windows
    side(0, 0, W, H, '#e4e1ec', INK, 1, L);
    front(0, 0, L, H, '#f4f2f8', INK, 1, W);
    const wx = marks(L, 2.8),
      wy = marks(W, 2.8);
    for (let i = 0; i < wx.length - 1; i++)
      front(wx[i] + 0.35, 0.95, wx[1] - 0.7, 1.35, GLASS, '#8f8a9e', 0.9, W);
    for (let i = 0; i < wy.length - 1; i++)
      side(wy[i] + 0.35, 0.95, wy[1] - 0.7, 1.35, '#bdd0e0', '#8f8a9e', 0.9, L);
    // desks from the far corner to the near one
    const nx = Math.max(1, Math.floor((L - 1) / 2.5)),
      ny = Math.max(1, Math.floor((W - 0.9) / 2.7)),
      sx = (L - 0.6) / nx,
      sy = (W - 0.4) / ny;
    for (let j = ny - 1; j >= 0; j--)
      for (let i = nx - 1; i >= 0; i--) {
        const x = 0.4 + i * sx + (sx - 1.6) / 2,
          y = 0.3 + j * sy + Math.max(0.7, (sy - 0.8) / 2 + 0.3);
        if ((i * 5 + j * 3) % 11 === 7) {
          person(x + 0.8, y);
          continue;
        }
        box(x + 0.05, y + 0.05, 0, 0.06, 0.7, 0.7, GREY);
        box(x + 1.5, y + 0.05, 0, 0.06, 0.7, 0.7, GREY);
        box(x, y, 0.7, 1.6, 0.8, 0.05, ['#fff', '#d9d5e2', '#bbb6c8'], '#6d687c', 0.7);
        box(x + 0.45, y + 0.5, 0.78, 0.65, 0.05, 0.4, ['#4a4658', '#2d2a37', INK]);
        box(x + 0.55, y - 0.6, 0.42, 0.5, 0.48, 0.07, BLUE);
        box(x + 0.55, y - 0.66, 0.42, 0.5, 0.07, 0.55, BLUE);
      }
    // a low cut through the two near walls
    side(0, 0, W, 0.35, '#aaa5b9', INK, 1);
    front(0, 0, L, 0.35, '#d5d1de', INK, 1);
    top(0, 0, 0.35, L, 0.12, INK);
    top(0, 0, 0.35, 0.12, W, INK);
    gap = 1.2;
  } else {
    // floors on floors
    const shop = type === 'Shop',
      n = shop ? clamp(Math.round(size / 11000) + 1, 2, 4) : clamp(Math.round(size / 5500) + 1, 2, 9),
      fh = shop ? 4.6 : 3.5,
      plate = m2 / n;
    W = Math.sqrt(plate / 1.45);
    L = plate / W;
    H = n * fh + 0.8;
    shade(L, W, H * 0.8);
    top(-3, -3, 0, L + 6, W + 5, '#eeebf3');
    tree(L + 1.6, W * 0.8, 6);
    box(0, 0, 0, L, W, H, WALL, INK, 1);
    const bx = marks(L, 3.4),
      by = marks(W, 3.4);
    for (let f = 0; f < n; f++) {
      const z = f * fh + (f ? 1 : 0.3),
        h = fh - (f ? 1.35 : 0.65);
      front(0.4, z, L - 0.8, h, f ? GLASS : '#b8cfe0', INK, 0.8);
      side(0.4, z, W - 0.8, h, '#7d94a8', INK, 0.8);
      lines(
        bx.slice(1, -1).map((x) => [
          [x, 0, z],
          [x, 0, z + h],
        ]),
        '#fff',
        1.3,
      );
      lines(
        by.slice(1, -1).map((y) => [
          [0, y, z],
          [0, y, z + h],
        ]),
        '#dcd8e6',
        1.1,
      );
      // light on the glass
      lines(
        bx.slice(0, -1).flatMap((x, i) =>
          (i * 3 + f * 2) % 4
            ? []
            : [
                [
                  [x + 1, 0, z + 0.3],
                  [x + 2.1, 0, z + h - 0.3],
                ],
              ],
        ),
        'rgba(255,255,255,.8)',
        1.6,
      );
    }
    // one bay of the front stands out: the way in
    const ex = L * 0.42,
      ew = Math.min(6, L * 0.24);
    box(ex, -1.1, 0, ew, 1.1, H + 0.9, BLUE, INK, 1);
    for (let f = 0; f < n; f++)
      front(
        ex + 0.6,
        f * fh + (f ? 0.9 : 0),
        ew - 1.2,
        fh - (f ? 1.3 : 0.9),
        f ? '#cfc7f7' : '#26232f',
        INK,
        0.7,
        -1.1,
      );
    top(0.4, 0.4, H, L - 0.8, W - 0.8, '#dedae7');
    box(L * 0.7, W * 0.5, H, 3, 2.2, 1.5, GREY, INK, 0.7);
    box(L * 0.15, W * 0.45, H, 2, 1.8, 1.1, GREY, INK, 0.7);
    box(ex, -1.1, H, ew, 1.1, 0.9, BLUE, INK, 1);
    person(ex + ew * 0.5, -2.6, INK);
    person(ex + ew * 0.5 + 1, -2.9);
    for (let i = 0, x = L * 0.02; i < 6 && x + 4.5 < ex - 1; i++, x += 5.6) car(x, -6, i % 2 ? GREY : BLUE);
    for (let i = 0, x = ex + ew + 1.5; i < 6 && x + 4.5 < L + 2; i++, x += 5.6)
      car(x, -6, i % 2 ? WALL : GREY);
    tree(-1.8, W * 0.3, 5);
    tree(-1.8, W * 0.75, 6);
    gap = 7.6;
  }
  // ---- the measurements
  const e = Math.max(0.5, L * 0.02),
    o = Math.max(1.2, L * 0.05),
    g = gap + e;
  const dim = (a, b, t) => {
    lines([[a, b]], '#8c879b', 1);
    lines(
      [a, b].map((q) => [
        [q[0] - t[0], q[1] - t[1], q[2] - t[2]],
        [q[0] + t[0], q[1] + t[1], q[2] + t[2]],
      ]),
      INK,
      1.4,
    );
  };
  const dash = 'stroke-dasharray="2 3"';
  lines(
    [
      [
        [0, 0, 0],
        [0, -g, 0],
      ],
      [
        [L, 0, 0],
        [L, -g, 0],
      ],
    ],
    '#b9b4c6',
    0.8,
    dash,
  );
  dim([0, -g, 0], [L, -g, 0], [0, e * 0.7, 0]);
  dim([-o, 0, 0], [-o, W, 0], [e * 0.7, 0, 0]);
  dim([-o, W + e, 0], [-o, W + e, H], [e * 0.6, 0, 0]);
  const at = (...q) =>
      P(...q)
        .split(' ')
        .map(Number),
    say = [
      [at(L / 2, -g, 0), L, 9, 19, 'start'],
      [at(-o, W / 2, 0), W, -9, 17, 'end'],
      [at(-o, W + e, H / 2), H, -8, 5, 'end'],
    ];
  // ---- fit it on the paper. A small place stays small on the paper too
  const VW = 380,
    VH = 262,
    grow = 0.82 + 0.18 * clamp(Math.log(size / 100) / Math.log(120), 0, 1),
    s = Math.min((VW - 50) / (x1 - x0), (VH - 22) / (y1 - y0)) * grow,
    tx = VW / 2 + 12 - ((x0 + x1) / 2) * s,
    ty = VH / 2 - 3 - ((y0 + y1) / 2) * s,
    m = (v) => (v < 10 ? v.toFixed(1) : Math.round(v)) + ' m';
  return `<svg class="built${fresh ? ' new' : ''}" viewBox="0 0 ${VW} ${VH}" role="img" aria-label="${name}, about ${m(L)} by ${m(W)}, ${m(H)} high"><g transform="translate(${tx.toFixed(1)} ${ty.toFixed(1)}) scale(${s.toFixed(3)})" stroke-linejoin="round" stroke-linecap="round">${out}</g>${say
    .map(
      ([[x, y], v, dx, dy, a]) =>
        `<text x="${(tx + x * s + dx).toFixed(1)}" y="${(ty + y * s + dy).toFixed(1)}" text-anchor="${a}">${m(v)}</text>`,
    )
    .join('')}</svg>`;
}
