// items.js — MUFFIN IN SPACE: problem builders (no DOM).
// Shared by game.js, practice.html and the node tests.
// Content: IM Accelerated 6, Fractions — multiply/divide word problems where the first step is choosing
// the calculation, plus area and volume with fractional sides. Work, answer and LABEL each earn credit.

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
  pad: ['🚀', 'Launch pad'], tank: ['🫧', 'Oxygen bay'], galley: ['🥫', 'Galley'], walk: ['🧑‍🚀', 'Spacewalk'], panel: ['🔆', 'Solar array'],
  cargo: ['📦', 'Cargo bay'], nav: ['🛰️', 'Navigation']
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

function mxh(w, p, q) { return '<span class="mx">' + w + fr(p, q) + '</span>'; }
const MIXP = [[1, 2], [1, 4], [3, 4], [1, 3], [2, 3]];
// "3/4 hour" but "2 1/4 hours": singular unit when the amount is 1 or less
function amt(n, d, unit) { return val(n, d) + ' ' + (n / d > 1 ? unit : unit.replace(/s$/, '').replace(/s (?=\w+$)/, ' ')); }

// ============================================================
// WORD PROBLEMS — pick the calculation, show it, label it
// ============================================================
// fraction of an amount
function sOf(rng) {
  const [n, d] = pick(rng, NU), k = ri(rng, 3, 12), N = d * k, f = fr(n, d);
  const c = pick(rng, [
    ['The flight to the space station takes <b>' + N + ' hours</b>. Muffin has finished ' + f + ' of the flight. How many hours has Muffin been flying?', 'hours', ['flights', 'miles', 'days']],
    ['The rover\'s battery lasts <b>' + N + ' minutes</b>. Muffin has used ' + f + ' of it. How many minutes has the rover been driving?', 'minutes', ['batteries', 'meters', 'hours']],
    ['The ship launched with <b>' + N + ' food packs</b>. The crew has eaten ' + f + ' of them. How many food packs have been eaten?', 'food packs', ['astronauts', 'days', 'kilograms']]]);
  return withChoice(item('pad', 'Fraction of an amount', 'mult', {
    prompt: c[0],
    fields: [F('Work: ' + fr(1, d) + ' of ' + N, k), F('Answer', n * k, unitOpts(rng, c[1], c[2]), c[1], 1, 0.5, null,
      [[k, 'That is only ' + txt(1, d) + ' of it. You need ' + n + ' of those pieces.'], [N * d / n, 'Too big — a fraction <b>of</b> ' + N + ' has to be less than ' + N + '.']])],
    hint: '“Of” means multiply. Find ONE piece first: ' + N + ' ÷ ' + d + '. Then take ' + n + ' of those pieces.',
    model: [fr(n, d) + ' of ' + N + ' means ' + fr(n, d) + ' × ' + N, fr(1, d) + ' of ' + N + ' = ' + N + ' ÷ ' + d + ' = ' + k + ', so ' + fr(n, d) + ' of ' + N + ' = ' + n + ' × ' + k + ' = ' + n * k, 'Answer: <b>' + n * k + ' ' + c[1] + '</b>'], printSpace: 3
  }), true, opChoice(rng, txt(n, d), String(N), 'mul'));
}
// fraction of a fraction
function sFracFrac(rng) {
  let a, b;
  do { a = pick(rng, PF); b = pick(rng, PF); } while (a === b || a[1] * b[1] > 48);
  const c = pick(rng, [['oxygen tank', 'The spacewalk will use', 'the spacewalk use', 'tank'], ['fuel tank', 'The landing burn will use', 'the landing burn use', 'tank'], ['water tank', 'The greenhouse will use', 'the greenhouse use', 'tank']]);
  const pn = a[0] * b[0], pd = a[1] * b[1];
  return withChoice(item('tank', 'Fraction × fraction', 'mult', {
    prompt: 'The ' + c[0] + ' is ' + fr(a[0], a[1]) + ' full. ' + c[1] + ' ' + fr(b[0], b[1]) + ' of what is in it. What fraction of a <b>full</b> tank does ' + c[2] + '?',
    fields: [F('Work: tops multiplied  (' + b[0] + ' × ' + a[0] + ')', pn, null, null, 0.5, 0), F('Work: bottoms multiplied  (' + b[1] + ' × ' + a[1] + ')', pd, null, null, 0.5, 0),
      FQ('Answer', pn, pd, unitOpts(rng, 'of a tank', ['hours', 'liters', 'spacewalks']), 'of a tank', 1, 0.5,
        [[b[0] * a[1] / (b[1] * a[0]), 'That is a division. A fraction <b>of</b> a fraction means multiply.'], [a[0] / a[1] + b[0] / b[1], 'That is the two fractions added. “Of” means multiply.']])],
    hint: '“' + b[0] + '/' + b[1] + ' of ' + a[0] + '/' + a[1] + '” means multiply. Multiply the tops together and the bottoms together. Any equal fraction earns the point.',
    model: [fr(b[0], b[1]) + ' of ' + fr(a[0], a[1]) + ' = ' + fr(b[0], b[1]) + ' × ' + fr(a[0], a[1]) + ' = ' + fr(b[0] + ' × ' + a[0], b[1] + ' × ' + a[1]) + ' = ' + eq(pn, pd), 'Answer: <b>' + val(pn, pd) + ' of a tank</b>'], printSpace: 3
  }), true, opChoice(rng, txt(b[0], b[1]), txt(a[0], a[1]), 'mul'));
}
// mixed number ÷ fraction: how many groups?
function sDays(rng) {
  let g, cnt, tn, td, w;
  do { g = pick(rng, NU.concat([[1, 2], [1, 4]])); cnt = ri(rng, 3, 9); [tn, td] = simp(cnt * g[0], g[1]); w = Math.floor(tn / td); } while (td === 1 || tn < td || w > 6);
  const c = pick(rng, [['liters of water', 'liter', 'Each day in orbit uses', 'days', 'liters per day'], ['kilograms of fuel', 'kilogram', 'Each course correction burns', 'course corrections', 'kilograms per burn'], ['meters of cable', 'meter', 'Each antenna repair uses', 'repairs', 'meters per repair']]);
  const M = mxh(w, tn - w * td, td);
  return withChoice(item('galley', 'How many groups?', 'div', {
    prompt: 'Muffin has ' + M + ' ' + c[0] + '. ' + c[2] + ' ' + fr(g[0], g[1]) + ' ' + c[1] + '. How many ' + c[3] + ' is that enough for?',
    fields: [FI('Work: ' + M + ' written as one fraction', tn, td, 0.5), FI('Work: the reciprocal of ' + fr(g[0], g[1]), g[1], g[0], 0.5),
      F('Answer', cnt, unitOpts(rng, c[3], [c[1] + 's', 'hours', 'tanks']), c[3], 1, 0.5, null, divTraps(tn, td, g[0], g[1]))],
    hint: '“How many fit?” is division: start with what Muffin HAS, divide by what each one USES. Change ' + txt(tn, td) + ' into one fraction and flip ' + g[0] + '/' + g[1] + '.',
    model: ['What Muffin has ÷ what each one uses: ' + M + ' ÷ ' + fr(g[0], g[1]), M + ' = ' + fr(tn, td), fr(tn, td) + ' ÷ ' + fr(g[0], g[1]) + ' = ' + fr(tn, td) + ' × ' + fr(g[1], g[0]) + ' = ' + fr(tn * g[1], td * g[0]) + ' = ' + cnt, 'Answer: <b>' + cnt + ' ' + c[3] + '</b>'], printSpace: 3
  }), true, opChoice(rng, txt(tn, td), txt(g[0], g[1]), 'div'));
}
// fraction ÷ fraction: how many groups?
function sFracGroups(rng) {
  let gn, gd, cnt, tn, td;
  do { gd = pick(rng, [6, 8, 10, 12]); gn = pick(rng, [1, 1, 3]); cnt = ri(rng, 2, 9); [tn, td] = simp(cnt * gn, gd); } while (gcd(gn, gd) > 1 || cnt * gn >= gd || td === 1 || td === gd);
  const c = pick(rng, [['The tether reel holds', 'kilometer of cable', 'Each spacewalk uses', 'kilometer', 'spacewalks'], ['The lab has', 'liter of coolant', 'Each experiment uses', 'liter', 'experiments'], ['The thruster has', 'tank of gas', 'Each docking uses', 'tank', 'dockings']]);
  return withChoice(item('walk', 'Fraction ÷ fraction', 'div', {
    prompt: c[0] + ' ' + fr(tn, td) + ' ' + c[1] + '. ' + c[2] + ' ' + fr(gn, gd) + ' ' + c[3] + '. How many ' + c[4] + ' is that enough for?',
    fields: [FI('Work: the reciprocal of ' + fr(gn, gd), gd, gn), F('Answer', cnt, unitOpts(rng, c[4], [c[3] + 's', 'astronauts', 'hours']), c[4], 1, 0.5, null, divTraps(tn, td, gn, gd))],
    hint: 'Start with the total, divide by what each one uses: ' + tn + '/' + td + ' ÷ ' + gn + '/' + gd + '. Keep the first, flip the second, multiply.',
    model: ['Total ÷ what each one uses: ' + fr(tn, td) + ' ÷ ' + fr(gn, gd), fr(tn, td) + ' × ' + fr(gd, gn) + ' = ' + fr(tn * gd, td * gn) + ' = ' + cnt, 'Answer: <b>' + cnt + ' ' + c[4] + '</b>'], printSpace: 3
  }), true, opChoice(rng, txt(tn, td), txt(gn, gd), 'div'));
}
// "6 tons is 3/4 of a full tank — how much is a full tank?"
function sWhole(rng) {
  let n, d, un, ud;
  do { [n, d] = pick(rng, PF); if (n === 1 && d > 2) n = d - 1; [un, ud] = pick(rng, [[1, 1], [2, 1], [3, 1], [4, 1], [5, 1], [1, 2], [3, 2]]); } while (n * un <= ud);
  const A = [n * un, ud], Wh = [d * un, ud], Av = val(A[0], A[1]), f = fr(n, d);
  const c = pick(rng, [
    ['The rocket has burned <b>' + Av + ' tons of fuel</b>. That is exactly ' + f + ' of a full tank. How many tons does a <b>full</b> tank hold?', 'tons', 'the tank', ['tanks', 'of a tank', 'hours']],
    ['The ship has been flying for <b>' + Av + ' days</b>. That is exactly ' + f + ' of the whole trip. How many days is the <b>whole</b> trip?', 'days', 'the trip', ['trips', 'of a trip', 'miles']],
    ['Muffin has pumped <b>' + Av + ' liters of water</b> into the station tank. It is now exactly ' + f + ' full. How many liters does the <b>full</b> tank hold?', 'liters', 'the tank', ['tanks', 'of a tank', 'days']]]);
  return withChoice(item('nav', 'Find the whole', 'div', {
    prompt: c[0],
    fields: [FQ('Work: ' + c[1] + ' for ' + fr(1, d) + ' of ' + c[2], un, ud), FQ('Answer', Wh[0], Wh[1], unitOpts(rng, c[1], c[3]), c[1], 1, 0.5,
      [[A[0] * n / (A[1] * d), 'Too small — the whole thing is <b>more</b> than ' + txt(A[0], A[1]) + ' ' + c[1] + ', not less.']])],
    hint: txt(A[0], A[1]) + ' ' + c[1] + ' is ' + n + ' piece' + (n > 1 ? 's' : '') + ' out of ' + d + '. ' + (n > 1 ? 'Divide by ' + n + ' to get one piece, then ' : 'So one piece is ' + txt(A[0], A[1]) + '; ') + 'take ' + d + ' pieces for the whole.',
    model: (n === 1 ? [f + ' of ' + c[2] + ' is ' + Av + ' ' + c[1] + ', and it takes ' + d + ' of those to make the whole: ' + d + ' × ' + Av + ' = ' + val(Wh[0], Wh[1])]
      : [f + ' of ' + c[2] + ' is ' + Av + ' ' + c[1] + ', so ' + fr(1, d) + ' is ' + Av + ' ÷ ' + n + ' = ' + val(un, ud), 'The whole is ' + d + ' × ' + val(un, ud) + ' = ' + val(Wh[0], Wh[1])]).concat([
      'Same thing: ' + Av + ' ÷ ' + f + ' = ' + Av + ' × ' + fr(d, n) + ' = ' + val(Wh[0], Wh[1]), 'Answer: <b>' + amt(Wh[0], Wh[1], c[1]) + '</b>']), printSpace: 3
  }), true, opChoice(rng, txt(A[0], A[1]), txt(n, d), 'div'));
}
// fraction ÷ whole number
function sShare(rng) {
  let n, d, K;
  do { [n, d] = pick(rng, PF); K = ri(rng, 2, 6); } while (d * K > 40);
  const c = pick(rng, [['tank of oxygen', 'astronauts', 'tank'], ['crate of freeze-dried ice cream', 'crew members', 'crate'], ['tank of rover fuel', 'rovers', 'tank']]);
  return withChoice(item('tank', 'Fraction ÷ whole number', 'div', {
    prompt: fr(n, d) + ' of a ' + c[0] + ' is left. It is shared equally among <b>' + K + ' ' + c[1] + '</b>. What fraction of a full ' + c[2] + ' does each one get?',
    fields: [FI('Work: the reciprocal of ' + K, 1, K), FQ('Answer', n, d * K, unitOpts(rng, 'of a ' + c[2], [c[1], c[2] + 's', 'liters']), 'of a ' + c[2], 1, 0.5,
      [[n * K / d, 'That got bigger. Sharing makes each piece <b>smaller</b> — divide by ' + K + '.'], [d * K / n, 'That is upside down — flip only the number you are dividing <b>by</b>.']])],
    hint: 'Sharing equally is dividing: ' + n + '/' + d + ' ÷ ' + K + '. Write ' + K + ' as ' + K + '/1, flip it, and multiply.',
    model: [fr(n, d) + ' ÷ ' + K + ' = ' + fr(n, d) + ' × ' + fr(1, K) + ' = ' + eq(n, d * K), 'Each share is smaller than ' + fr(n, d) + ', so it makes sense.', 'Answer: <b>' + val(n, d * K) + ' of a ' + c[2] + '</b>'], printSpace: 3
  }), true, opChoice(rng, txt(n, d), String(K), 'div'));
}
// what fraction of a group?
function sPartOf(rng) {
  let g, r, hn, hd;
  do { g = pick(rng, PF); r = pick(rng, [[1, 2], [1, 3], [2, 3], [3, 4], [1, 4], [2, 5], [3, 5], [4, 5]]); [hn, hd] = simp(g[0] * r[0], g[1] * r[1]); } while (hd > 12 || (hn === r[0] && hd === r[1]) || hn / hd === g[0] / g[1]);
  const c = pick(rng, [['A full spacewalk needs', 'of a tank of oxygen', 'Muffin has only', 'of a tank', 'spacewalk'], ['A full trip around the crater needs', 'of a battery charge', 'The rover has only', 'of a charge', 'trip'], ['A full engine burn needs', 'ton of fuel', 'The ship has only', 'ton', 'burn']]);
  return withChoice(item('walk', 'What fraction of a group?', 'div', {
    prompt: c[0] + ' ' + fr(g[0], g[1]) + ' ' + c[1] + '. ' + c[2] + ' ' + fr(hn, hd) + ' ' + c[3] + '. What fraction of a full ' + c[4] + ' is that enough for?',
    fields: [FI('Work: the reciprocal of ' + fr(g[0], g[1]), g[1], g[0]), FQ('Answer', r[0], r[1], unitOpts(rng, 'of a ' + c[4], ['hours', 'kilometers', 'astronauts']), 'of a ' + c[4], 1, 0.5, divTraps(hn, hd, g[0], g[1]))],
    hint: 'What you HAVE ÷ what a full one NEEDS: ' + hn + '/' + hd + ' ÷ ' + g[0] + '/' + g[1] + '. There is less than a full one, so the answer is less than 1.',
    model: ['What there is ÷ what a full ' + c[4] + ' needs: ' + fr(hn, hd) + ' ÷ ' + fr(g[0], g[1]), fr(hn, hd) + ' × ' + fr(g[1], g[0]) + ' = ' + eq(hn * g[1], hd * g[0]), 'Answer: <b>' + val(r[0], r[1]) + ' of a ' + c[4] + '</b>'], printSpace: 3
  }), true, opChoice(rng, txt(hn, hd), txt(g[0], g[1]), 'div'));
}
// mixed number × fraction
function sMixedTimes(rng) {
  let w, p, q, n, d, I, rd;
  do { w = ri(rng, 1, 3); [p, q] = pick(rng, MIXP); [n, d] = pick(rng, PF); I = w * q + p; rd = simp(I * n, q * d)[1]; } while (rd > 12 || rd === 1);
  const M = mxh(w, p, q), Mt = w + ' ' + p + '/' + q;
  const c = pick(rng, [['One orbit of Earth takes ' + M + ' hours. Muffin\'s capsule completes ' + fr(n, d) + ' of an orbit before docking. How many hours is that?', 'hours', ['orbits', 'hours per orbit', 'miles']],
    ['A full spacesuit charge lasts ' + M + ' hours. Muffin uses ' + fr(n, d) + ' of a charge on the spacewalk. How many hours was the spacewalk?', 'hours', ['charges', 'hours per charge', 'meters']],
    ['A full tank of rover fuel weighs ' + M + ' kilograms. The rover burns ' + fr(n, d) + ' of a tank. How many kilograms of fuel did it burn?', 'kilograms', ['tanks', 'kilograms per tank', 'hours']]]);
  return withChoice(item('nav', 'Mixed number × fraction', 'mult', {
    prompt: c[0],
    fields: [FI('Work: ' + M + ' written as one fraction', I, q), FQ('Answer', I * n, q * d, unitOpts(rng, c[1], c[2]), c[1], 1, 0.5,
      [[I * d / (q * n), 'That is a division. A fraction <b>of</b> something means multiply.']])],
    hint: 'A fraction OF something means multiply. Change ' + Mt + ' to one fraction first: ' + w + ' wholes is ' + w * q + ' ' + q + 'ths, plus ' + p + ' more.',
    model: [M + ' = ' + fr(w + ' × ' + q + ' + ' + p, q) + ' = ' + fr(I, q), fr(n, d) + ' of ' + fr(I, q) + ' = ' + fr(I, q) + ' × ' + fr(n, d) + ' = ' + eq(I * n, q * d), 'Answer: <b>' + amt(I * n, q * d, c[1]) + '</b>'], printSpace: 3
  }), true, opChoice(rng, Mt, txt(n, d), 'mul'));
}

