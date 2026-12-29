// The front building puts itself up with real gravity: each floor falls, hits the one below, bounces and settles.
// Every part is a flat picture made from one model, so a phone only moves pictures.
// Tap or click it and everything above your finger jumps, then falls back into place.
import { VW, VH, PARTS, WALKERS } from './parts.js';
import { sheets } from './sheet.js';
const G = 5200, // picture units per second squared
  STEP = 1 / 240,
  GROUND = 905;
// The street in front, in metres, as the camera sees it: u runs along the kerb, v away from it.
const TH = (31 * Math.PI) / 180,
  spot = (u, v) => {
    const far = 35 + u * Math.sin(TH) + v * Math.cos(TH);
    return {
      far,
      x: (-(u * Math.cos(TH) - v * Math.sin(TH)) * 1420) / far + 1119.0279,
      y: (2.4 * 1420) / far + 807.8286,
    };
  };
export async function house(box, still) {
  const small = box.clientWidth * Math.min(devicePixelRatio, 3) < 1250 ? '-m' : '';
  const parts = PARTS.map(([name, file, x, y, w, h]) => {
    const el = new Image();
    el.src = `/img/build/${file}${small}.webp`;
    el.alt = '';
    el.draggable = false;
    el.style.cssText = `left:${(x / VW) * 100}%;top:${(y / VH) * 100}%;width:${(w / VW) * 100}%;height:${(h / VH) * 100}%`;
    return { el, name, x, y, w, h, up: Math.max(0, GROUND - y - h) };
  });
  const people = WALKERS.map((p) => {
    const el = document.createElement('i');
    el.className = 'walker';
    el.style.cssText = `width:${(p.w / VW) * 100}%;height:${(p.h / VH) * 100}%;background-size:${p.n * 100}% 100%`;
    return { ...p, el, far: spot(p.at, p.v).far };
  });
  // the pencil setting-out goes down first, before any picture has arrived, and the building lands on it
  const sketch = document.createElement('div');
  sketch.className = 'sh setout';
  sketch.dataset.sheet = 'hero';
  box.replaceChildren(sketch);
  await sheets(box);
  await Promise.all(parts.map((p) => p.el.decode().catch(() => {})));
  box.append(...parts.map((p) => p.el), ...people.map((p) => p.el));
  const stand = (p, u, time) => {
    const k = box.clientWidth / VW,
      s = spot(u, p.v),
      z = p.far / s.far,
      i = Math.floor((time / p.stride) * p.n) % p.n;
    p.el.style.transform = `translate(${((s.x - p.fx * z) * k).toFixed(2)}px,${((s.y - p.fy * z) * k).toFixed(2)}px) scale(${z.toFixed(4)})`;
    if (i !== p.i) p.el.style.backgroundPositionX = `${((p.i = i) / (p.n - 1)) * 100}%`;
  };
  if (still) {
    people.forEach((p) => {
      p.el.style.backgroundImage = `url(/img/build/${p.file}${small}.webp)`;
      stand(p, p.from, 0);
    });
    return { start() {} };
  }
  const all = (n) => parts.filter((p) => p.name === n),
    floors = all('floor').reverse(), // drawn top first, so each floor hides the underside of the one above
    walls = all('walls')[0],
    roof = all('roof')[0],
    tower = all('tower')[0],
    canopy = all('canopy')[0],
    doors = all('door'),
    trees = [...all('far'), ...all('tree')];
  // things that fall. "on" is what they land on
  const body = (p, at, on, from = -640) => Object.assign(p, { at, on, d: from, v: 0, live: false });
  body(walls, 0.2, null);
  body(roof, 0.62, walls);
  floors.forEach((f, i) => body(f, 0.42 + i * 0.17, floors[i - 1] || null));
  body(tower, 1.62, null, -760);
  trees.forEach((p, i) => Object.assign(p, { at: 1.75 + i * 0.12, s: 0, sv: 0 }));
  // the frame gives a little when something lands on it
  const give = { office: { s: 0, v: 0 }, shed: { s: 0, v: 0 }, tower: { s: 0, v: 0 } },
    ease = (v) => 1 - (1 - Math.min(1, Math.max(0, v))) ** 3;
  let t = -0.7, // time for the pencil lines
    last = 0,
    raf = 0,
    begun = false,
    street = 0,
    seen = true;
  const land = (p, hit) => {
    const g = p === tower ? give.tower : p === walls || p === roof ? give.shed : give.office;
    g.v += hit * 0.00026;
  };
  const fall = (p, dt) => {
    if (t < p.at) return true;
    p.live = true;
    p.v += G * dt;
    p.d += p.v * dt;
    const stop = p.on ? Math.min(0, p.on.d) : 0;
    if (p.d < stop) return true;
    const hit = p.v - (p.on ? p.on.v : 0);
    p.d = stop;
    if (hit > 90) land(p, hit);
    if (p.on && p.on.d < -0.5) p.on.v += hit * 0.3;
    p.v = hit > 150 ? -hit * 0.27 : p.on ? p.on.v : 0;
    return Math.abs(p.v) > 1;
  };
  const tick = (dt) => {
    t += dt;
    let busy = t < 4;
    for (const p of [walls, roof, ...floors, tower]) busy = fall(p, dt) || busy;
    for (const g of Object.values(give)) {
      g.v += (-1500 * g.s - 26 * g.v) * dt;
      g.s += g.v * dt;
      busy = Math.abs(g.s) + Math.abs(g.v) > 0.001 || busy;
    }
    for (const p of trees) {
      if (t < p.at) continue;
      p.sv += (150 * (1 - p.s) - 11 * p.sv) * dt;
      p.s += p.sv * dt;
      busy = Math.abs(1 - p.s) + Math.abs(p.sv) > 0.002 || busy;
    }
    return busy;
  };
  const draw = () => {
    const k = box.clientWidth / VW,
      put = (p, d, g, o = 1) => {
        const s = g ? g.s : 0;
        p.el.style.transform = `translateY(${((d + p.up * s) * k).toFixed(2)}px) scaleY(${(1 - s).toFixed(4)})`;
        p.el.style.opacity = o;
      },
      shown = (p) => (p.live ? Math.min(1, (t - p.at) / 0.12) : 0);
    floors.forEach((p) => put(p, p.d, give.office, shown(p)));
    put(walls, walls.d, give.shed, shown(walls));
    put(roof, roof.d, give.shed, shown(roof));
    put(tower, tower.d, give.tower, shown(tower));
    // doors roll down once the walls stand
    doors.forEach((p, i) => {
      const o = ease((t - 1.05 - i * 0.13) / 0.5);
      p.el.style.transform = `translateY(${((walls.d + p.up * give.shed.s) * k).toFixed(2)}px)`;
      p.el.style.clipPath = o < 1 ? `inset(0 0 ${(1 - o) * 100}% 0)` : '';
      p.el.style.opacity = o > 0 ? 1 : 0;
    });
    const c = ease((t - 2) / 0.45);
    canopy.el.style.transform = `translate(${(1 - c) * 60 * k}px,${floors[0].d * k}px)`;
    canopy.el.style.opacity = c;
    trees.forEach((p) => {
      p.el.style.transform = `scale(${Math.max(0, p.s * 0.6 + 0.4 * Math.min(1, p.s)).toFixed(4)},${Math.max(0, p.s).toFixed(4)})`;
      p.el.style.opacity = p.s > 0.02 ? 1 : 0;
    });
    all('ground')[0].el.style.opacity = ease(t / 0.55);
    all('shade')[0].el.style.opacity = ease((t - 1.9) / 0.5);
  };
  // people cross the pavement at the speed they were recorded walking, and fade at both ends
  const walk = (dt) => {
    street += dt;
    for (const p of people) {
      const long = p.b - p.a,
        gone = p.way > 0 ? p.from - p.a : p.b - p.from,
        way = (gone + street * p.speed) % long,
        u = p.way > 0 ? p.a + way : p.b - way;
      stand(p, u, street);
      p.el.style.opacity = Math.min(1, way / 1.6, (long - way) / 1.6, street / 0.7).toFixed(3);
    }
  };
  let left = 0,
    building = true;
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (building) {
      left += dt * 1.45;
      while (left >= STEP) {
        building = tick(STEP);
        left -= STEP;
      }
      draw();
    }
    if (t > 2.6) walk(dt);
    raf = building || seen ? requestAnimationFrame(frame) : 0;
  };
  // the people come last, so their pictures never hold up the building
  const bring = () =>
    people.forEach((p) => (p.el.style.backgroundImage = `url(/img/build/${p.file}${small}.webp)`));
  const run = () => {
    if (raf) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  };
  draw();
  people.forEach((p) => (p.el.style.opacity = 0));
  // nothing moves while nobody can see it
  new IntersectionObserver(([e]) => {
    seen = e.isIntersecting;
    if (seen && begun) run();
  }).observe(box);
  // a tap: the floor under the finger, and all above it, jump
  box.onpointerdown = (e) => {
    if (t < 3) return;
    const r = box.getBoundingClientRect(),
      x = ((e.clientX - r.left) / r.width) * VW,
      y = ((e.clientY - r.top) / r.height) * VH;
    if (y < 90 || y > 960) return;
    if (x > 645 && x < 800) {
      tower.v = -1050;
    } else if (x < 645) {
      walls.v = y > 700 ? -620 : 0;
      roof.v = -900;
    } else {
      const i = Math.max(
        0,
        floors.findIndex((f) => y > f.y + f.h * 0.35 && y < f.y + f.h),
      );
      floors.forEach((f, n) => n >= i && (f.v = -640 - (n - i) * 170));
    }
    trees.forEach((p) => (p.sv -= 1.6));
    building = true;
    run();
  };
  return {
    start() {
      if (begun) return;
      begun = true;
      setTimeout(bring, 700);
      run();
    },
    // for the tests
    state: () => ({ t, floors: floors.map((f) => +f.d.toFixed(1)), moving: building, street }),
  };
}
