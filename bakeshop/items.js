// items.js — MUFFIN'S BAKE SHOP: problem builders (no DOM).
// Shared by game.js, practice.html and the node tests.
// Content: IM Accelerated 6, Fractions and Decimals — multiplying fractions, the meaning of
// dividing by a fraction, and multiplying by the reciprocal. Work, answer and LABEL each earn credit.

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
function approxEq(a, b) { return Math.abs(a - b) <= 1e-6 * Math.max(1, Math.abs(a), Math.abs(b)); }
function clean(x) { return Math.round(x * 1e6) / 1e6; }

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
  x = Math.round(x * 1000) / 1000;
  return Number.isInteger(x) ? x.toLocaleString('en-US') : String(x);
}
function money(x) {
  x = Math.round(x * 100) / 100;
  return '$' + (Number.isInteger(x) ? x.toLocaleString('en-US') : x.toFixed(2));
}


// ============================================================
// FRACTION HELPERS
// ============================================================
function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b) { [a, b] = [b, a % b]; } return a || 1; }
function simp(n, d) { const g = gcd(n, d); return [n / g, d / g]; }
// stacked fraction, exactly as given
function fr(n, d) { return '<span class="fr"><span>' + n + '</span><span>' + d + '</span></span>'; }
// simplified value as a whole number, fraction or mixed number (HTML)
function val(n, d) {
  [n, d] = simp(n, d);
  if (d === 1) return String(n);
  if (n < d) return fr(n, d);
  const w = Math.floor(n / d);
  return '<span class="mx">' + w + fr(n - w * d, d) + '</span>';
}
// the same, as typed text: "3/4", "1 1/2", "6"
function txt(n, d) {
  [n, d] = simp(n, d);
  if (d === 1) return String(n);
  if (n < d) return n + '/' + d;
  const w = Math.floor(n / d);
  return w + ' ' + (n - w * d) + '/' + d;
}
// a raw fraction, followed by its simplified / mixed form only when that looks different
function eq(n, d) { const sn = simp(n, d)[0]; return fr(n, d) + (sn !== n || n >= d ? ' = ' + val(n, d) : ''); }

const USD = 'dollars ($)';
function unitOpts(rng, correct, others) {
  const set = [correct];
  others.forEach(o => { if (!set.includes(o)) set.push(o); });
  return shuffled(rng, set.slice(0, 4));
}
// One answer box. units = label choices (or null for a bare work line). traps = [[value, message]].
function F(label, answer, units, unit, pts, lpts, show, traps) {
  return { label, answer, units: units || null, unit: unit || null, pts: pts == null ? 1 : pts, lpts: lpts == null ? 0.5 : lpts, show: show || null, traps: traps || null };
}
// fraction-valued box: answer n/d, revealed as text
function FQ(label, n, d, units, unit, pts, lpts, traps) { return F(label, n / d, units, unit, pts, units ? lpts : 0, txt(n, d), traps); }
// a work line that should be revealed as one (improper) fraction, not a mixed number
function FI(label, n, d, pts) { return F(label, n / d, null, null, pts, 0, d === 1 ? String(n) : n + '/' + d); }
function itemPoints(it) {
  let p = 0;
  (it.fields || []).forEach(f => { p += f.pts + (f.units ? f.lpts : 0); });
  if (it.choice) p += it.choice.pts;
  return p;
}

const PLACES = {
  pantry: ['🥫', 'Pantry'], mixer: ['🥣', 'Mixing bowl'], oven: ['🔥', 'Oven'], counter: ['🧁', 'Front counter'],
  fridge: ['🧈', 'Fridge'], decor: ['🍓', 'Decorating table'], box: ['🎁', 'Boxing station'], ticket: ['🧾', 'Order ticket'],
  bread: ['🍞', 'Bread rack'], pie: ['🥧', 'Pie case']
};
function item(place, tag, cat, o) { return Object.assign({ place: PLACES[place], tag, cat }, o); }

