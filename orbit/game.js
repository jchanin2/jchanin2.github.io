// game.js — MUFFIN IN SPACE. No clock: the stakes are oxygen.
// Every stop is scored like a teacher scores it (work, answer, label) on the FIRST check.
// A clean task adds oxygen; careless ones use it up; an empty tank means an emergency refill (and a lost star).
// (Internally the oxygen gauge keeps the Road Trip engine's names: fuel / tow.)

const $ = id => document.getElementById(id);
const CATS = { label: 'Labels & units', work: 'Work & reasoning', calc: 'Final answers' };
const FUEL = { start: 85, leg: 9, clean: 6, miss: 14, retry: 2, hint: 3, tow: 35 };

const Store = {
  KEY: 'orbit_v1', _d: null,
  load() {
    if (this._d) return this._d;
    try { this._d = JSON.parse(localStorage.getItem(this.KEY)); } catch (e) {}
    if (!this._d || typeof this._d !== 'object' || !this._d.best || typeof this._d.best !== 'object') this._d = { best: {} };
    return this._d;
  },
  best(id) { const b = this.load().best[id]; return b && typeof b.pct === 'number' ? b : null; },
  record(id, pct, stars) {
    const d = this.load(), prev = this.best(id);
    const better = !prev || stars > prev.stars || (stars === prev.stars && pct > prev.pct);
    if (better) d.best[id] = { pct, stars };
    try { localStorage.setItem(this.KEY, JSON.stringify(d)); } catch (e) {}
    return better && !!prev;
  }
};

const Game = { screen: 'menu', routeIdx: 0, items: [], idx: 0, fuel: 100, tows: 0, clean: 0, earned: 0, max: 0, lost: {}, perItem: [], ctrl: null, cur: null };

function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
function half(x) { return Math.round(x * 2) / 2; }
function pts(x) { x = half(x); return Number.isInteger(x) ? String(x) : (Math.floor(x) ? Math.floor(x) : '') + '½'; }
function starStr(n) { return '★'.repeat(n) + '☆'.repeat(3 - n); }
function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  $('screen-' + id).classList.add('active');
  Game.screen = id;
  window.scrollTo(0, 0);
}
function numInput() {
  const i = document.createElement('input');
  i.type = 'text'; i.className = 'in'; i.autocomplete = 'off'; i.spellcheck = false; i.setAttribute('inputmode', 'decimal');
  i.addEventListener('input', () => { i.value = i.value.replace(/[^0-9.\/ ]/g, ''); i.classList.remove('ok', 'bad'); });
  return i;
}
// One-click picker: a row of buttons that exposes .value ('' or the option index).
function chips(options) {
  const d = el('div', 'chips');
  let v = '';
  d.setAttribute('role', 'radiogroup');
  options.forEach((o, i) => {
    const b = el('button', 'chip', o);
    b.type = 'button';
    b.tabIndex = i === 0 ? 0 : -1;
    b.addEventListener('click', e => {
      d.value = String(i); d.classList.remove('ok', 'bad'); SFX.play('select');
      if (e.detail > 0) {             // picked with the mouse: move the cursor on to the next empty box
        const blank = [...$('q-body').querySelectorAll('input')].find(x => !x.readOnly && !x.value.trim());
        if (blank) blank.focus({ preventScroll: true });
      }
    });
    b.addEventListener('keydown', e => {
      const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
      if (!step) return;
      e.preventDefault();
      const kids = [...d.children], n = kids[(i + step + kids.length) % kids.length];
      n.focus(); n.click();
    });
    d.appendChild(b);
  });
  Object.defineProperty(d, 'value', {
    get() { return v; },
    set(x) { v = String(x); [...d.children].forEach((b, i) => { const on = String(i) === v; b.classList.toggle('on', on); if (v !== '') b.tabIndex = on ? 0 : -1; }); }
  });
  return d;
}
function trapMsg(f, v) { if (v == null) return 'Type a number or a fraction, like 3/4 or 1 1/2.'; const t = (f.traps || []).find(t => approxEq(v, t[0])); return t ? t[1] : ''; }
function mark(e, ok) { e.classList.remove('ok', 'bad'); e.classList.add(ok ? 'ok' : 'bad'); }

