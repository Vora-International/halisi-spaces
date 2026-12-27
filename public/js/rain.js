// Rain, drips and ripples. Loaded only when it rains.
import * as T from '../vendor/three.module.min.js';
export function rain({ W, Hh, zone, edges, lite }) {
  const g = new T.Group(),
    rnd = (i) => Math.abs(Math.sin(i * 127.1 + 3.7) * 43758.5453) % 1,
    u = {
      t: { value: 0 },
      a: { value: 0 },
      c: { value: new T.Color() },
      wind: { value: 0.1 },
      px: { value: 0.001 },
    },
    ground = -Hh / 2 - 0.12,
    RH = Hh + 5.5,
    mat = (v, f) =>
      new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: u,
        vertexShader: v,
        fragmentShader: f,
      });
  // Falling drops in three depths: near ones are long, quick and few; far ones short, faint and many.
  const n = lite ? 400 : 1500,
    A = new Float32Array(n * 4),
    B = new Float32Array(n * 4),
    strip = new T.PlaneGeometry(1, 1),
    dg = new T.InstancedBufferGeometry();
  for (let i = 0; i < n; i++) {
    const layer = i % 10 < 1 ? 2 : i % 10 < 4 ? 1 : 0,
      q = (layer + rnd(i + 0.77)) / 3;
    A.set(
      [(rnd(i) - 0.5) * (W + 11), rnd(i + 0.31) * RH, zone[0] + (zone[1] - zone[0]) * q, rnd(i + 0.61)],
      i * 4,
    );
    B.set(
      [
        5.5 + layer * 2.2 + rnd(i + 0.13) * 2.6, // speed
        0.06 + layer * 0.07 + rnd(i + 0.53) ** 2 * 0.24, // length
        0.0035 + layer * 0.0017, // width
        0.28 + 0.2 * layer + 0.24 * rnd(i + 0.4), // brightness
      ],
      i * 4,
    );
  }
  dg.index = strip.index;
  dg.setAttribute('position', strip.attributes.position);
  dg.setAttribute('p', new T.InstancedBufferAttribute(A, 4));
  dg.setAttribute('k', new T.InstancedBufferAttribute(B, 4));
  dg.instanceCount = n;
  const drops = new T.Mesh(
    dg,
    mat(
      // light rain shows only some of the drops
      `attribute vec4 p;attribute vec4 k;uniform float t;uniform float wind;uniform float a;uniform float px;varying float e;varying float d;
void main(){float y=mod(p.y-t*k.x,${RH.toFixed(2)});vec3 q=vec3(p.x+y*wind,y+${ground.toFixed(2)},p.z);
vec4 v=modelViewMatrix*vec4(q,1.);vec2 along=normalize(vec2(wind,1.));
v.xy+=along*(position.y+.5)*k.y+vec2(along.y,-along.x)*position.x*max(k.z,k.z*230.*px*-v.z);
e=position.y+.5;d=k.w*step(p.w,.2+a*1.1);gl_Position=projectionMatrix*v;}`,
      'uniform vec3 c;varying float e;varying float d;void main(){gl_FragColor=vec4(c,d*(1.-e)*smoothstep(0.,.12,e)*1.35);}',
    ),
  );
  // water running off the edges of the slabs and the roof
  const D = [],
    K = [];
  edges.forEach((e, j) => {
    const m = Math.round((e.x1 - e.x0) * (lite ? 2 : 4));
    for (let i = 0; i < m; i++) {
      const s = i + j * 97,
        x = e.x0 + rnd(s + 0.2) * (e.x1 - e.x0);
      for (let b = 0; b < 2; b++) {
        D.push(x, e.y, e.z);
        K.push(rnd(s + 0.6), 0.55 + rnd(s + 0.9) * 0.9, b, e.y - (e.to ?? ground));
      }
    }
  });
  const eg = new T.BufferGeometry();
  eg.setAttribute('position', new T.Float32BufferAttribute(D, 3));
  eg.setAttribute('k', new T.Float32BufferAttribute(K, 4));
  const drips = new T.LineSegments(
    eg,
    mat(
      // hangs for a moment, then falls faster and faster
      `attribute vec4 k;uniform float t;varying float e;void main(){float s=fract(t*k.y*.7+k.x);float q=max(0.,(s-.35)/.65);float f=q*q*k.w;vec3 p=position;p.y-=min(f+k.z*-(.03+.09*q),k.w);e=k.z;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
      'uniform vec3 c;uniform float a;varying float e;void main(){gl_FragColor=vec4(mix(c,vec3(1.),.35),min(1.,a*2.2)*(1.-e*.5));}',
    ),
  );
  // rings where drops land
  const m = Math.round((lite ? 12 : 26) * (W + 2)),
    base = new T.PlaneGeometry(1, 1),
    rg = new T.InstancedBufferGeometry(),
    at = new Float32Array(m * 4);
  base.rotateX(-Math.PI / 2);
  rg.index = base.index;
  rg.setAttribute('position', base.attributes.position);
  rg.setAttribute('uv', base.attributes.uv);
  for (let i = 0; i < m; i++)
    at.set(
      [
        (rnd(i + 0.5) - 0.5) * (W + 5),
        ground + 0.006,
        zone[0] + (zone[1] - zone[0]) * rnd(i + 0.9),
        rnd(i + 0.2),
      ],
      i * 4,
    );
  rg.setAttribute('at', new T.InstancedBufferAttribute(at, 4));
  rg.instanceCount = m;
  const rings = new T.Mesh(
    rg,
    mat(
      'attribute vec4 at;uniform float t;varying vec2 q;varying float k;void main(){k=fract(t*(.9+at.w*.7)+at.w*7.);q=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position*(.05+k*.34)+at.xyz,1.);}',
      'uniform float a;varying vec2 q;varying float k;void main(){float r=length(q);gl_FragColor=vec4(vec3(.92),smoothstep(.5,.45,r)*smoothstep(.3,.42,r)*min(1.,a*1.5)*(1.-k));}',
    ),
  );
  for (const x of [drops, drips, rings]) {
    x.frustumCulled = false;
    x.renderOrder = 5;
    g.add(x);
  }
  return {
    g,
    set(amount, dark, wind) {
      u.a.value = amount;
      u.c.value.set('#f3f7fb').lerp(new T.Color('#c4d0ea'), dark);
      u.wind.value = 0.03 + Math.min(0.32, wind * 0.022);
    },
    // the smallest a drop may be, so it never falls between two pixels
    pixel: (v) => (u.px.value = v),
    tick: (t) => (u.t.value = t % 900),
  };
}