const PF = [[1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [2, 5], [3, 5], [4, 5], [1, 6], [5, 6], [3, 8], [5, 8], [7, 8]];
const NU = PF.filter(f => f[0] > 1);

// "Which calculation fits?" — x op y is right; the other two are the classic slips.
function opChoice(rng, x, y, op) {
  if (op === 'mul') return { label: 'Work: which calculation fits?', options: [x + ' × ' + y, x + ' ÷ ' + y, y + ' ÷ ' + x], correct: 0, pts: 1 };
  if (rng() < 0.5) return { label: 'Work: which calculation fits?', options: [x + ' × ' + y, x + ' ÷ ' + y, y + ' ÷ ' + x], correct: 1, pts: 1 };
  return { label: 'Work: which calculation fits?', options: [y + ' × ' + x, y + ' ÷ ' + x, x + ' ÷ ' + y], correct: 2, pts: 1 };
}
function withChoice(it, ask, choice) { if (ask) { it.choice = choice; it.choiceFirst = true; } return it; }
// wrong-answer traps for a ÷ b
function divTraps(an, ad, bn, bd) {
  return [[an * bn / (ad * bd), 'That is what you get by <b>multiplying</b>. To divide, flip the second number first, then multiply.'],
    [bn * ad / (bd * an), 'That is upside down — flip only the number you are dividing <b>by</b>.']];
}
// tape diagram: W wholes, each cut into d pieces, shaded in groups of n pieces
function tape(W, n, d, whole, piece) {
  const total = W * d;
  if (total > 36) return '';
  let h = '<div class="tape">';
  for (let i = 0; i < total; i++) h += '<span class="tc' + (Math.floor(i / n) % 2 ? ' alt' : '') + ((i + 1) % d === 0 && i < total - 1 ? ' wend' : '') + '"></span>';
  return h + '</div><div class="tape-cap">' + W + ' ' + whole + ', each cut into ' + d + ' equal pieces. The shading shows groups of ' + n + '/' + d + ' ' + piece + '.</div>';
}

// ============================================================
// MULTIPLYING
// ============================================================
// "2/3 of a 12-cup recipe"
function mOfWhole(rng, ask) {
  const [n, d] = pick(rng, NU), k = ri(rng, 2, 6), N = d * k;
  const c = pick(rng, [['pancake', 'cups', 'cups of flour'], ['granola', 'cups', 'cups of oats'], ['brownie', 'ounces', 'ounces of chocolate'], ['lemon bar', 'lemons', 'lemons']]);
  return withChoice(item('pantry', 'Fraction of an amount', 'mult', {
    prompt: 'The full ' + c[0] + ' recipe uses <b>' + N + ' ' + c[2] + '</b>. Muffin is making only ' + fr(n, d) + ' of the recipe. How many ' + c[1] + ' does Muffin need?',
    fields: [F('Work: ' + fr(1, d) + ' of ' + N, k), F('Answer', n * k, unitOpts(rng, c[1], ['recipes', 'batches', USD]), c[1], 1, 0.5, null,
      [[k, 'That is only ' + txt(1, d) + ' of it. You need ' + n + ' of those pieces.'], [N * d / n, 'Too big — a fraction <b>of</b> ' + N + ' has to be less than ' + N + '.']])],
    hint: '“Of” means multiply. Find ONE piece first: ' + N + ' ÷ ' + d + '. Then take ' + n + ' of those pieces.',
    model: [fr(1, d) + ' of ' + N + ' = ' + N + ' ÷ ' + d + ' = ' + k, fr(n, d) + ' of ' + N + ' = ' + n + ' × ' + k + ' = ' + n * k, 'Answer: <b>' + n * k + ' ' + c[1] + '</b>'], printSpace: 3
  }), ask, opChoice(rng, txt(n, d), String(N), 'mul'));
}
// "6 boxes of 3/4 pound each"
function mWholeTimes(rng, ask) {
  let n, d, K;
  do { [n, d] = pick(rng, NU); K = ri(rng, 3, 9); } while ((K * n) % d === 0);
  const c = pick(rng, [['gift box', 'gift boxes', 'pound', 'of cookies', 'pounds'], ['jar', 'jars', 'cup', 'of jam', 'cups'], ['loaf', 'loaves', 'cup', 'of milk', 'cups']]);
  const verb = c[0] === 'loaf' ? 'bakes' : 'fills';
  return withChoice(item('box', 'Whole number × fraction', 'mult', {
    prompt: 'Each ' + c[0] + ' ' + (c[0] === 'loaf' ? 'needs' : 'holds') + ' ' + fr(n, d) + ' ' + c[2] + ' ' + c[3] + '. Muffin ' + verb + ' <b>' + K + ' ' + c[1] + '</b>. How many ' + c[4] + ' ' + c[3] + ' is that in all?',
    fields: [F('Work: ' + K + ' × ' + n + '  (how many ' + d + 'ths in all)', K * n), FQ('Answer', K * n, d, unitOpts(rng, c[4], [c[1], c[4] + ' per ' + c[0], USD]), c[4], 1, 0.5,
      [[K * d / n, 'That is ' + K + ' ÷ ' + txt(n, d) + '. ' + K + ' groups of ' + txt(n, d) + ' means multiply.']])],
    hint: K + ' groups of ' + n + '/' + d + ' is ' + K + ' × ' + n + ' pieces, and each piece is one ' + d + 'th. Write that over ' + d + ', then turn it into a mixed number.',
    model: [K + ' × ' + fr(n, d) + ' = ' + fr(K + ' × ' + n, d) + ' = ' + fr(K * n, d), fr(K * n, d) + ' = ' + val(K * n, d), 'Answer: <b>' + val(K * n, d) + ' ' + c[4] + '</b>'], printSpace: 3
  }), ask, opChoice(rng, String(K), txt(n, d), 'mul'));
}
// "the pan is 3/4 full; Muffin sells 2/3 of that"
function mFracFrac(rng, ask) {
  let a, b;
  do { a = pick(rng, PF); b = pick(rng, PF); } while (a === b || a[1] * b[1] > 48);
  const c = pick(rng, [['pan of brownies', 'pan'], ['tray of fudge', 'tray'], ['sheet cake', 'cake']]);
  const pn = a[0] * b[0], pd = a[1] * b[1];
  return withChoice(item('counter', 'Fraction × fraction', 'mult', {
    prompt: 'A ' + c[0] + ' is ' + fr(a[0], a[1]) + ' full. A customer buys ' + fr(b[0], b[1]) + ' of what is there. What fraction of a whole ' + c[1] + ' did the customer buy?',
    fields: [F('Work: tops multiplied  (' + b[0] + ' × ' + a[0] + ')', pn, null, null, 0.5, 0), F('Work: bottoms multiplied  (' + b[1] + ' × ' + a[1] + ')', pd, null, null, 0.5, 0),
      FQ('Answer', pn, pd, unitOpts(rng, 'of a ' + c[1], ['cups', USD, 'customers']), 'of a ' + c[1], 1, 0.5,
        [[b[0] * a[1] / (b[1] * a[0]), 'That is a division. A fraction <b>of</b> a fraction means multiply.'], [a[0] / a[1] + b[0] / b[1], 'That is the two fractions added. “Of” means multiply.']])],
    hint: '“' + b[0] + '/' + b[1] + ' of ' + a[0] + '/' + a[1] + '” means multiply. Multiply the tops together and the bottoms together. Any equal fraction earns the point.',
    model: [fr(b[0], b[1]) + ' of ' + fr(a[0], a[1]) + ' = ' + fr(b[0], b[1]) + ' × ' + fr(a[0], a[1]) + ' = ' + fr(b[0] + ' × ' + a[0], b[1] + ' × ' + a[1]) + ' = ' + fr(pn, pd),
      gcd(pn, pd) > 1 ? fr(pn, pd) + ' = ' + val(pn, pd) + '   (simplified)' : fr(pn, pd) + ' is already in simplest form', 'Answer: <b>' + val(pn, pd) + ' of a ' + c[1] + '</b>'], printSpace: 3
  }), ask, opChoice(rng, txt(b[0], b[1]), txt(a[0], a[1]), 'mul'));
}
// area of a slab with fraction sides
function mArea(rng) {
  let a, b;
  do { a = pick(rng, PF); b = pick(rng, PF); } while (a === b || a[1] * b[1] > 48);
  const c = pick(rng, ['slab of fudge', 'sheet of pastry dough', 'cookie sheet']);
  const pn = a[0] * b[0], pd = a[1] * b[1];
  return item('oven', 'Area with fractions', 'mult', {
    prompt: 'A ' + c + ' is ' + fr(a[0], a[1]) + ' foot long and ' + fr(b[0], b[1]) + ' foot wide. What is its area?',
    fields: [F('Work: tops multiplied  (' + a[0] + ' × ' + b[0] + ')', pn, null, null, 0.5, 0), F('Work: bottoms multiplied  (' + a[1] + ' × ' + b[1] + ')', pd, null, null, 0.5, 0),
      FQ('Answer: the area', pn, pd, unitOpts(rng, 'square feet', ['feet', 'cubic feet', 'pounds']), 'square feet', 1, 0.5,
        [[a[0] / a[1] + b[0] / b[1], 'That is length + width. Area is length <b>×</b> width.']])],
    hint: 'Area = length × width, even with fractions. Multiply the tops, multiply the bottoms. And area is measured in <b>square</b> units.',
    model: ['Area = length × width = ' + fr(a[0], a[1]) + ' × ' + fr(b[0], b[1]) + ' = ' + fr(pn, pd), gcd(pn, pd) > 1 ? fr(pn, pd) + ' = ' + val(pn, pd) + '   (simplified)' : fr(pn, pd) + ' is already in simplest form',
      'Answer: <b>' + val(pn, pd) + ' square foot</b>  (square feet, not feet)'], printSpace: 3
  });
}
// mixed number × fraction
function mMixed(rng, ask) {
  let w, p, q, n, d, I, rn, rd;
  do { w = ri(rng, 1, 3); [p, q] = pick(rng, [[1, 2], [1, 4], [3, 4], [1, 3], [2, 3]]); [n, d] = pick(rng, PF); I = w * q + p; [rn, rd] = simp(I * n, q * d); } while (rd > 12 || rd === 1);
  const c = pick(rng, [['scones', 'cups', 'of milk'], ['banana bread', 'cups', 'of sugar'], ['pie crust', 'cups', 'of flour']]);
  const M = '<span class="mx">' + w + fr(p, q) + '</span>', Mt = w + ' ' + p + '/' + q;
  return withChoice(item('mixer', 'Mixed number × fraction', 'mult', {
    prompt: 'One full batch of ' + c[0] + ' needs ' + M + ' ' + c[1] + ' ' + c[2] + '. Muffin makes ' + fr(n, d) + ' of a batch. How many ' + c[1] + ' ' + c[2] + ' does Muffin need?',
    fields: [FI('Work: ' + M + ' written as one fraction', I, q), FQ('Answer', I * n, q * d, unitOpts(rng, c[1], ['batches', 'cups per batch', USD]), c[1], 1, 0.5,
      [[I * d / (q * n), 'That is a division. A fraction <b>of</b> a batch means multiply.']])],
    hint: 'Change ' + Mt + ' to one fraction first: ' + w + ' wholes is ' + w * q + ' ' + q + 'ths, plus ' + p + ' more. Then multiply tops and bottoms.',
    model: [M + ' = ' + fr(w + ' × ' + q + ' + ' + p, q) + ' = ' + fr(I, q), fr(I, q) + ' × ' + fr(n, d) + ' = ' + eq(I * n, q * d),
      'Answer: <b>' + val(I * n, q * d) + ' ' + c[1] + '</b>'], printSpace: 3
  }), ask, opChoice(rng, Mt, txt(n, d), 'mul'));
}

// ============================================================
// DIVIDING — how many groups? how much in one group?
// ============================================================
// "6 cups of batter, 3/4 cup per mini cake: how many cakes?"
function dCountWhole(rng, unitOnly, ask, noTape) {
  let W, n, d;
  do { W = ri(rng, 2, 6); [n, d] = unitOnly ? pick(rng, [[1, 2], [1, 3], [1, 4], [1, 5], [1, 6]]) : pick(rng, NU); } while ((W * d) % n !== 0 || W * d > 36);
  const c = pick(rng, [['cups of batter', 'cups', 'mini cake', 'mini cakes', 'cup'], ['pounds of dough', 'pounds', 'pretzel', 'pretzels', 'pound'], ['cups of frosting', 'cups', 'cupcake dozen', 'dozens', 'cup']]);
  const ans = W * d / n, units = unitOpts(rng, c[3], [c[1], c[1] + ' per ' + c[2], USD]);
  const fields = n === 1
    ? [F('Work: ' + W + ' ÷ ' + fr(1, d) + ' is the same as ' + W + ' × ?', d), F('Answer', ans, units, c[3], 1, 0.5, null, [[W / d, 'Too small — each one takes less than 1 ' + c[4] + ', so you get <b>more</b> than ' + W + '.']])]
    : [F('Work: how many ' + fr(1, d) + '-' + c[4] + ' pieces are in ' + W + ' ' + c[1] + '?', W * d), F('Answer', ans, units, c[3], 1, 0.5, null,
      [[W * n / d, 'That is ' + W + ' × ' + txt(n, d) + '. You are asking how many groups <b>fit</b> — that is division.'], [W * d, 'That is how many ' + txt(1, d) + '-' + c[4] + ' pieces. Each one takes ' + n + ' pieces.']])];
  return withChoice(item('mixer', 'How many groups?', 'div', {
    prompt: 'Muffin has <b>' + W + ' ' + c[0] + '</b>. Each ' + c[2] + ' takes ' + fr(n, d) + ' ' + c[4] + '. How many ' + c[3] + ' can Muffin make?',
    visual: noTape ? '' : tape(W, n, d, c[1], c[4]),
    fields,
    hint: n === 1 ? 'How many ' + txt(1, d) + 's fit in 1 whole? Then how many fit in ' + W + ' wholes?' : 'Cut every ' + c[4] + ' into ' + d + ' pieces: that is ' + W + ' × ' + d + ' pieces. Each ' + c[2] + ' uses ' + n + ' pieces, so divide by ' + n + '.',
    model: n === 1 ? ['There are ' + d + ' pieces of ' + fr(1, d) + ' in every 1 ' + c[4] + '.', W + ' ÷ ' + fr(1, d) + ' = ' + W + ' × ' + d + ' = ' + ans, 'Answer: <b>' + ans + ' ' + c[3] + '</b>']
      : [W + ' ' + c[1] + ' = ' + W + ' × ' + d + ' = ' + W * d + ' pieces of ' + fr(1, d) + ' ' + c[4], 'Each ' + c[2] + ' uses ' + n + ' pieces: ' + W * d + ' ÷ ' + n + ' = ' + ans,
        'Same thing: ' + W + ' ÷ ' + fr(n, d) + ' = ' + W + ' × ' + fr(d, n) + ' = ' + fr(W * d, n) + ' = ' + ans, 'Answer: <b>' + ans + ' ' + c[3] + '</b>'], printSpace: 3
  }), ask, opChoice(rng, String(W), txt(n, d), 'div'));
}
// "3/4 pound of butter, 1/8 pound per batch". style: 'reason' (same-size pieces) or 'flip' (reciprocal)
function dCountFrac(rng, style, ask) {
  let gn, gd, cnt, tn, td;
  do { gd = pick(rng, [6, 8, 10, 12]); gn = pick(rng, [1, 1, 3]); cnt = ri(rng, 2, 9); [tn, td] = simp(cnt * gn, gd); }
  while (gcd(gn, gd) > 1 || cnt * gn >= gd || td === 1 || (style === 'reason' && td === gd) || (tn === gn && td === gd));
  const c = pick(rng, [['pound of butter', 'pound', 'batch of cookies', 'batches'], ['cup of honey', 'cup', 'jar of granola', 'jars'], ['pound of chocolate', 'pound', 'cake', 'cakes']]);
  const units = unitOpts(rng, c[3], [c[1] + 's', c[1] + 's per ' + c[2].split(' ')[0], USD]);
  const work = style === 'reason' ? F('Work: ' + fr(tn, td) + ' = ' + fr('?', gd) + '  (the top number)', cnt * gn) : FI('Work: the reciprocal of ' + fr(gn, gd), gd, gn);
  return withChoice(item('fridge', 'Fraction ÷ fraction', 'div', {
    prompt: 'Muffin has ' + fr(tn, td) + ' ' + c[0] + '. Each ' + c[2] + ' uses ' + fr(gn, gd) + ' ' + c[1] + '. How many ' + c[3] + ' can Muffin make?',
    fields: [work, F('Answer', cnt, units, c[3], 1, 0.5, null, divTraps(tn, td, gn, gd))],
    hint: style === 'reason' ? 'Make the pieces the same size: write ' + tn + '/' + td + ' as ' + gd + 'ths. Then count how many groups of ' + gn + ' piece' + (gn > 1 ? 's' : '') + ' fit.'
      : 'Dividing by a fraction is multiplying by its reciprocal. Flip ' + gn + '/' + gd + ', then multiply.',
    model: style === 'reason' ? [fr(tn, td) + ' = ' + fr(cnt * gn, gd) + '   (same-size pieces)', cnt * gn + ' pieces ÷ ' + gn + ' piece' + (gn > 1 ? 's' : '') + ' each = ' + cnt,
      'Same thing: ' + fr(tn, td) + ' ÷ ' + fr(gn, gd) + ' = ' + fr(tn, td) + ' × ' + fr(gd, gn) + ' = ' + fr(tn * gd, td * gn) + ' = ' + cnt, 'Answer: <b>' + cnt + ' ' + c[3] + '</b>']
      : ['The reciprocal of ' + fr(gn, gd) + ' is ' + fr(gd, gn), fr(tn, td) + ' ÷ ' + fr(gn, gd) + ' = ' + fr(tn, td) + ' × ' + fr(gd, gn) + ' = ' + fr(tn * gd, td * gn) + ' = ' + cnt, 'Answer: <b>' + cnt + ' ' + c[3] + '</b>'], printSpace: 3
  }), ask, opChoice(rng, txt(tn, td), txt(gn, gd), 'div'));
}
// "2 cups filled 2/3 of the pan: how much fills the whole pan?"
function dOneGroup(rng, ask) {
  let n, d, un, ud;
  do { [n, d] = pick(rng, PF); [un, ud] = pick(rng, [[1, 1], [2, 1], [3, 1], [4, 1], [1, 2], [3, 2]]); } while (n * un < ud || (n === 1 && ud === 1 && un === 1));
  const c = pick(rng, [['cups of batter', 'cups', 'cake pan', 'filled', 'fill'], ['cups of frosting', 'cups', 'cake', 'covered', 'cover'], ['pounds of dough', 'pounds', 'baking tray', 'filled', 'fill']]);
  const A = [n * un, ud], Wh = [d * un, ud];
  return withChoice(item('decor', 'How much in one whole?', 'div', {
    prompt: 'Muffin used <b>' + val(A[0], A[1]) + ' ' + c[0] + '</b>, and that ' + c[3] + ' exactly ' + fr(n, d) + ' of the ' + c[2] + '. How many ' + c[1] + ' does it take to ' + c[4] + ' the <b>whole</b> ' + c[2] + '?',
    fields: [FQ('Work: ' + c[1] + ' for ' + fr(1, d) + ' of the ' + c[2], un, ud), FQ('Answer', Wh[0], Wh[1], unitOpts(rng, c[1], [c[2] + 's', 'of a ' + c[2], USD]), c[1], 1, 0.5,
      [[A[0] * n / (A[1] * d), 'Too small — the whole ' + c[2] + ' needs <b>more</b> than ' + txt(A[0], A[1]) + ' ' + c[1] + ', not less.']])],
    hint: txt(A[0], A[1]) + ' ' + c[1] + ' is ' + n + ' piece' + (n > 1 ? 's' : '') + ' out of ' + d + '. ' + (n > 1 ? 'Divide by ' + n + ' to get one piece, then ' : 'So one piece is ' + txt(A[0], A[1]) + '; ') + 'take ' + d + ' pieces for the whole ' + c[2] + '.',
    model: [fr(n, d) + ' of the ' + c[2] + ' is ' + val(A[0], A[1]) + ' ' + c[1] + ', so ' + fr(1, d) + ' is ' + val(A[0], A[1]) + ' ÷ ' + n + ' = ' + val(un, ud), 'The whole ' + c[2] + ' is ' + d + ' × ' + val(un, ud) + ' = ' + val(Wh[0], Wh[1]),
      'Same thing: ' + val(A[0], A[1]) + ' ÷ ' + fr(n, d) + ' = ' + val(A[0], A[1]) + ' × ' + fr(d, n) + ' = ' + val(Wh[0], Wh[1]), 'Answer: <b>' + val(Wh[0], Wh[1]) + ' ' + c[1] + '</b>'], printSpace: 3
  }), ask, opChoice(rng, txt(A[0], A[1]), txt(n, d), 'div'));
}
// "needs 3/4 cup, has 1/2 cup: what fraction of a batch?"
function dFracOfGroup(rng, ask) {
  let g, r, hn, hd;
  do { g = pick(rng, PF); r = pick(rng, [[1, 2], [1, 3], [2, 3], [3, 4], [1, 4], [2, 5], [3, 5], [4, 5]]); [hn, hd] = simp(g[0] * r[0], g[1] * r[1]); } while (hd > 12 || (hn === r[0] && hd === r[1]) || hn / hd === g[0] / g[1]);
  const c = pick(rng, [['granola', 'cup', 'of honey'], ['frosting', 'pound', 'of butter'], ['pie filling', 'cup', 'of sugar']]);
  return withChoice(item('pantry', 'What fraction of a group?', 'div', {
    prompt: 'A full batch of ' + c[0] + ' needs ' + fr(g[0], g[1]) + ' ' + c[1] + ' ' + c[2] + '. Muffin has only ' + fr(hn, hd) + ' ' + c[1] + '. What fraction of a batch can Muffin make?',
    fields: [FI('Work: the reciprocal of ' + fr(g[0], g[1]), g[1], g[0]), FQ('Answer', r[0], r[1], unitOpts(rng, 'of a batch', [c[1] + 's', 'batches per ' + c[1], USD]), 'of a batch', 1, 0.5, divTraps(hn, hd, g[0], g[1]))],
    hint: 'Ask: how many ' + g[0] + '/' + g[1] + 's fit in ' + hn + '/' + hd + '? That is ' + hn + '/' + hd + ' ÷ ' + g[0] + '/' + g[1] + '. Muffin has less than a full batch, so the answer is less than 1.',
    model: ['What Muffin has ÷ what one batch needs: ' + fr(hn, hd) + ' ÷ ' + fr(g[0], g[1]), fr(hn, hd) + ' × ' + fr(g[1], g[0]) + ' = ' + eq(hn * g[1], hd * g[0]),
      'Answer: <b>' + val(r[0], r[1]) + ' of a batch</b>'], printSpace: 3
  }), ask, opChoice(rng, txt(hn, hd), txt(g[0], g[1]), 'div'));
}
// "3/4 of a pie shared by 6"
function dShare(rng, ask) {
  let n, d, K;
  do { [n, d] = pick(rng, PF); K = ri(rng, 2, 6); } while (d * K > 40);
  const c = pick(rng, [['pie', 'customers'], ['cheesecake', 'friends'], ['pan of cornbread', 'tables']]), thing = c[0].replace('pan of ', '');
  const whole = c[0].indexOf('pan') === 0 ? 'pan' : c[0];
  return withChoice(item('pie', 'Fraction ÷ whole number', 'div', {
    prompt: fr(n, d) + ' of a ' + c[0] + ' is left. Muffin shares it equally among <b>' + K + ' ' + c[1] + '</b>. What fraction of the whole ' + whole + ' does each one get?',
    fields: [FQ('Work: the reciprocal of ' + K, 1, K), FQ('Answer', n, d * K, unitOpts(rng, 'of a ' + whole, [c[1], whole + 's', USD]), 'of a ' + whole, 1, 0.5,
      [[n * K / d, 'That got bigger. Sharing makes each piece <b>smaller</b> — divide by ' + K + '.'], [d * K / n, 'That is upside down — flip only the number you are dividing <b>by</b>.']])],
    hint: 'Sharing equally is dividing: ' + n + '/' + d + ' ÷ ' + K + '. Write ' + K + ' as ' + K + '/1, flip it, and multiply. Each share must be smaller than ' + n + '/' + d + '.',
    model: [fr(n, d) + ' ÷ ' + K + ' = ' + fr(n, d) + ' × ' + fr(1, K) + ' = ' + fr(n, d * K), gcd(n, d * K) > 1 ? fr(n, d * K) + ' = ' + val(n, d * K) + '   (simplified)' : 'Each share is smaller than ' + fr(n, d) + ', so it makes sense.',
      'Answer: <b>' + val(n, d * K) + ' of a ' + whole + '</b>'], printSpace: 3
  }), ask, opChoice(rng, txt(n, d), String(K), 'div'));
}
// "4 1/2 pounds of dough, 3/4 pound per loaf"
function dMixed(rng, ask) {
  let g, cnt, tn, td, w;
  do { g = pick(rng, NU.concat([[1, 2], [1, 4]])); cnt = ri(rng, 3, 9); [tn, td] = simp(cnt * g[0], g[1]); w = Math.floor(tn / td); } while (td === 1 || tn < td || w > 6);
  const c = pick(rng, [['pounds of dough', 'pound', 'loaf', 'loaves'], ['cups of batter', 'cup', 'waffle', 'waffles'], ['pounds of berries', 'pound', 'tart', 'tarts']]);
  const M = '<span class="mx">' + w + fr(tn - w * td, td) + '</span>';
  return withChoice(item('bread', 'Mixed number ÷ fraction', 'div', {
    prompt: 'Muffin has ' + M + ' ' + c[0] + '. Each ' + c[2] + ' uses ' + fr(g[0], g[1]) + ' ' + c[1] + '. How many ' + c[3] + ' can Muffin make?',
    fields: [FI('Work: ' + M + ' written as one fraction', tn, td, 0.5), FI('Work: the reciprocal of ' + fr(g[0], g[1]), g[1], g[0], 0.5),
      F('Answer', cnt, unitOpts(rng, c[3], [c[1] + 's', c[1] + 's per ' + c[2], USD]), c[3], 1, 0.5, null, divTraps(tn, td, g[0], g[1]))],
    hint: 'Two moves before you multiply: change ' + txt(tn, td) + ' into one fraction, and flip ' + g[0] + '/' + g[1] + ' (the number you divide by).',
    model: [M + ' = ' + fr(tn, td), fr(tn, td) + ' ÷ ' + fr(g[0], g[1]) + ' = ' + fr(tn, td) + ' × ' + fr(g[1], g[0]) + ' = ' + fr(tn * g[1], td * g[0]) + ' = ' + cnt, 'Answer: <b>' + cnt + ' ' + c[3] + '</b>'], printSpace: 3
  }), ask, opChoice(rng, txt(tn, td), txt(g[0], g[1]), 'div'));
}
// bare: a ÷ b.  lvl 0: fraction ÷ fraction · 1: whole ÷ fraction · 2: mixed ÷ fraction
function dRecip(rng, lvl) {
  let an, ad, b, rn, rd;
  do {
    b = pick(rng, PF);
    if (lvl === 1) { an = ri(rng, 2, 9); ad = 1; }
    else if (lvl === 2) { const q = pick(rng, [2, 3, 4]); an = ri(rng, 1, 3) * q + ri(rng, 1, q - 1); ad = q; if (gcd(an, ad) > 1) { ad = 0; } }
    else { [an, ad] = pick(rng, PF); }
    if (ad) [rn, rd] = simp(an * b[1], ad * b[0]);
  } while (!ad || rd > 20 || (rn === rd) || (an === b[0] && ad === b[1]) || (lvl === 1 && rd === 1 && b[0] === 1));
  const A = lvl === 2 ? val(an, ad) : lvl === 1 ? String(an) : fr(an, ad), At = txt(an, ad);
  const fields = [];
  if (lvl === 2) fields.push(FI('Work: ' + A + ' written as one fraction', an, ad, 0.5));
  fields.push(FI('Work: the reciprocal of ' + fr(b[0], b[1]), b[1], b[0], lvl === 2 ? 0.5 : 1));
  fields.push(FQ('Answer', rn, rd, null, null, 1, 0, divTraps(an, ad, b[0], b[1])));
  return item('ticket', 'Flip and multiply', 'div', {
    prompt: 'Straight off the order ticket:<div class="big-expr">' + A + ' ÷ ' + fr(b[0], b[1]) + ' = ?</div>',
    fields,
    hint: 'Keep the first number, flip the second one, and multiply: ' + At + ' × ' + b[1] + '/' + b[0] + '. Fractions or mixed numbers are both fine for the answer.',
    model: (lvl === 2 ? [A + ' = ' + fr(an, ad)] : []).concat(['The reciprocal of ' + fr(b[0], b[1]) + ' is ' + fr(b[1], b[0]),
      (lvl === 1 ? an : fr(an, ad)) + ' ÷ ' + fr(b[0], b[1]) + ' = ' + (lvl === 1 ? an : fr(an, ad)) + ' × ' + fr(b[1], b[0]) + ' = ' + eq(an * b[1], ad * b[0]),
      'Answer: <b>' + val(rn, rd) + '</b>']), printSpace: 3
  });
}

// ============================================================
// SHIFTS
// ============================================================
function buildRush(rng) {
  const q = [mOfWhole(rng, true), dCountWhole(rng, false, true, true), mFracFrac(rng), dRecip(rng, 0), dCountFrac(rng, 'flip', true), mArea(rng),
    dOneGroup(rng, true), mMixed(rng, true), dRecip(rng, pick(rng, [1, 2])), dFracOfGroup(rng, true), dShare(rng, true), dMixed(rng, true)];
  q.forEach((it, i) => { it.qnum = String(i + 1); });
  return q;
}
const ROUTES = [
  { id: 'multiply', name: 'The Mixing Bowl', icon: '🥣', end: 'The Mixing Bowl', blurb: 'Multiplying: a fraction of an amount, fraction × fraction, mixed numbers and area.',
    build(rng) { return [mOfWhole(rng), mWholeTimes(rng), mFracFrac(rng), mArea(rng), mOfWhole(rng), mMixed(rng), mFracFrac(rng)]; } },
  { id: 'groups', name: 'Scoop Count', icon: '🥄', end: 'Scoop Count', blurb: 'What dividing by a fraction means: how many groups fit, and how much makes one whole.',
    build(rng) { return [dCountWhole(rng, true), dCountWhole(rng, false), dCountFrac(rng, 'reason'), dOneGroup(rng), dCountWhole(rng, false), dCountFrac(rng, 'reason'), dOneGroup(rng)]; } },
  { id: 'flip', name: 'Flip & Multiply', icon: '🔁', end: 'Flip & Multiply', blurb: 'The shortcut: multiply by the reciprocal. Fractions, whole numbers and mixed numbers.',
    build(rng) { return [dRecip(rng, 0), dRecip(rng, 1), dShare(rng), dCountFrac(rng, 'flip'), dRecip(rng, 0), dFracOfGroup(rng), dRecip(rng, 2), dMixed(rng)]; } },
  { id: 'rush', name: 'The Saturday Rush', icon: '🧁', end: 'The Saturday Rush', big: true, blurb: 'Twelve mixed orders. First decide: multiply or divide? Then show it, solve it, label it.',
    build(rng) { return buildRush(rng); } }
];

if (typeof module !== 'undefined') {
  module.exports = { makeRng, ri, pick, shuffled, approxEq, parseNum, fmt, itemPoints, ROUTES, buildRush, gcd, simp, txt, val, fr,
    mOfWhole, mWholeTimes, mFracFrac, mArea, mMixed, dCountWhole, dCountFrac, dOneGroup, dFracOfGroup, dShare, dMixed, dRecip };
}