// ============================================================
// MENU
// ============================================================
function renderMenu() {
  const list = $('route-list');
  list.innerHTML = '';
  ROUTES.forEach((r, i) => {
    const best = Store.best(r.id);
    const card = el('button', 'route-card' + (r.big ? ' big' : ''));
    card.type = 'button';
    card.innerHTML = '<div class="rc-sign">MISSION ' + (i + 1) + '</div><div class="rc-icon">' + r.icon + '</div><div class="rc-name">' + r.name + '</div>' +
      '<div class="rc-blurb">' + r.blurb + '</div><div class="rc-best">' + (best ? '<span class="stars">' + starStr(best.stars) + '</span> best ' + best.pct + '%' : 'not flown yet') + '</div>';
    card.addEventListener('click', () => startRoute(i));
    list.appendChild(card);
  });
}

// ============================================================
// FUEL
// ============================================================
function paintFuel() {
  const f = Math.max(0, Math.min(100, Math.round(Game.fuel)));
  $('fuel-fill').style.width = f + '%';
  $('fuel-fill').className = f > 50 ? 'hi' : f > 20 ? 'mid' : 'lo';
  $('fuel-pct').textContent = f + '%';
}
function addFuel(d) {
  d = Math.round(d);
  if (!d) return;
  Game.fuel = Math.max(0, Math.min(100, Game.fuel + d));
  paintFuel();
  const fd = $('fuel-delta');
  fd.textContent = (d > 0 ? '+' : '−') + Math.abs(d) + '%';
  fd.className = 'fuel-delta ' + (d > 0 ? 'up' : 'down');
  void fd.offsetWidth;
  fd.classList.add('show');
  if (Game.fuel <= 0) tow();
}
function tow() {
  Game.tows++;
  Game.towAt = Date.now();
  SFX.play('alarm');
  $('tow').style.display = 'flex';
  setTimeout(() => $('btn-tow').focus(), 40);
}
function towDone() {
  if (Date.now() - Game.towAt < 700) return;   // a stray Enter must not dismiss the tow screen unread
  $('tow').style.display = 'none';
  Game.fuel = FUEL.tow;
  paintFuel();
  const first = $('q-body').querySelector('input:not([readonly])') || (Game.cur.solved ? $('btn-next') : $('btn-check'));
  if (first) first.focus({ preventScroll: true });
}

// ============================================================
// TRIP FLOW
// ============================================================
function startRoute(i) {
  const r = ROUTES[i];
  Game.routeIdx = i;
  Game.items = r.build(makeRng(Date.now() >>> 0));
  Game.idx = 0; Game.fuel = FUEL.start; Game.tows = 0; Game.clean = 0; Game.earned = 0; Game.lost = {}; Game.perItem = [];
  Game.max = Game.items.reduce((s, it) => s + itemPoints(it), 0);
  $('route-title').textContent = r.icon + '  ' + r.name;
  showScreen('play');
  paintFuel();
  $('fuel-delta').className = 'fuel-delta';
  loadItem();
}

function rubricText(it) {
  let work = 0, ans = 0, lab = 0;
  it.fields.forEach(f => { if (/^Work/.test(f.label)) work += f.pts; else ans += f.pts; if (f.units) lab += f.lpts; });
  if (it.choice) { if (/^Work/.test(it.choice.label)) work += it.choice.pts; else ans += it.choice.pts; }
  const parts = [];
  if (work) parts.push('work ' + pts(work));
  if (ans) parts.push('answer ' + pts(ans));
  if (lab) parts.push('label ' + pts(lab));
  return parts.join(' · ');
}

function renderStrip() {
  const s = $('stops'), n = Game.items.length;
  s.innerHTML = '';
  Game.items.forEach((it, i) => {
    const r = Game.perItem[i];
    const cls = r ? (r.earned >= r.max ? ' full' : r.earned > 0 ? ' part' : ' zero') : i === Game.idx ? ' cur' : '';
    const d = el('span', 'stop' + cls, i === n - 1 && !r ? '🏁' : it.place[0]);
    d.title = 'Task ' + (i + 1) + ': ' + it.place[1];
    s.appendChild(d);
  });
  $('van').style.left = (n > 1 ? Game.idx / (n - 1) * 100 : 0) + '%';
  $('hud-clean').textContent = Game.clean + ' / ' + Game.perItem.filter(Boolean).length;
}

