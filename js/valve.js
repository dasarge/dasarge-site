// Overflow / make-up air valve, simplified from US 6,979,428. Not to scale.
(function(){
  const TILT = -15;                      // degrees the valve and tank lean; negative rises to the right
  const INTAKE = 45;                     // degrees below level, as seen on screen
  const box = document.getElementById('valve'); if (!box) return;
  const CX = 240, CY = 260, r = TILT * Math.PI / 180, S = Math.sin(r), C = Math.cos(r);
  const wy = (x, y) => CY + (x - CX) * S + (y - CY) * C;
  const rot = `rotate(${TILT} ${CX} ${CY})`, side = `translate(149 158) rotate(${INTAKE - TILT})`;
  const INSIDE = 'M122 306V173.6L181 140V132H166V98H222V132H211V140L258 168V430H-10V306Z';
  box.querySelector('.view').innerHTML = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="-30 40 480 500" role="img" aria-label="Cutaway of a valve block tilted 15 degrees on top of a tank, with an air intake at 45 degrees. Filling pushes air out past the top valve. Draining draws filtered air in through the intake valve.">
<defs>
  <pattern id="vh" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="9" height="9" fill="#f3f5f8"/><path d="M0 0V9" stroke="#a3abb9" stroke-width="1.6"/></pattern>
  <clipPath id="vi"><path d="${INSIDE}" transform="${rot}"/></clipPath>
</defs>
<rect x="-30" y="40" width="480" height="500" fill="#fff"/>
<g clip-path="url(#vi)"><path data-w fill="#bcd8ef"/><path data-s fill="none" stroke="#4f88b8" stroke-width="2.5"/></g>
<g transform="${rot}" stroke="#1d2330" stroke-width="3" stroke-linejoin="round" fill="none">
  <path stroke="none" fill="url(#vh)" d="M148 62H166V88H181V98H166V132H181V140L160.3 151.5L136.3 109.5L148 103ZM113.7 122.5L137.7 164.5L122 173.6V296H96V133ZM222 62H296V94L222 64ZM211 88H222L296 118V296H258V168L211 140V132H222V98H211Z"/>
  <path data-in stroke="#4f88b8" stroke-width="13" stroke-dasharray="12 8" d="M318 395H258"/>
  <path data-out stroke="#4f88b8" stroke-width="13" stroke-dasharray="12 8" d="M13 430V474"/>
  <path d="M96 296V133L113.7 122.5M136.3 109.5L148 103V62H166V88H181V98H166V132H181V140L160.3 151.5M137.7 164.5L122 173.6V304M96 296H122M222 62V64L342 112.6M222 62H296V94M342 136.6L222 88H211V98H222V132H211V140L258 168V383M296 118V296H258"/>
  <path d="M96 296H-18V438H2V476M122 304H-10V430H2M24 476V438H266V407H318M24 430H258V407M266 296V383H318"/>
  <path fill="#dfe4ec" d="M158 40H230V62H158Z"/>
  <path data-spring stroke-width="2.2" stroke="#5b6474"/>
  <g data-top><rect x="177" y="120" width="38" height="11" rx="4" fill="#c9822b"/></g>
  <g data-lift stroke="#b3261e" stroke-width="3.5" stroke-linecap="round"><path d="M196 166V134M191 141L196 133L201 141"/></g>
  <g transform="${side}">
    <path d="M0 -13H-95M0 13H-95"/>
    <rect x="-150" y="-36" width="55" height="72" rx="14" fill="#eef1f5"/><path stroke-width="2" stroke-dasharray="3 5" d="M-135 -25V25M-122 -25V25M-109 -25V25"/>
    <g data-side><path fill="#fff" d="M-40 -6H0V6H-40Z"/><rect x="0" y="-18" width="12" height="36" rx="4" fill="#c9822b"/></g>
    <g data-push stroke="#b3261e" stroke-width="3.5" stroke-linecap="round"><path d="M46 -9H18M24 -14L17 -9L24 -4M46 9H18M24 4L17 9L24 14"/></g>
  </g>
  <path data-pa stroke="none" d="M196 330C205 240 207 180 206 140Q206 129 215 127Q219 124 219 114Q218 105 206 104Q197 100 197 90Q198 78 222 78L350 129"/>
  <path data-pb stroke="none" d="M61.5 6.4L146 150Q156 168 176 157Q192 158 192 182C196 250 170 320 110 415"/>
  <g data-dots fill="#2f7d5b" stroke="none"></g>
</g>
<g font-family="Segoe UI,system-ui,Arial,sans-serif" font-size="17" font-weight="600" fill="#1F3A5F">
  <text x="-24" y="168">Air filter</text><text x="322" y="98" data-la>Air out</text><text x="358" y="374" data-lw>Water in</text><text x="98" y="528" data-ld>Drain</text></g>
</svg>`;
  const q = a => box.querySelector('[data-' + a + ']'), cap = box.querySelector('.say');
  const [fillB, drainB, playB] = box.querySelectorAll('button');
  const dots = q('dots'), N = 16;
  for (let i = 0; i < N; i++) dots.insertAdjacentHTML('beforeend', '<circle r="3.6"/>');
  const LO = wy(-10, 430) - 26, HI = wy(222, 98) - 2, SEAT = wy(133, 167);
  const ease = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const SAY = {
    fill: '<b>Filling.</b> The air lifts the top valve partway and slips out around it.',
    shut: '<b>Filling.</b> The water holds the intake valve shut, so none gets into the air filter.',
    full: '<b>Full.</b> The water lifts the top valve against its upper seat, so no water gets out.',
    low: '<b>Draining.</b> The top valve drops onto its lower seat, so no unfiltered air can come back in.',
    drain: '<b>Draining.</b> The falling water pulls the intake valve open. Filtered air comes in, so no vacuum holds the water back.',
    empty: '<b>Empty.</b> Both valves are closed, ready for the next fill.'
  };
  let t = 0, stop = null, playing = false, last = 0, seen = false, said = '';
  const END = 16;                        // fill 0-6, full 6-8.5, drain 8.5-15, empty 15-16
  function draw(){
    const ph = t < 6 ? 'fill' : t < 8.5 ? 'full' : t < 15 ? 'drain' : 'empty';
    const LOW = (LO - SEAT - 5) / (LO - HI);     // water just below the intake seat
    const k = ph === 'fill' ? t / 6 : ph === 'full' ? 1 : ph === 'empty' ? 0 :
      t < 10.4 ? 1 - (1 - LOW) * Math.max(0, (t - 8.9) / 1.5) : LOW * (1 - Math.min(1, Math.max(0, (t - 10.6) / 4)));
    const y = LO + (HI - LO) * k;
    q('w').setAttribute('d', `M-30 ${y}H450V560H-30Z`); q('s').setAttribute('d', `M-30 ${y}H450`);
    const op = ease((t - 10.4) / .5) * (1 - ease((t - 14.5) / .5));
    const up = ph === 'fill' ? ease((wy(196, 120) - y) / 18) : ph === 'full' ? 1 : 0;      // 1 = on the upper seat
    const lift = ph === 'fill' ? 10 * ease(t / .5) + 11 * up : ph === 'full' ? 21 : ph === 'drain' ? 21 * (1 - ease((t - 8.6) / .4)) : 0;
    q('top').setAttribute('transform', `translate(0 ${-lift})`);
    const b = 120 - lift, z = [0, 1, 2, 3, 4, 5, 6].map(i => `${i % 2 ? 204 : 188} ${62 + (b - 62) * i / 6}`);
    q('spring').setAttribute('d', 'M' + z.join('L'));
    q('side').setAttribute('transform', `translate(${24 * op} 0)`);
    const sup = ph === 'fill' && t > .2 ? 1 : 0, out = ph === 'drain' && t > 8.7 && t < 14.8 ? 1 : 0;
    q('in').style.opacity = sup; q('out').style.opacity = out;
    q('in').style.strokeDashoffset = -t * 60; q('out').style.strokeDashoffset = -t * 60;
    q('la').style.opacity = ph === 'fill' ? 1 : .3; q('lw').style.opacity = sup ? 1 : .3; q('ld').style.opacity = out ? 1 : .3;
    const deep = ease((SEAT - 12 - y) / 14) * (ph === 'empty' || op > 0 ? 0 : 1);
    q('push').style.opacity = deep; q('lift').style.opacity = up;
    const p = ph === 'fill' ? q('pa') : q('pb'), on = ph === 'fill' ? ease(t / .5) * (1 - up) : ph === 'drain' ? op : 0, len = p.getTotalLength();
    [...dots.children].forEach((d, i) => {
      const f = (i / N + t * .28) % 1, a = p.getPointAtLength(f * len);
      d.setAttribute('cx', a.x); d.setAttribute('cy', a.y);
      d.style.opacity = wy(a.x, a.y) > y - 5 ? 0 : on * Math.min(1, f * 10, (1 - f) * 10);
    });
    const msg = ph === 'fill' && y < SEAT ? 'shut' : ph === 'drain' && t < 10.4 ? 'low' : ph;
    if (said !== msg) { said = msg; cap.innerHTML = SAY[msg]; }
    fillB.setAttribute('aria-pressed', ph === 'fill' || ph === 'full'); drainB.setAttribute('aria-pressed', ph === 'drain' || ph === 'empty');
    playB.textContent = playing ? 'Pause' : 'Play';
  }
  function tick(n){
    if (!playing || !seen) { last = 0; return; }
    if (last) t += Math.min(.1, (n - last) / 1000);
    last = n;
    if (stop !== null && t >= stop) { t = stop; stop = null; playing = false; }
    if (t >= END) t -= END;
    draw(); if (playing) requestAnimationFrame(tick);
  }
  const go = () => { if (!last) requestAnimationFrame(tick); };
  const run = (a, b) => { t = a; stop = b; const was = playing; playing = true; draw(); if (!was) { last = 0; go(); } };
  fillB.onclick = () => run(0, 8.45); drainB.onclick = () => run(8.5, 15.9);
  playB.onclick = () => { playing = !playing; stop = null; draw(); if (playing) { last = 0; go(); } };
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  playing = !calm; if (calm) t = 11;
  new IntersectionObserver(e => { seen = e[0].isIntersecting; if (seen && playing) go(); }, { threshold: .2 }).observe(box);
  draw();
  window.valveDemo = { seek: s => { playing = false; stop = null; t = s; draw(); } };
})();
