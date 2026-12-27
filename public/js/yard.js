// What stands on and around the building: the ground, the name, tanks, panels, pole and borehole.
import { slab, boxMap, move, join, picture, rnd } from './kit.js';
export function yard({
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
  wet,
  name,
  lite,
  houses,
  rows,
  GX,
  GZ,
  FZ,
  hut,
  n: count,
  cx,
  cz,
  pool,
  sway,
  calm,
}) {
  const roof = Hh / 2 + 0.065,
    V = (a) => new T.Vector3(...a);
  // ---- ground: cabro paving by the building, then murram, then the sky colour
  const ground = rough('cabro', { roughness: 1 }, 1, 1.1),
    // soil colour until its picture arrives
    soil = {
      value: picture(2, 2, (x) => {
        x.fillStyle = '#9a6248';
        x.fillRect(0, 0, 2, 2);
      }),
    },
    half = houses
      ? [W / 2 + 0.5, (rows * GZ) / 2 + 0.6]
      : calm
        ? [W / 2 + 0.75, d / 2 + 1.15]
        : [W / 2 + 1.5, d / 2 + 1.75],
    front = houses ? FZ + 2.3 : d / 2 + 1.6;
  new T.TextureLoader().load(`img/tex/murram${lite ? '-m' : ''}.webp`, (t) => {
    t.wrapS = t.wrapT = T.RepeatWrapping;
    t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = aniso;
    soil.value = t;
  });
  let plainOnly = false;
  ground.onBeforeCompile = (s) => {
    s.uniforms.soil = soil;
    s.uniforms.wet = wet;
    Object.assign(s.uniforms, {
      seen: pool.seen,
      poolAt: pool.at,
      poolSky: pool.sky,
      pt: pool.t,
      drops: pool.drops,
    });
    if (plainOnly) s.fragmentShader = '#define PLAIN\n' + s.fragmentShader;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vG;varying vec3 vW;')
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvG=position.xz;vW=(modelMatrix*vec4(position,1.)).xyz;',
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec2 vG;varying vec3 vW;uniform sampler2D soil;uniform float wet;uniform sampler2D seen;uniform mat4 poolAt;uniform vec3 poolSky;uniform float pt;uniform float drops;float gMix;float gLie;
float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+vec2(1,1)),f.x),f.y);}
float bx(vec2 p,vec2 b){vec2 q=abs(p)-b;return length(max(q,0.))+min(max(q.x,q.y),0.);}`,
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
float edge=bx(vG-vec2(0.,.55),vec2(${half[0].toFixed(2)},${half[1].toFixed(2)}))+(ns(vG*3.)-.5)*.5+(ns(vG*11.)-.5)*.16;
gMix=smoothstep(${calm ? '-.02,.02' : '-.1,.16'},${calm ? 'edge-(ns(vG*3.)-.5)*.5-(ns(vG*11.)-.5)*.16' : 'edge'});
// two scales of soil, turned against each other, so no pattern repeats
vec3 so=mix(texture2D(soil,vG*.31).rgb,texture2D(soil,mat2(.8,.6,-.6,.8)*vG*.113).rgb,.5);
so=mix(vec3(dot(so,vec3(.34))),so,.62)*vec3(1.2,1.16,1.12)*(.82+.34*ns(vG*.55));
${calm ? 'so=vec3(.80,.79,.775)*(.97+.05*ns(vG*.8));' : ''}
diffuseColor.rgb=mix(diffuseColor.rgb*vec3(${calm ? '1.62,1.66,1.7' : '1.22,1.19,1.16'}),so,gMix);
// the soft dark place where the building meets the ground, in every weather
${
  houses
    ? `vec2 cell=vec2(mod(vG.x+${(W / 2).toFixed(2)},${GX.toFixed(2)})-${(GX / 2).toFixed(2)},mod(vG.y+${(FZ + GZ / 2).toFixed(2)},${GZ.toFixed(2)})-${(GZ / 2).toFixed(2)});