// ============================================================
// AREA AND VOLUME WITH FRACTIONS
// ============================================================
const SHAPE_UNITS = ['meters', 'square meters', 'cubic meters'];
function aArea(rng) {
  let w, p, q, n, d, I, rd;
  do { w = ri(rng, 1, 3); [p, q] = pick(rng, MIXP); [n, d] = pick(rng, PF); I = w * q + p; rd = simp(I * n, q * d)[1]; } while (rd > 12);
  const M = mxh(w, p, q), thing = pick(rng, ['solar panel', 'heat shield tile', 'landing pad mat']);
  return item('panel', 'Area with fractions', 'shape', {
    prompt: 'A ' + thing + ' is ' + M + ' meters long and ' + fr(n, d) + ' meter wide. What is its area?',
    fields: [FI('Work: ' + M + ' written as one fraction', I, q), FQ('Answer: the area', I * n, q * d, unitOpts(rng, 'square meters', ['meters', 'cubic meters', 'kilograms']), 'square meters', 1, 0.5,
      [[I / q + n / d, 'That is length + width. Area is length <b>×</b> width.'], [2 * (I / q + n / d), 'That is the perimeter. Area is length <b>×</b> width.']])],
    hint: 'Area = length × width. Change the mixed number to one fraction, then multiply tops and bottoms. Area is measured in <b>square</b> units.',
    model: ['Area = length × width = ' + M + ' × ' + fr(n, d), M + ' = ' + fr(I, q) + ', and ' + fr(I, q) + ' × ' + fr(n, d) + ' = ' + eq(I * n, q * d), 'Answer: <b>' + amt(I * n, q * d, 'square meters') + '</b>  (area, so <i>square</i> meters)'], printSpace: 3
  });
}
// area ÷ width = length
function aSide(rng) {
  let L, w, An, Ad;
  do { L = pick(rng, [[2, 1], [3, 1], [4, 1], [5, 1], [6, 1], [3, 2], [5, 2], [7, 2]]); w = pick(rng, PF); [An, Ad] = simp(L[0] * w[0], L[1] * w[1]); } while (Ad > 12 || (An === w[0] && Ad === w[1]) || An / Ad === L[0] / L[1]);
  const thing = pick(rng, ['solar panel', 'radiator panel', 'window shield']);
  return withChoice(item('panel', 'Find the missing side', 'shape', {
    prompt: 'A rectangular ' + thing + ' covers ' + val(An, Ad) + ' square meter' + (An > Ad ? 's' : '') + '. It is ' + fr(w[0], w[1]) + ' meter wide. How long is it?',
    fields: [FI('Work: the reciprocal of ' + fr(w[0], w[1]), w[1], w[0]), FQ('Answer: the length', L[0], L[1], unitOpts(rng, 'meters', ['square meters', 'cubic meters', 'panels']), 'meters', 1, 0.5,
      [[An * w[0] / (Ad * w[1]), 'That is area × width. Length × width = area, so length = area <b>÷</b> width.'], [w[0] * Ad / (w[1] * An), 'That is upside down — start with the area, divide by the width.']])],
    hint: 'Length × width = area, so length = area ÷ width. Start with the area, flip the width, multiply. A length is in meters, not square meters.',
    model: ['length × ' + fr(w[0], w[1]) + ' = ' + val(An, Ad) + ', so length = ' + val(An, Ad) + ' ÷ ' + fr(w[0], w[1]), (Ad === 1 ? An : fr(An, Ad)) + ' × ' + fr(w[1], w[0]) + ' = ' + eq(An * w[1], Ad * w[0]), 'Answer: <b>' + val(L[0], L[1]) + ' meters</b>  (a length, so meters — not square meters)'], printSpace: 3
  }), true, opChoice(rng, txt(An, Ad), txt(w[0], w[1]), 'div'));
}
// volume of a box with fraction edges
function vBox(rng) {
  let L, w, h, vd;
  do { L = ri(rng, 2, 5); w = pick(rng, PF); h = pick(rng, PF); vd = simp(L * w[0] * h[0], w[1] * h[1])[1]; } while (vd > 16 || w === h);
  const thing = pick(rng, ['cargo crate', 'water tank', 'supply locker']);
  const fn = L * w[0], fd = w[1], vn = fn * h[0], vdd = fd * h[1];
  return item('cargo', 'Volume with fractions', 'shape', {
    prompt: 'A ' + thing + ' is <b>' + L + ' meters</b> long, ' + fr(w[0], w[1]) + ' meter wide and ' + fr(h[0], h[1]) + ' meter tall. What is its volume?',
    fields: [FQ('Work: floor area  (length × width)', fn, fd), FQ('Answer: the volume', vn, vdd, unitOpts(rng, 'cubic meters', ['square meters', 'meters', 'kilograms']), 'cubic meters', 1, 0.5,
      [[L + w[0] / w[1] + h[0] / h[1], 'That is the three edges added. Volume is length <b>×</b> width <b>×</b> height.'], [fn / fd, 'That is only the floor. Multiply by the height too.']])],
    hint: 'Volume = length × width × height. Do two of them first (' + L + ' × ' + w[0] + '/' + w[1] + '), then multiply by the third. Volume is measured in <b>cubic</b> units.',
    model: ['Volume = length × width × height = ' + L + ' × ' + fr(w[0], w[1]) + ' × ' + fr(h[0], h[1]), L + ' × ' + fr(w[0], w[1]) + ' = ' + eq(fn, fd) + '   (area of the floor)', val(fn, fd) + ' × ' + fr(h[0], h[1]) + ' = ' + eq(simp(fn, fd)[0] * h[0], simp(fn, fd)[1] * h[1]),
      'Answer: <b>' + amt(vn, vdd, 'cubic meters') + '</b>  (volume, so <i>cubic</i> meters)'], printSpace: 3
  });
}
// how many small cubes fill the bay?
function vCubes(rng) {
  let e, cl, cw, ch;
  do { e = pick(rng, [2, 2, 3, 4]); cl = ri(rng, 3, 6); cw = ri(rng, 2, 4); ch = ri(rng, 2, 4); } while (cl % e === 0 && cw % e === 0 && ch % e === 0 || cl * cw * ch > 60);
  const total = cl * cw * ch;
  return item('cargo', 'Packing cubes', 'shape', {
    prompt: 'Supply cubes have edges of ' + fr(1, e) + ' meter. The cargo bay is ' + val(cl, e) + ' m long, ' + val(cw, e) + ' m wide and ' + val(ch, e) + ' m tall. How many cubes fill it completely?',
    fields: [F('Work: cubes along the length', cl, null, null, 0.5, 0), F('Work: cubes in the bottom layer', cl * cw, null, null, 0.5, 0),
      F('Answer', total, unitOpts(rng, 'cubes', ['cubic meters', 'square meters', 'meters']), 'cubes', 1, 0.5, null,
        [[total / (e * e * e), 'That is the bay\'s volume in cubic meters. Each cube is smaller than 1 cubic meter, so there are more cubes than that.'], [cl * cw, 'That is one layer. How many layers tall is the bay?']])],
    hint: 'Count cubes along each edge by dividing by ' + txt(1, e) + ' (that is the same as multiplying by ' + e + '). Then cubes = long × wide × tall.',
    model: ['Along the length: ' + val(cl, e) + ' ÷ ' + fr(1, e) + ' = ' + cl + '.  Width: ' + val(cw, e) + ' ÷ ' + fr(1, e) + ' = ' + cw + '.  Height: ' + val(ch, e) + ' ÷ ' + fr(1, e) + ' = ' + ch + '.',
      'Bottom layer: ' + cl + ' × ' + cw + ' = ' + cl * cw + ' cubes.  ' + ch + ' layers: ' + cl * cw + ' × ' + ch + ' = ' + total, 'Answer: <b>' + total + ' cubes</b>'], printSpace: 3
  });
}