function loadItem() {
  const it = Game.items[Game.idx];
  Game.cur = { scored: false, earned: 0, misses: 0, solved: false, hinted: false, solvedAt: 0 };
  $('q-place').textContent = it.place[0] + '  Task ' + (Game.idx + 1) + ' of ' + Game.items.length + ' · ' + it.place[1];
  $('q-tag').textContent = it.tag;
  $('q-rubric').innerHTML = '<b>' + pts(itemPoints(it)) + ' pts</b> — ' + rubricText(it);
  $('q-prompt').innerHTML = (it.sideVisual ? it.visual : '') + it.prompt;      // rate tables sit beside the question to save height
  $('q-visual').innerHTML = it.sideVisual ? '' : (it.visual || '');
  $('q-model').style.display = 'none';
  $('q-hint').style.display = 'none';
  const body = $('q-body');
  body.classList.remove('locked');
  body.innerHTML = '';
  Game.ctrl = renderWork(it, body);
  setFb('', '');
  $('btn-check').style.display = '';
  $('btn-next').style.display = 'none';
  $('btn-show').style.display = 'none';
  $('btn-hint').style.display = '';
  $('btn-hint').disabled = false;
  renderStrip();
  const card = document.querySelector('.card');
  card.classList.remove('enter'); void card.offsetWidth; card.classList.add('enter');
  window.scrollTo(0, 0);
  const first = body.querySelector('input');
  if (first) setTimeout(() => first.focus({ preventScroll: true }), 40);
}
function setFb(html, kind) { const f = $('fb'); f.innerHTML = html; f.className = 'fb' + (kind ? ' ' + kind : ''); }

function askMuffin() {
  if (Game.cur.solved || Game.cur.hinted) return;
  Game.cur.hinted = true;
  $('btn-hint').disabled = true;
  $('q-hint').innerHTML = '<b>🐾 Muffin says:</b> ' + Game.items[Game.idx].hint;
  $('q-hint').style.display = 'block';
  SFX.play('radio');
  addFuel(-FUEL.hint);
}

function handleCheck() {
  if (Game.screen !== 'play' || Game.cur.solved || $('tow').style.display !== 'none') return;
  const res = Game.ctrl.check();
  if (res.incomplete) {
    SFX.play('soft'); setFb(res.incomplete, 'soft');
    const blank = [...$('q-body').querySelectorAll('input')].find(i => !i.value.trim());
    if (blank) blank.focus({ preventScroll: true });
    return;
  }
  const wrong = res.parts.filter(p => !p.ok);
  let line = '', delta = 0;
  if (!Game.cur.scored) {               // only the FIRST check is scored, like a real test
    Game.cur.scored = true;
    let got = 0, possible = 0;
    res.parts.forEach(p => { possible += p.pts; if (p.ok) got += p.pts; else Game.lost[p.cat] = (Game.lost[p.cat] || 0) + p.pts; });
    Game.cur.earned = got;
    if (got >= possible) { delta = FUEL.clean; line = '<span class="fb-fuel up">+' + delta + '% oxygen</span> Clean task — full credit. '; }
    else { delta = -Math.max(3, Math.round(FUEL.miss * (possible - got) / possible)); line = '<span class="fb-fuel down">−' + (-delta) + '% oxygen</span> ' + pts(got) + ' of ' + pts(possible) + ' points. '; }
  } else if (wrong.length) { delta = -FUEL.retry; line = '<span class="fb-fuel down">−' + FUEL.retry + '% oxygen</span> '; }

  if (!wrong.length) { solved(line + (Game.cur.misses ? 'Fixed — that is what full credit looks like.' : '')); addFuel(delta); return; }
  Game.cur.misses++;
  SFX.play('wrong');
  const card = document.querySelector('.card');
  card.classList.remove('shake'); void card.offsetWidth; card.classList.add('shake');
  setFb(line + wrong.slice(0, 3).map(p => '✗ ' + p.msg).join('<br>') + (wrong.length > 3 ? '<br>…and ' + (wrong.length - 3) + ' more in red.' : ''), 'bad');
  if (Game.cur.misses >= 2) $('btn-show').style.display = '';
  const bad = $('q-body').querySelector('input.bad');
  if (bad) { bad.focus({ preventScroll: true }); bad.select(); }
  addFuel(delta);
}

function solved(msg) {
  const it = Game.items[Game.idx], max = itemPoints(it);
  Game.cur.solved = true;
  Game.cur.solvedAt = Date.now();
  const earned = Math.min(max, half(Game.cur.earned));
  Game.earned += earned;
  Game.perItem[Game.idx] = { earned, max };
  if (earned >= max) Game.clean++;
  $('q-body').classList.add('locked');
  $('q-body').querySelectorAll('input').forEach(i => { i.readOnly = true; });
  SFX.play(earned >= max ? 'correct' : 'stage');
  if (earned >= max) setTimeout(() => SFX.play('cash'), 200);
  setFb(msg, 'good');
  const m = $('q-model');
  m.innerHTML = '<div class="qm-title">⭐ Full-credit work</div>' + it.model.map(l => '<div class="qm-line">' + l + '</div>').join('');
  m.style.display = 'block';
  $('q-hint').style.display = 'none';          // the full-credit work replaces the hint
  $('btn-check').style.display = 'none';
  $('btn-show').style.display = 'none';
  $('btn-hint').style.display = 'none';
  const last = Game.idx >= Game.items.length - 1;
  $('btn-next').textContent = last ? 'Mission complete 🏁' : 'Next task →';
  $('btn-next').style.display = '';
  renderStrip();
  setTimeout(() => { if ($('tow').style.display === 'none') $('btn-next').focus({ preventScroll: true }); }, 40);
  setTimeout(() => window.scrollTo(0, document.documentElement.scrollHeight), 60);
}