float inside=step(abs(vG.x),${(W / 2).toFixed(2)})*step(abs(vG.y),${((rows * GZ) / 2).toFixed(2)});
float foot=mix(9.,bx(cell-vec2(0.,${hut.mid.toFixed(2)}),vec2(${(w / 2 + 0.05).toFixed(2)},.86)),inside);`
    : `float foot=bx(vG-vec2(0.,${calm ? '-.95' : '.16'}),vec2(${(W / 2 + 0.2).toFixed(2)},${(d / 2 + (calm ? 1.45 : 0.36)).toFixed(2)}));`
}
diffuseColor.rgb*=1.-.62*exp(-max(foot,0.)*3.4);
gLie=smoothstep(.47,.57,ns(vG*vec2(.5,.85)+3.)*.74+ns(vG*2.7)*.26);
diffuseColor.rgb*=1.-(.36+.2*gLie)*wet;`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,mix(.55,.12,gLie),wet);',
      )
      .replace(
        '#include <normal_fragment_maps>',
        'vec3 flatN=normal;\n#include <normal_fragment_maps>\nnormal=normalize(mix(normal,flatN,max(gMix*.85,gLie*wet)));',
      )
      .replace(
        '#include <opaque_fragment>',
        `#ifndef PLAIN
if(wet>.02){
  // small ripples, only while it rains
  vec2 rip=(vec2(ns(vW.xz*15.+vec2(pt*2.1,0.)),ns(vW.xz*15.+vec2(9.,-pt*2.3)))-.5)*drops;
  vec4 q=poolAt*vec4(vW,1.);
  vec4 m=texture2D(seen,q.xy/q.w+rip*.022+(1.-gLie)*(vec2(ns(vW.xz*31.),ns(vW.xz*31.+5.))-.5)*.05);
  vec3 back=mix(poolSky,m.rgb,m.a);
  float low=1.-abs(dot(normalize(cameraPosition-vW),vec3(0.,1.,0.)));
  outgoingLight=mix(outgoingLight,back,wet*(.12+.6*gLie)*(.3+.7*low*low));
}
#endif
#include <opaque_fragment>`,
      );
  };
  let pave;
  {
    const q = new T.PlaneGeometry(500, 500);
    q.rotateX(-Math.PI / 2);
    const p = q.attributes.position,
      u = q.attributes.uv;
    for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) * 0.62, -p.getZ(i) * 0.62);
    pave = at(mesh(q, ground, false), 0, G0, 0);
  }
  // ---- the name, as raised metal letters fixed to the parapet
  const letterM = new T.MeshStandardMaterial({
      color: '#2a2730',
      roughness: 0.42,
      metalness: 0.55,
      alphaTest: 0.35,
      alphaToCoverage: true,
      emissive: '#ffcf8f',
      emissiveIntensity: 0,
    }),
    LAYERS = 5,
    letters = many(new T.PlaneGeometry(1, 0.4), letterM, LAYERS, true),
    lm = new T.Matrix4();
  // on the parapet of a block of flats, or on a low stone wall at the gate of a compound
  const signAt = houses ? [0, G0 + 0.42, front + 0.16] : [0, Hh / 2 + 0.27, d / 2 + 0.49];
  let text = '';
  const paint = () => {
    letters.visible = !!text;
    letterM.map?.dispose();
    if (!text) return;
    const x = document.createElement('canvas').getContext('2d'),
      font = '800 100px Schibsted,Arial',
      say = text.toUpperCase();
    x.font = font;
    x.letterSpacing = '6px';
    const wide = Math.ceil(x.measureText(say).width) + 40,
      t = picture(wide, 160, (c) => {
        c.font = font;
        c.letterSpacing = '6px';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillStyle = '#fff';
        c.fillText(say, wide / 2, 86);
      }),
      long = Math.min(houses ? 3.4 : W * 0.86, (wide / 160) * 0.4),
      k = long / ((wide / 160) * 0.4);
    t.anisotropy = aniso;
    letterM.map = t;
    letterM.needsUpdate = true;
    for (let i = 0; i < LAYERS; i++) {
      lm.makeScale(long, k, 1).setPosition(signAt[0], signAt[1], signAt[2] + i * 0.005);
      letters.setMatrixAt(i, lm);
      // the sides of a letter are in shade, the face is not
      letters.setColorAt(i, new T.Color(i === LAYERS - 1 ? '#ffffff' : '#6b6670'));
    }
    letters.instanceMatrix.needsUpdate = letters.instanceColor.needsUpdate = true;
  };
  const setName = (t) => {
    text = String(t || '')
      .trim()
      .slice(0, 40);
    paint();
  };
  setName(name);
  document.fonts?.load('800 100px Schibsted').then(paint);
  if (houses && !calm) {
    at(mesh(boxMap(slab(3.7, 0.62, 0.22)), M.stone), 0, G0 + 0.31, front);
    at(mesh(boxMap(slab(3.84, 0.06, 0.3)), M.conc), 0, G0 + 0.65, front);
  }
  // ---- helpers
  const pipe = (pts, r, m) => {
    // straight runs with neat elbows
    const L = [];
    for (let k = 0; k < pts.length - 1; k++) {
      const a = V(pts[k]),
        b = V(pts[k + 1]),
        q = new T.CylinderGeometry(r, r, a.distanceTo(b), 10);
      q.applyQuaternion(new T.Quaternion().setFromUnitVectors(V([0, 1, 0]), b.clone().sub(a).normalize()));
      L.push(move(q, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2));
      if (k) L.push(move(new T.SphereGeometry(r * 1.45, 10, 8), a.x, a.y, a.z));
    }
    return at(mesh(join(L), m));
  };
  // ---- black water tanks
  const tanks = Math.min(6, site.tanks || 0),
    spots = [-0.36, -0.23, 0.36, 0.24, -0.1, 0.12]
      .slice(0, tanks)
      .map((x) => (per > 3 ? x * W : (x / 0.36) * W * 0.28));
  const tower = houses ? { x: W / 2 + 0.75, y: G0 + 1.15, z: FZ - 0.9 } : null;
  if (tanks) {
    const ribs = [];
    for (let k = 0; k <= 6; k++)
      ribs.push([0.42, 0.06 + k * 0.11], [0.402, 0.1 + k * 0.11], [0.42, 0.14 + k * 0.11]);
    const tankG = join([
        new T.LatheGeometry(
          [
            [0, 0],
            [0.4, 0],
            ...ribs,
            [0.36, 0.9],
            [0.2, 0.98],
            [0.19, 1.01],
            [0.19, 1.05],
            [0.17, 1.07],
            [0, 1.08],
          ].map((a) => new T.Vector2(...a)),
          lite ? 28 : 44,
        ),
        // outlet at the foot
        move(new T.CylinderGeometry(0.03, 0.03, 0.12, 10).rotateX(Math.PI / 2), 0, 0.08, 0.44),
      ]),
      a = many(tankG, M.tank, tanks, true),
      b = many(boxMap(slab(0.95, 0.24, 0.95)), M.conc, tanks, true);
    if (houses) {
      // tanks on a steel stand
      const L = [];
      for (let i = 0; i < tanks; i++) {
        const z = tower.z - i * 1.05;
        a.setMatrixAt(i, lm.makeTranslation(tower.x, tower.y + 0.03, z));
        b.setMatrixAt(i, lm.makeScale(0, 0, 0));
        for (const u of [-1, 1])
          for (const v of [-1, 1])
            L.push(move(slab(0.05, 1.15, 0.05, 0.006), tower.x + u * 0.38, G0 + 0.57, z + v * 0.38));
        for (const v of [-1, 1]) L.push(move(slab(0.8, 0.03, 0.03, 0.004), tower.x, G0 + 0.55, z + v * 0.38));
        L.push(move(slab(0.95, 0.05, 0.95, 0.008), tower.x, tower.y, z));
      }
      at(mesh(join(L), M.steel));
    } else
      spots.forEach((x, i) => {
        a.setMatrixAt(i, lm.makeTranslation(x, Hh / 2 + 0.3, -0.3));
        b.setMatrixAt(i, lm.makeTranslation(x, Hh / 2 + 0.18, -0.3));
      });
  }
  // in a compound only some houses have a panel, spread through the rows
  const sunny = new Set(
      Array.from({ length: count }, (_, i) => i)
        .sort((a, b) => rnd(a * 13 + 5) - rnd(b * 13 + 5))
        .slice(0, site.solar || 0),
    ),
    hasSun = (i) => sunny.has(i);
  // ---- solar panels
  if (site.solar) {
    const n = houses ? count : Math.min(12, site.solar),
      cell = picture(256, 384, (x) => {
        x.fillStyle = '#cfd4d8';
        x.fillRect(0, 0, 256, 384);
        for (let a = 0; a < 6; a++)
          for (let b = 0; b < 10; b++) {
            const v = 26 + ((a * 7 + b * 5) % 5) * 3;
            x.fillStyle = `rgb(${v * 0.45},${v * 0.8},${v * 1.9})`;
            x.fillRect(10 + a * 39.6, 10 + b * 36.6, 37.2, 34.4);
            x.fillStyle = 'rgba(200,210,225,.35)';
            for (const l of [0.33, 0.66]) x.fillRect(10 + a * 39.6 + 37.2 * l, 10 + b * 36.6, 1, 34.4);
          }
      }),
      m = new T.MeshPhysicalMaterial({ map: cell, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.06 }),
      step = Math.min(0.72, (W * 0.46) / n),
      face = many(move(new T.PlaneGeometry(0.66, 1), 0, 0, 0.0165), m, n),
      back = many(slab(0.68, 1.02, 0.03, 0.006), M.iron, n, true),
      q = new T.Quaternion().setFromEuler(new T.Euler(-Math.PI / 2 + 0.62, 0, 0)),
      x0 = per > 3 ? W * 0.075 : 0,
      k = step / 0.72;
    cell.anisotropy = aniso;
    if (houses) {
      const q2 = new T.Quaternion().setFromEuler(new T.Euler(hut.tilt - Math.PI / 2, 0, 0));
      for (let i = 0; i < n; i++) {
        const run = 0.46;
        lm.compose(
          V([
            cx(i) + 0.1,
            hut.y - Math.sin(hut.tilt) * run + 0.075,
            cz(i) + hut.mid + Math.cos(hut.tilt) * run,
          ]),
          q2,
          V(hasSun(i) ? [0.72, 0.62, 1] : [0, 0, 0]),
        );
        face.setMatrixAt(i, lm);
        back.setMatrixAt(i, lm);
      }
    } else {
      for (let i = 0; i < n; i++) {
        lm.compose(V([x0 + (i - (n - 1) / 2) * step, roof + 0.42, -0.12]), q, V([k, 1, 1]));
        face.setMatrixAt(i, lm);
        back.setMatrixAt(i, lm);
      }
      for (const s of [-1, 1])
        pipe(
          [
            [x0 + (s * n * step) / 2, roof + 0.68, -0.5],
            [x0 + (s * n * step) / 2, roof, -0.5],
          ],
          0.014,
          M.iron,
        );
    }
  }
  // ---- KPLC pole, wires that sag, and the meter box
  if (site.kplc) {
    const x = -W / 2 - 1,
      z = -0.35,
      y = Hh / 2 + 1.15,
      pole = std({ color: '#7a6250', roughness: 0.95 });
    at(mesh(new T.CylinderGeometry(0.045, 0.062, y - G0, 12), pole), x, (y + G0) / 2, z);
    at(mesh(slab(0.62, 0.05, 0.05, 0.006), pole), x, y - 0.14, z);
    at(
      mesh(
        join(
          [-0.25, 0, 0.25].map((a) =>
            move(new T.CylinderGeometry(0.018, 0.024, 0.08, 8), x + a, y - 0.075, z),
          ),
        ),
        M.pale,
      ),
    );
    at(
      mesh(
        join(
          (houses ? [0] : [-0.25, 0.25]).map(
            (a) =>
              new T.TubeGeometry(
                new T.QuadraticBezierCurve3(
                  V([x + a, y - 0.05, z]),
                  V([x + (houses ? 0.02 : 0.7), houses ? y - 0.06 : Hh / 2 + 0.46, z]),
                  V(houses ? [x + 0.03, y - 0.07, z] : [-W / 2 - 0.08, Hh / 2 + 0.44, z + a * 0.4]),
                ),
                16,
                0.0065,
                4,
              ),
          ),
        ),
        M.steel,
      ),
    );
    if (houses)
      at(
        mesh(
          join(
            Array.from({ length: count }, (_, i) => {
              const a = V([x + (i % 2 ? 0.25 : -0.25), y - 0.05, z]),
                b = V([cx(i) - w / 2 + 0.05, h / 2 + 0.24, cz(i) + hut.mid + 0.3]),
                c = a.clone().lerp(b, 0.5);
              c.y -= 0.12 + a.distanceTo(b) * 0.05;
              return new T.TubeGeometry(new T.QuadraticBezierCurve3(a, c, b), 14, 0.005, 4);
            }),
          ),
          M.steel,
        ),
      );
    // one meter box for each home, in tidy rows
    const cols = Math.min(4, Math.ceil(Math.sqrt(count))),
      boxes = many(slab(0.07, 0.09, 0.05, 0.006), M.iron, count, true),
      eyes = many(new T.CircleGeometry(0.02, 12), M.pale, count);
    for (let i = 0; i < count; i++) {
      const bx = houses ? x + ((i % cols) - (cols - 1) / 2) * 0.085 : -W / 2 - 0.166,
        by = G0 + 0.85 - Math.floor(i / cols) * 0.11,
        bz = houses ? z + 0.09 : 0.55 - (i % cols) * 0.085;
      if (houses) {
        // every house has its own meter, beside its door
        const hx = cx(i) - w / 2 + 0.045,
          hz = cz(i) + F + 0.02;
        boxes.setMatrixAt(i, lm.makeTranslation(hx, -0.02, hz));
        eyes.setMatrixAt(i, lm.makeTranslation(hx, -0.008, hz + 0.026));
      } else {
        boxes.setMatrixAt(i, lm.makeRotationY(-Math.PI / 2).setPosition(bx, by, bz));
        eyes.setMatrixAt(i, lm.makeRotationY(-Math.PI / 2).setPosition(bx - 0.026, by + 0.012, bz));
      }
    }
  }
  // ---- borehole and the pipe up to the tanks
  const px = W / 2 + 0.26,
    rise = !tanks
      ? [[px, G0 + 0.5, 0.55]]
      : houses
        ? [
            [px, G0 + 0.1, tower.z],
            [tower.x, G0 + 0.1, tower.z],
            [tower.x, tower.y, tower.z],
          ]
        : [
            [px, roof + 0.36, 0.55],
            [Math.max(...spots) + 0.42, roof + 0.36, -0.3],
          ];
  if (site.borehole) {
    const x = W / 2 + 1,
      z = 1.05;
    at(mesh(boxMap(new T.CylinderGeometry(0.27, 0.29, 0.14, 28)), M.conc), x, G0 + 0.07, z);
    at(
      mesh(
        join([
          move(new T.CylinderGeometry(0.075, 0.075, 0.3, 18), x, G0 + 0.28, z),
          move(new T.CylinderGeometry(0.105, 0.105, 0.035, 18), x, G0 + 0.44, z),
        ]),
        M.iron,
      ),
    );
    pipe([[x, G0 + 0.36, z], [px, G0 + 0.36, z], [px, G0 + 0.36, 0.55], ...rise], 0.026, M.pvc);
  } else if (tanks) pipe([[px, G0, 1.4], [px, G0 + 0.14, 1.4], [px, G0 + 0.14, 0.55], ...rise], 0.022, M.pvc);
  // ---- generator on its own concrete base
  if (site.generator) {
    const x = -W / 2 - 1.15,
      z = d / 2 + 0.75,
      body = std({ color: '#5d6b52', roughness: 0.5, metalness: 0.3 });
    at(mesh(boxMap(slab(1.15, 0.1, 0.72)), M.conc), x, G0 + 0.05, z);
    at(mesh(slab(0.95, 0.5, 0.5, 0.02), body), x, G0 + 0.36, z);
    at(
      mesh(
        join([
          ...[0, 1, 2, 3, 4, 5].map((k) =>
            move(slab(0.34, 0.018, 0.012, 0.003), x - 0.22, G0 + 0.24 + k * 0.045, z + 0.254),
          ),
          move(new T.CylinderGeometry(0.028, 0.028, 0.34, 12), x + 0.32, G0 + 0.76, z - 0.1),
          move(new T.CylinderGeometry(0.036, 0.036, 0.05, 12), x + 0.32, G0 + 0.94, z - 0.1),
          move(slab(0.2, 0.16, 0.012, 0.004), x + 0.24, G0 + 0.44, z + 0.253),
        ]),
        M.steel,
      ),
    );
  }
  // ---- a little life. No people: they never look right at this size.
  const breeze = (m, k) => {
    m.onBeforeCompile = (s) => {
      s.uniforms.st = sway.t;
      s.uniforms.sw = sway.wind;
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float st;uniform float sw;')
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>\nfloat ph=instanceMatrix[3].x*3.1+instanceMatrix[3].z*2.3;${k}`,
        );
    };
    return m;
  };
  if (!calm) {
    // leaves: a few hundred small cards with a leafy picture
    const leaf = picture(128, 128, (x) => {
        for (let i = 0; i < 46; i++) {
          x.save();
          x.translate(14 + rnd(i) * 100, 14 + rnd(i + 0.3) * 100);
          x.rotate(rnd(i + 0.6) * 6.3);
          x.fillStyle = `hsl(${78 + rnd(i + 0.7) * 26} ${22 + rnd(i + 0.2) * 14}% ${24 + rnd(i + 0.9) * 15}%)`;
          x.beginPath();
          x.ellipse(0, 0, 12, 4.6, 0, 0, 7);
          x.fill();
          x.restore();
        }
      }),
      m = breeze(
        std({ map: leaf, alphaTest: 0.4, side: T.DoubleSide, roughness: 0.9 }),
        'transformed.x+=sin(st*1.7+ph)*.09*sw;transformed.y+=sin(st*2.3+ph*1.7)*.05*sw;',
      ),
      bush = [], // x, z, height of the middle, size, cards
      pots = [];
    if (houses)
      for (let i = 0; i < count; i++) {
        bush.push([cx(i) + w / 2 + 0.3, cz(i) + F - 0.15, 0.2, 0.26, 16]);
        if (i % 2) bush.push([cx(i) - w / 2 - 0.28, cz(i) + F - 0.7, 0.24, 0.3, 16]);
      }
    else {
      bush.push([-W / 2 - 0.55, 1.35, 0.26, 0.36, 24], [W / 2 + 0.62, 0.1, 0.3, 0.4, 24]);
      pots.push([-W / 2 + 0.02, F + 0.3], [W / 2 - 0.62, F + 0.3]);
      for (const [x, z] of pots) bush.push([x, z, 0.4, 0.15, 12]);
    }
    const back = houses ? -FZ - 1.4 : -2.4,
      trees = [
        [-W / 2 - (houses ? 3.4 : 2.4), back, houses ? 1.6 : 2.0, 1.0],
        [W / 2 + (houses ? 3.6 : 2.9), back - 0.6, houses ? 1.8 : 2.3, 1.15],
      ];
    for (const [x, z, y, r] of trees) bush.push([x, z, y, r, lite ? 70 : 130]);
    const total = bush.reduce((a, b) => a + b[4], 0),
      cards = many(new T.PlaneGeometry(1, 1), m, total, true),
      e = new T.Euler(),
      q = new T.Quaternion();
    let k = 0;
    for (const [x, z, y, r, c] of bush)
      for (let i = 0; i < c; i++, k++) {
        const a = rnd(k) * 6.28,
          b = Math.acos(2 * rnd(k + 0.3) - 1),
          t = r * Math.cbrt(0.25 + 0.75 * rnd(k + 0.6)),
          s = Math.min(0.62, 0.22 + r * 0.42) * (0.7 + 0.6 * rnd(k + 0.8));
        q.setFromEuler(e.set(rnd(k + 0.1) * 3, rnd(k + 0.2) * 6, rnd(k + 0.4) * 3));
        lm.compose(
          V([
            x + t * Math.sin(b) * Math.cos(a),
            G0 + y + t * Math.cos(b) * 0.72,
            z + t * Math.sin(b) * Math.sin(a),
          ]),
          q,
          V([s, s, s]),
        );
        cards.setMatrixAt(k, lm);
        cards.setColorAt(
          k,
          new T.Color().setScalar(0.62 + 0.5 * (Math.cos(b) * 0.5 + 0.5) + 0.2 * rnd(k + 0.5)),
        );
      }
    at(
      mesh(
        join(trees.map(([x, z, y]) => move(new T.CylinderGeometry(0.06, 0.1, y, 8), x, G0 + y / 2, z))),
        M.timber,
      ),
    );
    if (pots.length)
      at(
        mesh(
          join(
            pots.map(([x, z]) => move(new T.CylinderGeometry(0.1, 0.075, 0.18, 16), x, -Hh / 2 + 0.155, z)),
          ),
          std({ color: '#a85a3c', roughness: 0.9 }),
        ),
      );
    if (!calm) {
      // washing on a rail, or on a line between two posts
      const cloth = breeze(
          std({ side: T.DoubleSide, roughness: 1 }),
          'float hang=.5-position.y;transformed.z+=sin(st*2.+ph+position.x*4.)*hang*.34*sw;',
        ),
        wash = many(new T.PlaneGeometry(1, 1, 5, 5), cloth, 5, true),
        tint = ['#e9e4da', '#5a78a8', '#d8a33c', '#f2efe9', '#7a4256'];
      for (let i = 0; i < 5; i++) {
        const s = [0.2, 0.15, 0.24, 0.16, 0.2][i],
          t = [0.24, 0.2, 0.22, 0.26, 0.18][i],
          x = houses
            ? -W / 2 - 0.9 + i * 0.27
            : -W / 2 + w * Math.min(per - 1, 1) + 0.12 + i * 0.105 * 0.9 - 0.02,
          top = houses ? G0 + 0.86 : (Hh > h * 1.5 ? -Hh / 2 + h : -Hh / 2) + 0.395;
        lm.makeScale(houses ? s : s * 0.42, houses ? t : t * 0.8, 1).setPosition(
          x,
          top - (houses ? t : t * 0.8) / 2,
          houses ? FZ + 1.9 : zR + 0.025,
        );
        wash.setMatrixAt(i, lm);
        wash.setColorAt(i, new T.Color(tint[i]));
      }
      if (houses)
        at(
          mesh(
            join([
              move(slab(0.04, 0.95, 0.04, 0.005), -W / 2 - 1.1, G0 + 0.47, FZ + 1.9),
              move(slab(0.04, 0.95, 0.04, 0.005), -W / 2 + 0.4, G0 + 0.47, FZ + 1.9),
              move(
                new T.CylinderGeometry(0.004, 0.004, 1.5, 4).rotateZ(Math.PI / 2),
                -W / 2 - 0.35,
                G0 + 0.87,
                FZ + 1.9,
              ),
            ]),
            M.steel,
          ),
        );
      // shoes at one door
      if (!houses)
        at(
          mesh(
            join(
              [0, 0.075].map((v) =>
                move(
                  slab(0.05, 0.035, 0.13, 0.012),
                  -W / 2 + w * Math.min(per - 0.5, 3) - 0.02 + v,
                  -Hh / 2 + 0.085,
                  F + 0.14,
                ),
              ),
            ),
            std({ color: '#2c2a30', roughness: 0.6 }),
          ),
        );
      // a parked motorbike
      const mx = houses ? W / 2 + 0.6 : W / 2 - 1.5,
        mz = houses ? FZ + 1.7 : d / 2 + 1.35,
        dark = [],
        red = [],
        turn = (g3) => move(g3.rotateY(-0.35), mx, G0, mz);
      for (const x of [-0.27, 0.27]) {
        dark.push(move(new T.TorusGeometry(0.115, 0.026, 8, 22), x, 0.14, 0));
        dark.push(move(new T.CylinderGeometry(0.03, 0.03, 0.05, 10).rotateX(Math.PI / 2), x, 0.14, 0));
      }
      dark.push(
        move(slab(0.17, 0.13, 0.1, 0.02), 0.0, 0.17, 0),
        move(slab(0.34, 0.045, 0.1, 0.02), -0.13, 0.355, 0),
        move(new T.CylinderGeometry(0.011, 0.011, 0.36, 6).rotateZ(0.42), 0.225, 0.29, 0.035),
        move(new T.CylinderGeometry(0.011, 0.011, 0.36, 6).rotateZ(0.42), 0.225, 0.29, -0.035),
        move(new T.CylinderGeometry(0.009, 0.009, 0.28, 6).rotateX(Math.PI / 2), 0.15, 0.46, 0),
        move(new T.CylinderGeometry(0.02, 0.02, 0.34, 8).rotateZ(Math.PI / 2), -0.16, 0.12, 0.07),
        move(new T.SphereGeometry(0.04, 10, 8), 0.2, 0.41, 0),
      );
      red.push(move(new T.SphereGeometry(0.085, 14, 10).scale(1.3, 0.8, 0.72), 0.07, 0.36, 0));
      red.push(move(slab(0.12, 0.05, 0.07, 0.012), -0.33, 0.3, 0));
      at(mesh(turn(join(dark)), std({ color: '#222126', roughness: 0.45, metalness: 0.4 })));
      at(mesh(turn(join(red)), std({ color: '#2f5f8f', roughness: 0.35, metalness: 0.2 })));
      // the gate: two stone posts and a steel gate standing open
      if (!houses) {
        const gx = W / 2 + 2.15;
        at(
          mesh(join([0.2, 2.6].map((z) => move(boxMap(slab(0.24, 0.85, 0.24)), gx, G0 + 0.42, z))), M.stone),
        );
        at(
          mesh(
            join([
              ...Array.from({ length: 9 }, (_, i) =>
                move(new T.CylinderGeometry(0.009, 0.009, 0.62, 5), gx + 0.14 + i * 0.12, G0 + 0.4, 0.2),
              ),
              ...[0.12, 0.7].map((y) => move(slab(1.06, 0.028, 0.028, 0.004), gx + 0.62, G0 + y, 0.2)),
            ]),
            M.steel,
          ),
        );
      }
    }
  }
  // ---- security light on the front corner
  let lamp = null;
  const bulb = new T.MeshBasicMaterial({ color: '#cfcac0', toneMapped: false });
  if (site.light) {
    const x = houses ? (tower?.x ?? W / 2 + 0.7) : W / 2 + 0.02,
      y = houses ? G0 + 1.9 : Hh / 2 - 0.12,
      z = houses ? FZ + 1.25 : d / 2 + 0.78;
    if (houses) at(mesh(new T.CylinderGeometry(0.022, 0.03, 1.9, 8), M.steel), x, G0 + 0.95, z - 0.14);
    at(mesh(slab(0.05, 0.05, 0.3, 0.006), M.steel), x, y, z - 0.16);
    at(mesh(slab(0.17, 0.045, 0.13, 0.008), M.steel), x, y, z);
    at(new T.Mesh(slab(0.13, 0.02, 0.1, 0.004), bulb), x, y - 0.03, z);
    lamp = at(new T.SpotLight('#ffe2b4', 0, 0, 1.15, 0.9, 1.6), x, y, z + 0.02);
    lamp.target.position.set(x - W * 0.14, G0, houses ? z - 0.4 : d / 2 + 1.7);
    lamp.parent.add(lamp.target);
  }
  // where each part stands, so it can be tapped
  const box = (k, a, b) => ({ k, box: new T.Box3(V(a), V(b)) }),
    parts = [
      site.kplc && box('kplc', [-W / 2 - 1.4, G0, -0.6], [-W / 2 - 0.6, Hh / 2 + 1.3, 0]),
      site.solar &&
        !houses &&
        box('solar', [per > 3 ? -W * 0.2 : -1, roof, -0.8], [per > 3 ? W * 0.32 : 1, roof + 0.9, 0.5]),
      tanks &&
        (houses
          ? box('tanks', [W / 2 + 0.2, G0, FZ - 0.5 - tanks * 1.05], [W / 2 + 1.3, G0 + 2.4, FZ - 0.3])
          : box('tanks', [-W / 2, roof, -0.8], [W / 2, roof + 1.5, 0.2])),
      site.borehole && box('borehole', [W / 2 + 0.65, G0, 0.7], [W / 2 + 1.35, G0 + 0.6, 1.4]),
      site.generator &&
        box('generator', [-W / 2 - 1.8, G0, d / 2 + 0.3], [-W / 2 - 0.5, G0 + 1, d / 2 + 1.2]),
    ].filter(Boolean);
  return {
    parts,
    name: setName,
    ground: pave,
    // no reflection, for phones that struggle
    plain() {
      plainOnly = true;
      ground.customProgramCacheKey = () => 'plain';
      ground.needsUpdate = true;
    },
    sky(s) {
      letterM.emissiveIntensity = 0.5 * s.lamps;
      if (lamp) {
        lamp.intensity = 34 * s.lamps * Math.max(1, floors(Hh, h) / 2);
        bulb.color.set('#cfcac0').lerp(new T.Color('#fff3d6'), s.lamps);
      }
    },
  };
}
const floors = (H, h) => Math.round(H / h);