// ============================================================
// RATES — set up the table, both unit rates, then finish the sentence
// ============================================================
function rtable(hx, hy, rows) {
  return '<table class="rt"><tr><th>' + hx + '</th><th>' + hy + '</th></tr>' + rows.map(r => '<tr><td>' + r[0] + '</td><td>' + r[1] + '</td></tr>').join('') + '</table>';
}
const QM = '<b class="rt-q">?</b>';
// "4 minutes for 5 laps": laps per minute, minutes per lap, then use one of them
function rBoth(rng) {
  const [a, b] = pick(rng, [[4, 5], [2, 3], [3, 4], [2, 5], [3, 5], [5, 6], [3, 2], [5, 4], [4, 3], [5, 2], [5, 3], [6, 5]]);
  const c = pick(rng, [['minutes', 'minute', 'laps', 'lap', 'Muffin floats <b>' + b + ' laps</b> around the station in <b>' + a + ' minutes</b>.', 'float'],
    ['hours', 'hour', 'samples', 'sample', 'The rover collects <b>' + b + ' rock samples</b> in <b>' + a + ' hours</b>.', 'collect'],
    ['minutes', 'minute', 'panels', 'panel', 'The robot arm cleans <b>' + b + ' solar panels</b> in <b>' + a + ' minutes</b>.', 'clean']]);
  const X = c[0], x1 = c[1], Y = c[2], y1 = c[3], yPerX = Y + ' per ' + x1, xPerY = X + ' per ' + y1;
  const forward = rng() < 0.6, N = forward ? (rng() < 0.5 ? b * ri(rng, 2, 6) : ri(rng, 7, 24)) : (rng() < 0.5 ? a * ri(rng, 2, 6) : ri(rng, 7, 24));
  const cn = forward ? N * a : N * b, cd = forward ? b : a, cu = forward ? X : Y;
  const uA = shuffled(rng, [yPerX, xPerY, Y, X]), uB = shuffled(rng, [yPerX, xPerY, Y, X]), uC = shuffled(rng, [yPerX, xPerY, Y, X]);
  return item('nav', 'Both unit rates', 'rate', {
    prompt: c[4] + ' <b>a)</b> How many ' + yPerX + ' is that? <b>b)</b> How many ' + xPerY + '? <b>c)</b> At that rate, ' +
      (forward ? 'how long does it take to ' + c[5] + ' <b>' + N + ' ' + Y + '</b>?' : 'how many ' + Y + ' in <b>' + N + ' ' + X + '</b>?'),
    visual: rtable(X, Y, [[a, b], [1, QM + ' <small>(a)</small>'], [QM + ' <small>(b)</small>', 1]]), printVisual: true, sideVisual: true,
    fields: [FQ('Answer a: ' + Y + ' in 1 ' + x1, b, a, uA, yPerX, 1, 0.5, [[a / b, 'That is ' + xPerY + '. For ' + yPerX + ', the ' + X + ' column must say 1 — divide <b>both</b> numbers by ' + a + '.']]),
      FQ('Answer b: ' + X + ' for 1 ' + y1, a, b, uB, xPerY, 1, 0.5, [[b / a, 'That is ' + yPerX + '. For ' + xPerY + ', the ' + Y + ' column must say 1 — divide <b>both</b> numbers by ' + b + '.']]),
      FQ('Answer c', cn, cd, uC, cu, 1, 0.5, [[forward ? N * b / a : N * a / b, 'You used the other rate. ' + (forward ? 'Each ' + y1 + ' takes ' + txt(a, b) + ' ' + x1 + ', so multiply ' + N + ' by ' + txt(a, b) + '.' : 'Each ' + x1 + ' gives ' + txt(b, a) + ' ' + y1 + ', so multiply ' + N + ' by ' + txt(b, a) + '.')]])],
    hint: 'Use the table. For the row where ' + X + ' is 1, divide both numbers by ' + a + '. For the row where ' + Y + ' is 1, divide both numbers by ' + b + '. “Per ' + x1 + '” means the ' + X + ' column says 1.',
    model: ['Table: ' + a + ' ' + X + ' ↔ ' + b + ' ' + Y, 'a) ÷ ' + a + ':  1 ' + x1 + ' ↔ ' + val(b, a) + ' ' + Y + '   →   <b>' + val(b, a) + ' ' + yPerX + '</b>', 'b) ÷ ' + b + ':  ' + val(a, b) + ' ' + X + ' ↔ 1 ' + y1 + '   →   <b>' + val(a, b) + ' ' + xPerY + '</b>',
      'c) ' + (forward ? N + ' ' + Y + ' × ' + val(a, b) + ' ' + xPerY + ' = ' + eq(N * a, b) : N + ' ' + X + ' × ' + val(b, a) + ' ' + yPerX + ' = ' + eq(N * b, a)) + '   →   <b>' + amt(cn, cd, cu) + '</b>'], printSpace: 5
  });
}
// "240 km in 4 hours — how long for 90 km?"
function rTime(rng) {
  let v, t1, t2;
  do { v = pick(rng, [20, 30, 40, 50, 60, 80]); t1 = ri(rng, 2, 5); t2 = pick(rng, [[1, 2], [3, 2], [5, 2], [3, 4], [5, 4], [1, 4], [2, 3], [4, 3]]); } while ((v * t2[0]) % t2[1] !== 0);
  const D1 = v * t1, D2 = v * t2[0] / t2[1];
  const c = pick(rng, [['The supply shuttle flew <b>' + D1 + ' km</b> in <b>' + t1 + ' hours</b>.', 'fly', 'hours', 'hour', 'km'], ['The rover drove <b>' + D1 + ' meters</b> in <b>' + t1 + ' minutes</b>.', 'drive', 'minutes', 'minute', 'meters']]);
  const X = c[2], x1 = c[3], Y = c[4], rate = Y + ' per ' + x1, inv = X + ' per ' + (Y === 'km' ? 'km' : 'meter');
  return item('nav', 'Rate → time', 'rate', {
    prompt: c[0] + ' At this rate, how long does it take to ' + c[1] + ' <b>' + D2 + ' ' + Y + '</b>?',
    visual: rtable(X, Y, [[t1, D1], [1, QM], [QM, D2]]), printVisual: true, sideVisual: true,
    fields: [F('Work: ' + Y + ' in 1 ' + x1, v, shuffled(rng, [rate, inv, Y, X]), rate, 1, 0.5, null, [[t1 / D1, 'That is ' + X + ' for 1 ' + Y + '. Fill the row where ' + X + ' is 1: divide both numbers by ' + t1 + '.']]),
      FQ('Answer', t2[0], t2[1], shuffled(rng, [X, Y, rate, inv]), X, 1, 0.5, [[v / D2, 'That is upside down. You want ' + X + ': divide the distance (' + D2 + ') by the speed (' + v + ').'], [D2 * v, 'Far too big. ' + D2 + ' ' + Y + ' is ' + (D2 < v ? 'less' : 'only a bit more') + ' than one ' + x1 + '’s worth (' + v + '). Divide ' + D2 + ' by ' + v + '.']])],
    hint: 'Two steps, both in the table. First the row for 1 ' + x1 + ': ' + D1 + ' ÷ ' + t1 + '. Then ask how many of those fit into ' + D2 + ' — that is ' + D2 + ' ÷ the speed.',
    model: ['Table: ' + t1 + ' ' + X + ' ↔ ' + D1 + ' ' + Y + '.   ÷ ' + t1 + ':  1 ' + x1 + ' ↔ ' + v + ' ' + Y + '   (' + v + ' ' + rate + ')', D2 + ' ' + Y + ' ÷ ' + v + ' ' + rate + ' = ' + eq(D2, v), 'Check: ' + val(t2[0], t2[1]) + ' × ' + v + ' = ' + D2 + ' ✓',
      'Answer: <b>' + amt(t2[0], t2[1], X) + '</b>'], printSpace: 4
  });
}
// convert, compare, and SAY which one
function rCompareConv(rng) {
  let L, K;
  do { L = ri(rng, 4, 12); K = Math.round((0.45 * L + pick(rng, [-0.85, -0.6, -0.35, 0.35, 0.55, 0.85])) * 10) / 10; } while (K <= 0);
  const kgB = 45 * L / 100, A = pick(rng, ['moon rock', 'battery pack', 'camera']), B = pick(rng, ['toolkit', 'helmet', 'food crate']);
  return item('cargo', 'Convert & compare', 'rate', {
    prompt: 'Which weighs more: a ' + A + ' that weighs <b>' + K + ' kilograms</b>, or a ' + B + ' that weighs <b>' + L + ' pounds</b>? <span class="fact">1 pound ≈ 0.45 kilogram</span>',
    fields: [F('Work: the ' + B + ' in kilograms', kgB, shuffled(rng, ['kilograms', 'pounds', 'kg per pound']), 'kilograms', 1, 0.5, null, [[L / 0.45, 'You divided. A pound is <b>less</b> than a kilogram, so the number of kilograms is smaller than ' + L + ' — multiply by 0.45.']])],
    choice: { label: 'Answer: which weighs more?', options: ['the ' + A, 'the ' + B], correct: K > kgB ? 0 : 1, pts: 1, msg: 'Compare the two weights in the <b>same</b> unit, then say which is bigger. A calculation without a conclusion loses the point.', rub: 'stating which one weighs more, in a sentence, ' },
    hint: 'Put both in kilograms. ' + L + ' pounds × 0.45 = ? Then compare with ' + K + ' and finish with a sentence: “The ___ weighs more.”',
    model: [L + ' pounds × 0.45 = ' + fmt(kgB) + ' kilograms   (the ' + B + ')', fmt(K) + ' kg ' + (K > kgB ? '>' : '<') + ' ' + fmt(kgB) + ' kg', 'Answer: <b>The ' + (K > kgB ? A : B) + ' weighs more.</b>  (Always finish with the sentence.)'], printSpace: 4
  });
}
function rComparePct(rng) {
  let G1, P1, G2, P2, A1, A2;
  do { G1 = pick(rng, [200, 180, 150, 120, 160, 240, 250, 300]); G2 = pick(rng, [200, 180, 150, 120, 160, 240, 250, 300]); P1 = 5 * ri(rng, 3, 17); P2 = 5 * ri(rng, 3, 17); A1 = G1 * P1 / 100; A2 = G2 * P2 / 100; }
  while (G1 === G2 || P1 === P2 || !Number.isInteger(A1) || !Number.isInteger(A2) || Math.abs(A1 - A2) < 2 || Math.abs(A1 - A2) > 14 || (P1 > P2) === (A1 > A2));
  const step = (P, G) => { const t = G / 10; return P % 10 === 0 ? '10% of ' + G + ' = ' + t + ', so ' + P + '% = ' + P / 10 + ' × ' + t + ' = ' + G * P / 100 : '10% of ' + G + ' = ' + t + ' and 5% = ' + fmt(t / 2) + ', so ' + P + '% = ' + (P - 5) / 10 + ' × ' + t + ' + ' + fmt(t / 2) + ' = ' + G * P / 100; };
  return item('pad', 'Percent & compare', 'rate', {
    prompt: 'Rover A has driven <b>' + P1 + '%</b> of its <b>' + G1 + ' km</b> route. Rover B has driven <b>' + P2 + '%</b> of its <b>' + G2 + ' km</b> route. Which rover has driven farther so far?',
    fields: [F('Work: Rover A’s distance', A1, shuffled(rng, ['km', 'percent (%)', 'hours']), 'km', 1, 0.5), F('Work: Rover B’s distance', A2, shuffled(rng, ['km', 'percent (%)', 'hours']), 'km', 1, 0.5)],
    choice: { label: 'Answer: which drove farther?', options: ['Rover A', 'Rover B'], correct: A1 > A2 ? 0 : 1, pts: 1, msg: 'Compare the two <b>distances</b>, not the two percents — the routes are different lengths. Then recheck each multiplication.', rub: 'naming the rover, with both distances labeled, ' },
    hint: 'A bigger percent is not always a bigger distance. Find each distance with 10% first, label both, then compare.',
    model: ['Rover A: ' + step(P1, G1) + ' km', 'Rover B: ' + step(P2, G2) + ' km', A1 + ' km ' + (A1 > A2 ? '>' : '<') + ' ' + A2 + ' km', 'Answer: <b>Rover ' + (A1 > A2 ? 'A' : 'B') + ' has driven farther.</b>'], printSpace: 5
  });
}
function buildRates(rng) {
  const q = [rBoth(rng), rTime(rng), rComparePct(rng), rBoth(rng), rCompareConv(rng), rTime(rng), rBoth(rng)];
  q.forEach((it, i) => { it.qnum = String(i + 1); });
  return q;
}

