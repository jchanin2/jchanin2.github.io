// game.js — THE MISSING POINTS. The rubric is the game:
// every question is scored the way a teacher scores it — work, answer, label.

const $ = id => document.getElementById(id);
const REAL_TEST_PCT = 67;
const CATS = { label: 'Labels & units', reasoning: 'Work & reasoning', calc: 'Calculations', concept: 'Ratio ideas', detective: 'Red-pen verdicts' };

const MUFFIN = '<svg viewBox="0 0 64 64" aria-hidden="true">' +
  '<ellipse cx="14" cy="27" rx="5" ry="4" fill="#7a5a36"/><ellipse cx="50" cy="27" rx="5" ry="4" fill="#7a5a36"/>' +
  '<ellipse cx="32" cy="41" rx="22" ry="18" fill="#a0794c"/><ellipse cx="32" cy="49" rx="13" ry="9" fill="#b8935a"/>' +
  '<ellipse cx="32" cy="45" rx="5" ry="3" fill="#5c3d1e"/><circle cx="23" cy="35" r="3" fill="#2c1810"/><circle cx="41" cy="35" r="3" fill="#2c1810"/>' +
  '<circle cx="24" cy="34" r="1" fill="#fff"/><circle cx="42" cy="34" r="1" fill="#fff"/>' +
  '<path d="M12 22 Q32 2 52 22 Z" fill="#6b4a2b"/><path d="M6 23 Q32 15 58 23 L56 26 Q32 19 8 26 Z" fill="#4a3018"/>' +
  '<rect x="29" y="6" width="6" height="4" rx="2" fill="#4a3018"/>' +
  '<circle cx="49" cy="50" r="7" fill="rgba(190,230,245,0.55)" stroke="#c9a227" stroke-width="2.5"/><line x1="54" y1="55" x2="60" y2="61" stroke="#c9a227" stroke-width="3" stroke-linecap="round"/></svg>';

const Store = {
  KEY: 'missingpoints_v1', _d: null,
  load() {
    if (this._d) return this._d;
    try { this._d = JSON.parse(localStorage.getItem(this.KEY)); } catch (e) {}
    if (!this._d || typeof this._d !== 'object' || typeof this._d.best !== 'object' || !this._d.best) this._d = { best: {} };
    return this._d;
  },
  best(id) { const b = this.load().best[id]; return typeof b === 'number' ? b : null; },
  record(id, pct) {
    const d = this.load(), prev = this.best(id), isBest = prev == null || pct > prev;
    if (isBest) d.best[id] = pct;
    try { localStorage.setItem(this.KEY, JSON.stringify(d)); } catch (e) {}
    return isBest && prev != null;
  }
};

const Game = { screen: 'menu', caseIdx: 0, items: [], idx: 0, earned: 0, max: 0, done: 0, lost: {}, ctrl: null, cur: null, perItem: [] };

