// Overflow / make-up air valve, simplified from US 6,979,428. Not to scale.
(function(){
  const TILT = 15;                       // degrees the valve and chamber lean
  const box = document.getElementById('valve'); if (!box) return;
  const CX = 240, CY = 260, r = TILT * Math.PI / 180, S = Math.sin(r), C = Math.cos(r);
  const wy = (x, y) => CY + (x - CX) * S + (y - CY) * C;
  const rot = `rotate(${TILT} ${CX} ${CY})`;
  const INSIDE = 'M134 306V200C134 172 150 158 181 152V122H166V62H222V122H211V152C242 158 258 172 258 200V306H410V430H120V306Z';
  box.querySelector('.view').innerHTML = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="-30 8 480 500" role="img" aria-label="Cutaway of a valve block tilted ${TILT} degrees on top of a chamber. Filling pushes air out past the top valve. Draining draws filtered air in through the side valve.">
<defs>
  <pattern id="vh" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="9" height="9" fill="#f3f5f8"/><path d="M0 0V9" stroke="#a3abb9" stroke-width="1.6"/></pattern>
  <clipPath id="vi"><path d="${INSIDE}" transform="${rot}"/></clipPath>
</defs>
<rect x="-30" y="8" width="480" height="500" fill="#fff"/>
<g clip-path="url(#vi)"><path data-w fill="#bcd8ef"/><path data-s fill="none" stroke="#4f88b8" stroke-width="2.5"/></g>
<g transform="${rot}" stroke="#1d2330" stroke-width="3" stroke-linejoin="round" fill="none">
  <path stroke="none" fill="url(#vh)" d="M96 62H166V122H181V152C150 158 134 172 134 200V214H96ZM222 62H296V84H222ZM222 108H296V296H258V200C258 172 242 158 211 152V122H222ZM96 246H134V296H96Z"/>
  <path data-over stroke="#4f88b8" stroke-width="6" stroke-linecap="round" d="M214 110Q222 104 236 104H340"/>
  <path data-in stroke="#4f88b8" stroke-width="11" stroke-dasharray="12 8" d="M66 405H122"/>
  <path data-out stroke="#4f88b8" stroke-width="13" stroke-dasharray="12 8" d="M388 428V474"/>
  <path d="M96 214V62H166M222 62H296V84M296 108V296M96 296V246M96 214H134V200C134 172 150 158 181 152V122H166V62M222 62V84H342M342 108H222V122H211V152C242 158 258 172 258 200V296M134 296V246H96"/>
  <path fill="#dfe4ec" d="M158 40H230V62H158Z"/>
  <path d="M134 296H96M112 296V395H66M258 296H418V438H398V476M258 304H410V430H398M134 304H120V395M66 415H112V438H378V476M120 415V430H378M96 214H66M96 246H66"/>
  <rect x="8" y="188" width="58" height="84" rx="14" fill="#eef1f5"/><path stroke-width="2" stroke-dasharray="3 5" d="M24 200V260M37 200V260M50 200V260"/>
  <g data-top><path fill="#fff" d="M189 119V150H203V119Z"/><rect x="170" y="108" width="48" height="13" rx="4" fill="#c9822b"/></g>
  <g data-side><path fill="#fff" d="M95 224H135V236H95Z"/><rect x="135" y="206" width="12" height="48" rx="4" fill="#c9822b"/></g>
  <path data-pa stroke="none" d="M212 330C210 220 207 180 207 140L208 116Q216 97 240 96H352"/>
  <path data-pb stroke="none" d="M-34 218H112Q146 220 150 200Q156 186 180 204C214 230 220 300 236 420"/>
  <g data-dots fill="#2f7d5b" stroke="none"></g>
</g>
<g font-family="Segoe UI,system-ui,Arial,sans-serif" font-size="17" font-weight="600" fill="#1F3A5F">
  <text x="0" y="238">Air filter</text><text x="364" y="94" data-la>Air out</text><text x="-14" y="394" data-lw>Water in</text><text x="372" y="492" data-ld>Drain</text></g>
</svg>`;
  const q = a => box.querySelector('[data-' + a + ']'), cap = box.querySelector('.say');
  const [fillB, drainB, playB] = box.querySelectorAll('button');
  const dots = q('dots'), N = 16;
  for (let i = 0; i < N; i++) dots.insertAdjacentHTML('beforeend', '<circle r="4"/>');
  const LO = wy(410, 430) - 26, HI = wy(222, 108) - 3;
  const ease = x => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  const SAY = {
    fill: '<b>Filling.</b> Rising water pushes the air out past the top valve.',
    full: '<b>Full.</b> Water reaches the overflow, and a sensor signals the controller to shut the water off.',
    drain: '<b>Draining.</b> The top valve closes. The side valve opens and lets filtered air in, so no vacuum holds the water back.',
    empty: '<b>Empty.</b> Both valves are closed, ready for the next fill.'
  };
  let t = 0, stop = null, playing = false, last = 0, seen = false, said = '';
  const END = 16;                        // fill 0-6, full 6-8.5, drain 8.5-15, empty 15-16
  function draw(){
    const ph = t < 6 ? 'fill' : t < 8.5 ? 'full' : t < 15 ? 'drain' : 'empty';
    const k = ph === 'fill' ? t / 6 : ph === 'full' ? 1 : ph === 'drain' ? 1 - ease((t - 9) / 5.6) : 0;
    const y = LO + (HI - LO) * k;
    q('w').setAttribute('d', `M-30 ${y}H450V508H-30Z`); q('s').setAttribute('d', `M-30 ${y}H450`);
    const up = ease(t / .5) * (1 - ease((t - 7.9) / .5)), op = ease((t - 8.6) / .5) * (1 - ease((t - 14.5) / .5));
    q('top').setAttribute('transform', `translate(0 ${-24 * up})`);
    q('side').setAttribute('transform', `translate(${25 * op} 0)`);
    const wet = ph === 'full' ? 1 - ease((t - 7.6) / .6) : 0, sup = ph === 'fill' ? 1 : ph === 'full' && t < 7 ? 1 : 0, out = ph === 'drain' && t > 8.8 && t < 14.8 ? 1 : 0;
    q('over').style.opacity = wet; q('in').style.opacity = sup; q('out').style.opacity = out;
    q('in').style.strokeDashoffset = -t * 60; q('out').style.strokeDashoffset = -t * 60;
    q('la').style.opacity = ph === 'fill' ? 1 : .3; q('lw').style.opacity = sup ? 1 : .3; q('ld').style.opacity = out ? 1 : .3;
    const p = ph === 'fill' ? q('pa') : q('pb'), on = ph === 'fill' ? up : ph === 'drain' ? op : 0, len = p.getTotalLength();
    [...dots.children].forEach((d, i) => {
      const f = (i / N + t * .28) % 1, a = p.getPointAtLength(f * len);
      d.setAttribute('cx', a.x); d.setAttribute('cy', a.y);
      d.style.opacity = wy(a.x, a.y) > y - 5 ? 0 : on * Math.min(1, f * 10, (1 - f) * 10);
    });
    if (said !== ph) { said = ph; cap.innerHTML = SAY[ph]; }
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
