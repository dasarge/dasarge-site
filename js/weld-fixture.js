// Rotary welding fixture, interactive 3D view. Mounts into #weld. Units are inches, Z up, roll axis along X.
const host = document.getElementById('weld');
if (host) new IntersectionObserver((e, o) => { if (e.some(x => x.isIntersecting)) { o.disconnect(); mount().catch(() => host.classList.add('no3d')) } }, { rootMargin: '500px' }).observe(host);

async function mount() {
  const [THREE, { OrbitControls }, { RoomEnvironment }] = await Promise.all([import('three'), import('./vendor/OrbitControls.js'), import('./vendor/RoomEnvironment.js')]);
  const $ = s => host.querySelector(s), calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const WORK = 44, DROP = 29.5, DMIN = 6.5, DMAX = 20;      // weld height; roll axis above deck; deck travel
  const D2R = Math.PI / 180, V = (x, y, z) => new THREE.Vector3(x, y, z);

  // ---- weld stations. side -1 = front of the machine, +1 = back
  const ST = [
    { n: 'Head 1, side', head: -1, side: -1, roll: 0, kind: 'boss' },
    { n: 'Head 1, top', head: -1, side: -1, roll: 5, kind: 'top' },
    { n: 'Head 2, side', head: 1, side: 1, roll: 0, kind: 'boss' },
    { n: 'Head 2, top', head: 1, side: 1, roll: -5, kind: 'top' },
    { n: 'Head 1, underside', head: -1, side: 1, roll: -185, kind: 'under' },
    { n: 'Head 2, underside', head: 1, side: -1, roll: -175, kind: 'under' }];
  const seam = (s, u) => s.kind === 'boss' ? V(40 + 4.7 * Math.sin(u * 2 * Math.PI), s.head * 26.3, 4.7 * Math.cos(u * 2 * Math.PI)) : V(14 + 22 * u, s.head * 25.2, s.kind === 'top' ? 8.3 : -8.3);
  const rollPt = (p, deg) => { const a = deg * D2R, c = Math.cos(a), q = Math.sin(a); return V(p.x, p.y * c - p.z * q, p.y * q + p.z * c) };
  const mid = s => s.kind === 'boss' ? V(40, s.head * 26.3, 0) : seam(s, .5);
  const deckFor = (s, roll) => Math.min(DMAX, Math.max(DMIN, WORK - DROP - rollPt(mid(s), roll).z));

  // ---- timeline
  const segs = [], caps = []; let T = 0, E = { roll: 0, D: 14.5, walk: 0, back: 0, u: ST.map(() => 0), st: 0, arc: 0 };
  const cp = e => ({ ...e, u: [...e.u] }), go = (d, to) => { const f = cp(E); if (to.u) to = { ...to, u: Object.assign([...E.u], to.u) }; segs.push({ t: T, d, f, to }); E = { ...E, ...to }; T += d }, cap = s => caps.push([T, s]), jump = [];
  cap('Two boom heads balance on one frame, with the lift centered under the weight.'); go(1.2, {});
  ST.forEach((s, i) => {
    const p = ST[i - 1], turn = !p || p.roll !== s.roll, walk = p && p.side !== s.side, k = p ? Math.abs(p.roll - s.roll) : 0;
    if (turn && p) { cap(k > 90 ? 'The welder steps back and the frame rolls over.' : 'The frame rolls and the lift follows, so the weld stays at 44 in.'); if (k > 20) go(.5, { back: 1 }); go(k > 90 ? 3.2 : 1.6, { roll: s.roll, D: deckFor(s, s.roll), st: i }) } else go(.01, { st: i, D: deckFor(s, s.roll) });
    if (walk) { cap('He walks around to the other side. No bending, no step stool.'); go(3, { walk: s.side > 0 ? 1 : 0, back: 1 }) }
    go(.5, { back: 0 }); jump.push(T);
    cap(s.n + ': welding at 44 in, standing upright.'); go(s.kind === 'boss' ? 3 : 2.6, { u: { [i]: 1 }, arc: 1 }); go(.2, { arc: 0 });
  });
  cap('Both heads welded in one loading.'); go(1.5, { back: 1 });
  const ease = u => u * u * (3 - 2 * u);
  const at = t => { let i = segs.length - 1; while (i > 0 && segs[i].t > t) i--; const g = segs[i], q = Math.min(1, Math.max(0, (t - g.t) / g.d)), o = cp(g.f); for (const k in g.to) { if (k === 'u') g.to.u.forEach((x, j) => o.u[j] = g.f.u[j] + (x - g.f.u[j]) * q); else if (k === 'st') o.st = g.to.st; else if (k === 'arc') o.arc = q < 1 ? (g.to.arc || g.f.arc && q < 0) : g.to.arc; else o[k] = g.f[k] + (g.to[k] - g.f[k]) * ease(q) } return o };

  // ---- scene
  const cv = $('canvas'), R = new THREE.WebGLRenderer({ canvas: cv, antialias: true });
  R.setPixelRatio(Math.min(2, devicePixelRatio || 1)); R.toneMapping = THREE.ACESFilmicToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
  const S = new THREE.Scene(); S.background = new THREE.Color('#dfe5ed'); S.fog = new THREE.Fog('#dfe5ed', 330, 620);
  S.environment = new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(), .04).texture; S.environmentIntensity = .55;
  const sun = new THREE.DirectionalLight('#fff', 2.1); sun.position.set(90, -110, 190); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .15;
  Object.assign(sun.shadow.camera, { left: -110, right: 110, top: 110, bottom: -110, near: 40, far: 420 }); S.add(sun);
  const fill = new THREE.DirectionalLight('#e4ecff', .9); fill.position.set(60, 160, 90); S.add(fill);
  const cam = new THREE.PerspectiveCamera(30, 1, 1, 1500); cam.up.set(0, 0, 1);
  const orb = new OrbitControls(cam, cv); orb.enableDamping = true; orb.enableZoom = false; orb.enablePan = false; orb.maxPolarAngle = 1.53;
  const M = (c, metal = .15, rough = .6) => new THREE.MeshStandardMaterial({ color: c, metalness: metal, roughness: rough, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  const steel = M('#a9afb5', .5, .5), blue = M('#3f7fc0'), grey = M('#6f7f88'), yel = M('#d9a437'), dark = M('#3a4046', .4, .5), bright = M('#cfd4d9', .7, .3), deckM = M('#7f868d', .3, .7), hole = M('#1b2b40');
  const ink = new THREE.LineBasicMaterial({ color: '#1d2836', transparent: true, opacity: .35 });
  const add = (p, g, m, x = 0, y = 0, z = 0) => { const q = new THREE.Mesh(g, m); q.position.set(x, y, z); q.castShadow = q.receiveShadow = true; q.add(new THREE.LineSegments(new THREE.EdgesGeometry(g, 35), ink)); p.add(q); return q };
  const box = (p, m, x0, y0, z0, x1, y1, z1) => add(p, new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  const cylX = (p, m, r, x0, x1, y, z, n = 40) => { const g = new THREE.CylinderGeometry(r, r, x1 - x0, n); g.rotateZ(Math.PI / 2); return add(p, g, m, (x0 + x1) / 2, y, z) };
  const cylY = (p, m, r, y0, y1, x, z, n = 32) => add(p, new THREE.CylinderGeometry(r, r, y1 - y0, n), m, x, (y0 + y1) / 2, z);
  const plateY = (p, m, pts, y, t, holes = []) => { const s = pts instanceof THREE.Shape ? pts : new THREE.Shape(pts.map(a => new THREE.Vector2(...a))); holes.forEach(([x, z, r]) => { const h = new THREE.Path(); h.absarc(x, z, r, 0, 7); s.holes.push(h) }); const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false, curveSegments: 20 }); g.rotateX(Math.PI / 2); return add(p, g, m, 0, y + t, 0) };
  const G = p => { const g = new THREE.Group(); p.add(g); return g };
  const floor = new THREE.Mesh(new THREE.CircleGeometry(700, 48), new THREE.MeshStandardMaterial({ color: '#c6cdd7', roughness: .95 })); floor.receiveShadow = true; S.add(floor);

  // scissor lift
  // Estimated weights in lb and centers along X: two heads, box frame, faceplate and hub, positioner.
  const LOAD = [[1400, 28], [1400, 28], [800, 29], [700, -3], [3500, -15]];
  const CG = LOAD.reduce((a, [w, x]) => a + w * x, 0) / LOAD.reduce((a, [w]) => a + w, 0);
  const X0 = Math.round(CG) - 44, X1 = X0 + 88, W = 20, LEG = 74;   // the lift is centered under the load
  for (const y of [-W, W - 3]) box(S, yel, X0, y, 0, X1, y + 3, 3); box(S, yel, X0, -W, 0, X0 + 3, W, 3); box(S, yel, X1 - 3, -W, 0, X1, W, 3);
  const deck = G(S); box(deck, deckM, X0, -W - 1, -1, X1, W + 1, 0); for (const y of [-W, W - 2]) box(deck, yel, X0, y, -4, X1, y + 2, -1); box(deck, yel, X0, -W, -4, X0 + 2, W, -1); box(deck, yel, X1 - 2, -W, -4, X1, W, -1);
  const legs = []; for (const s of [-1, 1]) for (const k of [0, 1]) { const g = G(S); box(g, k ? dark : yel, 0, -.6, -1.3, LEG, .6, 1.3); g.userData = { k, y: s * (k ? 14.6 : 16.2) }; legs.push(g) }
  const rollers = [G(S), G(S), G(S), G(S)]; rollers.forEach(g => cylY(g, bright, 1.3, -18, 18, 0, 0, 20)); const axle = G(S); cylY(axle, bright, 1, -17.6, 17.6, 0, 0, 20);
  function lift(D) { deck.position.z = D; const z0 = 2.2, z1 = Math.max(D - 2.6, z0 + .2), h = z1 - z0, run = Math.sqrt(LEG * LEG - h * h), a = Math.atan2(h, run), x = X0 + 5; legs.forEach(g => { const { k, y } = g.userData; g.position.set(x, y, k ? z1 : z0); g.rotation.y = k ? a : -a }); [[x, z0], [x, z1], [x + run, z0], [x + run, z1]].forEach((p, i) => rollers[i].position.set(p[0], 0, p[1])); axle.position.set(x + run / 2, 0, (z0 + z1) / 2) }

  // center of mass: a line from the roll axis down to the middle of the lift
  { const m = new THREE.MeshBasicMaterial({ color: '#c0392b' }), c = Math.round(CG); for (let z = .5; z < 19; z += 2.4) { const q = new THREE.Mesh(new THREE.CylinderGeometry(.28, .28, 1.4, 10).rotateX(Math.PI / 2), m); q.position.set(c, 0, z + .7); deck.add(q) }
    const d = new THREE.Mesh(new THREE.RingGeometry(2.4, 3.2, 40), m); d.position.set(c, 0, .12); deck.add(d); for (const a of [0, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(a ? .5 : 9, a ? 9 : .5, .1), m); b.position.set(c, 0, .12); deck.add(b) } }
  // weld positioner, fixed to the deck
  box(deck, grey, -27, -17, 0, 1, 17, 2); box(deck, grey, -24, -11, 2, -8, 11, 40); box(deck, dark, -27, -9, 4, -24, 9, 24);
  for (const y of [-14, 12]) { plateY(deck, grey, [[-24, 2], [-4, 2], [-9, 36], [-19, 36]], y, 2); cylY(deck, bright, 4, y - 1, y + 3, -14, DROP); cylY(deck, dark, 1.6, y - 1.8, y + 3.8, -14, DROP) }
  cylX(deck, grey, 8, -8, -3, 0, DROP);

  // the rolling part
  const roll = G(deck); roll.position.z = DROP;
  cylX(roll, bright, 17, -3, -.6, 0, 0, 64); for (let i = 0; i < 6; i++) { const g = G(roll); g.rotation.x = i * Math.PI / 3 + .3; box(g, dark, -.7, 11, -.5, -.45, 16.2, .5) }
  cylX(roll, blue, 12, -.6, 1, 0, 0, 48); box(roll, blue, 1, -8, -10, 57, 8, 10); box(roll, blue, 57, -9, -11, 58, 9, 11); cylX(roll, hole, 4, 57.9, 58.15, 0, 0);
  for (const z of [-10.06, 10.06]) for (const x of [8, 34]) box(roll, hole, x, -4, z - .08, x + 14, 4, z + .08);
  const prof = () => { const s = new THREE.Shape(); s.moveTo(14, 8); s.lineTo(36, 8); s.lineTo(42, 8.5); s.absarc(44, 0, 9, 1.35, -1.35, true); s.lineTo(30, -8); s.lineTo(14, -8); s.lineTo(9, -10); s.absarc(12, 0, 9.6, -1.9, 1.9, true); s.lineTo(14, 8); return s };
  for (const h of [-1, 1]) {
    const y = (a, b) => h < 0 ? [-b, -a] : [a, b];
    for (const a of [10.25, 24.25]) plateY(roll, steel, prof(), y(a, a + .75)[0], .75, [[12, 0, 2.6], [40, 0, 2.6]]);
    const [p, q] = y(11, 24.25); box(roll, steel, 14, p, -11.5, 14.75, q, 11.5); box(roll, steel, 35.25, p, -11.5, 36, q, 11.5); for (const e of [[p, p + .75], [q - .75, q]]) box(roll, steel, 14.75, e[0], -11.5, 35.25, e[1], 11.5);
    for (const x of [12, 40]) { const [c, d] = y(8, 27.6); cylY(roll, bright, 2.4, c, d, x, 0); const [i, j] = y(25, 26.2); cylY(roll, steel, 4.4, i, j, x, 0); const [k, l] = y(26.2, 27); cylY(roll, blue, 3.3, k, l, x, 0) }
  }
  // seams: dull line where a weld goes, bead where it has been laid
  const beads = ST.map(s => { const N = 60, c = new THREE.CatmullRomCurve3(Array.from({ length: N + 1 }, (_, i) => seam(s, i / N)), false); const mk = (r, m) => { const g = new THREE.TubeGeometry(c, N, r, 8), q = new THREE.Mesh(g, m); roll.add(q); return q }; mk(.16, new THREE.MeshBasicMaterial({ color: '#1d2836' })); const b = mk(.42, new THREE.MeshStandardMaterial({ color: '#e0903a', emissive: '#c4560a', emissiveIntensity: .8, roughness: .5 })); return u => { b.visible = u > .005; b.geometry.setDrawRange(0, Math.round(u * N) * 48) } });

  // working-height line
  const guide = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: '#c0392b' })); { const p = []; for (const y of [-31, 31]) for (let x = -6; x < 72; x += 4) p.push(x, y, WORK, x + 2.4, y, WORK); for (let y = -31; y < 31; y += 4) p.push(72, y, WORK, 72, Math.min(31, y + 2.4), WORK); guide.geometry.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)) } S.add(guide);

  // the welder, 6 ft tall
  const man = G(S), jac = M('#4b5f7d', 0, .85), pant = M('#38404b', 0, .9), glove = M('#a8743a', 0, .8), boot = M('#2a2521', 0, .8), hood = M('#23282f', .2, .4), lens = M('#2f7f5f', .3, .15);
  const cap3 = (p, m, r, l, x, y, z) => { const g = new THREE.CapsuleGeometry(r, l, 6, 16); g.rotateX(Math.PI / 2); const q = new THREE.Mesh(g, m); q.position.set(x, y, z); q.castShadow = true; p.add(q); return q };
  for (const s of [-1, 1]) { cap3(man, pant, 3.1, 28, s * 4, 0, 19); const b = new THREE.Mesh(new THREE.BoxGeometry(4.2, 11, 4), boot); b.position.set(s * 4, 2, 2); b.castShadow = true; man.add(b) }
  const tors = cap3(man, jac, 6.2, 13, 0, 0, 47); tors.scale.set(1.2, .8, 1); cap3(man, jac, 2.6, 2, 0, .3, 61);
  const hd = G(man); hd.position.set(0, .8, 66.6); hd.rotation.x = -.35; { const g = new THREE.Mesh(new THREE.SphereGeometry(4.9, 24, 18), hood); g.scale.set(.92, 1.05, 1.12); g.castShadow = true; hd.add(g); const f = new THREE.Mesh(new THREE.BoxGeometry(6.6, 1.6, 8), hood); f.position.set(0, 4.4, -1.4); f.castShadow = true; hd.add(f); const l = new THREE.Mesh(new THREE.BoxGeometry(4.6, .3, 2.2), lens); l.position.set(0, 5.3, .4); hd.add(l) }
  const bone = (m, r) => { const q = new THREE.Mesh(new THREE.CapsuleGeometry(r, 1, 6, 14), m); q.castShadow = true; S.add(q); return (a, b) => { const d = b.clone().sub(a), l = d.length(); q.position.copy(a).addScaledVector(d, .5); q.scale.set(1, Math.max(.05, l / (1 + 2 * r)), 1); q.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()) } };
  const arms = [-1, 1].map(s => ({ s, u: bone(jac, 2.1), f: bone(jac, 1.8), h: bone(glove, 1.7) })), torch = bone(dark, .55);
  const flash = new THREE.PointLight('#cfe6ff', 0, 70, 1.4); S.add(flash); const star = new THREE.Mesh(new THREE.SphereGeometry(.75, 14, 10), new THREE.MeshBasicMaterial({ color: '#fff' })); S.add(star);
  const NS = 60, sp = new Float32Array(NS * 3), sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(sp, 3)); const sparks = new THREE.Points(sg, new THREE.PointsMaterial({ color: '#ffb14a', size: .55 })); sparks.frustumCulled = false; S.add(sparks);
  function pose(o, tip, side) {
    const sx = Math.min(44, Math.max(14, tip.x)), yb = 40 + o.back * 13, xe = 84, L1 = xe - sx, tot = 2 * L1 + 2 * yb, d = o.walk * tot; let x, y, face;
    if (d < L1) { x = sx + d; y = -yb; face = o.walk > .001 ? -90 : 0 } else if (d < L1 + 2 * yb) { x = xe; y = -yb + d - L1; face = 0 } else { x = xe - (d - L1 - 2 * yb); y = yb; face = o.walk < .999 ? 90 : 180 }
    man.position.set(x, y, 0); man.rotation.z = face * D2R; man.updateMatrixWorld();
    const W2 = p => p.applyMatrix4(man.matrixWorld), work = o.back < .5 && (o.walk < .001 || o.walk > .999);
    const out = V(0, side, .75).normalize(), grip = tip.clone().addScaledVector(out, 7.5);
    for (const a of arms) { const sh = W2(V(a.s * 7.6, .6, 57)), rest = W2(V(a.s * 9, 5, 36)), k = 1 - Math.min(1, o.back * 2.2), hand = work ? rest.lerp(a.s > 0 ? grip : grip.clone().add(V((side < 0 ? -1 : 1) * 3, side * 2.4, 1)), k) : rest; const dv = hand.clone().sub(sh), l = Math.min(24.4, dv.length()); dv.setLength(l); const H = sh.clone().add(dv), hgt = Math.sqrt(Math.max(.2, 12.4 * 12.4 - l * l / 4)), pole = W2(V(a.s * 14, -4, 40)).sub(sh), ax = dv.clone().normalize(); pole.addScaledVector(ax, -pole.dot(ax)).normalize(); const el = sh.clone().addScaledVector(dv, .5).addScaledVector(pole, hgt); a.u(sh, el); a.f(el, H); a.h(H.clone().addScaledVector(ax, -1.2), H.clone().addScaledVector(ax, .8)); if (a.s > 0) torch(H, work && k > .95 ? tip.clone().addScaledVector(out, .9) : H.clone().add(W2(V(0, 5, 0)).sub(W2(V(0, 0, 0))))) }
  }

  // ---- views and controls
  const cams = { front: [[178, -74, 70], [16, -10, 35]], back: [[178, 74, 70], [16, 10, 35]], end: [[196, -40, 74], [14, 0, 33]] };
  let want = null, follow = true, lastSide = -1; const look = (n, now) => { const [p, q] = cams[n].map(a => V(...a)); p.sub(q).multiplyScalar(Math.max(1, 1.35 / cam.aspect)).add(q); if (now || calm) { cam.position.copy(p); orb.target.copy(q); want = null } else want = [p, q] };
  orb.addEventListener('start', () => { want = null; follow = false });
  let t = 0, run = false, hand = null; const btn = $('[data-play]'), bar = $('[data-bar]'), rs = $('[data-roll]'), out = $('[data-cap]');
  function show() {
    const o = hand ? { ...at(t), ...hand, arc: 0 } : at(t), s = ST[o.st]; if (hand) o.D = deckFor(s, o.roll);
    lift(o.D); roll.rotation.x = o.roll * D2R; beads.forEach((b, i) => b(o.u[i]));
    const u = Math.min(1, o.u[o.st]), lp = hand ? mid(s) : seam(s, u), w = rollPt(lp, o.roll); w.z += DROP + o.D; const m = rollPt(mid(s), o.roll).z + DROP + o.D, front = o.walk < .5 ? -1 : 1;
    pose(o, w, front); star.visible = sparks.visible = !!o.arc; flash.intensity = o.arc ? 900 + 500 * Math.random() : 0; star.position.copy(w); flash.position.copy(w).add(V(0, front * 3, 2));
    if (o.arc) { const c = performance.now() / 1000; for (let i = 0; i < NS; i++) { const q = (c * 2 + i * .381) % 1, a = i * 2.4; sp[i * 3] = w.x + Math.cos(a) * q * 7; sp[i * 3 + 1] = w.y + front * Math.abs(Math.sin(a)) * q * 6; sp[i * 3 + 2] = w.z + q * 5 * (1 + Math.sin(i)) - q * q * 22 } sg.attributes.position.needsUpdate = true }
    $('[data-h]').textContent = !hand && Math.abs(m - WORK) > 3 ? 'rolling' : m.toFixed(0) + ' in'; $('[data-d]').textContent = o.D.toFixed(1) + ' in'; const deg = Math.round(((o.roll % 360) + 540) % 360 - 180); $('[data-r]').textContent = Math.abs(deg) + '°'; if (!hand) rs.value = deg;
    let c = caps[0][1]; for (const [q, x] of caps) if (q <= t + .02) c = x; if (hand) c = Math.abs(m - WORK) < .6 ? `${s.n}: the lift holds the weld at 44 in.` : `${s.n} is at ${m.toFixed(0)} in here. That is past the lift's travel, so you would weld it at a flatter angle.`;
    if (out.textContent !== c) out.textContent = c; bar.value = t / T * 1000; btn.textContent = run ? 'Pause' : t >= T ? 'Run again' : 'Play';
    host.querySelectorAll('[data-st]').forEach((b, i) => b.setAttribute('aria-pressed', i === o.st));
    if (follow && front !== lastSide) look(front < 0 ? 'front' : 'back'); lastSide = front;
  }
  const play = on => { hand = null; if (on && t >= T) t = 0; if (on) follow = true; run = on; show() };
  btn.onclick = () => play(!run); bar.oninput = () => { hand = null; run = false; t = bar.value / 1000 * T; show() };
  rs.oninput = () => { run = false; hand = { roll: +rs.value, back: 1 }; show() };
  $('[data-stations]').innerHTML = ST.map((s, i) => `<button type="button" data-st="${i}">${s.n}</button>`).join('');
  $('[data-stations]').onclick = e => { const b = e.target.closest('button'); if (!b) return; hand = null; follow = true; t = jump[+b.dataset.st] + .02; run = !calm; show() };
  const size = () => { const w = cv.parentElement.clientWidth, h = cv.parentElement.clientHeight; R.setSize(w, h, false); const a = cam.aspect; cam.aspect = w / h; cam.updateProjectionMatrix(); return a !== cam.aspect };
  size(); look('front', true); new ResizeObserver(() => { if (size() && follow) look(lastSide < 0 ? 'front' : 'back', true) }).observe(cv.parentElement);
  let seen = true, last = performance.now(); new IntersectionObserver(e => seen = e[0].isIntersecting).observe(host);
  const draw = now => { const dt = Math.min(.05, (now - last) / 1000); last = now; if (seen) { if (run) { t = Math.min(T, t + dt); if (t >= T) run = false; show() } if (want) { const k = 1 - Math.exp(-dt * 2.6); cam.position.lerp(want[0], k); orb.target.lerp(want[1], k); if (cam.position.distanceTo(want[0]) < .3) want = null } orb.update(); R.render(S, cam) } requestAnimationFrame(draw) };
  host.classList.add('ready'); show(); if (!calm) play(true);
  window.weldDemo = { CG, X0, X1, T, jump, ST, deckFor, rollPt, mid, seek: s => { run = false; hand = null; t = s; follow = false; show() }, look: n => { follow = false; look(n, true) }, frame: () => { orb.update(); R.render(S, cam) } };
  requestAnimationFrame(draw);
}
