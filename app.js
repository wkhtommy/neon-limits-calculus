/* NEON LIMITS — app logic (no dependencies, works from file://) */
(function () {
  'use strict';

  const BANK = window.NeonBank;
  const $ = s => document.querySelector(s);
  const STORE_KEY = 'neonLimits.v1';
  const MAX_TRIES = 3;
  const POINTS = [0, 3, 2, 1]; // points for a correct answer on try 1, 2, 3
  const ACCENTS = ['#19e3d0', '#ffd166', '#ff9a3c', '#ff2d8a'];
  const MODE_NAME = { deriv: 'Derivatives', anti: 'Antiderivatives' };

  /* ---------- persistent progress (safe if storage is blocked) ---------- */
  function load() {
    try { return JSON.parse(localStorage.getItem(STORE_KEY)) || {}; } catch (e) { return {}; }
  }
  function save(data) {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(data)); } catch (e) { /* storage unavailable — ignore */ }
  }
  let saved = load();
  saved.best = saved.best || {};
  saved.totals = saved.totals || { answered: 0, correct: 0 };
  saved.len = saved.len || 10;

  /* ---------- state ---------- */
  const S = { mode: 'deriv', level: 1, len: saved.len, queue: [], idx: 0, tries: 0, done: false, opts: [], tally: [0, 0, 0, 0], points: 0 };

  const shuffle = arr => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };

  function show(id) {
    document.querySelectorAll('.screen').forEach(s => { s.hidden = s.id !== 'screen-' + id; });
    document.body.dataset.screen = id;
    window.scrollTo(0, 0);
  }

  /* ---------- level select ---------- */
  function openLevels(mode) {
    S.mode = mode;
    $('#level-title').textContent = MODE_NAME[mode];
    const box = $('#levels');
    box.innerHTML = '';
    BANK.LEVELS[mode].forEach((L, i) => {
      const best = saved.best[`${mode}-${L.level}`];
      const stars = '★'.repeat(L.level) + `<span class="off">${'★'.repeat(4 - L.level)}</span>`;
      const b = document.createElement('button');
      b.className = 'level-card';
      b.style.setProperty('--accent', ACCENTS[i]);
      b.innerHTML = `<span class="lv-stars" aria-label="Difficulty ${L.level} of 4">${stars}</span>
        <div class="lv-num">Level ${L.level}</div>
        <div class="lv-name">${L.name}</div>
        <div class="lv-topics">${L.topics}</div>
        <div class="lv-best">${best ? `Best round: <b>${best.pct}%</b> · ${best.rank}` : '100 questions · not played yet'}</div>`;
      b.addEventListener('click', () => startRound(L.level));
      box.appendChild(b);
    });
    syncChips();
    show('level');
  }
  function syncChips() {
    document.querySelectorAll('.chip').forEach(c => c.setAttribute('aria-checked', String(Number(c.dataset.len) === S.len)));
  }

  /* ---------- quiz ---------- */
  function startRound(level) {
    S.level = level;
    S.queue = shuffle(BANK.problems[S.mode][level]).slice(0, S.len);
    S.idx = 0; S.tally = [0, 0, 0, 0]; S.points = 0;
    $('#hud-mode').textContent = `${MODE_NAME[S.mode]} · L${level}`;
    show('quiz');
    renderQuestion();
  }

  function renderQuestion() {
    const p = S.queue[S.idx];
    S.tries = 0; S.done = false;
    $('#hud-count').textContent = `Question ${S.idx + 1} of ${S.queue.length}`;
    $('#hud-score').textContent = `${S.points} pts`;
    $('#bar').style.width = `${(S.idx / S.queue.length) * 100}%`;
    $('#q-topic').textContent = p.topic;
    $('#q-prompt').innerHTML = p.prompt;
    $('#q-expr').innerHTML = p.expr;
    updateTries();

    S.opts = shuffle([{ html: p.answer, ok: true }, ...p.wrongs.map(h => ({ html: h, ok: false }))]);
    const box = $('#options');
    box.innerHTML = '';
    S.opts.forEach((o, i) => {
      const b = document.createElement('button');
      b.className = 'opt';
      b.innerHTML = `<span class="key">${i + 1}</span>${o.html}`;
      b.setAttribute('aria-label', `Choice ${i + 1}`);
      b.addEventListener('click', () => choose(i));
      box.appendChild(b);
      o.el = b;
    });
    const fb = $('#feedback'); fb.className = 'feedback'; fb.innerHTML = '';
    $('#solution').hidden = true;
    $('#next').hidden = true;
  }

  function updateTries() {
    document.querySelectorAll('#tries i').forEach((dot, i) => dot.classList.toggle('used', i < S.tries));
    $('#tries').setAttribute('aria-label', `${MAX_TRIES - S.tries} tries left`);
  }

  function choose(i) {
    if (S.done) return;
    const o = S.opts[i];
    if (!o || o.el.disabled) return;
    const fb = $('#feedback');
    S.solved = o.ok;
    if (o.ok) {
      S.tries++;
      S.tally[S.tries - 1]++;
      S.points += POINTS[S.tries];
      fb.className = 'feedback good';
      fb.innerHTML = ['', 'Clean hit!', 'Got it!', 'Made it!'][S.tries] + `<small>Correct on try ${S.tries} · +${POINTS[S.tries]} pts</small>`;
      finish();
    } else {
      S.tries++;
      o.el.classList.add('wrong');
      o.el.disabled = true;
      updateTries();
      if (S.tries >= MAX_TRIES) {
        S.tally[3]++;
        fb.className = 'feedback over';
        fb.innerHTML = 'Out of tries<small>Here is the correct answer and how to get it.</small>';
        finish();
      } else {
        const left = MAX_TRIES - S.tries;
        fb.className = 'feedback bad';
        fb.innerHTML = `Not quite<small>${left} ${left === 1 ? 'try' : 'tries'} left</small>`;
        // restart the shake animation on repeated wrong answers
        void fb.offsetWidth;
      }
    }
  }

  function finish() {
    S.done = true;
    updateTries();
    S.opts.forEach(o => {
      o.el.disabled = true;
      if (o.ok) o.el.classList.add('correct');
      else if (!o.el.classList.contains('wrong')) o.el.classList.add('dim');
    });
    const p = S.queue[S.idx];
    $('#steps').innerHTML = p.steps.map(s => `<li>${s}</li>`).join('');
    $('#solution').hidden = false;
    $('#hud-score').textContent = `${S.points} pts`;
    const next = $('#next');
    next.textContent = S.idx + 1 < S.queue.length ? 'Next →' : 'See results →';
    next.hidden = false;
    next.focus({ preventScroll: true });
    requestAnimationFrame(() => $('#solution').scrollIntoView({ behavior: 'smooth', block: 'nearest' }));
    saved.totals.answered++;
    if (S.solved) saved.totals.correct++;
    save(saved);
  }

  function next() {
    if (!S.done) return;
    if (S.idx + 1 < S.queue.length) { S.idx++; renderQuestion(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
    else summary();
  }

  /* ---------- summary ---------- */
  function rankFor(pct) {
    if (pct >= 90) return 'Legend';
    if (pct >= 75) return 'Big Shot';
    if (pct >= 55) return 'Hustler';
    if (pct >= 35) return 'Rookie';
    return 'New in Town';
  }
  function summary() {
    const n = S.queue.length;
    const pct = Math.round((S.points / (3 * n)) * 100);
    const correct = S.tally[0] + S.tally[1] + S.tally[2];
    const rank = rankFor(pct);
    $('#rank').textContent = rank;
    $('#sum-score').innerHTML = `<b>${S.points}</b> / ${3 * n} pts &nbsp;·&nbsp; ${correct} of ${n} solved &nbsp;·&nbsp; ${pct}%`;
    $('#stats').innerHTML = [
      ['s1', S.tally[0], '1st try'], ['s2', S.tally[1], '2nd try'], ['s3', S.tally[2], '3rd try'], ['s0', S.tally[3], 'Missed'],
    ].map(([c, v, l]) => `<div class="stat ${c}"><b>${v}</b><span>${l}</span></div>`).join('');
    const key = `${S.mode}-${S.level}`;
    const prev = saved.best[key];
    let bestMsg;
    if (!prev || pct > prev.pct) {
      saved.best[key] = { pct, rank, date: new Date().toISOString().slice(0, 10) };
      bestMsg = prev ? `New personal best for ${MODE_NAME[S.mode]} L${S.level}! (was ${prev.pct}%)` : `First round on ${MODE_NAME[S.mode]} L${S.level} saved.`;
    } else {
      bestMsg = `Personal best for ${MODE_NAME[S.mode]} L${S.level}: ${prev.pct}% (${prev.rank})`;
    }
    $('#sum-best').textContent = bestMsg;
    save(saved);
    $('#bar').style.width = '100%';
    show('summary');
  }

  /* ---------- wiring ---------- */
  document.querySelectorAll('.mode-card').forEach(b => b.addEventListener('click', () => openLevels(b.dataset.mode)));
  document.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => {
    if (b.dataset.go === 'level') openLevels(S.mode); else show(b.dataset.go);
  }));
  document.querySelectorAll('.chip').forEach(c => c.addEventListener('click', () => {
    S.len = Number(c.dataset.len); saved.len = S.len; save(saved); syncChips();
  }));
  $('#next').addEventListener('click', next);
  $('#again').addEventListener('click', () => startRound(S.level));
  $('#quit').addEventListener('click', () => openLevels(S.mode));

  document.addEventListener('keydown', e => {
    if ($('#screen-quiz').hidden || e.altKey || e.ctrlKey || e.metaKey) return;
    if (/^[1-5]$/.test(e.key)) { e.preventDefault(); choose(Number(e.key) - 1); }
    else if ((e.key === 'Enter' || e.key === 'ArrowRight') && S.done && document.activeElement !== $('#quit')) { e.preventDefault(); next(); }
  });

  show('home');
})();