function next() {
  if (!Game.cur.solved || Date.now() - Game.cur.solvedAt < 450 || $('tow').style.display !== 'none') return;
  Game.idx++;
  if (Game.idx >= Game.items.length) return finish();
  loadItem();
  SFX.play('vault');
  addFuel(-FUEL.leg);                  // every task uses some oxygen
}

function finish() {
  const r = ROUTES[Game.routeIdx], n = Game.items.length;
  const pct = Math.round(Game.earned / Game.max * 100);
  const base = pct >= 90 ? 3 : pct >= 75 ? 2 : pct >= 55 ? 1 : 0, stars = Math.max(0, base - Game.tows);
  const newBest = Store.record(r.id, pct, stars);
  $('res-stamp').innerHTML = stars === 3 ? 'PERFECT<br>MISSION' : stars ? 'MISSION<br>COMPLETE' : 'MISSION<br>ABORTED';
  $('res-stamp').className = 'pc-stamp s' + stars;
  $('res-title').textContent = r.end;
  $('res-stars').innerHTML = starStr(stars) + (newBest ? '<small>🏆 new best</small>' : '');
  $('res-pct').textContent = pct + '%';
  $('res-pts').textContent = pts(Game.earned) + ' of ' + pts(Game.max) + ' points';
  $('res-fuel').textContent = Math.round(Game.fuel) + '%';
  $('res-clean').textContent = Game.clean + ' / ' + n;
  $('res-tows').textContent = Game.tows;
  $('res-qs').innerHTML = Game.items.map((it, i) => {
    const p = Game.perItem[i] || { earned: 0, max: itemPoints(it) };
    return '<span class="rq ' + (p.earned >= p.max ? 'full' : p.earned > 0 ? 'part' : 'zero') + '" title="' + it.tag + '">' + it.place[0] + ' <b>' + (i + 1) + '</b> ' + pts(p.earned) + '/' + pts(p.max) + '</span>';
  }).join('');
  const lost = Object.keys(Game.lost).filter(k => half(Game.lost[k]) > 0).sort((a, b) => Game.lost[b] - Game.lost[a]);
  $('res-lost').innerHTML = lost.length
    ? lost.map(k => '<div class="lost-row"><span>' + CATS[k] + '</span><span class="lost-bar"><i style="width:' + Math.min(100, Game.lost[k] / Game.max * 400) + '%"></i></span><b>−' + pts(Game.lost[k]) + '</b></div>').join('')
    : '<div class="lost-none">Nowhere. Not a breath wasted.</div>';
  const top = lost[0];
  $('res-verdict').textContent = !top ? 'Mission Control to Muffin: “Every task clean. Work shown, answers labeled. Textbook flying, Commander.”'
    : top === 'label' ? 'Mission Control to Muffin: “The numbers were right but the labels were missing. In space, 6 WHAT matters: meters, square meters or cubic meters? Hours or days?”'
    : top === 'work' ? 'Mission Control to Muffin: “The first step is where it slipped. Choose the calculation, write it down, THEN compute. No doing it in your helmet.”'
    : 'Mission Control to Muffin: “Right plan, wrong arithmetic. Ask if the answer should be bigger or smaller than what you started with, then redo the last step.”';
  const starCost = Math.min(base, Game.tows);
  if (starCost) $('res-verdict').textContent += ' (' + Game.tows + ' refill' + (Game.tows > 1 ? 's' : '') + ' cost ' + starCost + ' ★.)';
  showScreen('results');
  SFX.play(stars === 3 ? 'rankup' : 'cash');
}

