// One-setup machining fixture: interactive 3D view. Units are mm, Z up.
import * as THREE from 'three';
import { OrbitControls } from './vendor/OrbitControls.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';

const $ = i => document.getElementById(i), view = $('view'), cv = $('gl');
const HOME = { x: -177.8, y: 0, z: 101.6, b: 0 }, NOSE = 292.1, CUT = 609.6;
const SAFE = 125;            // table must be backed off to here before it turns
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

// ---- the cycle: each segment changes some values over d seconds
const START = { ...HOME, r: 0, ph: 0, spin: 0, cut: 0, tool: 0, fh: 0, fc: 0, hh: 0, hc: 0, bh: 0, bh2: 0, bc: 0, bc2: 0, pk: 0, cam: 0 };
const segs = [], caps = [];
let T = 0, end = { ...START };
const go = (d, to) => { segs.push({ t: T, d, from: { ...end }, to }); Object.assign(end, to); T += d };
const cap = s => caps.push([T, s]);
cap('A gear housing and its cover, clamped side by side.'); go(1.4, {});
cap('The table turns the front faces to the spindle.'); go(2.4, { b: 180, cam: 1 }); go(.4, { spin: 1 });
const ring = (x, z, k, name) => {
  cap(`Face milling the front of the ${name}.`);
  go(.9, { x, r: 142, ph: 0, z: z - 45 }); go(.4, { z, cut: 1 }); go(4, { ph: 360, [k]: 1 }); go(.3, { z: z - 60, cut: 0 }); go(.01, { ph: 0 });
};
ring(177.8, 444.5, 'fh', 'housing'); ring(-177.8, 520.7, 'fc', 'cover');
cap('Changing to a drill.'); go(.7, { z: 330, r: 0 }); go(.01, { tool: 1 }); go(.5, {});
const holes = (x, z, k, name) => {
  cap(`Drilling the 12 bolt holes in the ${name}.`);
  go(.8, { x, r: 146.05, ph: 15, z }); go(5.4, { [k]: 12, pk: 12 }); go(.3, { z: z - 90, r: 0 }); go(.01, { pk: 0, ph: 0 });
};
holes(-177.8, 477.3, 'hc', 'cover'); holes(177.8, 401, 'hh', 'housing');
cap('The table backs away from the spindle, then turns 180°.'); go(1.2, { z: HOME.z, x: -177.8, tool: 0 }); go(2.6, { b: 0, cam: 2 });
const boss = (x, z, k, name) => {
  cap(`Milling the back of the ${name} through the open frame.`);
  go(.9, { x, z: z - 40 }); go(.35, { z, cut: 1 }); go(.25, { r: 30 }); go(1.6, { ph: 360, [k]: 1 }); go(.25, { r: 0 }); go(.01, { ph: 0 });
  go(.5, { y: 91.4 }); go(.4, { [k + '2']: 1 }); go(.5, { z: z - 90, cut: 0 }); go(.4, { y: 0 });
};
boss(-177.8, 615.9, 'bh', 'housing'); boss(177.8, 628.6, 'bc', 'cover');
cap('A finished housing and cover from one setup.'); go(1.5, { z: HOME.z, x: -177.8, spin: 0, cam: 3 }); go(.5, {});

const ease = u => u * u * (3 - 2 * u);
function at(t) {
  let i = segs.length - 1; while (i > 0 && segs[i].t > t) i--;
  const g = segs[i], u = Math.min(1, Math.max(0, (t - g.t) / g.d)), v = { ...g.from };
  for (const k in g.to) {
    const lin = 'ph fh fc hh hc bh bc pk'.split(' ').includes(k), step = k === 'tool' || k === 'cut' || k === 'cam';
    v[k] = step ? (k === 'cut' ? (g.to[k] && u < 1 ? g.from[k] : g.to[k]) : g.to[k]) : g.from[k] + (g.to[k] - g.from[k]) * (lin ? u : ease(u));
  }
  return v;
}

// ---- scene
let R;
try { R = new THREE.WebGLRenderer({ canvas: cv, antialias: true }) } catch (e) { view.classList.add('no3d') }
if (R) start().catch(() => view.classList.add('no3d'));

