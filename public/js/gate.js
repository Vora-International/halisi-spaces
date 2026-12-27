// The opening. The beacon turns like a key, the posts slide apart, you walk into the godown,
// and the beacon lands as the dated stamp. The room is the real photo, rebuilt in depth.
import * as T from '../vendor/three.module.min.js';
import {
  buildMark,
  clamp,
  contact,
  DEPTH,
  env,
  floor,
  HALF,
  MOVES,
  mix,
  seg,
  settle,
  smooth,
  STUDIO,
  sunlight,
} from './mark3d.js';
const FOV = 28,
  EYE = 17,
  TAN = Math.tan((FOV * Math.PI) / 360);
// Where the walls meet in the photo, measured from the picture itself.
const PHOTO = { vx: 0.51, vy: 0.495, floor: 0.04, ceil: 0.058, side: 0.111 };
function roomOf(uniforms) {
  const mat = new T.ShaderMaterial({
    side: T.DoubleSide,
    transparent: true,
    uniforms,
    vertexShader: `varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform sampler2D map;uniform vec3 shot,eye;uniform vec2 half_,vp;uniform float gap,face,fade,dark,winH,walk;varying vec3 vP;
void main(){
  // only what can be seen between the posts
  float k=(face-eye.z)/(vP.z-eye.z);vec2 at=mix(eye.xy,vP.xy,k);
  float cut=max(abs(at.x)-gap,abs(at.y)-${(HALF - 0.03).toFixed(2)});
  if(k>0.&&cut>0.)discard;
  // look the point up in the photo, from the spot where the photo was taken
  vec3 d=vP-shot;vec2 uv=vp+d.xy/(-d.z)*.5/half_;
  // Past the photo's edge, carry its lines on toward the viewer. Beams run to the vanishing point, so they stay straight.
  float t=1.;
  if(uv.y>.998)t=(.998-vp.y)/(uv.y-vp.y);
  if(uv.x>.998)t=min(t,(.998-vp.x)/(uv.x-vp.x));
  if(uv.x<.002)t=min(t,(.002-vp.x)/(uv.x-vp.x));
  uv=vp+(uv-vp)*t;
  if(uv.y<0.)uv.y=-uv.y;
  vec3 c=texture2D(map,uv).rgb;
  c*=mix(.42,1.,smoothstep(.45,1.,t));
  // light falls away from the doorway until you step in
  float deep=smoothstep(10.,150.,-vP.z);
  c*=mix(mix(.86,1.05,deep),1.,walk);
  float low=1.-gl_FragCoord.y/winH;
  c=mix(c,vec3(.0035,.0025,.006),dark*.80*smoothstep(.40,1.,low));
  gl_FragColor=vec4(c,fade);
  #include <colorspace_fragment>
}`,
  });
  const m = new T.Mesh(new T.BufferGeometry(), mat);
  m.frustumCulled = false;
  m.renderOrder = -1;
  return m;
}
// Floor, ceiling, two walls and the far wall, sized so that every edge sits on the photo's own edges.
function shapeRoom(mesh, tanH, shotZ) {
  const y0 = -HALF,
    far = HALF / ((PHOTO.floor / 0.5) * tanH),
    x = (PHOTO.side / 0.5) * tanH * 1.63 * far,
    y1 = (PHOTO.ceil / 0.5) * tanH * far,
    z0 = -DEPTH / 2,
    z1 = shotZ - far,
    v = [],
    ix = [],
    quad = (a, b, c, d) => {
      const n = v.length / 3;
      v.push(...a, ...b, ...c, ...d);
      ix.push(n, n + 1, n + 2, n, n + 2, n + 3);
    };
  quad([-x, y0, z0], [x, y0, z0], [x, y0, z1], [-x, y0, z1]);
  quad([-x, y1, z0], [x, y1, z0], [x, y1, z1], [-x, y1, z1]);
  quad([-x, y0, z0], [-x, y1, z0], [-x, y1, z1], [-x, y0, z1]);
  quad([x, y0, z0], [x, y1, z0], [x, y1, z1], [x, y0, z1]);
  quad([-x, y0, z1], [x, y0, z1], [x, y1, z1], [-x, y1, z1]);
  mesh.geometry.dispose();
  const g = (mesh.geometry = new T.BufferGeometry());
  g.setAttribute('position', new T.Float32BufferAttribute(v, 3));
  g.setIndex(ix);
}
// Daylight from inside, falling on the ground in front as the gate opens.
function spill() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d'),
    d = x.createImageData(128, 128);
  for (let j = 0; j < 128; j++)
    for (let i = 0; i < 128; i++) {
      const t = j / 127,
        w = 0.5 + t * 0.42,
        e = clamp((w - Math.abs(i / 63.5 - 1)) / (0.06 + t * 0.34)),
        n = (j * 128 + i) * 4;
      d.data[n] = d.data[n + 1] = d.data[n + 2] = 255;
      d.data[n + 3] = 255 * smooth(e) * (1 - t) ** 1.5;
    }
  x.putImageData(d, 0, 0);
  const m = new T.Mesh(
    new T.PlaneGeometry(1, 7),
    new T.MeshBasicMaterial({
      map: new T.CanvasTexture(c),
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      color: 0xfffaf2,
    }),
  );
  m.rotation.x = -Math.PI / 2;
  m.position.set(0, -HALF + 0.012, 3.5 - DEPTH / 2);
  return m;
}
export function gate(canvas, section, onP, slow, room, land) {
  const r = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
    powerPreference: 'high-performance',
  });
  r.setPixelRatio(Math.min(devicePixelRatio, innerWidth < 700 ? 1.75 : 2));
  r.toneMapping = T.NeutralToneMapping;
  r.shadowMap.enabled = true;
  r.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(FOV, 1, 0.1, 900);
  cam.position.z = EYE;
  scene.environment = env(r, STUDIO);
  const m = buildMark(),
    { root, L, R, beacon } = m;
  scene.add(root);
  // The beacon leaves the gate on its own path, so it is posed apart from it.
  const lead = new T.Group();
  scene.add(lead);
  const ground = floor(0.3),
    under = [-1, 1].map((s) => {
      const c = contact(3.1, 2.9, 0.5);
      c.userData.s = s;
      return c;
    }),
    glow = spill();
  root.add(ground, glow, ...under);
  const sun = sunlight(root, 8),
    uni = {
      map: { value: null },
      shot: { value: new T.Vector3() },
      eye: { value: new T.Vector3() },
      half_: { value: new T.Vector2() },
      vp: { value: new T.Vector2(PHOTO.vx, 1 - PHOTO.vy) },
      gap: { value: 0 },
      face: { value: 0 },
      fade: { value: 0 },
      dark: { value: 0 },
      walk: { value: 0 },
      winH: { value: 1 },
    },
    hall = roomOf(uni);
  hall.visible = false;
  root.add(hall);
  let img = 1.63,
    dirty = true,
    W = 1,
    H = 1,
    mx = 0,
    my = 0,
    tx = 0,
    ty = 0,
    t0 = performance.now(),
    vis = true,
    p = 0,
    dead = false,
    shown = 0;
  const vh = 2 * TAN * EYE,
    s1 = (vh / 5.7) * 1.3, // the gate, grown until the doorway fills the window
    shotZ = EYE / s1;
  const shape = () => {
    const tanH = TAN * Math.max(1, W / H / img) * 1.03;
    uni.half_.value.set(tanH * img, tanH);
    uni.shot.value.set(0, 0, shotZ);
    shapeRoom(hall, tanH, shotZ);
  };
  new T.TextureLoader().load(
    innerWidth < 700 && devicePixelRatio < 2.5 ? 'img/godown-a-m.jpg' : 'img/godown-a.jpg',
    (t) => {
      t.colorSpace = T.SRGBColorSpace;
      t.anisotropy = r.capabilities.getMaxAnisotropy();
      img = t.image.width / t.image.height;
      uni.map.value = t;
      hall.visible = true;
      shown = performance.now();
      shape();
      dirty = true;
    },
  );
  const size = () => {
    const b = canvas.parentElement;
    if (!b.clientWidth) return;
    W = b.clientWidth;
    H = b.clientHeight;
    r.setSize(W, H, false);
    uni.winH.value = H * r.getPixelRatio();
    cam.aspect = W / H;
    cam.updateProjectionMatrix();
    shape();
    dirty = true;
  };
  const ro = new ResizeObserver(size);
  ro.observe(canvas.parentElement);
  size();
  const io2 = new IntersectionObserver((e) => {
    vis = e[0].isIntersecting;
    if (vis) loop();
  });
  io2.observe(section);
  if (matchMedia('(hover:hover)').matches)
    section.addEventListener('pointermove', (e) => {
      tx = e.clientX / W - 0.5;
      ty = e.clientY / H - 0.5;
      dirty = true;
    });
  const eye = new T.Vector3(),
    A = new T.Vector3(),
    B = new T.Vector3(),
    Q = new T.Vector3();
  function pose(now) {
    const a = clamp((now - t0) / MOVES.lock.ms),
      upright = H > W * 0.95,
      px = vh / H,
      spot = room(),
      s0 = (spot.size * px) / 5.8;
    const turn = smooth(seg(p, 0.03, 0.17)),
      o = smooth(seg(p, 0.13, 0.66)),
      near = smooth(seg(p, 0.13, 0.74)),
      s = mix(s0, s1, near),
      into = smooth(seg(p, 0.66, 1)),
      calm = 1 - smooth(seg(p, 0.1, 0.55));
    root.scale.setScalar(s);
    // walking on after the doorway: the floor and columns move past you
    root.position.set(
      (spot.x - W / 2) * px * (1 - near) - mx * 0.5 * near * s,
      (H / 2 - spot.y) * px * (1 - near) + my * 0.16 * near * s,
      into * 3.1 * s,
    );
    const lean = upright ? 0.3 : 0.4;
    root.rotation.set((my * 0.1 + 0.075) * calm, (mx * 0.45 - lean) * calm, 0);
    MOVES.lock.pose(m, a);
    const open = o * (W / H > 1 ? 7.2 : 5.2);
    L.position.x -= open;
    R.position.x += open;
    for (const c of under) c.position.x = (c.userData.s < 0 ? L : R).position.x + c.userData.s * 2.05;
    uni.gap.value = R.position.x + 2.7;
    uni.fade.value = shown ? clamp((now - shown) / 500) : 0;
    uni.dark.value = smooth(seg(p, 0.7, 0.9));
    uni.walk.value = near;
    glow.scale.x = 0.5 + open * 1.7;
    glow.material.opacity = 0.62 * smooth(seg(p, 0.13, 0.4)) * uni.fade.value;
    sun.shadow.needsUpdate = true;
    // the beacon: locked, then a key, then a guide, then the stamp
    const free = p > 0.03;
    (free ? lead : root).add(beacon);
    if (free) {
      const g = land(),
        go = seg(p, 0.15, 0.9),
        e = smooth(go),
        zT = 2,
        pt = (2 * TAN * (EYE - zT)) / H,
        half = (g.size * 0.3 * pt) / 1.7;
      A.set(0, 0, turn * 0.9 * s0)
        .applyEuler(root.rotation)
        .add(root.position);
      A.x = (spot.x - W / 2) * px;
      A.y = (H / 2 - spot.y) * px;
      B.set(upright ? 0 : -vh * 0.05, vh * 0.17, 4.2);
      Q.set((g.x - W / 2) * pt, (H / 2 - g.y) * pt, zT);
      const u = 1 - e;
      beacon.position
        .copy(A)
        .multiplyScalar(u * u)
        .addScaledVector(B, 2 * u * e)
        .addScaledVector(Q, e * e);
      const sc = mix(s0, half, smooth(seg(go, 0, 0.85)));
      beacon.scale.set(sc, sc, sc * mix(1, 0.05, smooth(seg(go, 0.72, 1))));
      beacon.rotation.set(root.rotation.x * u, root.rotation.y + settle(go) * Math.PI, (turn * Math.PI) / 2);
      beacon.visible = p < 0.915;
    }
    root.updateMatrixWorld(true);
    uni.eye.value.copy(root.worldToLocal(eye.copy(cam.position)));
  }
  function frame(now) {
    const b = section.getBoundingClientRect();
    if (!b.height) return; // home page not showing
    const np = clamp(-b.top / Math.max(1, b.height - innerHeight));
    // a wheel jumps in steps; the walk should not
    const to = Math.abs(np - p) > 0.4 || Math.abs(np - p) < 0.0004 ? np : p + (np - p) * 0.24;
    if (to !== p) {
      p = to;
      dirty = true;
    }
    mx += (tx - mx) * 0.07;
    my += (ty - my) * 0.07;
    if (Math.abs(tx - mx) + Math.abs(ty - my) > 0.002) dirty = true;
    if (now - t0 < MOVES.lock.ms + 60 || (shown && now - shown < 560)) dirty = true;
    if (!dirty) return;
    dirty = false;
    pose(now);
    onP(p);
    r.render(scene, cam);
    if (!frame.on && (uni.map.value || now - t0 > 4000)) {
      frame.on = 1;
      t0 = now;
      dirty = true;
      document.documentElement.classList.add('gl');
    }
  }
  // A weak phone should get the light version, not a stutter. Judge the first frames, only before any scrolling.
  let last = 0,
    ms = [];
  const judge = (n) => {
    if (ms.done) return;
    if (p > 0) {
      ms.done = 1;
      return;
    }
    if (last && frame.on) ms.push(n - last);
    last = n;
    if (ms.length === 12) {
      ms.done = 1;
      if (ms.reduce((a, b) => a + b) / 12 > 110) {
        dead = true;
        ro.disconnect();
        io2.disconnect();
        r.dispose();
        r.forceContextLoss();
        slow();
      }
    }
  };
  let raf = 0;
  function loop() {
    cancelAnimationFrame(raf);
    const f = (n) => {
      if (!vis || dead) return;
      frame(n);
      judge(n);
      if (dead) return;
      raf = requestAnimationFrame(f);
    };
    raf = requestAnimationFrame(f);
  }
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    dead = true;
    document.documentElement.classList.add('nogl');
  });
  loop();
  return {
    redraw() {
      dirty = true;
    },
  };
}
