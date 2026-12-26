'use strict';
{
  const $ = (s, at = document) => at.querySelector(s), $$ = (s, at = document) => [...at.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData;

  // Films play only while somebody can see them.
  const seen = new IntersectionObserver(list => { for (const { target: v, isIntersecting: on } of list) on && !v.dataset.off ? v.play().catch(() => {}) : v.pause(); }, { threshold: .15 });
  // Their first pictures come when they are near, not before the cover.
  const near = new IntersectionObserver(list => { for (const { target: v, isIntersecting: on } of list) if (on) { v.poster = v.dataset.poster; near.unobserve(v); } }, { rootMargin: '800px' });
  // Whatever moves by itself can be stopped; who wants it calm finds it standing.
  for (const v of $$('main video')) {
    const b = $('.halt', v.parentElement), set = off => { v.dataset.off = off ? 1 : ''; b.textContent = off ? 'Play' : 'Pause'; };
    b.addEventListener('click', () => { set(!v.dataset.off); v.dataset.off ? v.pause() : v.play().catch(() => {}); });
    v.controls = false; b.hidden = false; set(calm); near.observe(v); seen.observe(v);
  }

  // ---- Windows that open over the page
  const film = $('#film'), look = $('#look'), got = $('#got');
  for (const d of [film, look, got]) d.addEventListener('click', e => {
    const r = d.getBoundingClientRect();                       // its own border belongs to the window: only a click beside it closes it
    if (e.target.closest('[data-shut]') || e.target === d && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) d.close();
  });
  $('[data-film]').addEventListener('click', e => { e.preventDefault(); const v = $('video', film); v.poster = v.dataset.poster; v.src ||= v.dataset.src; film.showModal(); v.play().catch(() => {}); });
  film.addEventListener('close', () => $('video', film).pause());

  const shots = [[0, 1], [0, 0], [0, 2], [0, 3], [1, 3], [1, 0], [1, 1], [1, 2], [2, 1], [2, 0], [2, 2], [2, 3]], names = $$('.castles h3').map(h => h.textContent);
  let at = 0;
  const show = i => { at = (i + shots.length) % shots.length; const [m, n] = shots[at]; $('img', look).src = `img/castle_${m}_${n}.webp`; $('img', look).alt = `A fight in ${names[m]}`; $('span', look).textContent = `${names[m]}, ${at % 4 + 1} of 4`; };
  for (const b of $$('.shot')) b.addEventListener('click', () => { show(shots.findIndex(([m, n]) => m == b.dataset.m && n == b.dataset.n)); look.showModal(); });
  for (const b of $$('[data-turn]')) b.addEventListener('click', () => show(at + +b.dataset.turn));
  look.addEventListener('keydown', e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) show(at + d); });

  // ---- Download: what comes next is said at once. Who has no Windows gets no file he cannot open.
  const windows = /Windows NT/.test(navigator.userAgent), first = got.innerHTML;
  for (const a of $$('[data-get]')) a.addEventListener('click', e => {
    if (windows) { got.innerHTML = first; setTimeout(() => got.open || got.showModal(), 400); return; }
    e.preventDefault();
    got.innerHTML = '<h2 id="gotit" tabindex="-1" autofocus>Knightwalker runs on Windows</h2><p>Open this page on a computer with Windows 10 or 11.</p><p class="ways"><button type="button" class="plate" id="send"></button></p><button type="button" class="shut" data-shut>Close</button>';
    const b = $('#send'), url = location.href.split('#')[0]; b.textContent = navigator.share ? 'Send me the link' : 'Copy the link';
    b.addEventListener('click', async () => { try { if (navigator.share) await navigator.share({ title: 'Knightwalker', url }); else { await navigator.clipboard.writeText(url); b.textContent = 'Copied'; } } catch { } });
    got.showModal();
  });

  // ---- The swords on the wall
  const told = $('#told'), hang = $$('.rack button');
  const take = b => { for (const h of hang) { const on = h === b; h.setAttribute('aria-pressed', on); document.getElementById(h.getAttribute('aria-controls')).classList.toggle('shown', on); } };
  told.classList.add('live'); take($('#hang-ArmingSword'));
  for (const b of hang) b.addEventListener('click', () => { take(b); told.scrollIntoView({ block: 'nearest' }); });
  const wall = $('.scroll'), pick = $('#hang-ArmingSword'); wall.scrollLeft = pick.offsetLeft + pick.offsetWidth / 2 - wall.clientWidth / 2;   // on a phone, too, the sword that is told of can be seen

  // ---- The guard, as in the game: he shows a side, the red fills from the middle, and white means a parry would hold now
  const duel = $('#duel'), ring = $('.ring', duel), foe = $('video', duel), said = $('.said', duel), sides = $('.sides', duel), begin = $('#begin'), life = $$('.life i', duel);
  const MID = [-112, 0, 112], WHITE = 230, WORD = ['left', 'above', 'right'];
  let on = false, guard = 1, wounds = 0, parries = 0, stopped = 0, blow = null, wait = 0, last = 0, hush = 0;
  const arc = (r, mid, half) => { const p = a => { a = (a - 90) * Math.PI / 180; return `${(r * Math.cos(a)).toFixed(1)} ${(r * Math.sin(a)).toFixed(1)}`; }; return `M${p(mid - half)}A${r} ${r} 0 0 1 ${p(mid + half)}`; };
  const line = (cls, r, mid, half) => half > .5 ? `<path class="${cls}" d="${arc(r, mid, half)}"/>` : '';
  const say = (text, ms = 900) => { said.textContent = text; clearTimeout(hush); if (ms) hush = setTimeout(() => { said.textContent = ''; }, ms); };
  const draw = () => {
    let s = MID.map(m => line('back', 78, m, 47)).join('');
    s += line('held', 78, MID[guard], 42);
    if (blow) {
      const done = Math.min(1, blow.t / blow.time), m = MID[blow.side];
      s += line('back', 78, m, 48) + line('faint', 78, m, 46) + line('strong', 78, m, 46 * done);
      if (blow.side === guard) s += line('held', 56, m, 42);
      if (blow.time - blow.t <= WHITE) s += line('edge', 101, m, 44) + line('now', 101, m, 40);
    }
    ring.innerHTML = s;
    // He walks up and back in the film, and the sign stays on his breast.
    const k = calm || !foe.duration ? 0 : 1 - Math.abs(foe.currentTime / foe.duration * 2 - 1);
    ring.style.left = `calc(50% + ${2.3 - 1.1 * k}cqh)`; ring.style.top = 43.5 + 4.6 * k + '%'; ring.style.scale = 1 + .26 * k;
  };
  const rest = (cls, text, word) => {
    const mine = sides.contains(document.activeElement) || document.activeElement === duel;
    on = false; blow = null; duel.classList.remove('on'); if (cls) duel.classList.add(cls); sides.hidden = true; say(text, 0); begin.textContent = word; begin.hidden = false;
    if (mine) begin.focus({ preventScroll: true });            // or the next Space would throw the page down
  };
  const end = (cls, text) => rest(cls, text, 'Again');
  const land = () => {
    const good = blow.side === guard; blow = null; wait = 620 + Math.random() * 700;
    if (good) { stopped++; say('Blocked'); return; }
    duel.classList.remove('hurt'); void duel.offsetWidth; duel.classList.add('hurt');
    life[2 - wounds].classList.add('gone');
    if (++wounds === 3) end('lost', `You stopped ${['no blow', 'one blow'][stopped + parries] || stopped + parries + ' blows'}`); else say('Hit');
  };
  const strike = () => {
    if (!on || !blow) return;
    if (blow.time - blow.t > WHITE || blow.side !== guard) { say(blow.time - blow.t > WHITE ? 'Too early' : 'Wrong side', 500); return; }
    blow = null; wait = 900;
    if (++parries === 5) end('won', 'Five parries. He yields.'); else say('Parried');
  };
  const step = now => {
    if (!on) return;
    const dt = Math.min(60, now - last); last = now;
    if (blow) { blow.t += dt; if (blow.t >= blow.time) land(); }
    else if ((wait -= dt) <= 0) blow = { side: Math.random() < .75 ? (guard + 1 + Math.floor(Math.random() * 2)) % 3 : guard, t: 0, time: Math.max(700, 1250 - 35 * (stopped + parries)) };
    draw(); if (on) requestAnimationFrame(step);
  };
  const turn = side => { if (on) { guard = side; for (const b of $$('button', sides)) b.setAttribute('aria-pressed', +b.dataset.side === side); } };
  begin.textContent = 'Try your guard'; begin.hidden = false; draw();
  begin.addEventListener('click', () => {
    if (performance.now() - last < 500) return;                // a blow that came too late is no wish for another round
    on = true; guard = 1; wounds = parries = stopped = 0; blow = null; wait = 2000; last = performance.now();
    for (const i of life) i.classList.remove('gone');
    duel.classList.remove('won', 'lost', 'hurt'); duel.classList.add('on'); begin.hidden = true; sides.hidden = false; $('[data-side="1"]', sides).focus({ preventScroll: true });
    say(matchMedia('(hover: hover)').matches ? 'Guard: mouse or ← ↑ →. On white: right click or Space.' : 'Touch the side he strikes. Touch again on white.', 3000); turn(1); requestAnimationFrame(step);
  });
  for (const b of $$('button', sides)) {
    const side = +b.dataset.side;
    b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') turn(side); });
    // In the game, too, only the heavy attack parries: the right button.
    b.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse') { if (guard === side) strike(); }
      else if (e.button === 2) strike();
      else if (blow) say('Right click', 700);
      turn(side);
    });
    b.addEventListener('focus', () => { if (b.matches(':focus-visible')) turn(side); });
    b.addEventListener('contextmenu', e => e.preventDefault());
  }
  duel.addEventListener('keydown', e => {
    if (!on) return;
    const side = { ArrowLeft: 0, ArrowUp: 1, ArrowRight: 2 }[e.key];
    if (side !== undefined) { turn(side); e.preventDefault(); }
    else if (e.key === ' ' || e.key === 'Enter') { if (!e.repeat) strike(); e.preventDefault(); }
    else if (e.key === 'Escape') stop();
  });
  const stop = () => { if (on) rest('', '', 'Try your guard'); };
  new IntersectionObserver(([e]) => { if (!e.isIntersecting) stop(); }).observe(duel);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
}
