// items.js — THE MISSING POINTS: question builders (no DOM).
// Shared by game.js, practice.html and the node tests.
// Content: IM Accelerated 6, Unit 2 — the Mid-Unit Assessment skills (ratios, tables,
// double number lines, unit price) plus Lessons 23–24 (benchmark percentages).
// Every item carries a rubric: numbers, LABELS and REASONING each earn their own points.

function makeRng(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function ri(rng, lo, hi) { return lo + Math.floor(rng() * (hi - lo + 1)); }
function pick(rng, arr) { return arr[Math.floor(rng() * arr.length)]; }
function shuffled(rng, arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { [a, b] = [b, a % b]; } return a; }
function approxEq(a, b) { return Math.abs(a - b) <= 1e-7 * Math.max(1, Math.abs(a), Math.abs(b)); }
function r2(x) { return Math.round(x * 100) / 100; }

// "2.25", "$2.25", "25%", "1/5", "1 1/2", "1,200" -> number (labels are picked separately)
function parseNum(s) {
  if (s == null) return null;
  s = String(s).replace(/[$,%]/g, '').trim().replace(/\s+/g, ' ');
  if (!s) return null;
  let m;
  if (/^(\d+\.?\d*|\.\d+)$/.test(s)) return parseFloat(s);
  if ((m = s.match(/^(\d+) (\d+)\/(\d+)$/))) return +m[3] ? +m[1] + +m[2] / +m[3] : null;
  if ((m = s.match(/^(\d+)\/(\d+)$/))) return +m[2] ? +m[1] / +m[2] : null;
  return null;
}
function fmt(x) {
  x = r2(x);
  return Number.isInteger(x) ? x.toLocaleString('en-US') : String(x);
}
function money(x) {
  x = r2(x);
  return '$' + (Number.isInteger(x) ? x.toLocaleString('en-US') : x.toFixed(2));
}
function fracHTML(n, d) { return '<span class="fr"><span class="frn">' + n + '</span><span class="frd">' + d + '</span></span>'; }

const USD = 'dollars ($)', PCT = 'percent (%)';
function unitOpts(rng, correct, others) {
  const set = [correct];
  others.forEach(o => { if (!set.includes(o)) set.push(o); });
  return shuffled(rng, set.slice(0, 4));
}
function selectStep(rng, label, correct, wrongs) {
  const options = shuffled(rng, [correct].concat(wrongs));
  return { label, options, correct: options.indexOf(correct), pts: 1 };
}

// ---------- points ----------
function itemPoints(it) {
  if (it.type === 'multi' || it.type === 'explain') return it.points;
  if (it.type === 'grade') return 1 + (it.fix ? 1 : 0);
  let p = 0;
  (it.fields || []).forEach(f => { p += f.pts + (f.units ? f.lpts : 0); });
  (it.selects || []).forEach(s => { p += s.pts; });
  if (it.grid) p += it.grid.pts;
  return p;
}
function F(label, answer, units, unit, pts, lpts) {
  return { label, answer: r2(answer), units: units || null, unit: unit || null, pts: pts == null ? 1 : pts, lpts: lpts == null ? 0.5 : lpts };
}

// ============================================================
// TEST-SKILL BUILDERS (parallel to the Mid-Unit Assessment)
// ============================================================
const THINGS = [['ticket', 'tickets'], ['milkshake', 'milkshakes'], ['orange', 'oranges'], ['notebook', 'notebooks'],
  ['taco', 'tacos'], ['smoothie', 'smoothies'], ['pencil', 'pencils'], ['muffin', 'muffins']];

// "Three concert tickets cost $45. Cost per ticket?"
function unitPricePer(rng) {
  const [one, many] = pick(rng, THINGS.slice(0, 2).concat([THINGS[3], THINGS[5]]));
  const n = ri(rng, 3, 6), u = ri(rng, 12, 19), P = n * u;
  return {
    type: 'work', tag: 'Unit price', cat: 'test',
    prompt: '<b>' + n + ' ' + many + '</b> cost <b>' + money(P) + '</b>. At this rate, what is the cost <b>per ' + one + '</b>?',
    fields: [F('Cost of 1 ' + one, u, unitOpts(rng, USD, [many, PCT, 'minutes']), USD, 1.5, 0.5)],
    model: [money(P) + ' ÷ ' + n + ' = ' + money(u), 'Answer: <b>' + money(u) + ' per ' + one + '</b>'],
    printSpace: 2
  };
}
// "Three oranges cost $1.35. How much do 5 oranges cost?"
function unitPriceScale(rng) {
  const [one, many] = pick(rng, THINGS);
  const n = pick(rng, [3, 4, 5]), u = pick(rng, [0.45, 0.65, 0.85, 1.15, 1.25, 1.75, 2.25, 3.25]);
  let m; do { m = ri(rng, 2, 7); } while (m === n);
  const P = r2(n * u), X = r2(m * u);
  const units = unitOpts(rng, USD, [many, 'cents (¢)', PCT]);
  return {
    type: 'work', tag: 'Unit price', cat: 'test',
    prompt: '<b>' + n + ' ' + many + '</b> cost <b>' + money(P) + '</b>. At this rate, how much do <b>' + m + ' ' + many + '</b> cost?',
    fields: [F('Work: cost of 1 ' + one, u, units, USD, 1, 0.5), F('Answer: cost of ' + m + ' ' + many, X, units, USD, 1, 0.5)],
    model: [money(P) + ' ÷ ' + n + ' = ' + money(u) + ' for 1 ' + one, money(u) + ' × ' + m + ' = ' + money(X), 'Answer: <b>' + money(X) + '</b>'],
    printSpace: 3
  };
}
// "Elena rode 2 miles in 10 minutes. Complete the table." — with the reasoning the teacher asked for
function speedTable(rng) {
  const who = pick(rng, ['Elena', 'Noah', 'Priya', 'Andre']);
  let d, k; do { d = ri(rng, 2, 4); k = pick(rng, [4, 5, 10, 8]); } while (d === k);
  const t = d * k;
  return {
    type: 'work', tag: 'Table + reasoning', cat: 'test',
    prompt: who + ' rode a bike <b>' + d + ' miles in ' + t + ' minutes</b> at a constant speed. Complete the table — and show the reasoning for each step.',
    grid: { kind: 'table', mode: 'fixed', rowLabels: ['distance traveled (miles)', 'elapsed time (minutes)'], pts: 2,
      cols: [[d, t], [1, { a: k }], [{ a: 1 / k, show: '1/' + k }, 1]] },
    selects: [
      selectStep(rng, 'Row 1 → Row 2: I', 'divided both by ' + d, ['multiplied both by ' + d, 'subtracted ' + (d - 1) + ' from both', 'divided both by ' + k]),
      selectStep(rng, 'Row 2 → Row 3: I', 'divided both by ' + k, ['multiplied both by ' + k, 'subtracted ' + (k - 1) + ' from both', 'divided both by ' + d])
    ],
    model: ['Row 2: ÷ ' + d + ' on both sides → 1 mile : ' + k + ' minutes', 'Row 3: ÷ ' + k + ' on both sides → ' + '1/' + k + ' mile : 1 minute', 'Draw the arrows (÷ ' + d + ', ÷ ' + k + ') next to the table — that IS the reasoning.'],
    printSpace: 1
  };
}
// "150 marbles, 21 blue for every 4 white. How many blue?"
function marbles(rng) {
  const [a, b] = pick(rng, [[21, 4], [7, 3], [9, 5], [11, 4], [13, 2], [8, 7], [17, 3]]);
  const g = ri(rng, 4, 8), T = (a + b) * g;
  const [c1, c2] = pick(rng, [['blue', 'white'], ['red', 'green'], ['gold', 'silver']]);
  const units = unitOpts(rng, c1 + ' marbles', ['groups', 'marbles', c2 + ' marbles']);
  return {
    type: 'work', tag: 'Parts & total', cat: 'test',
    prompt: 'A bag contains <b>' + T + ' marbles</b>. Some are ' + c1 + ', and the rest are ' + c2 + '. There are <b>' + a + ' ' + c1 + '</b> marbles for every <b>' + b + ' ' + c2 + '</b> marbles. How many ' + c1 + ' marbles are in the bag? Explain your reasoning.',
    fields: [F('Work: marbles in one group (' + a + ' + ' + b + ')', a + b, null, null, 0.5), F('Work: number of groups in the bag', g, null, null, 1),
      F('Answer: ' + c1 + ' marbles', a * g, units, c1 + ' marbles', 1, 0.5)],
    model: [a + ' + ' + b + ' = ' + (a + b) + ' marbles in each group', T + ' ÷ ' + (a + b) + ' = ' + g + ' groups', a + ' × ' + g + ' = ' + a * g + '  ← slow down and check this multiplication', 'Answer: <b>' + a * g + ' ' + c1 + ' marbles</b>'],
    printSpace: 4
  };
}
// "8 tsp red and 12 tsp yellow. Using 18 tsp red, how much yellow?"
function paint(rng) {
  const [p, q] = pick(rng, [[2, 3], [3, 4], [2, 5], [3, 5], [4, 5]]);
  const m = pick(rng, [3, 4, 5]); let n; do { n = ri(rng, 6, 9); } while (n % m === 0);
  const [c1, c2, mix] = pick(rng, [['red', 'yellow', 'orange'], ['blue', 'yellow', 'green'], ['red', 'blue', 'purple']]);
  const units = unitOpts(rng, 'teaspoons', ['cups', PCT, USD]);
  return {
    type: 'work', tag: 'Equivalent ratios', cat: 'test',
    prompt: 'A mixture of ' + mix + ' paint contains <b>' + p * m + ' teaspoons of ' + c1 + '</b> paint and <b>' + q * m + ' teaspoons of ' + c2 + '</b> paint. To make the same shade using <b>' + p * n + ' teaspoons of ' + c1 + '</b>, how much ' + c2 + ' paint do you need?',
    grid: { kind: 'table', mode: 'fixed', rowLabels: [c1 + ' paint (tsp)', c2 + ' paint (tsp)'], pts: 1,
      cols: [[p * m, q * m], [p, { a: q }], [p * n, { a: q * n }]] },
    selects: [selectStep(rng, 'Row 1 → Row 2: I', 'divided both by ' + m, ['subtracted ' + (p * m - p) + ' from both', 'multiplied both by ' + m, 'added ' + m + ' to both'])],
    fields: [F('Answer: ' + c2 + ' paint needed', q * n, units, 'teaspoons', 1, 0.5)],
    model: [p * m + ' : ' + q * m + '  → ÷ ' + m + ' →  ' + p + ' : ' + q, p + ' : ' + q + '  → × ' + n + ' →  ' + p * n + ' : ' + q * n, 'Answer: <b>' + q * n + ' teaspoons of ' + c2 + ' paint</b>'],
    printSpace: 2
  };
}
const MIXES = [[3, 5, 4, 6], [2, 3, 3, 4], [2, 5, 3, 6], [3, 4, 5, 6], [1, 3, 2, 4]];
// "Create a double number line for Priya's mixture" — the one he lost both points on
function dnl(rng, mix) {
  const [p, w] = mix;
  return {
    type: 'work', tag: 'Double number line', cat: 'test',
    prompt: 'To make fruit punch, Priya mixes <b>' + p + ' scoops of powder</b> with <b>' + w + ' cups of water</b>. Complete the double number line so every pair tastes the same as Priya\'s mixture.',
    grid: { kind: 'dnl', mode: 'fixed', rowLabels: ['powder (scoops)', 'water (cups)'], pts: 2,
      cols: [[0, 0], [p, w], [{ a: 2 * p }, { a: 2 * w }], [{ a: 3 * p }, { a: 3 * w }], [{ a: 4 * p }, { a: 4 * w }]] },
    model: ['Each tick is another batch: powder goes up by ' + p + ', water goes up by ' + w + '.', 'powder: 0, ' + [1, 2, 3, 4].map(i => i * p).join(', '), 'water:  0, ' + [1, 2, 3, 4].map(i => i * w).join(', '), 'The two lines do NOT count 1, 2, 3… — they count by ' + p + '\'s and by ' + w + '\'s. Label both lines.'],
    printSpace: 0
  };
}
function mixTable(rng, mix) {
  const [, , p, w] = mix;
  return {
    type: 'work', tag: 'Ratio table', cat: 'test',
    prompt: 'Mai mixes <b>' + p + ' scoops of powder</b> with <b>' + w + ' cups of water</b>. Fill in the table with three different amounts that taste the same as Mai\'s mixture.',
    grid: { kind: 'table', mode: 'equiv', base: [p, w], rowLabels: ['powder (scoops)', 'water (cups)'], pts: 2,
      cols: [[p, w], [{}, {}], [{}, {}], [{}, {}]] },
    model: ['Multiply BOTH numbers by the same thing each time:', p + ' : ' + w + ',  ' + 2 * p + ' : ' + 2 * w + ',  ' + 3 * p + ' : ' + 3 * w + ',  ' + 4 * p + ' : ' + 4 * w, 'Label the columns and write the × arrows.'],
    printSpace: 0
  };
}
// "How do their mixtures compare in taste? Explain." — the "How do you know?" question
function mixExplain(rng, mix) {
  const [p1, w1, p2, w2] = mix;
  const L = p1 * p2 / gcd(p1, p2), k1 = L / p1, k2 = L / p2;
  const maiStronger = p2 / w2 > p1 / w1;
  const strong = maiStronger ? 'Mai' : 'Priya';
  const best = 'Make the powder equal: Priya\'s ' + p1 + ' : ' + w1 + ' → ' + L + ' : ' + w1 * k1 + ', and Mai\'s ' + p2 + ' : ' + w2 + ' → ' + L + ' : ' + w2 * k2 +
    '. Same powder, but ' + strong + ' uses less water, so ' + strong + '\'s tastes stronger.';
  return {
    type: 'explain', tag: 'Explain your reasoning', cat: 'test', points: 2,
    prompt: 'Priya mixes <b>' + p1 + ' scoops</b> of powder with <b>' + w1 + ' cups</b> of water. Mai mixes <b>' + p2 + ' scoops</b> with <b>' + w2 + ' cups</b>. How do their two mixtures compare in taste? Pick the answer that earns <b>full credit</b>.',
    options: shuffled(rng, [
      { html: best, score: 2, why: 'Full credit: a claim AND the numbers that prove it.' },
      { html: strong + '\'s mixture has more powder, so it is more flavorful.', score: 1, why: 'Half credit. The teacher will write “How do you know?” — a claim needs numbers to back it up.' },
      { html: 'They taste the same, because both recipes use ' + (w1 - p1) + ' more cups of water than scoops of powder.', score: 0, why: 'No credit. Ratios compare by multiplying, not by subtracting — ' + p1 + ' : ' + w1 + ' and ' + p2 + ' : ' + w2 + ' are not equivalent.' }
    ]),
    model: [best],
    printSpace: 4
  };
}
// "Select all the true statements" with a shape picture
function shapes(rng) {
  const [sq, fa, tr] = pick(rng, [[2, 4, 6], [3, 6, 9], [2, 6, 8], [3, 6, 12]]);
  const st = [
    ['The ratio of triangles to squares is ' + sq + ' to ' + tr + '.', false],
    ['The ratio of squares to smiley faces is ' + sq + ' : ' + fa + '.', true],
    ['The ratio of smiley faces to triangles is ' + fa + ' to ' + sq + '.', false],
    ['There are ' + tr / sq + ' triangles for every square.', true],
    ['There are ' + fa / sq + ' smiley faces for every square.', true],
    ['There are 2 triangles for every smiley face.', tr === 2 * fa]
  ];
  return {
    type: 'multi', tag: 'Select all', cat: 'test', points: 6,
    prompt: 'Select <b>all</b> the true statements.',
    visual: '<div class="shapes"><div>' + '🙂'.repeat(fa) + '</div><div>' + '🟦'.repeat(sq) + '</div><div>' + '🔺'.repeat(tr) + '</div></div>',
    options: st.map(s => ({ html: s[0], ok: s[1] })),
    model: ['Count first: ' + fa + ' smiley faces, ' + sq + ' squares, ' + tr + ' triangles. ORDER matters — “triangles to squares” is ' + tr + ' to ' + sq + ', not ' + sq + ' to ' + tr + '.'],
    printSpace: 0
  };
}
function equivRatios(rng) {
  const [a, b] = pick(rng, [[9, 6], [12, 8], [10, 4], [15, 6], [8, 12], [6, 15]]);
  const g = gcd(a, b), k = pick(rng, [2, 3]);
  return {
    type: 'multi', tag: 'Select all', cat: 'test', points: 4,
    prompt: 'Select <b>all</b> the ratios that are equivalent to <b>' + a + ' : ' + b + '</b>.',
    options: shuffled(rng, [
      { html: b + ' : ' + a, ok: false }, { html: a / g + ' : ' + b / g, ok: true },
      { html: (a + 4) + ' : ' + (b + 4), ok: false }, { html: (a / g + 2) + ' : ' + b / g, ok: false },
      { html: a * k + ' : ' + b * k, ok: true }
    ]),
    model: [a + ' : ' + b + ' ÷ ' + g + ' = ' + a / g + ' : ' + b / g + '   and   ' + a + ' : ' + b + ' × ' + k + ' = ' + a * k + ' : ' + b * k + '. Adding the same number to both does NOT keep a ratio equivalent.'],
    printSpace: 2
  };
}

// ============================================================
// PERCENT BUILDERS (Lessons 23–24)
// ============================================================
function tape(P, part, whole) {
  if (![10, 25, 50, 75].includes(P)) return '';
  const seg = P === 10 ? 10 : P === 50 ? 2 : 4, on = P === 75 ? 3 : 1;
  let cells = '';
  for (let i = 0; i < seg; i++) cells += '<span class="tp-seg' + (i < on ? ' on' : '') + '"></span>';
  return '<div class="tape"><div class="tp-whole">whole (100%) = <b>' + whole + '</b></div><div class="tp-bar">' + cells + '</div>' +
    '<div class="tp-part" style="width:' + P + '%">' + P + '% = <b>' + part + '</b></div></div>';
}
const FRAC = { 10: [1, 10], 25: [1, 4], 50: [1, 2], 75: [3, 4], 20: [1, 5], 150: [3, 2] };
function fracOf(P) { const f = FRAC[P]; return f[0] + '/' + f[1]; }

function pctOf(rng, P) {
  const [unitName, noun] = pick(rng, [['kilometers', 'km'], ['liters', 'liters'], ['minutes', 'minutes'], ['pounds', 'pounds'], [USD, 'dollars']]);
  const N = P === 10 ? pick(rng, [30, 70, 95, 120, 45]) : P === 50 ? pick(rng, [82, 46, 1.6, 30, 110]) : pick(rng, [40, 24, 60, 80, 36]);
  const ans = r2(N * P / 100), isUsd = unitName === USD;
  const show = x => isUsd ? money(x) : fmt(x) + ' ' + noun;
  return {
    type: 'work', tag: P + '% of a number', cat: 'percent',
    prompt: 'What is <b>' + P + '%</b> of <b>' + show(N) + '</b>?', visual: tape(P, '?', show(N)),
    fields: [F('Answer', ans, unitOpts(rng, unitName, [PCT, USD, 'kilometers', 'minutes']), unitName, 1, 0.5)],
    model: [P + '% is ' + fracOf(P) + ' of the number.', P === 75 ? fmt(N) + ' ÷ 4 = ' + fmt(N / 4) + ', then × 3 = ' + fmt(ans) : fmt(N) + ' ÷ ' + FRAC[P][1] + ' = ' + fmt(ans), 'Answer: <b>' + show(ans) + '</b>'],
    printSpace: 2
  };
}
// "9 is 25% of what number?"
function pctWhole(rng, P) {
  const A = P === 75 || P === 150 ? pick(rng, [9, 12, 15, 6, 21]) : pick(rng, [9, 7, 12, 8, 15]);
  const whole = r2(A * 100 / P);
  const it = {
    type: 'work', tag: 'Find the whole', cat: 'percent',
    prompt: '<b>' + A + '</b> is <b>' + P + '%</b> of what number?', visual: tape(P, A, '?'),
    fields: [F('The number', whole, null, null, 1)],
    model: P === 75 ? ['75% is 3 pieces of 25%.', A + ' ÷ 3 = ' + A / 3 + '  (that is 25%)', A / 3 + ' × 4 = ' + whole + '  (that is 100%)', 'Answer: <b>' + whole + '</b>']
      : P === 150 ? ['150% is 3 pieces of 50%.', A + ' ÷ 3 = ' + A / 3 + '  (that is 50%)', A / 3 + ' × 2 = ' + whole + '  (that is 100%)', 'Answer: <b>' + whole + '</b>']
      : [P + '% is ' + fracOf(P) + ' of the number, so the whole is ' + FRAC[P][1] + ' times as big.', A + ' × ' + FRAC[P][1] + ' = ' + whole, 'Answer: <b>' + whole + '</b>'],
    printSpace: 2
  };
  if (P === 75 || P === 150) it.fields.unshift(F('Work: ' + (P === 75 ? '25%' : '50%') + ' of the number', A / 3, null, null, 1));
  return it;
}
// "5 is what percentage of 20?"
const WHAT_PCT = [[5, 20, 25], [3, 30, 10], [6, 8, 75], [20, 5, 400], [12, 24, 50], [9, 12, 75], [7, 70, 10], [15, 10, 150], [6, 24, 25], [30, 40, 75]];
function whatPct(rng, avoid) {
  let a, b, p;
  do { [a, b, p] = pick(rng, WHAT_PCT); } while (avoid && avoid.key === a + '/' + b);
  return {
    type: 'work', tag: 'What percentage?', cat: 'percent', key: a + '/' + b,
    prompt: '<b>' + a + '</b> is what percentage of <b>' + b + '</b>?',
    fields: [F('Answer', p, unitOpts(rng, PCT, [USD, 'times', 'tenths']), PCT, 1, 0.5)],
    model: [a + ' out of ' + b + ' = ' + a + '/' + b + ' = ' + (a / gcd(a, b)) + '/' + (b / gcd(a, b)), 'Answer: <b>' + p + '%</b>' + (p > 100 ? '  (more than 100% because ' + a + ' is bigger than ' + b + ')' : '')],
    printSpace: 2
  };
}
function couponSave(rng) {
  const P = pick(rng, [10, 25, 20, 75]), N = P === 25 || P === 75 ? pick(rng, [24, 36, 48, 60]) : pick(rng, [15, 30, 45, 80]);
  const save = r2(N * P / 100), units = unitOpts(rng, USD, [PCT, 'coupons', 'cents (¢)']);
  return {
    type: 'work', tag: 'Coupons', cat: 'percent',
    prompt: 'Han buys an item with a normal price of <b>' + money(N) + '</b> and uses a <b>' + P + '% off</b> coupon. How much does he save — and what does he pay?',
    fields: [F('He saves', save, units, USD, 1, 0.5), F('He pays', N - save, units, USD, 1, 0.5)],
    model: [P + '% of ' + money(N) + ' = ' + fracOf(P) + ' × ' + N + ' = ' + money(save) + ' saved', money(N) + ' − ' + money(save) + ' = ' + money(N - save), 'Answer: <b>saves ' + money(save) + ', pays ' + money(N - save) + '</b>'],
    printSpace: 3
  };
}
function couponPct(rng) {
  const [N, S, p] = pick(rng, [[24, 6, 25], [40, 4, 10], [30, 15, 50], [60, 15, 25], [50, 5, 10], [80, 60, 75]]);
  return {
    type: 'work', tag: 'Coupons', cat: 'percent',
    prompt: 'Clare buys an item with a normal price of <b>' + money(N) + '</b>, but saves <b>' + money(S) + '</b> by using a coupon. For what percentage off is this coupon?',
    fields: [F('The coupon is for', p, unitOpts(rng, PCT, [USD, 'coupons', 'cents (¢)']), PCT, 1.5, 0.5)],
    model: [money(S) + ' out of ' + money(N) + ' = ' + S + '/' + N + ' = ' + (S / gcd(S, N)) + '/' + (N / gcd(S, N)), 'Answer: <b>' + p + '% off</b>  (the label is %, not $)'],
    printSpace: 3
  };
}
function reverse10(rng) {
  const S = pick(rng, [35, 12, 48, 7.5, 60]);
  return {
    type: 'work', tag: 'Find the whole', cat: 'percent',
    prompt: 'There is a <b>10% off</b> sale on laptop computers. If someone saves <b>' + money(S) + '</b> on a laptop, what was its original cost?', visual: tape(10, money(S), '?'),
    fields: [F('Original cost', S * 10, unitOpts(rng, USD, [PCT, 'laptops', 'cents (¢)']), USD, 1.5, 0.5)],
    model: ['10% is 1/10 of the price, so the whole price is 10 times the savings.', money(S) + ' × 10 = ' + money(S * 10), 'Answer: <b>' + money(S * 10) + '</b>'],
    printSpace: 3
  };
}

// ============================================================
// RED PEN — grade a student's answer (play teacher)
// ============================================================
const VERDICTS = [
  ['full', '✓ Full credit'], ['units', 'Missing or wrong label / units'], ['reasoning', 'No work or reasoning shown'],
  ['arith', 'Calculation mistake'], ['question', 'Didn\'t answer the question asked']
];
const RED_PEN = [
  { prompt: '4 concert tickets cost $52. At this rate, what is the cost per ticket?', pts: 2, paper: ['52 ÷ 4 = 13'], boxed: '13', flaw: 'units',
    why: '13 what? Tickets? Minutes? The math is perfect, but without the $ the teacher writes “units?” and takes half a point.', fix: F('Write the full-credit answer', 13, [USD, 'tickets', PCT], USD, 0.5, 0.5) },
  { prompt: 'Noah rode 3 miles in 12 minutes at a constant speed. How long did 1 mile take?', pts: 2, paper: [], boxed: '4 minutes', flaw: 'reasoning',
    why: 'The answer is right AND labeled — but there is no work. The teacher writes “Reasoning?” and takes a point.', fix: F('Show the work:  12 ÷ ___ = 4', 3, null, null, 1) },
  { prompt: 'A bag has 140 marbles. There are 9 red for every 5 green. How many red marbles are in the bag?', pts: 3, paper: ['9 + 5 = 14', '14 × 10 = 140', '9 × 10 = 80'], boxed: '80 red marbles', flaw: 'arith',
    why: 'The plan is perfect, then 9 × 10 = 80?! One rushed multiplication cost a point. Re-do the last line before boxing.', fix: F('Write the correct answer', 90, ['red marbles', 'green marbles', 'groups'], 'red marbles', 0.5, 0.5) },
  { prompt: '5 pens cost $6.25. At this rate, how much do 3 pens cost?', pts: 3, paper: ['6.25 ÷ 5 = 1.25'], boxed: '$1.25', flaw: 'question',
    why: '$1.25 is the price of ONE pen. The question asked for 3 pens — re-read the question before boxing.', fix: F('Write the full-credit answer', 3.75, [USD, 'pens', PCT], USD, 0.5, 0.5) },
  { prompt: '3 smoothies cost $13.50. At this rate, how much do 2 smoothies cost?', pts: 3, paper: ['13.50 ÷ 3 = 4.50 for 1 smoothie', '4.50 × 2 = 9.00'], boxed: '$9.00', flaw: 'full',
    why: 'Work shown, question answered, dollar sign on the answer. That is what full credit looks like.' },
  { prompt: 'Lemonade A uses 2 scoops of mix for 3 cups of water. Lemonade B uses 3 scoops for 4 cups. Which tastes more lemony? Explain.', pts: 2, paper: ['B is more lemony because it has more lemon mix.'], boxed: null, flaw: 'reasoning',
    why: '“How do you know?” A claim needs numbers: A is 6 : 9 and B is 6 : 8 — same mix, B has less water.' },
  { prompt: 'Create a table of equivalent ratios for 2 cups of flour to 5 cups of milk.', pts: 2, paper: ['<table class="mini"><tr><td>2</td><td>5</td></tr><tr><td>4</td><td>10</td></tr><tr><td>6</td><td>15</td></tr></table>'], boxed: null, flaw: 'units',
    why: 'The numbers are right, but which column is flour and which is milk? Tables and number lines need labels too.' },
  { prompt: 'A $40 video game is 25% off. How much money do you save?', pts: 2, paper: ['25% = 1/4', '40 ÷ 4 = 10'], boxed: '10%', flaw: 'units', also: ['question'],
    why: 'You save $10, not 10%. A wrong label is as bad as no label — the question asked for money.', fix: F('Write the full-credit answer', 10, [USD, PCT, 'games'], USD, 0.5, 0.5) },
  { prompt: '35 is 10% of what number?', pts: 2, paper: ['10% is 1/10, so multiply by 10', '35 × 10 = 3,500'], boxed: '3,500', flaw: 'arith',
    why: 'Right idea, one zero too many: 35 × 10 = 350. Count the zeros.', fix: F('Write the correct answer', 350, null, null, 1) },
  { prompt: 'What is 75% of 20 kilometers?', pts: 2, paper: ['25% of 20 = 20 ÷ 4 = 5', '75% = 3 × 5 = 15'], boxed: '15 km', flaw: 'full',
    why: 'Work, answer, label — all there.' },
  { prompt: 'A shirt costs $30 and is 10% off. What is the sale price?', pts: 3, paper: ['10% of 30 = 3'], boxed: '$3', flaw: 'question',
    why: '$3 is how much you SAVE. The sale price is what you PAY: $30 − $3.', fix: F('Write the full-credit answer', 27, [USD, PCT, 'shirts'], USD, 0.5, 0.5) },
  { prompt: '6 is what percentage of 8?', pts: 2, paper: [], boxed: '75%', flaw: 'reasoning',
    why: 'Correct and labeled — but no work. One line would do it: 6/8 = 3/4 = 75%.', fix: F('Show the work:  6/8 = 3/___', 4, null, null, 1) }
];
function gradeItem(i, rng) {
  let g = RED_PEN[i];
  // shuffle the label choices so the right one isn't always first
  if (rng && g.fix && g.fix.units) g = Object.assign({}, g, { fix: Object.assign({}, g.fix, { units: shuffled(rng, g.fix.units) }) });
  return { type: 'grade', tag: 'Red pen', cat: i >= 7 ? 'percent' : 'test', prompt: g.prompt, pts: g.pts, paper: g.paper, boxed: g.boxed, flaw: g.flaw, also: g.also || null, why: g.why, fix: g.fix || null,
    model: [g.why], printSpace: 0 };
}

// ============================================================
// CASES
// ============================================================
const CASES = [
  { id: 'redpen', name: 'The Red Pen', icon: '🖍️', blurb: 'You are the teacher. Eight answers lost points — find out why.',
    build(rng) { return [0, 1, 4, 2, 3, 5, 6, 7].map(i => gradeItem(i, rng)); } },
  { id: 'work', name: 'Show Your Work', icon: '🔎', blurb: 'The test skills, graded by the rubric: work, answer AND label.',
    build(rng) { const mix = pick(rng, MIXES); return [unitPricePer(rng), unitPriceScale(rng), speedTable(rng), marbles(rng), paint(rng), dnl(rng, mix), mixTable(rng, mix), mixExplain(rng, mix)]; } },
  { id: 'percent', name: 'The Percent Files', icon: '％', blurb: 'This week\'s new material: 10%, 25%, 50%, 75% and coupons.',
    build(rng) {
      const w1 = whatPct(rng), w2 = whatPct(rng, w1);   // two different "what percentage?" questions
      return [pctOf(rng, 50), pctOf(rng, 25), pctOf(rng, 10), pctOf(rng, 75), pctWhole(rng, 50), pctWhole(rng, 25), pctWhole(rng, 10), pctWhole(rng, 75),
        w1, w2, couponSave(rng), couponPct(rng), reverse10(rng), gradeItem(10, rng)];
    } },
  { id: 'retake', name: 'The Retake', icon: '📝', blurb: 'A full practice test, same shape as the real one. Beat 67%.',
    build(rng) { return buildRetake(rng); } }
];
// Parallel to Mid-Unit Assessment (B): Q1, Q2, Q3, Q4, Q5a–c, Q6, Q7a–c
function buildRetake(rng) {
  const mix = pick(rng, MIXES);
  const q = [shapes(rng), equivRatios(rng), paint(rng), speedTable(rng), unitPricePer(rng), unitPriceScale(rng), unitPriceScale(rng), marbles(rng), dnl(rng, mix), mixTable(rng, mix), mixExplain(rng, mix)];
  ['1', '2', '3', '4', '5a', '5b', '5c', '6', '7a', '7b', '7c'].forEach((n, i) => { q[i].qnum = n; });
  return q;
}

if (typeof module !== 'undefined') {
  module.exports = { makeRng, ri, pick, shuffled, gcd, approxEq, r2, parseNum, fmt, money, itemPoints, CASES, buildRetake, RED_PEN, VERDICTS, gradeItem, MIXES,
    unitPricePer, unitPriceScale, speedTable, marbles, paint, dnl, mixTable, mixExplain, shapes, equivRatios, pctOf, pctWhole, whatPct, couponSave, couponPct, reverse10, USD, PCT };
}