function el(tag, cls, html) { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
function half(x) { return Math.round(x * 2) / 2; }
function pts(x) { x = half(x); return Number.isInteger(x) ? String(x) : (Math.floor(x) ? Math.floor(x) : '') + '½'; }
function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  $('screen-' + id).classList.add('active');
  Game.screen = id;
  window.scrollTo(0, 0);
}
function letter(p) { return p >= 90 ? 'A' : p >= 80 ? 'B' : p >= 70 ? 'C' : p >= 60 ? 'D' : 'F'; }
function numInput(cls) {
  const i = document.createElement('input');
  i.type = 'text'; i.className = 'in ' + (cls || ''); i.autocomplete = 'off'; i.spellcheck = false; i.setAttribute('inputmode', 'decimal');
  i.addEventListener('input', () => { i.value = i.value.replace(/[^0-9.,\/ $%]/g, ''); i.classList.remove('ok', 'bad'); });
  return i;
}
function unitSelect(options, placeholder) {
  const s = document.createElement('select');
  s.className = 'sel';
  s.appendChild(new Option(placeholder || 'label…', ''));
  options.forEach((o, i) => s.appendChild(new Option(o, String(i))));
  s.addEventListener('change', () => s.classList.remove('ok', 'bad'));
  return s;
}
// Label picker: a row of one-click buttons. Exposes .value ('' or the option index) like a <select>.
function unitChips(options) {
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
function mark(e, ok) { e.classList.remove('ok', 'bad'); e.classList.add(ok ? 'ok' : 'bad'); }

// ============================================================
// MENU
// ============================================================
function renderMenu() {
  const list = $('case-list');
  list.innerHTML = '';
  CASES.forEach((c, i) => {
    const best = Store.best(c.id);
    const card = el('button', 'case-card' + (c.id === 'retake' ? ' big' : ''));
    card.type = 'button';
    card.innerHTML = '<div class="cc-tab">CASE FILE ' + (i + 1) + '</div><div class="cc-icon">' + c.icon + '</div>' +
      '<div class="cc-name">' + c.name + '</div><div class="cc-blurb">' + c.blurb + '</div>' +
      '<div class="cc-best">' + (best == null ? 'unsolved' : 'best: <b>' + best + '%</b> (' + letter(best) + ')') + '</div>';
    card.addEventListener('click', () => startCase(i));
    list.appendChild(card);
  });
}

// ============================================================
// CASE FLOW
// ============================================================
function startCase(i) {
  const c = CASES[i];
  Game.caseIdx = i;
  Game.items = c.build(makeRng(Date.now() >>> 0));
  Game.idx = 0; Game.earned = 0; Game.done = 0; Game.lost = {}; Game.perItem = [];
  Game.max = Game.items.reduce((s, it) => s + itemPoints(it), 0);
  $('case-title').textContent = c.icon + '  ' + c.name;
  showScreen('play');
  loadItem();
}

function rubricText(it) {
  if (it.type === 'grade') return 'verdict 1' + (it.fix ? ' · fix it 1' : '');
  if (it.type === 'multi') return 'each statement counts';
  if (it.type === 'explain') return 'claim 1 · proof 1';
  let work = 0, ans = 0, lab = 0;
  (it.fields || []).forEach((f, i, a) => { if (i === a.length - 1) ans += f.pts; else work += f.pts; if (f.units) lab += f.lpts; });
  (it.selects || []).forEach(s => { work += s.pts; });
  if (it.grid) ans += it.grid.pts;
  const parts = [];
  if (work) parts.push('work ' + pts(work));
  if (ans) parts.push('answer ' + pts(ans));
  if (lab) parts.push('label ' + pts(lab));
  return parts.join(' · ');
}

function loadItem() {
  const it = Game.items[Game.idx];
  Game.cur = { scored: {}, earned: 0, misses: 0, solved: false };
  $('q-tag').textContent = (it.qnum ? 'Question ' + it.qnum + ' · ' : '') + it.tag;
  $('q-rubric').innerHTML = '<b>' + pts(itemPoints(it)) + ' pts</b> — ' + rubricText(it);
  $('q-prompt').innerHTML = it.type === 'grade' ? '' : it.prompt;
  $('q-visual').innerHTML = it.visual || '';
  $('q-model').style.display = 'none';
  const body = $('q-body');
  body.classList.remove('locked');
  body.innerHTML = '';
  Game.ctrl = RENDER[it.type](it, body);
  setFb('', '');
  $('btn-check').style.display = '';
  $('btn-next').style.display = 'none';
  $('btn-show').style.display = 'none';
  renderHud();
  const sheet = document.querySelector('.sheet');
  sheet.classList.remove('enter'); void sheet.offsetWidth; sheet.classList.add('enter');
  window.scrollTo(0, 0);
  const first = body.querySelector('input, select, button.opt, button.verdict');
  if (first) setTimeout(() => first.focus({ preventScroll: true }), 40);
}

function renderHud() {
  $('hud-score').textContent = pts(Game.earned) + ' / ' + pts(Game.items.slice(0, Game.done).reduce((s, it) => s + itemPoints(it), 0));
  const seen = Game.items.slice(0, Game.done).reduce((s, it) => s + itemPoints(it), 0);
  $('hud-pct').textContent = seen ? Math.round(Game.earned / seen * 100) + '%' : '';
  const pips = $('pips');
  pips.innerHTML = '';
  Game.items.forEach((it, i) => {
    const r = Game.perItem[i];
    const cls = i === Game.idx && !r ? ' cur' : r ? (r.earned >= r.max ? ' full' : r.earned > 0 ? ' part' : ' zero') : '';
    pips.appendChild(el('span', 'pip' + cls, it.qnum || String(i + 1)));
  });
}
function setFb(html, kind) { const f = $('fb'); f.innerHTML = html; f.className = 'fb' + (kind ? ' ' + kind : ''); }

function handleCheck() {
  if (Game.screen !== 'play' || Game.cur.solved) return;
  const it = Game.items[Game.idx], res = Game.ctrl.check();
  if (res.incomplete) {
    SFX.play('soft'); setFb(res.incomplete, 'soft');
    const blank = [...$('q-body').querySelectorAll('input')].find(i => !i.value.trim());
    if (blank) blank.focus({ preventScroll: true });
    return;
  }
  const phase = res.phase || 0;
  let scoreLine = '';
  if (!Game.cur.scored[phase]) {     // only the FIRST check of each phase counts, like a real test
    Game.cur.scored[phase] = true;
    let got = 0, possible = 0;
    res.parts.forEach(p => {
      possible += p.pts;
      const e = p.ok ? p.pts : (p.partial || 0);
      got += e;
      if (e < p.pts) Game.lost[p.cat] = (Game.lost[p.cat] || 0) + (p.pts - e);
    });
    Game.cur.earned += got;
    scoreLine = '<span class="fb-pts">' + (got >= possible ? '+' + pts(got) + ' — full credit' : '+' + pts(got) + ' of ' + pts(possible)) + '</span> ';
  }
  const wrong = res.parts.filter(p => !p.ok);
  if (!wrong.length) {
    if (!res.final) {                 // multi-phase item (red pen: verdict, then fix)
      SFX.play('stage');
      setFb(scoreLine + res.msg, 'good');
      Game.cur.misses = 0;
      $('btn-show').style.display = 'none';
      Game.ctrl.advance();
      return;
    }
    return solved(scoreLine + (res.msg || 'Every part checks out.'));
  }
  Game.cur.misses++;
  SFX.play('wrong');
  const sheet = document.querySelector('.sheet');
  sheet.classList.remove('shake'); void sheet.offsetWidth; sheet.classList.add('shake');
  setFb(scoreLine + wrong.slice(0, 3).map(p => '✗ ' + p.msg).join('<br>') + (wrong.length > 3 ? '<br>…and ' + (wrong.length - 3) + ' more in red.' : ''), 'bad');
  if (Game.cur.misses >= 2 && Game.ctrl.reveal) $('btn-show').style.display = '';
  const bad = $('q-body').querySelector('input.bad');
  if (bad) { bad.focus({ preventScroll: true }); bad.select(); }
}

function solved(msg) {
  const it = Game.items[Game.idx], max = itemPoints(it);
  Game.cur.solved = true;
  Game.cur.solvedAt = Date.now();
  $('q-body').classList.add('locked');
  $('q-body').querySelectorAll('input').forEach(i => { i.readOnly = true; });
  const earned = Math.min(max, half(Game.cur.earned));
  Game.earned += earned;
  Game.perItem[Game.idx] = { earned, max };
  Game.done = Game.idx + 1;
  SFX.play(earned >= max ? 'correct' : 'stage');
  if (earned >= max) setTimeout(() => SFX.play('cash'), 200);
  setFb(msg, 'good');
  const m = $('q-model');
  m.innerHTML = '<div class="qm-title">⭐ What full credit looks like</div>' + it.model.map(l => '<div class="qm-line">' + l + '</div>').join('');
  m.style.display = 'block';
  $('btn-check').style.display = 'none';
  $('btn-show').style.display = 'none';
  const last = Game.idx >= Game.items.length - 1;
  $('btn-next').textContent = last ? 'Close the case →' : 'Next →';
  $('btn-next').style.display = '';
  renderHud();
  setTimeout(() => $('btn-next').focus({ preventScroll: true }), 40);
  // bring the model answer fully into view above the sticky dock
  setTimeout(() => window.scrollTo(0, document.documentElement.scrollHeight), 60);
}

function next() {
  if (!Game.cur.solved || Date.now() - Game.cur.solvedAt < 450) return;
  Game.idx++;
  if (Game.idx >= Game.items.length) return finish();
  loadItem();
}

function finish() {
  const c = CASES[Game.caseIdx];
  const pct = Math.round(Game.earned / Game.max * 100), L = letter(pct);
  const newBest = Store.record(c.id, pct);
  $('res-stamp').innerHTML = pct >= 90 ? 'CASE<br>CLOSED' : 'CASE<br>STILL OPEN';
  $('res-stamp').className = 'res-stamp' + (pct >= 90 ? ' closed' : '');
  $('res-title').textContent = c.name;
  $('res-letter').textContent = L;
  $('res-letter').className = 'res-letter g' + L;
  $('res-pct').textContent = pct + '%';
  $('res-pts').textContent = pts(Game.earned) + ' of ' + pts(Game.max) + ' points' + (newBest ? ' · 🏆 new best' : '');
  const diff = pct - REAL_TEST_PCT;
  $('res-compare').innerHTML = 'The real test: <b>' + REAL_TEST_PCT + '%</b>. This case: <b>' + pct + '%</b> — ' +
    (diff > 0 ? '<span class="up">▲ ' + diff + ' points higher</span>' : diff === 0 ? 'exactly the same.' : '<span class="down">▼ ' + (-diff) + ' points lower</span>');
  const lost = Object.keys(Game.lost).filter(k => half(Game.lost[k]) > 0).sort((a, b) => Game.lost[b] - Game.lost[a]);
  $('res-lost').innerHTML = lost.length
    ? lost.map(k => '<div class="lost-row"><span>' + CATS[k] + '</span><span class="lost-bar"><i style="width:' + Math.min(100, Game.lost[k] / Game.max * 400) + '%"></i></span><b>−' + pts(Game.lost[k]) + '</b></div>').join('')
    : '<div class="lost-none">Nowhere. Not a single point escaped.</div>';
  $('res-qs').innerHTML = Game.items.map((it, i) => {
    const r = Game.perItem[i] || { earned: 0, max: itemPoints(it) };
    return '<span class="rq ' + (r.earned >= r.max ? 'full' : r.earned > 0 ? 'part' : 'zero') + '"><b>' + (it.qnum || i + 1) + '</b> ' + pts(r.earned) + '/' + pts(r.max) + '</span>';
  }).join('');
  const top = lost[0];
  $('res-verdict').textContent = !top ? 'Detective Muffin tips the hat. Work shown, answers labeled, arithmetic checked — do exactly this on the retake.'
    : top === 'label' ? 'Muffin\'s notes: the numbers were right, but the labels got away. Before boxing any answer, ask: “13 WHAT?”'
    : top === 'reasoning' ? 'Muffin\'s notes: the culprit was missing work. If the teacher could ask “How do you know?”, write the line that answers it.'
    : top === 'calc' ? 'Muffin\'s notes: rushed arithmetic. Re-do the last multiplication before boxing the answer — it takes five seconds.'
    : top === 'detective' ? 'Muffin\'s notes: look closer at each paper — is there work? a label? did it answer the question that was asked?'
    : 'Muffin\'s notes: read each ratio statement in order — “triangles to squares” is not “squares to triangles”.';
  showScreen('results');
  SFX.play(pct >= 90 ? 'rankup' : 'cash');
}

// ============================================================
// RENDERERS
// ============================================================
const RENDER = {

  // ---- work: optional table / double number line, reasoning steps, labeled answer fields ----
  work(it, body) {
    const gridParts = [], selParts = [], fieldParts = [];
    if (it.grid) {
      const g = it.grid, t = el('table', 'grid ' + g.kind);
      const mkCell = (v, c, r) => {
        const td = el('td');
        if (typeof v === 'number') { td.textContent = fmt(v); td.className = 'given'; }
        else { const inp = numInput('in-cell'); td.appendChild(inp); gridParts.push({ inp, v, c, r }); }
        return td;
      };
      if (g.kind === 'table') {
        const hr = el('tr'); g.rowLabels.forEach(l => hr.appendChild(el('th', null, l))); t.appendChild(hr);
        g.cols.forEach((col, c) => { const tr = el('tr'); col.forEach((v, r) => tr.appendChild(mkCell(v, c, r))); t.appendChild(tr); });
      } else {
        g.rowLabels.forEach((l, r) => { const tr = el('tr'); tr.appendChild(el('th', null, l)); g.cols.forEach((col, c) => tr.appendChild(mkCell(col[r], c, r))); t.appendChild(tr); });
      }
      body.appendChild(t);
    }
    (it.selects || []).forEach(s => {
      const row = el('div', 'step-row');
      row.appendChild(el('span', 'step-l', s.label));
      const sel = unitChips(s.options);
      row.appendChild(sel);
      body.appendChild(row);
      selParts.push({ sel, s });
    });
    (it.fields || []).forEach(f => {
      const row = el('div', 'field-row');
      row.appendChild(el('label', 'field-l', f.label));
      const inp = numInput('in-field');
      row.appendChild(inp);
      let sel = null;
      if (f.units) { sel = unitChips(f.units); row.appendChild(sel); }
      body.appendChild(row);
      fieldParts.push({ inp, sel, f });
    });
    return {
      check() {
        const empty = gridParts.some(p => !p.inp.value.trim()) || fieldParts.some(p => !p.inp.value.trim());
        const unlabeled = fieldParts.some(p => p.sel && p.sel.value === '') || selParts.some(p => p.sel.value === '');
        if (empty) return { incomplete: 'Fill in every box before you turn it in.' };
        if (unlabeled) return { incomplete: '🔎 Something is missing a <b>label</b> or a <b>step</b> — on the real test that costs points. Click a label for every answer, and a step for every row.' };
        const parts = [];
        if (it.grid) {
          const g = it.grid;
          if (g.mode === 'fixed') {
            gridParts.forEach(p => {
              const ok = (x => x != null && approxEq(x, p.v.a))(parseNum(p.inp.value));
              mark(p.inp, ok);
              parts.push({ ok, pts: g.pts / gridParts.length, cat: 'calc', msg: 'A ' + (g.kind === 'dnl' ? 'tick' : 'table') + ' value is off — every pair must be equivalent to the first one.' });
            });
          } else {
            const rows = {};
            gridParts.forEach(p => { (rows[p.c] = rows[p.c] || [])[p.r] = p; });
            const seen = [g.base[0]];
            Object.keys(rows).forEach(c => {
              const x = parseNum(rows[c][0].inp.value), y = parseNum(rows[c][1].inp.value);
              const equiv = x != null && y != null && x > 0 && approxEq(x * g.base[1], y * g.base[0]);
              const dup = equiv && seen.some(s => approxEq(s, x));
              const ok = equiv && !dup;
              if (ok) seen.push(x);
              rows[c].forEach(p => mark(p.inp, ok));
              parts.push({ ok, pts: g.pts / Object.keys(rows).length, cat: 'calc',
                msg: dup ? 'That row repeats one you already have — use a different amount.' : 'A row is not equivalent to ' + g.base[0] + ' : ' + g.base[1] + ' — multiply BOTH numbers by the same thing.' });
            });
          }
        }
        selParts.forEach(p => {
          const ok = +p.sel.value === p.s.correct;
          mark(p.sel, ok);
          parts.push({ ok, pts: p.s.pts, cat: 'reasoning', msg: 'One reasoning step doesn\'t match what happened to the numbers.' });
        });
        fieldParts.forEach(p => {
          const v = parseNum(p.inp.value), ok = v != null && approxEq(v, p.f.answer);
          mark(p.inp, ok);
          parts.push({ ok, pts: p.f.pts, cat: 'calc', msg: '“' + p.f.label.replace(/^(Work|Answer): /, '') + '” isn\'t right — redo that calculation.' });
          if (p.sel) {
            const okU = p.f.units[+p.sel.value] === p.f.unit;
            mark(p.sel, okU);
            parts.push({ ok: okU, pts: p.f.lpts, cat: 'label', msg: 'Wrong label on “' + p.f.label.replace(/^(Work|Answer): /, '') + '”. What is that number measuring?' });
          }
        });
        return { parts, final: true };
      },
      reveal() {
        const eq = {};
        gridParts.forEach(p => {
          if (it.grid.mode === 'fixed') p.inp.value = p.v.show || fmt(p.v.a);
          else { const k = (eq[p.c] = eq[p.c] || Object.keys(eq).length + 2); p.inp.value = it.grid.base[p.r] * k; }
        });
        selParts.forEach(p => { p.sel.value = String(p.s.correct); });
        fieldParts.forEach(p => { p.inp.value = fmt(p.f.answer); if (p.sel) p.sel.value = String(p.f.units.indexOf(p.f.unit)); });
      }
    };
  },

  // ---- multi: select all that apply ----
  multi(it, body) {
    const wrap = el('div', 'opts-grid');
    body.appendChild(wrap);
    const btns = it.options.map((o, i) => {
      const b = el('button', 'opt', '<span class="opt-box"></span><span class="opt-l">' + String.fromCharCode(65 + i) + '.</span> ' + o.html);
      b.type = 'button';
      b.addEventListener('click', () => { if (b.classList.contains('locked')) return; b.classList.toggle('on'); b.classList.remove('bad'); SFX.play('select'); });
      wrap.appendChild(b);
      return b;
    });
    return {
      check() {
        if (!btns.some(b => b.classList.contains('on'))) return { incomplete: 'Select every statement that is true — there is at least one.' };
        const parts = it.options.map((o, i) => {
          const ok = btns[i].classList.contains('on') === o.ok;
          btns[i].classList.toggle('bad', !ok);
          if (ok) btns[i].classList.add('locked', 'right');
          return { ok, pts: it.points / it.options.length, cat: 'concept', msg: String.fromCharCode(65 + i) + ' is marked wrong — ' + (o.ok ? 'it IS true.' : 'check the ORDER of the ratio, and whether it multiplies or adds.') };
        });
        return { parts, final: true };
      },
      reveal() { btns.forEach((b, i) => b.classList.toggle('on', it.options[i].ok)); }
    };
  },

  // ---- explain: pick the full-credit explanation ----
  explain(it, body) {
    let chosen = -1;
    const btns = it.options.map((o, i) => {
      const b = el('button', 'opt explain', '<span class="opt-l">' + String.fromCharCode(65 + i) + '.</span> ' + o.html);
      b.type = 'button';
      b.addEventListener('click', () => { btns.forEach(x => x.classList.remove('on', 'bad')); b.classList.add('on'); chosen = i; SFX.play('select'); });
      body.appendChild(b);
      return b;
    });
    return {
      check() {
        if (chosen < 0) return { incomplete: 'Pick the explanation that would earn full credit.' };
        const o = it.options[chosen], ok = o.score === it.points;
        btns[chosen].classList.toggle('bad', !ok);
        return { parts: [{ ok, pts: it.points, partial: o.score, cat: 'reasoning', msg: o.why }], final: true, msg: o.why };
      },
      reveal() { btns.forEach((b, i) => b.classList.toggle('on', it.options[i].score === it.points)); chosen = it.options.findIndex(o => o.score === it.points); }
    };
  },

  // ---- grade: play teacher on a student's paper, then fix it ----
  grade(it, body) {
    let phase = 0, chosen = null, fixParts = null;
    const paper = el('div', 'paper');
    paper.innerHTML = '<div class="paper-q">' + it.prompt + ' <span class="paper-pts">(' + it.pts + ')</span></div>' +
      '<div class="paper-work">' + (it.paper.length ? it.paper.map(l => '<div>' + l + '</div>').join('') : '<div class="paper-empty">&nbsp;</div>') + '</div>' +
      (it.boxed ? '<div class="paper-box">' + it.boxed + '</div>' : '');
    body.appendChild(paper);
    body.appendChild(el('div', 'verdict-q', 'You\'re the teacher. What\'s your verdict?'));
    const vwrap = el('div', 'verdicts');
    const vbtns = VERDICTS.map(([key, label]) => {
      const b = el('button', 'verdict', label);
      b.type = 'button';
      b.addEventListener('click', () => { if (phase) return; vbtns.forEach(x => x.classList.remove('on', 'bad')); b.classList.add('on'); chosen = key; SFX.play('select'); });
      vwrap.appendChild(b);
      return b;
    });
    body.appendChild(vwrap);
    const fixWrap = el('div', 'fix');
    body.appendChild(fixWrap);
    return {
      check() {
        if (phase === 0) {
          if (!chosen) return { incomplete: 'Pick a verdict first.' };
          const ok = chosen === it.flaw || (it.also || []).includes(chosen);
          vbtns[VERDICTS.findIndex(v => v[0] === chosen)].classList.toggle('bad', !ok);
          return { phase: 0, final: !it.fix, msg: (ok ? '🖍️ ' : '') + it.why + (it.fix ? ' <b>Now fix it.</b>' : ''),
            parts: [{ ok, pts: 1, cat: 'detective', msg: chosen === 'full' ? 'Look again — this paper would NOT get full credit.' : 'That\'s not the reason this paper ' + (it.flaw === 'full' ? 'lost points — in fact, did it lose any?' : 'lost points.') }] };
        }
        const p = fixParts;
        if (!p.inp.value.trim()) return { incomplete: 'Type the corrected answer.' };
        if (p.sel && p.sel.value === '') return { incomplete: '🔎 The answer needs a <b>label</b>.' };
        const v = parseNum(p.inp.value), ok = v != null && approxEq(v, it.fix.answer);
        mark(p.inp, ok);
        const parts = [{ ok, pts: it.fix.pts, cat: 'calc', msg: 'That\'s not the corrected value yet.' }];
        if (p.sel) { const okU = it.fix.units[+p.sel.value] === it.fix.unit; mark(p.sel, okU); parts.push({ ok: okU, pts: it.fix.lpts, cat: 'label', msg: 'Wrong label — what does the question ask for?' }); }
        return { phase: 1, final: true, parts, msg: 'Fixed — that\'s a full-credit answer now.' };
      },
      advance() {
        phase = 1;
        vbtns.forEach(b => { b.disabled = true; });
        const row = el('div', 'field-row');
        row.appendChild(el('label', 'field-l', it.fix.label));
        const inp = numInput('in-field');
        row.appendChild(inp);
        let sel = null;
        if (it.fix.units) { sel = unitChips(it.fix.units); row.appendChild(sel); }
        fixWrap.appendChild(row);
        fixParts = { inp, sel };
        setTimeout(() => inp.focus({ preventScroll: true }), 40);
      },
      reveal() {
        if (phase === 0) { vbtns.forEach((b, i) => b.classList.toggle('on', VERDICTS[i][0] === it.flaw)); chosen = it.flaw; }
        else { fixParts.inp.value = fmt(it.fix.answer); if (fixParts.sel) fixParts.sel.value = String(it.fix.units.indexOf(it.fix.unit)); }
      }
    };
  }
};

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
  $('menu-muffin').innerHTML = MUFFIN;
  renderMenu();
  $('btn-check').addEventListener('click', handleCheck);
  $('btn-next').addEventListener('click', next);
  $('btn-show').addEventListener('click', () => { Game.ctrl.reveal(); $('btn-show').style.display = 'none'; setFb('Muffin filled it in. Study it, then press Check.', 'soft'); });
  $('btn-back').addEventListener('click', () => {
    if (Game.done > 0 && !confirm('Leave this case? Your score for this run won\'t be saved.')) return;
    renderMenu(); showScreen('menu');
  });
  $('btn-again').addEventListener('click', () => startCase(Game.caseIdx));
  $('btn-menu').addEventListener('click', () => { renderMenu(); showScreen('menu'); });
  $('btn-print').addEventListener('click', () => window.open('practice.html', '_blank'));
  document.addEventListener('keydown', e => {
    if (e.key !== 'Enter' || Game.screen !== 'play') return;
    const t = e.target, isBtn = t && t.tagName === 'BUTTON';
    const choice = isBtn && t.matches('.chip, .opt, .verdict');
    if (isBtn && !choice) { if (e.repeat) e.preventDefault(); return; }         // real buttons click themselves (once)
    e.preventDefault();
    if (e.repeat) return;
    if (Game.cur.solved) return next();
    // Enter on a label / verdict / explanation that isn't picked yet picks it; otherwise Enter always means Check.
    if (choice && !t.disabled && !t.classList.contains('on') && t.matches('.chip, .verdict, .opt.explain')) return t.click();
    handleCheck();
  });
});
