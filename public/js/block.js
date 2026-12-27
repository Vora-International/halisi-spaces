// The landlord's building in 3D: stone ends, plaster front, doors on hinges, a room behind each one.
// The colour of a door says who has paid. When a payment comes in, the door opens, changes and closes.
// Repeated parts (doors, bars, windows, rails) are each drawn in one go, so phones can keep up.
import * as T from '../vendor/three.module.min.js';
import { PREVIEW, fade, live, weather } from './sky.js';
import { clamp, smooth, rnd, rect, path, shape, slab, move, boxMap, join, picture, room } from './kit.js';
import { yard } from './yard.js';
export const COL = { paid: '#ffffff', part: '#f0a51e', owing: '#c01f2e', empty: '#3c353d', due: '#a89c93' };
const light = (s) => s === 'paid' || s === 'part' || s === 'due';
// opts.from: the colours before the last change. opts.month: play a month of payments once.
// opts.onPaid(n): doors settled so far. opts.site: what stands around the building.
export function block(
  host,
  {
    units,
    floors,
    per,
    status,
    pick,
    selected,
    spin,
    from,
    month,
    onPaid,
    onPart, // a tank, the panels, the pole: called with its name
    name = '',
    site = {},
    calm = false, // the front page: no numbers and no small life
    words = true, // one line that says the place, the time and the weather
    mode: asked = 'Live', // or one of PREVIEW, to look at the building in other weather
    kind = 'flats',
    town = 'nairobi',
    lift = 0,
  },
) {
  // kind 'houses' is a compound of separate bungalows. lift leaves room for words in the sky.
  const houses = kind === 'houses',
    rows = houses ? Math.max(1, Math.round(Math.sqrt(units.length / 2.2))) : 1,
    GX = 2.15,
    GZ = 3;
  if (houses) {
    per = Math.ceil(units.length / rows);
    floors = 1;
  }
  const still = matchMedia('(prefers-reduced-motion:reduce)').matches,
    lite = Math.min(innerWidth, innerHeight) < 700,
    r = new T.WebGLRenderer({ antialias: true, alpha: true }),
    cv = r.domElement;
  r.setPixelRatio(Math.min(devicePixelRatio, lite ? 1.5 : 2));
  r.debug.checkShaderErrors = false; // the check makes the page wait
  r.shadowMap.enabled = true;
  r.shadowMap.autoUpdate = false;
  r.shadowMap.type = T.PCFShadowMap;
  r.toneMapping = T.NeutralToneMapping;
  const scene = document.createElement('div');
  scene.className = 'scene';
  scene.append(cv);
  host.append(scene);
  cv.setAttribute('aria-label', '3D view of the building. The same units are listed beside it.');
  cv.setAttribute('role', 'img');
  const sc = new T.Scene(),
    cam = new T.PerspectiveCamera(26, 1, 0.1, 300),
    g = new T.Group(),
    aniso = Math.min(8, r.capabilities.getMaxAnisotropy()),
    loader = new T.TextureLoader(),
    maps = {};
  sc.add(g);
  let dirty = true,
    alive = true;
  // The building shows at once in plain colours. Each picture is added when it arrives.
  const tex = (m, slot, n, colour, k = 1) => {
    const t = (maps[n] ||= loader.load(`img/tex/${n}${lite ? '-m' : ''}.webp`, () => {
      if (!alive) return t.dispose();
      for (const f of t.userData.ready) f();
      dirty = true;
    }));
    t.userData.ready ||= [];
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.anisotropy = aniso;
    t.repeat.set(k, k);
    if (colour) t.colorSpace = T.SRGBColorSpace;
    t.userData.ready.push(() => {
      m[slot] = t;
      m.needsUpdate = true;
    });
    return t;
  };
  const std = (o) => new T.MeshStandardMaterial(o),
    rough = (n, o, k, bump = 1) => {
      const m = std(o);
      m.normalScale = new T.Vector2(bump, bump);
      tex(m, 'map', n, true, k);
      tex(m, 'normalMap', n + '-n', false, k);
      tex(m, 'roughnessMap', n + '-r', false, k);
      return m;
    };
  const w = 1.25,
    h = 1.15,
    d = 2,
    W = houses ? per * GX : per * w,
    SW = houses ? w : W, // width of one wall
    FZ = ((rows - 1) / 2) * GZ,
    Hh = floors * h,
    F = d / 2 - 0.05, // face of the wall
    G0 = -Hh / 2 - 0.12, // the ground
    zR = d / 2 + 0.49; // the rail
  const M = {
    wall: calm
      ? rough('lime', { roughness: 1, color: '#eef0f3' }, 0.72, 0.9)
      : rough('plaster', { roughness: 1 }, 0.3, 0.8),
    stone: calm
      ? rough('lime', { roughness: 1, color: '#eef0f3' }, 0.72, 0.9)
      : rough('stone', { roughness: 1, color: '#fbf6f0' }, 0.95, 1.4),
    conc: rough('concrete', { roughness: 1, color: '#efe6e0' }, 0.42, 0.7),
    trim: std({ color: '#e9ded5', roughness: 0.7 }),
    steel: std({ color: '#46434a', roughness: 0.55, metalness: 0.45 }),
    iron: std({ color: '#a9adb1', roughness: 0.5, metalness: 0.5 }),
    timber: std({ roughness: 0.65 }),
    tank: std({ color: '#17161a', roughness: 0.42 }),
    pvc: std({ color: '#4d86b8', roughness: 0.5 }),
    white: std({ color: '#f7f5f0', roughness: 0.5 }),
    pale: std({ color: '#f5f3ee', roughness: 0.35 }),
  };
  tex(M.steel, 'map', 'iron', true);
  tex(M.timber, 'map', 'wood', true);
  const sidePane = new T.MeshPhysicalMaterial({
    color: '#39454e',
    roughness: 0.08,
    clearcoat: 1,
    envMapIntensity: 1.4,
    emissive: '#ffb264',
    emissiveIntensity: 0,
  });
  // rain marks under every slab, dust near the floor, darker stains below the window sills
  const streaks = { value: null };
  loader.load(`img/tex/streaks${lite ? '-m' : ''}.webp`, (t) => {
    t.wrapS = t.wrapT = T.RepeatWrapping;
    maps.streaks = t;
    streaks.value = t;
    dirty = true;
  });
  const wet = { value: 0 }, // the walls
    damp = { value: 0 }, // the ground, which dries slowly
    sway = { t: { value: 0 }, wind: { value: 0 } },
    // a picture of the building upside down, as a puddle would see it
    pool = {
      seen: { value: null },
      at: { value: new T.Matrix4() },
      sky: { value: new T.Color() },
      t: { value: 0 },
      drops: { value: 0 },
    };
  let good = true; // false on a phone that struggles
  for (const m of [M.wall, M.stone])
    m.onBeforeCompile = (s) => {
      s.uniforms.streaks = streaks;
      s.uniforms.wet = wet;
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vAt;varying float vHigh;')
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>\nvAt=position;vHigh=(modelMatrix*vec4(position,1.)).y-(${G0.toFixed(3)});`,
        );
      s.fragmentShader = s.fragmentShader
        .replace(
          '#include <common>',
          '#include <common>\nvarying vec3 vAt;varying float vHigh;uniform sampler2D streaks;uniform float wet;',
        )
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
float up=clamp(vAt.y/${h.toFixed(3)}+.5,0.,1.);
float run=texture2D(streaks,vec2((vAt.x+vAt.z)*.16,up)).r;
diffuseColor.rgb*=mix(vec3(1.),mix(vec3(1.),vec3(.80,.74,.70)+.26*run,.9)*mix(.72,1.06,run),${calm ? '.28' : '1.'});
float sx=mod(vAt.x+${(SW / 2).toFixed(3)},${w.toFixed(3)})-${(w / 2).toFixed(3)};
float under=smoothstep(.06,.13,sx)*smoothstep(.57,.5,sx)*smoothstep(-.16,-.21,vAt.y)*smoothstep(-.62,-.24,vAt.y)*step(abs(vAt.x),${(SW / 2).toFixed(3)});
diffuseColor.rgb*=1.-under*${calm ? '.3' : '1.'}*(.12+.34*(1.-texture2D(streaks,vec2(vAt.x*.9,vAt.y*.35)).r));
diffuseColor.rgb*=1.-.34*wet*smoothstep(.34,.12,vHigh);`,
        );
    };
  // sky light, drawn here instead of downloaded
  const skyT = picture(256, 128, (x) => {
    const v = x.createLinearGradient(0, 0, 0, 128);
    v.addColorStop(0, '#8fb4de');
    v.addColorStop(0.47, '#f4f7fa');
    v.addColorStop(0.53, '#b79a86');
    v.addColorStop(1, '#8a6c5a');
    x.fillStyle = v;
    x.fillRect(0, 0, 256, 128);
    x.filter = 'blur(5px)';
    for (let i = 0; i < 26; i++) {
      x.fillStyle = `rgba(255,255,255,${0.25 + rnd(i) * 0.4})`;
      x.beginPath();
      x.ellipse(
        rnd(i + 0.2) * 256,
        18 + rnd(i + 0.4) * 36,
        14 + rnd(i + 0.6) * 22,
        3 + rnd(i + 0.8) * 5,
        0,
        0,
        7,
      );
      x.fill();
    }
  });
  skyT.mapping = T.EquirectangularReflectionMapping;
  sc.environment = skyT;
  sc.fog = new T.Fog(0xffffff, 10, 60);
  const hemi = new T.HemisphereLight(0xfffaf4, 0xd9bca6, 1),
    sun = new T.DirectionalLight(0xffffff, 3),
    span = Math.hypot(W, Hh + 3, houses ? rows * GZ : 0) / 2 + 2.8;
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(lite ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -span, bottom: -span, right: span, top: span, near: 1, far: 90 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.02;
  sc.add(hemi, sun);
  const at = (m, x = 0, y = 0, z = 0, p = g) => {
      m.position.set(x, y, z);
      p.add(m);
      return m;
    },
    mesh = (geo, m, shadow = true) => {
      const x = new T.Mesh(geo, m);
      x.castShadow = shadow;
      x.receiveShadow = true;
      return x;
    },
    X = new T.Matrix4(),
    many = (geo, m, n, shadow = false) => {
      const x = new T.InstancedMesh(geo, m, n);
      x.castShadow = shadow;
      x.receiveShadow = true;
      x.frustumCulled = false;
      g.add(x);
      return x;
    };
  // where things sit inside one unit, measured from its middle
  const DX = [-0.53, -0.05],
    DY = [-0.51, 0.37],
    WX = [0.1, 0.53],
    WY = [-0.13, 0.37],
    dw = DX[1] - DX[0],
    dh = DY[1] - DY[0],
    ww = WX[1] - WX[0],
    wh = WY[1] - WY[0],
    wx = (WX[0] + WX[1]) / 2,
    wy = (WY[0] + WY[1]) / 2,
    dx = (DX[0] + DX[1]) / 2,
    dy = (DY[0] + DY[1]) / 2,
    n = units.length,
    cx = (i) => ((i % per) + 0.5) * (houses ? GX : w) - W / 2,
    cy = (i) => (houses ? 0 : Math.floor(i / per) * h + h / 2 - Hh / 2),
    cz = (i) => (houses ? FZ - Math.floor(i / per) * GZ : 0),
    wallOf = (k) => {
      const f = shape(rect((-k * w) / 2, -h / 2, (k * w) / 2, h / 2));
      for (let a = 0; a < k; a++) {
        const c = (a + 0.5) * w - (k * w) / 2;
        f.holes.push(new T.Path(path(rect(c + DX[0], DY[0], c + DX[1], DY[1]))));
        f.holes.push(new T.Path(path(rect(c + WX[0], WY[0], c + WX[1], WY[1]))));
      }
      return new T.ExtrudeGeometry(f, { depth: 0.13, bevelEnabled: false });
    };
  let hut = null;
  // walls, with real openings cut through them
  if (houses) bungalows();
  else {
    const wallG = wallOf(per),
      endG = boxMap(new T.BoxGeometry(0.16, h, d + 0.02)),
      deck = boxMap(slab(W + 0.4, 0.13, d + 0.72, 0.014));
    for (let f = 0; f < floors; f++) {
      const y = f * h + h / 2 - Hh / 2;
      at(mesh(wallG, f ? M.wall : M.stone), 0, y, F - 0.13);
      for (const s of [-1, 1]) at(mesh(endG, M.stone), s * (W / 2 + 0.08), y, -0.02);
    }
    for (let f = 0; f <= floors; f++) at(mesh(deck, M.conc), 0, f * h - Hh / 2, 0.16);
    at(mesh(boxMap(slab(W, Hh, 0.5)), M.stone), 0, 0, -0.78);
    // steel rails
    const posts = per * 7 + 1,
      rail = many(new T.CylinderGeometry(0.0075, 0.0075, 0.3, 5), M.steel, posts * floors, true),
      bar = many(new T.BoxGeometry(W + 0.32, 0.022, 0.034), M.steel, floors * 2, true);
    for (let f = 0; f < floors; f++) {
      const y = f * h - Hh / 2 + 0.065;
      for (let k = 0; k < posts; k++)
        rail.setMatrixAt(f * posts + k, X.makeTranslation((k / (posts - 1) - 0.5) * (W + 0.3), y + 0.17, zR));
      bar.setMatrixAt(f * 2, X.makeTranslation(0, y + 0.33, zR));
      bar.setMatrixAt(f * 2 + 1, X.makeTranslation(0, y + 0.035, zR));
    }
    if (calm) manor();
    else {
      // parapet
      at(mesh(boxMap(slab(W + 0.4, 0.42, 0.12)), M.wall), 0, Hh / 2 + 0.26, d / 2 + 0.42);
      for (const s of [-1, 1])
        at(mesh(boxMap(slab(0.12, 0.42, d + 0.6)), M.wall), s * (W / 2 + 0.14), Hh / 2 + 0.26, 0.14);
    }
  }
  // The front page building: deeper, with side windows, a slate roof and copper gutters.
  function manor() {
    const back = -3.1,
      z0 = -0.53,
      deep = z0 - back,
      ez = d / 2 + 0.66, // eaves, front and back
      eb = back - 0.24,
      ex = W / 2 + 0.42,
      eave = Hh / 2 + 0.07,
      up = 0.95 + floors * 0.14,
      hz = (ez - eb) / 2,
      mz = (ez + eb) / 2,
      rx = Math.max(0.3, ex - hz * 0.92), // half the ridge
      P = [],
      U = [],
      face3 = (pts, along, foot) => {
        // slate runs level along the eaves and climbs the slope
        for (const v of pts) {
          P.push(...v);
          U.push(along(v), foot(v));
        }
      },
      sl = Math.hypot(hz, up) / up,
      se = Math.hypot(ex - rx, up) / up,
      a = [-ex, eave, ez],
      b = [ex, eave, ez],
      c = [ex, eave, eb],
      e = [-ex, eave, eb],
      m = [-rx, eave + up, mz],
      q = [rx, eave + up, mz],
      hi = (k) => (v) => (v[1] - eave) * k;
    face3([a, b, q, a, q, m], (v) => v[0], hi(sl));
    face3([c, e, m, c, m, q], (v) => -v[0], hi(sl));
    face3([b, c, q], (v) => -v[2], hi(se));
    face3([e, a, m], (v) => v[2], hi(se));
    const roof = new T.BufferGeometry();
    roof.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    roof.setAttribute('uv', new T.Float32BufferAttribute(U, 2));
    roof.computeVertexNormals();
    at(mesh(roof, rough('slate', { roughness: 1, color: '#e6dfd8' }, 0.62, 1.1)));
    const copper = std({ color: '#a8643f', roughness: 0.42, metalness: 0.6 }),
      cap = (p1, p2) => {
        const u = new T.Vector3(...p1),
          v = new T.Vector3(...p2),
          g3 = new T.CylinderGeometry(0.028, 0.028, u.distanceTo(v), 8);
        g3.applyQuaternion(
          new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), v.clone().sub(u).normalize()),
        );
        return move(g3, (u.x + v.x) / 2, (u.y + v.y) / 2, (u.z + v.z) / 2);
      };
    at(
      mesh(
        join([cap(m, q), cap(a, m), cap(e, m), cap(b, q), cap(c, q)]),
        std({ color: '#5a636e', roughness: 0.6, metalness: 0.3 }),
      ),
    );
    at(
      mesh(
        join([
          move(slab(ex * 2 + 0.06, 0.06, 0.07, 0.014), 0, eave, ez),
          move(slab(ex * 2 + 0.06, 0.06, 0.07, 0.014), 0, eave, eb),
          move(slab(0.07, 0.06, ez - eb, 0.014), ex, eave, mz),
          move(slab(0.07, 0.06, ez - eb, 0.014), -ex, eave, mz),
        ]),
        copper,
      ),
    );
    // cornice and the underside of the eaves
    at(mesh(slab(ex * 2 - 0.02, 0.05, ez - eb - 0.02, 0.01), M.trim), 0, eave - 0.045, mz);
    at(mesh(slab(W + 0.5, 0.09, 0.09, 0.016), M.trim), 0, Hh / 2 - 0.1, F + 0.05);
    // the deeper body, with windows on both ends
    at(mesh(boxMap(new T.BoxGeometry(W + 0.32, Hh, deep)), M.stone), 0, 0, (z0 + back) / 2);
    const L = [],
      G = [],
      lit = [],
      S3 = [],
      face = W / 2 + 0.16;
    for (const s of [-1, 1])
      for (let f = 0; f < floors; f++) {
        const y = f * h + h / 2 - Hh / 2 + 0.06;
        S3.push(
          move(
            slab(0.05, 0.05, deep + d + 0.1, 0.01),
            s * (face + 0.01),
            f * h - Hh / 2 + 0.03,
            (F + back) / 2,
          ),
        );
        for (const z of [0.12, -1.05, -2.2]) {
          const t = s * (face + 0.012);
          for (const [yy, zz, hh, dd] of [
            [y, z - 0.25, 0.62, 0.045],
            [y, z + 0.25, 0.62, 0.045],
            [y, z, 0.62, 0.03],
            [y + 0.31, z, 0.045, 0.54],
            [y - 0.31, z, 0.045, 0.54],
            [y + 0.06, z, 0.022, 0.5],
          ])
            L.push(move(slab(0.05, hh, dd, 0.004), t, yy, zz));
          S3.push(move(slab(0.09, 0.05, 0.66, 0.01), s * (face + 0.03), y - 0.36, z));
          S3.push(move(slab(0.055, 0.07, 0.66, 0.01), s * (face + 0.015), y + 0.375, z));
          (rnd(f * 7 + z * 11 + s * 3) < 0.5 ? lit : G).push(
            move(new T.PlaneGeometry(0.5, 0.62).rotateY((s * Math.PI) / 2), s * (face + 0.006), y, z),
          );
        }
      }
    at(mesh(join(L), M.white));
    at(mesh(join(S3), M.trim));
    const dull = sidePane.clone();
    if (G.length) at(mesh(join(G), dull, false));
    if (lit.length) at(mesh(join(lit), sidePane, false));
  }
  // one bungalow: stone walls, a pitched iron roof, a step. All of them are drawn together.
  function bungalows() {
    const back = F - 1.62,
      deep = F - back,
      mid = (F + back) / 2,
      up = 0.48,
      over = 0.18,
      run = deep / 2 + over,
      tilt = Math.atan2(up, deep / 2),
      slope = run / Math.cos(tilt),
      gable = () =>
        new T.ExtrudeGeometry(
          shape([
            [-deep / 2, 0],
            [deep / 2, 0],
            [0, up],
          ]),
          { depth: 0.1, bevelEnabled: false },
        ).rotateY(Math.PI / 2),
      shell = [move(boxMap(new T.BoxGeometry(w + 0.1, h, 0.1)), 0, 0, back)],
      sheets = [];
    for (const s of [-1, 1]) {
      shell.push(move(boxMap(new T.BoxGeometry(0.1, h, deep)), (s * w) / 2, 0, mid));
      shell.push(move(gable(), (s * w) / 2 - 0.05, h / 2, mid));
      // corrugated sheet, both slopes
      const q = new T.PlaneGeometry(w + 0.44, slope, lite ? 48 : 90, 1),
        p = q.attributes.position;
      for (let k = 0; k < p.count; k++) p.setZ(k, calm ? 0 : Math.sin(p.getX(k) * 88) * 0.012);
      if (calm) {
        const u = q.attributes.uv;
        for (let k = 0; k < p.count; k++) u.setXY(k, p.getX(k) * 0.62, p.getY(k) * 0.62 * -s);
      }
      q.computeVertexNormals();
      q.rotateX(-Math.PI / 2);
      q.rotateX(s * tilt);
      sheets.push(move(q, 0, h / 2 + up - (Math.sin(tilt) * slope) / 2 + 0.03, mid + (s * run) / 2));
    }
    sheets.push(
      move(new T.CylinderGeometry(0.035, 0.035, w + 0.44, 8).rotateZ(Math.PI / 2), 0, h / 2 + up + 0.03, mid),
    );
    const roofM = calm
        ? Object.assign(rough('slate', { roughness: 1 }, 1, 1), { side: T.DoubleSide })
        : std({ roughness: 0.5, metalness: 0.3, side: T.DoubleSide }),
      eaves = [-1, 1].map((s) =>
        move(slab(w + 0.44, 0.07, 0.025, 0.004), 0, h / 2 + up - Math.sin(tilt) * slope, mid + s * run),
      ),
      roof = many(join(sheets), roofM, n, true),
      L = [
        many(join([move(wallOf(1), 0, 0, F - 0.13)]), M.stone, n, true),
        many(join(shell), M.stone, n, true),
        many(move(boxMap(slab(w + 0.2, 0.1, 0.46)), 0, -h / 2 - 0.07, F + 0.2), M.conc, n, true),
        many(join(eaves), calm ? std({ color: '#a8643f', roughness: 0.42, metalness: 0.6 }) : M.timber, n),
        roof,
      ];
    for (let i = 0; i < n; i++) {
      for (const m of L) m.setMatrixAt(i, X.makeTranslation(cx(i), cy(i), cz(i)));
      roof.setColorAt(
        i,
        new T.Color(calm ? '#e6dfd8' : ['#93402c', '#4d5157', '#7e3a2c'][(i * 5 + (i >> 1)) % 3]),
      );
    }
    hut = { mid, tilt, y: h / 2 + up };
  }
  // the small parts that make a wall look built: corner stones, a band at each floor, a cornice,
  // a plinth, and rainwater pipes
  if (!houses) {
    const stones = [],
      bands = [],
      pipes = [],
      top = Hh / 2 + 0.47;
    for (const s of [-1, 1]) {
      for (let k = 0; k * 0.144 < Hh - 0.1; k++) {
        const y = -Hh / 2 + 0.135 + k * 0.144;
        if (((y + Hh / 2) % h) + 0.07 > h || (y + Hh / 2) % h < 0.12) continue;
        stones.push(
          move(
            slab(k % 2 ? 0.15 : 0.1, 0.132, 0.05, 0.01),
            s * (W / 2 + (k % 2 ? 0.095 : 0.12)),
            y,
            F + 0.055,
          ),
        );
        stones.push(
          move(
            slab(0.05, 0.132, k % 2 ? 0.17 : 0.28, 0.01),
            s * (W / 2 + 0.165),
            y,
            F - (k % 2 ? 0.03 : 0.085),
          ),
        );
      }
      const x = s * (W / 2 + 0.255);
      pipes.push(
        move(
          new T.CylinderGeometry(0.024, 0.024, calm ? Hh + 0.1 : Hh + 0.42, 12),
          x,
          calm ? -0.02 : 0.14,
          F + 0.02,
        ),
      );
      if (!calm) pipes.push(move(slab(0.12, 0.09, 0.1, 0.012), x, Hh / 2 + 0.33, F + 0.02));
      pipes.push(move(new T.CylinderGeometry(0.024, 0.024, 0.14, 12).rotateX(1.1), x, G0 + 0.07, F + 0.07));
      for (let f = 0; f < floors; f++)
        pipes.push(move(slab(0.07, 0.022, 0.07, 0.005), x, f * h - Hh / 2 + 0.6, F + 0.01));
    }
    if (!calm)
      for (const [y, o, t] of [
        [top + 0.012, 0.07, 0.05],
        [top - 0.035, 0.035, 0.04],
        [Hh / 2 + 0.1, 0.025, 0.035],
      ]) {
        bands.push(move(slab(W + 0.4 + o * 2, t, 0.12 + o * 2, 0.01), 0, y, d / 2 + 0.42));
        for (const s of [-1, 1])
          bands.push(move(slab(0.12 + o * 2, t, d + 0.6, 0.01), s * (W / 2 + 0.14), y, 0.14));
      }
    at(mesh(join(stones), M.trim));
    if (bands.length) at(mesh(join(bands), M.trim));
    at(mesh(join(pipes), std({ color: '#9a5a3c', roughness: 0.45, metalness: 0.55 })));
  }
  // frames, sills, bars and glass: the same for every unit
  {
    const win = shape(rect(-ww / 2 - 0.025, -wh / 2 - 0.025, ww / 2 + 0.025, wh / 2 + 0.025));
    for (const [a, b] of [
      [-ww / 2 + 0.012, -0.008],
      [0.008, ww / 2 - 0.012],
    ])
      win.holes.push(new T.Path(path(rect(a, -wh / 2 + 0.012, b, wh / 2 - 0.012))));
    const a = dw / 2,
      b = dh / 2,
      k = 0.034,
      jamb = shape([
        [-a - k, -b],
        [-a, -b],
        [-a, b],
        [a, b],
        [a, -b],
        [a + k, -b],
        [a + k, b + k],
        [-a - k, b + k],
      ]),
      ex = (s) => new T.ExtrudeGeometry(s, { depth: 0.035, bevelEnabled: false }),
      timbers = join([move(ex(win), wx, wy, F - 0.05), move(ex(jamb), dx, dy, F - 0.006)]),
      // a raised surround and a sill at every window
      sill = join([
        move(slab(ww + 0.14, 0.04, 0.12, 0.008), wx, WY[0] - 0.035, F + 0.03),
        move(slab(ww + 0.14, 0.05, 0.05, 0.008), wx, WY[1] + 0.032, F + 0.018),
        move(slab(0.1, 0.07, 0.065, 0.008), wx, WY[1] + 0.042, F + 0.022),
        ...[-1, 1].map((s) =>
          move(slab(0.045, wh + 0.02, 0.04, 0.008), wx + s * (ww / 2 + 0.03), wy, F + 0.012),
        ),
      ]),
      iron = join(
        [0, 1, 2, 3, 4].map((q) =>
          move(new T.CylinderGeometry(0.0055, 0.0055, wh, 5), WX[0] + ((q + 0.5) / 5) * ww, wy, F + 0.012),
        ),
      ),
      pane = move(new T.PlaneGeometry(ww, wh), wx, wy, F - 0.04),
      glass = new T.MeshPhysicalMaterial({
        color: '#b9cfc0',
        roughness: 0.06,
        transparent: true,
        opacity: 0.24,
        envMapIntensity: 1.6,
        clearcoat: 1,
        clearcoatRoughness: 0.05,
        depthWrite: false,
      }),
      all = [
        many(timbers, calm ? M.white : M.timber, n),
        many(sill, M.trim, n, true),
        many(iron, M.steel, n, true),
        many(pane, glass, n),
      ];
    tex(glass, 'map', 'glass', true);
    for (let i = 0; i < n; i++) for (const m of all) m.setMatrixAt(i, X.makeTranslation(cx(i), cy(i), cz(i)));
  }
  // doors: leaf, panels and handle in one shape, turned about the hinge
  const leafG = (() => {
      const flat = (q) => {
          const p = q.attributes.position,
            u = q.attributes.uv;
          for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / dw, p.getY(i) / dh + 0.5);
          return q;
        },
        parts = [flat(move(slab(dw - 0.012, dh - 0.012, 0.035, 0.006), dw / 2, 0, 0))];
      for (const z of [0.018, -0.018])
        for (const y of [0.2, -0.2])
          parts.push(flat(move(slab(dw - 0.14, 0.27, 0.014, 0.007), dw / 2, y, z)));
      const paint = parts.reduce((a, q) => a + q.attributes.position.count, 0);
      for (const z of [1, -1]) {
        parts.push(move(slab(0.03, 0.12, 0.008, 0.002), dw - 0.05, -0.02, z * 0.021));
        parts.push(move(slab(0.085, 0.014, 0.014, 0.003), dw - 0.086, -0.005, z * 0.036));
      }
      const q = join(parts),
        metal = new Float32Array(q.attributes.position.count).fill(1, paint);
      q.setAttribute('metal', new T.BufferAttribute(metal, 1));
      return q;
    })(),
    leafM = std({ roughness: 0.55 });
  tex(leafM, 'map', 'door', true);
  leafM.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute float metal;varying float vMetal;attribute vec4 rise;varying vec4 vRise;varying float vUp;',
      )
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMetal=metal;vRise=rise;vUp=position.y;');
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying float vMetal;varying vec4 vRise;varying float vUp;',
      )
      .replace(
        '#include <color_fragment>',
        `diffuseColor.rgb*=mix(vColor.rgb,vRise.rgb,step(vRise.w,vUp/${dh.toFixed(3)}+.5));
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.33,.31),vMetal);`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.3,vMetal);',
      );
  };
  const doors = many(leafG, leafM, n, true),
    rise = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4); // the old colour, and how far the new one has come up
  leafG.setAttribute('rise', rise);
  // the unit numbers, all on one picture
  const COLS = Math.ceil(Math.sqrt(n)),
    CELL = 96,
    numbers = () =>
      picture(COLS * CELL, Math.ceil(n / COLS) * CELL, (x) => {
        x.font = '700 58px Schibsted,Arial';
        x.textAlign = 'center';
        x.textBaseline = 'middle';
        x.fillStyle = '#fff';
        units.forEach((u, i) =>
          x.fillText(u.id, ((i % COLS) + 0.5) * CELL, (Math.floor(i / COLS) + 0.54) * CELL, CELL - 6),
        );
      }),
    tagM = new T.MeshBasicMaterial({
      map: numbers(),
      transparent: true,
      toneMapped: false,
      depthWrite: false,
    }),
    tagG = (() => {
      const a = move(new T.PlaneGeometry(0.31, 0.31), dw / 2, 0.2, 0.0275),
        b = new T.PlaneGeometry(0.31, 0.31);
      b.rotateY(Math.PI);
      const q = join([a, move(b, dw / 2, 0.2, -0.0275)]),
        box = new Float32Array(n * 2);
      for (let i = 0; i < n; i++) box.set([i % COLS, Math.floor(i / COLS)], i * 2);
      q.setAttribute('cell', new T.InstancedBufferAttribute(box, 2));
      return q;
    })();
  tagM.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 cell;')
      .replace(
        '#include <uv_vertex>',
        `#include <uv_vertex>\nvMapUv=vec2((cell.x+uv.x)/${COLS}.,1.-(cell.y+1.-uv.y)/${Math.ceil(n / COLS)}.);`,
      );
  };
  document.fonts?.load('700 58px Schibsted').then(() => {
    if (!alive) return;
    tagM.map.dispose();
    tagM.map = numbers();
    tagM.map.anisotropy = aniso;
    dirty = true;
  });
  const tags = many(tagG, tagM, n);
  tags.receiveShadow = false;
  tags.visible = !calm;
  tags.renderOrder = 2;
  // rooms: one lived in, one bare
  const roomM = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, toneMapped: false }),
    box = [-w / 2 + 0.03, w / 2 - 0.03, -h / 2 + 0.065, h / 2 - 0.065, F - 0.13, F - 1.45],
    homes = many(room(...box, true), roomM, n),
    bare = many(room(...box, false), roomM, n);
  // venetian blinds. Each one glows by its own amount when the light behind it is on.
  const blindG = (() => {
      const L = [],
        N = 13;
      for (let k = 0; k < N; k++) {
        const s = new T.BoxGeometry(ww + 0.02, 0.034, 0.003);
        s.rotateX(0.6);
        L.push(move(s, 0, -((k + 0.6) / N) * (wh + 0.01), 0));
      }
      L.push(new T.BoxGeometry(ww + 0.03, 0.03, 0.03));
      const q = join(L);
      q.setAttribute('glow', new T.InstancedBufferAttribute(new Float32Array(n * 3), 3));
      return q;
    })(),
    blindM = std({ roughness: 0.65 });
  blindM.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 glow;varying vec3 vGlow;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow=glow;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vGlow;')
      .replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vGlow;',
      );
  };
  const blinds = many(blindG, blindM, n);
  // the small lamp over each door, its light on the wall, and light falling out of an open door
  const soft = (stops) =>
      picture(128, 128, (x) => {
        const a = x.createRadialGradient(64, 40, 2, 64, 56, 72);
        for (const [k, v] of stops) a.addColorStop(k, `rgba(255,255,255,${v})`);
        x.fillStyle = a;
        x.fillRect(0, 0, 128, 128);
      }),
    addM = (map) =>
      new T.MeshBasicMaterial({
        map,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
        toneMapped: false,
        fog: false,
      }),
    halo = many(
      move(new T.PlaneGeometry(1.2, 1.06), dx, dy + 0.06, F + 0.03),
      addM(
        soft([
          [0, 0.9],
          [0.3, 0.42],
          [1, 0],
        ]),
      ),
      n,
    ),
    bulbs = many(
      move(new T.SphereGeometry(0.024, 10, 8), dx, DY[1] + 0.088, F + 0.045),
      new T.MeshBasicMaterial({ toneMapped: false }),
      n,
    ),
    beamG = (() => {
      const q = new T.PlaneGeometry(dw + 0.28, 0.62);
      q.rotateX(-Math.PI / 2);
      return move(q, dx + 0.03, DY[0] + 0.012, F + 0.27);
    })(),
    beams = many(
      beamG,
      addM(
        soft([
          [0, 0.9],
          [0.55, 0.4],
          [1, 0],
        ]),
      ),
      n,
    );
  halo.receiveShadow =
    bulbs.receiveShadow =
    beams.receiveShadow =
    homes.receiveShadow =
    bare.receiveShadow =
      false;
  // The order in which people pay: everyone is due on the 1st, then the money comes in.
  const start = units.map((u, i) => {
      const s = status(u);
      return still ? s : month ? (s === 'empty' ? s : 'due') : (from?.[i] ?? s);
    }),
    order = units
      .map((_, i) => [rnd(i * 3 + 1), i])
      .sort((a, b) => a[0] - b[0])
      .map((a) => a[1])
      .filter((i) => start[i] !== status(units[i]));
  const SHADE = ['#f3efe8', '#e6d9c4', '#c9ab88'].map((c) => new T.Color(c)),
    WARM = ['#ff9d42', '#ffb566', '#ff8f3a', '#ffc37d'].map((c) => new T.Color(c)),
    TV = new T.Color('#86a8d8'),
    ink = [new T.Color('#14121a'), new T.Color('#ffffff')],
    cells = units.map((u, i) => ({
      i,
      st: start[i],
      paint: new T.Color(COL[start[i]]),
      open: 0,
      burst: 0,
      turn: null,
      go: null,
      // about one home in four stays dark, and two or three glow like a TV
      out: rnd(i * 5 + 3) < 0.25,
      when: 0.08 + 0.86 * rnd(i * 7 + 1),
      tint: rnd(i * 11 + 4) < 0.1 ? TV : WARM[(i * 7) % 4],
      drop: [1, 0.62, 1, 0.8, 0.45, 1, 0.9][(i * 5) % 7],
    }));
  units.forEach((_, i) => {
    X.makeScale(1, cells[i].drop, 1).setPosition(cx(i) + wx, cy(i) + WY[1] + 0.005, cz(i) + F - 0.085);
    blinds.setMatrixAt(i, X);
    blinds.setColorAt(i, SHADE[(i * 7 + (i >> 2)) % 3]);
    bulbs.setMatrixAt(i, X.makeTranslation(cx(i), cy(i), cz(i)));
    halo.setMatrixAt(i, X);
    beams.setMatrixAt(i, X);
  });
  // ground, paving, tanks and everything else around the building
  const Y = yard({
    T,
    M,
    W,
    Hh,
    F,
    d,
    h,
    w,
    G0,
    zR,
    per,
    site,
    at,
    mesh,
    many,
    rough,
    std,
    aniso,
    wet: damp,
    name,
    lite,
    houses,
    rows,
    GX,
    GZ,
    FZ,
    hut,
    n,
    cx,
    cz,
    pool,
    sway,
    calm,
  });
  let now0 = 0,
    ry = calm ? -0.8 : -0.62,
    ty = calm ? -0.7 : -0.5,
    drag = null,
    vis = false,
    raf = 0,
    sel = selected ?? -1,
    lastSel = sel,
    horizon = 0.15,
    D = 10,
    close = 0,
    hov = -1,
    t0 = 0;
  // ---- one door, as it stands now
  const WIDE = 1.4, // 80 degrees
    UP = new T.Vector3(0, 1, 0),
    A3 = new T.Vector3(),
    A = new T.Color(),
    Z = new T.Color(),
    E = new T.Euler(),
    Q = new T.Quaternion(),
    one = new T.Vector3(1, 1, 1),
    V = new T.Vector3(),
    NONE = new T.Matrix4().makeScale(0, 0, 0),
    set = (c) => {
      const i = c.i,
        a = Math.max(c.open, c.burst),
        part = clamp(a * 1.2),
        empty = c.st === 'empty',
        L = sky.windows,
        awake = c.i % 9 === 4, // two or three people are still up after 11 pm
        lit = empty || c.out ? 0 : smooth(clamp((L - c.when) / 0.06)) * (awake ? 1 : 1 - (sky.sleep || 0));
      X.compose(
        V.set(cx(i) + DX[0] + 0.004, cy(i) + dy, cz(i) + F - 0.03),
        Q.setFromEuler(E.set(0, -a * WIDE, 0)),
        one,
      );
      doors.setMatrixAt(i, X);
      tags.setMatrixAt(i, X);
      doors.setColorAt(i, c.paint);
      A.set(COL[c.st]);
      rise.setXYZW(i, A.r, A.g, A.b, c.up ?? 1.1);
      tags.setColorAt(i, ink[light(c.st) ? 0 : 1]);
      X.makeTranslation(cx(i), cy(i), cz(i));
      homes.setMatrixAt(i, empty ? NONE : X);
      bare.setMatrixAt(i, empty ? X : NONE);
      // someone opens the door, so the lamp inside is on. An empty unit has only the daylight.
      homes.setColorAt(i, A.setScalar(0.1 + 0.16 * (1 - sky.dark) + 0.95 * Math.max(lit, part * 0.9)));
      bare.setColorAt(i, A.setScalar((0.35 + 0.5 * part) * (1 - 0.93 * sky.dark)));
      const gl = blindG.attributes.glow,
        v = lit * (0.16 + 0.5 * sky.dark);
      gl.setXYZ(i, c.tint.r * v, c.tint.g * v, c.tint.b * v);
      if (empty) blinds.setMatrixAt(i, NONE);
      else {
        X.makeScale(1, c.drop, 1).setPosition(cx(i) + wx, cy(i) + WY[1] + 0.005, cz(i) + F - 0.085);
        blinds.setMatrixAt(i, X);
      }
      // the lamp over the door keeps red, amber and white clear at night
      const k = sky.lamps * (empty ? 0 : 1);
      halo.setColorAt(i, A.set('#ffc98a').multiplyScalar(0.42 * k));
      bulbs.setColorAt(
        i,
        A.set('#d8d3c8')
          .multiplyScalar(0.3 + 0.7 * (1 - sky.dark))
          .lerp(Z.set('#fff0cf'), k),
      );
      beams.setColorAt(i, A.set('#ffc98a').multiplyScalar(empty ? 0 : part * (0.08 + 0.6 * sky.dark)));
    },
    flush = () => {
      for (const m of [doors, tags, homes, bare, blinds]) m.instanceMatrix.needsUpdate = true;
      for (const m of [doors, tags, homes, bare, halo, bulbs, beams]) m.instanceColor.needsUpdate = true;
      blindG.attributes.glow.needsUpdate = rise.needsUpdate = true;
    },
    count = () => onPaid?.(cells.filter((c) => c.st === 'paid').length);
  // ---- sky
  let mode = asked,
    air = null,
    sky = mode === 'Live' ? live(town, null) : PREVIEW[mode],
    was = sky,
    goal = sky,
    since = -1e9,
    R = null, // rain, once it has been needed
    raining = false,
    dripping = 0,
    flash = 0;
  const css = (c) => `rgb(${c.map((v) => Math.round(v * 255)).join(' ')})`,
    air2 = (c) =>
      calm
        ? c.map((v, i) => v + ([0.955, 0.958, 0.96][i] - v) * 0.62 * (1 - sky.dark) * (1 - 0.55 * sky.warmth))
        : c,
    backdrop = () => {
      const k = Math.max(4, horizon * 100);
      scene.style.background = `linear-gradient(${css(air2(sky.top))},${css(air2(sky.low))} ${k.toFixed(1)}%)`;
    },
    paintSky = () => {
      backdrop();
      const near = sky.mist ? 0.7 : 1;
      sc.fog.near = (D + W * 0.32) * near;
      sc.fog.far = (D + W * 0.5 + 15) * near;
      sc.fog.color.setRGB(...air2(sky.low), T.SRGBColorSpace);
      sun.position.set(...sky.dir).multiplyScalar(span * 2.1);
      sun.intensity = sky.sun;
      sun.castShadow = sky.sun > 0.02 && r.shadowMap.enabled;
      sun.color.setRGB(...sky.colour, T.SRGBColorSpace);
      sun.shadow.radius = sky.soft;
      hemi.intensity = 1.25 * sky.fill;
      hemi.color.setRGB(...sky.top, T.SRGBColorSpace).lerp(Z.set('#fffaf4'), 0.72 - 0.4 * sky.dark);
      sc.environmentIntensity = 0.95 * sky.fill;
      wet.value = sky.wet;
      pool.sky.value.setRGB(...sky.top, T.SRGBColorSpace).lerp(Z.setRGB(...sky.low, T.SRGBColorSpace), 0.5);
      pool.drops.value = sky.rain > 0.01 ? 1 : 0;
      sway.wind.value = sky.wind;
      M.conc.color.set('#efe6e0').multiplyScalar(1 - 0.24 * sky.wet);
      Y.sky(sky);
      raining = sky.rain > 0.01 && !still;
      if (raining && !R) {
        R = {};
        import('./rain.js').then((m) => {
          if (!alive) return;
          R = m.rain({
            W,
            Hh,
            lite,
            zone: houses ? [-FZ - 1.6, FZ + 3.4] : [zR + 0.12, zR + 3.6],
            edges: houses
              ? Array.from({ length: n }, (_, i) => ({
                  x0: cx(i) - w / 2 - 0.2,
                  x1: cx(i) + w / 2 + 0.2,
                  y: h / 2 - 0.02,
                  z: cz(i) + F + 0.18,
                }))
              : Array.from({ length: floors + 1 }, (_, f) => ({
                  x0: -W / 2 - 0.2,
                  x1: W / 2 + 0.2,
                  y: f * h - Hh / 2 - 0.06,
                  z: zR + 0.045,
                })).slice(1),
          });
          g.add(R.g);
          R.set(sky.rain, sky.dark, sky.wind * 12);
        });
      }
      if (R?.g) {
        R.g.visible = raining || dripping > 0;
        R.set(sky.rain, sky.dark, sky.wind * 12);
      }
      // words on the sky are dark or white, whichever is easier to read
      const [lr, lg, lb] = air2(sky.low).map((v, i) => ((v + air2(sky.top)[i]) / 2) ** 2.2);
      host.classList.toggle('dim', 0.21 * lr + 0.72 * lg + 0.07 * lb < 0.2);
      sidePane.emissiveIntensity = 0.75 * smooth(clamp(sky.windows * 1.6)) * (1 - 0.6 * (sky.sleep || 0));
    };
  // ---- payments
  const begin = (now) => {
    t0 = now;
    const gap = Math.min(150, 3000 / Math.max(1, order.length));
    order.forEach((i, k) => {
      cells[i].turn = { at: now + (month ? 800 : 220) + k * gap, to: status(units[i]), swap: false };
    });
  };
  const advance = (c, now) => {
    const k = c.turn;
    if (!k) return false;
    const t = clamp((now - k.at) / 1700);
    if (t <= 0) return false;
    // open, wait a moment, close gently
    c.burst = t < 0.36 ? 1 - (1 - t / 0.36) ** 3 : t < 0.5 ? 1 : 1 - smooth((t - 0.5) / 0.5);
    // the new colour comes up from the foot of the door
    if (!k.swap) {
      c.paint.set(COL[k.to]);
      c.up = smooth(clamp((t - 0.24) / 0.3)) * 1.12 - 0.04;
    }
    if (!k.swap && t > 0.56) {
      k.swap = true;
      c.next = k.to;
    }
    if (t >= 1) {
      c.turn = null;
      c.burst = 0;
    }
    if (c.next) {
      c.paint.set(COL[(c.st = c.next)]);
      c.next = null;
      k.to = c.st;
      count();
    }
    return true;
  };
  const aimCam = () => {
    const y0 = houses ? 0.1 : Math.min(0.5, 0.2 + floors * 0.1),
      up = houses ? 0.4 : 0.17,
      a = host.clientWidth,
      b = host.clientHeight,
      c = cells[Math.max(0, lastSel)];
    // a small step towards the open door
    A3.set(cx(c.i), cy(c.i), cz(c.i))
      .applyAxisAngle(UP, ry)
      .multiplyScalar(0.3 * close);
    aim.set(A3.x, y0 + A3.y, 0);
    cam.position.set(A3.x, y0 + D * up, D * 1.04);
    cam.zoom = 1 + 0.12 * close;
    // the building stands lower in the picture when there are words in the sky
    cam.setViewOffset(a, b, 0, -b * lift * 0.5, a, b);
    cam.lookAt(aim);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    const f = Math.tan((cam.fov * Math.PI) / 360) / cam.zoom,
      line = 0.5 + lift * 0.5 - Math.tan(Math.atan2(D * up, D * 1.04)) / (2 * f);
    if (Math.abs(line - horizon) > 0.002) {
      horizon = line;
      backdrop();
    }
  };
  const size = () => {
    const a = host.clientWidth,
      b = host.clientHeight;
    if (!a || !b) return;
    r.setSize(a, b, false);
    cam.aspect = a / b;
    const f = Math.tan((cam.fov * Math.PI) / 360);
    D = houses
      ? Math.max(
          (W + (cam.aspect < 0.9 ? 0.9 : 1.6)) / 2 / (f * cam.aspect),
          (1.7 + rows * GZ * 0.34) / 2 / f,
        ) +
        rows * GZ * 0.22
      : Math.max(
          (W + (cam.aspect < 0.9 ? (calm ? 1.7 : 0.5) : cam.aspect < 1.5 ? 2.2 : 3.4)) / 2 / (f * cam.aspect),
          (Hh + (calm ? 2.2 : floors > 1 ? 3 : 2.3)) / 2 / f,
        );
    if (calm) D *= houses ? 0.95 : 1.07;
    D /= 1 - lift;
    rt.setSize(Math.max(2, (a * r.getPixelRatio()) >> 1), Math.max(2, (b * r.getPixelRatio()) >> 1));
    aimCam();
    paintSky();
    draw();
  };
  const ray = new T.Raycaster(),
    hits = many(new T.BoxGeometry(w, h, 0.5), new T.MeshBasicMaterial({ visible: false }), n);
  units.forEach((_, i) => hits.setMatrixAt(i, X.makeTranslation(cx(i), cy(i), cz(i) + F)));
  const part = () => {
    const inv = X.copy(g.matrixWorld).invert(),
      l = ray.ray.clone().applyMatrix4(inv);
    return Y.parts.find((q) => l.intersectsBox(q.box))?.k;
  };
  const hit = (e) => {
    const b = cv.getBoundingClientRect();
    ray.setFromCamera(
      new T.Vector2(((e.clientX - b.left) / b.width) * 2 - 1, (-(e.clientY - b.top) / b.height) * 2 + 1),
      cam,
    );
    return ray.intersectObject(hits, false)[0]?.instanceId ?? -1;
  };
  cv.addEventListener('pointerdown', (e) => {
    drag = { x: e.clientX, r: ty, m: 0 };
  });
  const mv = (e) => {
      if (drag) {
        drag.m = Math.max(drag.m, Math.abs(e.clientX - drag.x));
        ty = Math.max(-1.1, Math.min(1.1, drag.r + (e.clientX - drag.x) * 0.006));
      } else if (e.target === cv && e.pointerType === 'mouse') {
        hov = hit(e);
        cv.style.cursor = hov >= 0 && pick ? 'pointer' : 'grab';
      }
    },
    up = (e) => {
      if (drag && drag.m < 7 && e.target === cv && pick) {
        const i = hit(e);
        const k = i < 0 && onPart ? part() : null;
        if (k) onPart(k);
        else if (i >= 0 || sel >= 0) pick(i);
      }
      drag = null;
    },
    cancel = () => (drag = null);
  addEventListener('pointermove', mv);
  addEventListener('pointerup', up);
  addEventListener('pointercancel', cancel);
  cv.addEventListener('pointerleave', () => (hov = -1));
  const rt = new T.WebGLRenderTarget(16, 16, { type: T.HalfFloatType }),
    low = cam.clone(),
    aim = new T.Vector3();
  pool.seen.value = rt.texture;
  const reflect = () => {
    low.copy(cam, false);
    low.position.y = 2 * G0 - cam.position.y;
    low.up.set(0, -1, 0);
    low.lookAt(aim.x, 2 * G0 - aim.y, aim.z);
    low.updateMatrixWorld();
    pool.at.value
      .set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
      .multiply(low.projectionMatrix)
      .multiply(low.matrixWorldInverse);
    const hide = [Y.ground, R?.g].filter(Boolean),
      seen = hide.map((m) => m.visible);
    hide.forEach((m) => (m.visible = false));
    r.setRenderTarget(rt);
    r.setClearColor(0, 0);
    r.clear();
    r.render(sc, low);
    r.setRenderTarget(null);
    hide.forEach((m, k) => (m.visible = seen[k]));
  };
  const draw = (moved = true) => {
    if (moved && good && damp.value > 0.02) {
      g.updateMatrixWorld();
      reflect();
    }
    if (moved) r.shadowMap.needsUpdate = true; // falling rain does not move any shadow
    r.render(sc, cam);
  };
  // Time the frames. A phone that struggles first loses the reflection and some sharpness, then
  // the shadows, and at last it is only drawn when something changes.
  let ticks = 0,
    slow = 0,
    level = 0;
  const watch = (dt) => {
    if (level > 2 || ticks > 90) return;
    if (dt > 2) slow++;
    if (++ticks % 10) return;
    const bad = slow > 6;
    slow = 0;
    if (!bad) return;
    ticks = 0;
    level++;
    if (level === 1) {
      good = false;
      Y.plain();
      r.setPixelRatio(1);
      sun.shadow.mapSize.setScalar(lite ? 512 : 1024);
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
    } else if (level === 2) {
      r.setPixelRatio(0.7);
      r.shadowMap.enabled = false;
      sun.castShadow = false;
      sc.traverse((o) => o.material && (o.material.needsUpdate = true));
    } else r.setPixelRatio(0.5);
    size();
  };
  let last = 0,
    nextHome = 0,
    skip = 0,
    shown = 0,
    old = null;
  function frame(now) {
    if (!alive) return;
    if (!host.isConnected) return dispose();
    if (!vis) return;
    const dt = Math.min(3, last ? (now - last) / 16.7 : 1); // same speed on a 60 or 120 Hz screen
    last = now0 = now;
    if (!t0) begin(now);
    if (spin && !drag && !still) {
      const b = host.getBoundingClientRect();
      ty =
        (calm ? -0.86 : -0.62) +
        (calm ? 0.42 : 1.1) * clamp(1 - (b.top + b.height) / (innerHeight + b.height));
    }
    ry += (ty - ry) * (1 - 0.9 ** dt);
    g.rotation.y = ry;
    let moved = dirty || Math.abs(ty - ry) > 0.0005 || old !== ry,
      changed = false;
    old = ry;
    dirty = false;
    if (sky !== goal) {
      const t = still ? 1 : clamp((now - since) / 3000);
      sky = t >= 1 ? goal : fade(was, goal, smooth(t));
      paintSky();
      cells.forEach(set);
      changed = moved = true;
    }
    for (const c of cells) {
      const busy = advance(c, now),
        to = c.i === sel ? 1 : c.i === hov && pick ? 0.14 : 0;
      if (c.want !== to) {
        c.want = to;
        c.go = { from: c.open, at: now, ms: still ? 1 : to === 1 ? 700 : 450 };
      }
      if (c.go) {
        const t = clamp((now - c.go.at) / c.go.ms),
          // quick start, soft end, and a very small settle
          e = 1 - (1 - t) ** 3 + (c.want === 1 ? 0.035 * Math.sin(t * Math.PI) * t : 0);
        c.open = c.go.from + (to - c.go.from) * e;
        if (t >= 1) c.go = null;
      } else if (!busy) continue;
      set(c);
      changed = moved = true;
    }
    // front page: now and then someone comes home
    if (calm && !still && now > nextHome && sel < 0 && cells.every((c) => !c.turn) && level < 3) {
      if (nextHome) {
        const at = cells.filter((c) => c.st !== 'empty'),
          c = at[Math.floor(rnd(now) * at.length)];
        c.turn = { at: now, to: c.st, swap: true };
      }
      nextHome = now + 3200;
    }
    if (changed) flush();
    // the ground wets in seconds and dries over two minutes
    if (Math.abs(damp.value - sky.wet) > 0.001) {
      const v = damp.value;
      damp.value = still ? sky.wet : clamp(v + (sky.wet > v ? dt / 180 : -dt / 7200));
      if (Math.abs(damp.value - shown) > 0.012) {
        shown = damp.value;
        moved = true;
      }
    }
    if (raining) dripping = 40;
    else if (dripping > 0 && (dripping -= dt / 60) <= 0) {
      if (R?.g) R.g.visible = false;
      moved = true;
    }
    const nearer = sel >= 0 ? 1 : 0;
    if (sel >= 0) lastSel = sel;
    if (Math.abs(close - nearer) > 0.001) {
      close = still ? nearer : close + (nearer - close) * (1 - 0.92 ** dt);
      aimCam();
      moved = true;
    }
    const falling = raining || dripping > 0,
      breeze = !still && !calm && level < 2 && sky.wind > 0.12;
    if (falling) {
      R?.tick?.(now / 1000);
      R?.pixel?.((2 * Math.tan((cam.fov * Math.PI) / 360)) / cam.zoom / host.clientHeight);
      pool.t.value = (now / 1000) % 600;
    }
    if (breeze) sway.t.value = (now / 1000) % 600;
    // far thunder: one soft light in the sky, never quick, never often
    if (sky.thunder && !still && now - flash > 24000) flash = now;
    if (flash && now - flash < 900) {
      hemi.intensity = 1.25 * sky.fill * (1 + 0.5 * Math.sin(((now - flash) / 900) * Math.PI));
      moved = true;
    }
    // a slow breeze does not need 60 pictures a second
    if (moved || falling || (breeze && ++skip % 2 === 0)) {
      draw(moved);
      watch(dt);
    }
    raf = requestAnimationFrame(frame);
  }
  const wake = () => {
      cancelAnimationFrame(raf);
      last = 0;
      if (vis && !document.hidden) raf = requestAnimationFrame(frame);
    },
    ro = new ResizeObserver(size),
    ob = new IntersectionObserver(
      (e) => {
        vis = e[0].isIntersecting;
        wake();
        refresh();
      },
      { threshold: 0.12 },
    );
  ro.observe(host);
  ob.observe(host);
  document.addEventListener('visibilitychange', wake);
  // ---- the real sky, asked for again every 15 minutes while someone is looking
  const line = document.createElement('p'),
    turn = (to) => {
      was = sky;
      goal = to;
      since = now0 || performance.now();
      wake();
    },
    tell = () => {
      const [place, time, ...rest] = (goal.say || sky.say || '').split(', ');
      line.innerHTML =
        mode === 'Live' ? `<b>${time}</b><span>${[place, ...rest].join(', ')}</span>` : 'Preview';
    },
    refresh = async () => {
      if (mode !== 'Live' || !vis || document.hidden) return;
      air = await weather(town);
      if (!alive || mode !== 'Live') return;
      turn(live(town, air));
      tell();
    },
    clock = setInterval(refresh, 6e4);
  line.className = 'now';
  if (words) {
    host.append(line);
    tell();
  }
  function dispose() {
    if (!alive) return;
    alive = false;
    clearInterval(clock);
    cancelAnimationFrame(raf);
    ro.disconnect();
    ob.disconnect();
    document.removeEventListener('visibilitychange', wake);
    removeEventListener('pointermove', mv);
    removeEventListener('pointerup', up);
    removeEventListener('pointercancel', cancel);
    sc.traverse((o) => {
      o.geometry?.dispose();
      o.material?.map?.dispose();
      o.material?.dispose();
    });
    Object.values(maps).forEach((t) => t.dispose());
    skyT.dispose();
    r.dispose();
    r.forceContextLoss();
    scene.remove();
    line.remove();
    rt.dispose();
    host.classList.remove('dim');
  }
  damp.value = shown = sky.wet;
  paintSky();
  cells.forEach(set);
  flush();
  size();
  count();
  return {
    select(i) {
      sel = i;
    },
    // rent was recorded, or someone moved: the doors that changed open, change colour and close
    refresh() {
      let wait = 0;
      for (const c of cells) {
        const to = status(units[c.i]);
        if ((c.turn?.to ?? c.st) === to) continue;
        c.turn = { at: now0 + wait, to, swap: false };
        wait += 120;
      }
      wake();
    },
    // the name on the building, as it is typed
    name(t) {
      Y.name(t);
      dirty = true;
    },
    // look at the building in other weather, for checking
    preview(k) {
      mode = k;
      turn(k === 'Live' ? live(town, air) : PREVIEW[k]);
    },
    stats: () => ({ calls: r.info.render.calls, triangles: r.info.render.triangles }),
    dispose,
  };
}