async function start() {
  const res = await fetch('models/one-setup-mill.json'); if (!res.ok) throw 0;
  const D = await res.json();
  R.setPixelRatio(Math.min(2, devicePixelRatio || 1)); R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
  const S = new THREE.Scene(); S.background = new THREE.Color('#e9edf3');
  const pm = new THREE.PMREMGenerator(R); S.environment = pm.fromScene(new RoomEnvironment(), .04).texture; S.environmentIntensity = .55;
  const sun = new THREE.DirectionalLight('#fff', 2.2); sun.position.set(-2600, -2200, 4200); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = 3;
  Object.assign(sun.shadow.camera, { left: -2600, right: 2600, top: 2600, bottom: -2600, near: 500, far: 9500 }); S.add(sun);
  const back = new THREE.DirectionalLight('#dfe9ff', .9); back.position.set(2400, 2600, 2200); S.add(back);
  const cam = new THREE.PerspectiveCamera(32, 1, 20, 30000); cam.up.set(0, 0, 1);
  const orb = new OrbitControls(cam, cv); orb.enableDamping = true; orb.minDistance = 700; orb.maxDistance = 9000; orb.enableZoom = false; orb.maxPolarAngle = 1.62;

  // axis groups
  const G = (p, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g };
  const gx = G(S), gy = G(gx), gs = G(gy, HOME.x, 0, NOSE), gz = G(S), gb = G(gz, 0, HOME.z, 0);
  const home = { column: gx, head: gy, spindle: gs, cutter: gs, saddle: gz, base: gz };
  const fixed = ['bed', 'magazine', 'control'];

  // geometry
  const bin = (s, C) => { const a = Uint8Array.from(atob(s), c => c.charCodeAt(0)); return new C(a.buffer) };
  const geos = D.shapes.map(s => {
    const q = bin(s.p, Uint16Array), p = new Float32Array(q.length); for (let i = 0; i < q.length; i++) p[i] = s.lo[i % 3] + q[i] / 65535 * s.sc[i % 3];
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(bin(s.n, Int8Array), 3, true)); g.setIndex(new THREE.BufferAttribute(bin(s.i, Uint16Array), 1));
    return g;
  });
  const lines = geos.map(g => new THREE.EdgesGeometry(g, 32)), ink = new THREE.LineBasicMaterial({ color: '#1d2836', transparent: true, opacity: .38 });
  const mats = {}, mat = (c, bare) => mats[c + bare] ??= new THREE.MeshStandardMaterial({ color: c, metalness: bare ? .55 : .12, roughness: bare ? .42 : .6, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  const paint = ['#5f7f78', '#dcddd8', '#dfe1d8', '#2f6390'], meshes = {};
  for (const b of D.bodies) {
    const s = D.shapes[b.s], g = geos[b.s], list = [mat(b.c, !paint.includes(b.c))];
    if (s.c.length && !g.groups.length) {
      const runs = [...s.c].sort((a, z) => a[0] - z[0]); let k = 0; g.userData.cols = [];
      for (const [f, n, c] of runs) { if (f > k) g.addGroup(k, f - k, 0); let j = g.userData.cols.indexOf(c); if (j < 0) j = g.userData.cols.push(c) - 1; g.addGroup(f, n, j + 1); k = f + n }
      if (k < g.index.count) g.addGroup(k, g.index.count - k, 0);
    }
    if (g.userData.cols) list.push(...g.userData.cols.map(c => mat(c, true)));
    const parent = home[b.id] || (fixed.includes(b.id) ? S : gb), m = new THREE.Mesh(g, g.userData.cols ? list : list[0]);
    m.matrixAutoUpdate = false; m.matrix.fromArray(b.m);
    const off = new THREE.Vector3(); for (let q = parent; q && q !== S; q = q.parent) off.add(q.position);
    m.matrix.premultiply(new THREE.Matrix4().makeTranslation(-off.x, -off.y, -off.z));
    m.castShadow = m.receiveShadow = true; m.add(new THREE.LineSegments(lines[b.s], ink)); parent.add(m); meshes[b.id] = m;
  }
  const floorZ = new THREE.Box3().setFromObject(meshes.bed).min.z - 40;
  const floor = new THREE.Mesh(new THREE.CircleGeometry(9000, 64), new THREE.MeshStandardMaterial({ color: '#cdd4de', roughness: .95 })); floor.position.z = floorZ; floor.receiveShadow = true; S.add(floor);
  S.fog = new THREE.Fog('#e9edf3', 7000, 12500);

  // rough stock: a sector that the cutter wipes away. side -1 = front face, +1 = back face
  const rough = new THREE.MeshStandardMaterial({ color: '#7a4a33', roughness: .95, metalness: .05, side: THREE.DoubleSide });
  const SEG = 90;
  const skin = (body, y, z, r0, r1, side) => {
    const p = [], ix = [], n = [];
    for (let i = 0; i <= SEG; i++) { const a = i / SEG * 2 * Math.PI, x = side * Math.sin(a), c = Math.cos(a); p.push(x * r0, y, z + c * r0, x * r1, y, z + c * r1); n.push(0, side, 0, 0, side, 0); if (i < SEG) { const k = i * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2) } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setIndex(ix);
    const m = new THREE.Mesh(g, rough); meshes[body].add(m); return u => { const k = Math.min(SEG, Math.round(u * SEG)); m.visible = k < SEG; g.setDrawRange(k * 6, (SEG - k) * 6) };
  };
  const wipe = { fh: skin('housing', -166.1, 0, 124.6, 159, -1), fc: skin('cover', -89.9, 0, 124.6, 159, -1), bh: skin('housing', -5.3, 0, 38.2, 63.8, 1), bh2: skin('housing', -5.3, 91.44, 19.2, 33.2, 1), bc: skin('cover', -18, 0, 38.2, 63.8, 1), bc2: skin('cover', -18, 91.44, 19.2, 33.2, 1) };
  const plugMat = new THREE.MeshStandardMaterial({ color: '#d3d7da', metalness: .5, roughness: .45 });
  const plugs = (body, y) => { const a = []; for (let k = 0; k < 12; k++) { const t = (15 + 30 * k) * Math.PI / 180, m = new THREE.Mesh(new THREE.CylinderGeometry(6.2, 6.2, 1, 20), plugMat); m.position.set(-Math.sin(t) * 146.05, y, Math.cos(t) * 146.05); meshes[body].add(m); a.push(m) } return n => a.forEach((m, k) => m.visible = n < k + .72) };
  const hole = { hh: plugs('housing', -165.2), hc: plugs('cover', -89) };
  const drill = G(gs), dm = (c, r, l, y, m = .6) => { const q = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, 24), new THREE.MeshStandardMaterial({ color: c, metalness: m, roughness: .35 })); q.position.y = y; q.castShadow = true; drill.add(q) };
  dm('#d9b24a', 4.75, 99, 633.6); dm('#7d848b', 17, 40, 690);
  // chips
  const NC = 70, cp = new Float32Array(NC * 3), cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.BufferAttribute(cp, 3));
  const chips = new THREE.Points(cg, new THREE.PointsMaterial({ color: '#b98a4d', size: 14 })); chips.frustumCulled = false; gy.add(chips);

  // ---- views
  const V = { fixture: [[-1050, -1750, 1050], [0, 110, 270]], cut: [[-1330, 1010, 780], [40, 420, 275]], backs: [[-1150, -1500, 950], [0, 260, 270]], mill: [[-3000, -3700, 2300], [-60, 500, 300]] };
  const auto = ['fixture', 'cut', 'backs', 'fixture']; let want = null, follow = true, lastCam = 0;
  const narrow = () => cam.aspect < 1.25 ? 1.25 / cam.aspect : 1;
  const look = (n, jump) => { const [p, t] = V[n].map(a => new THREE.Vector3(...a)); p.sub(t).multiplyScalar(narrow()).add(t); if (jump || calm) { cam.position.copy(p); orb.target.copy(t); want = null } else want = [p, t] };
  orb.addEventListener('start', () => { want = null; follow = false });

  // ---- state
  let mode = 'cycle', t = 0, run = false, spinA = 0, S0 = { ...START };
  const man = { ...HOME }, IN = 25.4;
  const sl = { x: [$('ax'), v => (v / IN).toFixed(1) + ' in'], y: [$('ay'), v => (v / IN).toFixed(1) + ' in'], z: [$('az'), v => ((v + 101.6) / IN).toFixed(1) + ' in'], b: [$('ab'), v => Math.round(v) + '°'] };
  function apply(v) {
    let ang = v.ph, dip = 0;
    if (v.pk > 0 && v.pk < 12) { const h = Math.floor(v.pk), f = v.pk - h; ang = 15 + 30 * (h - 1 + Math.min(1, f / .35)); if (!h) ang = 15; dip = f > .35 ? 38 * Math.sin(Math.PI * (f - .35) / .65) : 0 }
    if (v.pk >= 12) ang = 345;
    const a = ang * Math.PI / 180, X = v.x + v.r * Math.sin(a), Y = v.y + v.r * Math.cos(a), Z = v.z + dip;
    gx.position.x = X - HOME.x; gy.position.z = Y; gz.position.y = Z - HOME.z; gb.rotation.z = v.b * Math.PI / 180;
    meshes.cutter.visible = !v.tool; drill.visible = !!v.tool;
    for (const k in wipe) wipe[k](v[k]); hole.hh(v.hh); hole.hc(v.hc);
    const lit = v.cut || dip > 12; chips.visible = !!lit;
    if (lit) { const c = performance.now() / 1000, rr = v.tool ? 5 : 38; for (let i = 0; i < NC; i++) { const u = (c * 1.7 + i * .377) % 1, q = i * 2.4; cp[i * 3] = HOME.x + Math.cos(q) * (rr + u * 90); cp[i * 3 + 1] = (v.tool ? 575 : CUT) + u * 90 * (1 + Math.sin(i)); cp[i * 3 + 2] = NOSE + Math.sin(q) * (rr + u * 60) - u * u * 330 } cg.attributes.position.needsUpdate = true }
    for (const k in sl) { const w = { x: X, y: Y, z: Z, b: v.b }[k]; sl[k][0].value = w; $(sl[k][0].id + 'v').textContent = sl[k][1](w) }
  }
  function show() {
    if (mode === 'cycle') { const v = at(t); S0 = v; if (follow && v.cam !== lastCam) look(auto[v.cam]); lastCam = v.cam; apply(v); let c = caps[0][1]; for (const [q, s] of caps) if (q <= t + .02) c = s; if ($('cap').textContent !== c) $('cap').textContent = c; $('bar').value = t / T * 1000 }
    else { apply({ ...S0, ...man, r: 0, ph: 0, pk: 0, cut: 0, spin: 0 }) }
    $('play').textContent = run ? 'Pause' : t >= T ? 'Run it again' : 'Play';
  }
  function setRun(on) { if (on) { mode = 'cycle'; if (t >= T) { t = 0; follow = true; lastCam = -1 } } run = on; show() }
  $('play').onclick = () => setRun(!run);
  $('bar').oninput = e => { mode = 'cycle'; run = false; t = e.target.value / 1000 * T; show() };
  const square = b => Math.min(Math.abs(b), Math.abs(180 - Math.abs(b))) < 1;
  for (const k in sl) sl[k][0].oninput = e => {
    if (mode === 'cycle') { Object.assign(man, { x: gx.position.x + HOME.x, y: gy.position.z, z: gz.position.y + HOME.z, b: gb.rotation.z * 180 / Math.PI }); man.z = Math.min(man.z, 400) }
    mode = 'hand'; run = false; let v = +e.target.value, msg = 'You have the controls. Slide any axis.';
    if (k === 'b' && man.z > SAFE) { man.z = SAFE; msg = 'The table backed away first. Turning it close to the spindle would hit the cutter.' }
    if (k === 'z' && !square(man.b) && v > SAFE) { v = SAFE; msg = 'The table has to be square to the spindle before it moves in.' }
    if (k === 'z' && v > 400) { v = 400; msg = 'Stopped just short of the cutter.' }
    if (k === 'b' && Math.abs(v - 180) < 4) v = 180; if (k === 'b' && Math.abs(v) < 4) v = 0;
    man[k] = v; $('cap').textContent = msg; show();
  };
  document.querySelectorAll('[data-view]').forEach(b => b.onclick = () => { follow = false; look(b.dataset.view) });

  const size = () => { const w = view.clientWidth, h = view.clientHeight; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix() };
  size(); look('fixture', true); new ResizeObserver(size).observe(view);
  // hide the tool magazine and control when the camera would be inside or behind them
  const near = ['magazine', 'control'].map(n => [meshes[n], new THREE.Box3().setFromObject(meshes[n]).expandByScalar(450)]);
  const clear = () => { const ray = new THREE.Ray(cam.position, orb.target.clone().sub(cam.position).normalize()); for (const [m, b] of near) m.visible = !b.containsPoint(cam.position) && !(cam.position.distanceTo(orb.target) < 3000 && ray.intersectsBox(b)) };
  let seen = true; new IntersectionObserver(e => seen = e[0].isIntersecting).observe(view);
  let last = performance.now();
  const draw = now => {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (seen) {
      if (run) { t = Math.min(T, t + dt); if (t >= T) run = false; show() }
      if (want) { const k = 1 - Math.exp(-dt * 3.2); cam.position.lerp(want[0], k); orb.target.lerp(want[1], k); if (cam.position.distanceTo(want[0]) < 4) want = null }
      if (mode === 'cycle' && run && S0.spin > .5) { spinA += dt * 22; gs.rotation.y = -spinA }
      orb.update(); clear(); R.render(S, cam);
    }
    requestAnimationFrame(draw);
  };
  view.classList.add('ready'); show(); if (!calm) setRun(true);
  window.oneSetup = { T, seek: s => { run = false; mode = 'cycle'; t = s; show() }, look: n => { follow = false; look(n, true) }, frame: () => { orb.update(); clear(); R.render(S, cam) } };
  requestAnimationFrame(draw);
}