// ============================================================
// ONE STOP: work lines, an optional choice, labeled answers
// ============================================================
function renderWork(it, body) {
  const fieldParts = [];
  let choicePart = null;
  const addChoice = () => {
    if (!it.choice) return;
    const row = el('div', 'field-row');
    row.appendChild(el('label', 'field-l', it.choice.label));
    const sel = chips(it.choice.options);
    sel.classList.add('pick');
    row.appendChild(sel);
    body.appendChild(row);
    choicePart = { sel, c: it.choice };
  };
  if (it.choiceFirst) addChoice();
  it.fields.forEach(f => {
    const row = el('div', 'field-row');
    row.appendChild(el('label', 'field-l', f.label));
    const inp = numInput();
    row.appendChild(inp);
    let sel = null;
    if (f.units) { sel = chips(f.units); row.appendChild(sel); }
    body.appendChild(row);
    fieldParts.push({ inp, sel, f });
  });
  if (!it.choiceFirst) addChoice();
  const short = l => l.replace(/^(Work|Answer): /, '');
  return {
    check() {
      if (fieldParts.some(p => !p.inp.value.trim())) return { incomplete: 'Fill in every box before you check.' };
      if (fieldParts.some(p => p.sel && p.sel.value === '') || (choicePart && choicePart.sel.value === ''))
        return { incomplete: '🔎 Something is missing a <b>label</b> or a <b>choice</b>. Click one for every answer — an unlabeled answer loses points on a real test.' };
      const parts = [];
      if (choicePart) {
        const ok = +choicePart.sel.value === choicePart.c.correct, isWork = /^Work/.test(choicePart.c.label);
        mark(choicePart.sel, ok);
        parts.push({ ok, pts: choicePart.c.pts, cat: isWork ? 'work' : 'calc',
          msg: choicePart.c.msg || 'Wrong calculation. A fraction <b>of</b> something is ×. “How many fit?”, sharing, and “how much for the whole?” are ÷ — and the amount you start with goes first.' });
      }
      fieldParts.forEach(p => {
        const v = parseNum(p.inp.value), ok = v != null && approxEq(v, p.f.answer);
        mark(p.inp, ok);
        parts.push({ ok, pts: p.f.pts, cat: /^Work/.test(p.f.label) ? 'work' : 'calc', msg: trapMsg(p.f, v) || '“' + short(p.f.label) + '” isn\'t right — redo that step.' });
        if (p.sel) {
          const okU = p.f.units[+p.sel.value] === p.f.unit;
          mark(p.sel, okU);
          parts.push({ ok: okU, pts: p.f.lpts, cat: 'label', msg: 'Wrong label on “' + short(p.f.label) + '”. What is that number measuring?' });
        }
      });
      return { parts };
    },
    reveal() {
      if (choicePart) choicePart.sel.value = String(choicePart.c.correct);
      fieldParts.forEach(p => { p.inp.value = p.f.show || fmt(p.f.answer); p.inp.classList.remove('bad'); if (p.sel) p.sel.value = String(p.f.units.indexOf(p.f.unit)); });
    }
  };
}

// ============================================================
// WIRING
// ============================================================
document.addEventListener('DOMContentLoaded', () => {
  Store.load();
  SFX.init();
  const mb = $('btn-mute');
  const paintMute = () => { mb.textContent = SFX.icon(); mb.title = SFX.title(); };
  paintMute();
  mb.addEventListener('click', () => { SFX.cycle(); paintMute(); SFX.play('select'); });
  renderMenu();
  $('btn-check').addEventListener('click', handleCheck);
  $('btn-next').addEventListener('click', next);
  $('btn-hint').addEventListener('click', askMuffin);
  $('btn-tow').addEventListener('click', towDone);
  $('btn-show').addEventListener('click', () => { Game.ctrl.reveal(); $('btn-show').style.display = 'none'; setFb('Muffin filled it in. Read each line, then press Check.', 'soft'); });
  $('btn-back').addEventListener('click', () => {
    if (Game.perItem.length > 0 && !confirm('Leave this mission? Your progress on this run won\'t be saved.')) return;
    renderMenu(); showScreen('menu');
  });
  $('btn-again').addEventListener('click', () => startRoute(Game.routeIdx));
  $('btn-menu').addEventListener('click', () => { renderMenu(); showScreen('menu'); });
  $('btn-print').addEventListener('click', () => window.open('practice.html', '_blank'));
  $('btn-print2').addEventListener('click', () => window.open('practice.html?set=rates', '_blank'));
  document.addEventListener('keydown', e => {
    if (e.key !== 'Enter' || Game.screen !== 'play') return;
    const t = e.target, isBtn = t && t.tagName === 'BUTTON';
    const choice = isBtn && t.matches('.chip');
    if (isBtn && !choice) { if (e.repeat) e.preventDefault(); return; }         // real buttons click themselves (once)
    e.preventDefault();
    if (e.repeat || $('tow').style.display !== 'none') return;
    if (Game.cur.solved) return next();
    if (choice && !t.classList.contains('on')) return t.click();                // Enter on an unpicked label picks it…
    handleCheck();                                                              // …otherwise Enter always means Check
  });
});