// ============================================================
// MISSIONS
// ============================================================
function buildMars(rng) {
  const q = [sOf(rng), sDays(rng), aArea(rng), sWhole(rng), vBox(rng), sFracGroups(rng), sPartOf(rng), aSide(rng), vCubes(rng), sMixedTimes(rng)];
  q.forEach((it, i) => { it.qnum = String(i + 1); });
  return q;
}
const ROUTES = [
  { id: 'launch', name: 'Launch Day', icon: '🚀', end: 'Low Earth Orbit', blurb: 'Fraction word problems. Every task starts the same way: which calculation fits?',
    build(rng) { return [sOf(rng), sDays(rng), sFracFrac(rng), sWhole(rng), sFracGroups(rng), sMixedTimes(rng), sShare(rng)]; } },
  { id: 'station', name: 'Space Station', icon: '🛰️', end: 'the Space Station', blurb: 'Fractions in shapes: area, a missing side, volume, and packing cubes into the cargo bay.',
    build(rng) { return [aArea(rng), aSide(rng), vBox(rng), vCubes(rng), sPartOf(rng), vBox(rng), aSide(rng)]; } },
  { id: 'rates', name: 'Rover Rates', icon: '🛞', end: 'the Rover Garage', blurb: 'Rates both ways: laps per minute AND minutes per lap. Fill in the table, then finish the sentence.',
    build(rng) { return buildRates(rng); } },
  { id: 'mars', name: 'Mission to Mars', icon: '🔴', end: 'Mars', big: true, blurb: 'Ten mixed tasks on the long flight out. Choose it, show it, solve it, label it.',
    build(rng) { return buildMars(rng); } }
];

if (typeof module !== 'undefined') {
  module.exports = { makeRng, ri, pick, shuffled, approxEq, parseNum, fmt, itemPoints, ROUTES, buildMars, buildRates, gcd, simp, txt, val, fr };
}
