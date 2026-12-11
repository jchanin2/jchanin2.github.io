// items.js — MUFFIN'S ROAD TRIP: problem builders (no DOM).
// Shared by game.js, practice.html and the node tests.
// Content: IM Accelerated 6, end of Unit 2 — percentages of any size, unit rates & speed,
// unit conversions, plus a little ratio review. Work, answer and LABEL each earn credit.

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

const USD = 'dollars ($)', PCT = 'percent (%)';
function unitOpts(rng, correct, others) {
  const set = [correct];
  others.forEach(o => { if (!set.includes(o)) set.push(o); });
  return shuffled(rng, set.slice(0, 4));
}
// One answer box. units = label choices (or null for a bare work line).
function F(label, answer, units, unit, pts, lpts, show) {
  return { label, answer: clean(answer), units: units || null, unit: unit || null, pts: pts == null ? 1 : pts, lpts: lpts == null ? 0.5 : lpts, show: show || null };
}
function itemPoints(it) {
  let p = 0;
  (it.fields || []).forEach(f => { p += f.pts + (f.units ? f.lpts : 0); });
  if (it.choice) p += it.choice.pts;
  return p;
}

const PLACES = {
  gas: ['⛽', 'Gas station'], diner: ['🍳', 'Roadside diner'], shop: ['🛍️', 'Souvenir shop'], road: ['🛣️', 'Open highway'],
  view: ['🏞️', 'Scenic overlook'], motel: ['🏨', 'Motel'], sign: ['🪧', 'Road sign'], camp: ['🏕️', 'Campground'],
  market: ['🍎', 'Farm stand'], trail: ['🥾', 'Trailhead'], airport: ['🧳', 'Baggage check'], bike: ['🚲', 'Bike rental']
};
function item(place, tag, cat, o) { return Object.assign({ place: PLACES[place], tag, cat }, o); }
function gauge(P) {
  return '<div class="pgauge"><span>E</span><div class="pg-bar"><i style="width:' + P + '%"></i><b style="left:25%"></b><b style="left:50%"></b><b style="left:75%"></b></div><span>F</span></div>';
}

// ============================================================
// PERCENTAGES
// ============================================================
// Build P% of N out of 10%s (and a 5%), or out of 1%s. show(x) formats a value with its unit.
function pctSteps(P, N, show) {
  const lines = [], ans = clean(N * P / 100);
  if (P % 5 === 0) {
    const ten = clean(N / 10), tens = Math.floor(P / 10);
    lines.push('10% of ' + show(N) + ' = ' + fmt(N) + ' ÷ 10 = ' + show(ten));
    if (P % 10 === 0) { if (tens !== 1) lines.push(P + '% = ' + tens + ' × ' + show(ten) + ' = ' + show(ans)); }
    else {
      if (tens > 1) lines.push(tens * 10 + '% = ' + tens + ' × ' + show(ten) + ' = ' + show(clean(ten * tens)));
      lines.push('5% = half of 10% = ' + show(clean(ten / 2)));
      if (tens > 0) lines.push(P + '% = ' + show(clean(ten * tens)) + ' + ' + show(clean(ten / 2)) + ' = ' + show(ans));
    }
    return { base: 10, baseVal: ten, lines, ans };
  }
  const one = clean(N / 100);
  lines.push('1% of ' + show(N) + ' = ' + fmt(N) + ' ÷ 100 = ' + show(one));
  lines.push(P + '% = ' + P + ' × ' + show(one) + ' = ' + show(ans));
  return { base: 1, baseVal: one, lines, ans };
}
const P_EASY = [20, 30, 40, 60, 70, 80, 90], P_HARD = [15, 35, 45, 65, 85];
function pctHint(P, what) {
  return 'Start with 10%: divide ' + what + ' by 10. Then build ' + P + '% out of 10%s' + (P % 10 ? ' plus one 5% (half of the 10%).' : '.');
}

// "The tank holds 20 gallons. The gauge reads 35%. How many gallons?"
function pPartFuel(rng, hard) {
  const T = pick(rng, [12, 15, 20, 25, 30, 16]), P = pick(rng, hard ? P_HARD : P_EASY);
  const st = pctSteps(P, T, x => fmt(x) + ' gal');
  return item('gas', 'Percent of a number', 'percent', {
    prompt: 'The van\'s tank holds <b>' + T + ' gallons</b>. The gauge reads <b>' + P + '%</b> full. How many gallons are in the tank?', visual: gauge(P),
    fields: [F('Work: 10% of ' + T + ' gallons', st.baseVal), F('Answer: gallons in the tank', st.ans, unitOpts(rng, 'gallons', [PCT, 'miles', 'miles per gallon']), 'gallons')],
    hint: pctHint(P, T), model: st.lines.concat(['Answer: <b>' + fmt(st.ans) + ' gallons</b>']), printSpace: 3
  });
}
// "Muffin has driven 60% of a 250-mile leg. How many miles so far?"
function pPartTrip(rng, hard) {
  const D = pick(rng, [150, 200, 250, 300, 400, 120, 80, 500]), P = pick(rng, hard ? P_HARD : P_EASY);
  const st = pctSteps(P, D, x => fmt(x) + ' mi');
  return item('road', 'Percent of a number', 'percent', {
    prompt: 'Today\'s leg is <b>' + D + ' miles</b> long. The GPS says Muffin has finished <b>' + P + '%</b> of it. How many miles has the van gone?',
    fields: [F('Work: 10% of ' + D + ' miles', st.baseVal), F('Answer: miles driven so far', st.ans, unitOpts(rng, 'miles', [PCT, 'hours', 'miles per hour']), 'miles')],
    hint: pctHint(P, D), model: st.lines.concat(['Answer: <b>' + fmt(st.ans) + ' miles</b>']), printSpace: 3
  });
}
// "Leave a 15% tip on a $40 bill. Tip? Total?"
function pTip(rng) {
  const B = pick(rng, [20, 30, 40, 60, 50, 24, 36]), P = pick(rng, [15, 20, 15, 10]);
  const st = pctSteps(P, B, money), units = unitOpts(rng, USD, [PCT, 'tips', 'cents (¢)']);
  return item('diner', 'Tips', 'percent', {
    prompt: 'Pancakes for the whole crew come to <b>' + money(B) + '</b>. Muffin leaves a <b>' + P + '% tip</b>. How much is the tip — and what is the total with the tip?',
    fields: [F('Work: 10% of ' + money(B), st.baseVal), F('Answer: the tip', st.ans, units, USD), F('Answer: bill + tip', B + st.ans, units, USD)],
    hint: pctHint(P, 'the bill'), model: st.lines.concat([money(B) + ' + ' + money(st.ans) + ' = ' + money(B + st.ans), 'Answer: <b>tip ' + money(st.ans) + ', total ' + money(B + st.ans) + '</b>']), printSpace: 3
  });
}
// "A $40 hoodie is 30% off. Save? Pay?"
function pSale(rng) {
  const N = pick(rng, [20, 30, 40, 50, 60, 80, 15, 25]), P = pick(rng, [20, 30, 40, 60, 70, 15, 35]);
  const thing = pick(rng, ['hoodie', 'snow globe', 'park poster', 'trucker hat']);
  const st = pctSteps(P, N, money), units = unitOpts(rng, USD, [PCT, 'coupons', 'cents (¢)']);
  return item('shop', 'Discounts', 'percent', {
    prompt: 'A ' + thing + ' has a regular price of <b>' + money(N) + '</b>. Today it is <b>' + P + '% off</b>. How much does Muffin save — and what does Muffin pay?',
    fields: [F('Work: 10% of ' + money(N), st.baseVal), F('Answer: Muffin saves', st.ans, units, USD), F('Answer: Muffin pays', N - st.ans, units, USD)],
    hint: pctHint(P, 'the price') + ' “Pay” is the price minus the savings.',
    model: st.lines.concat([money(N) + ' − ' + money(st.ans) + ' = ' + money(N - st.ans), 'Answer: <b>saves ' + money(st.ans) + ', pays ' + money(N - st.ans) + '</b>']), printSpace: 3
  });
}
// "Muffin has driven 45 of 150 miles. What percent is done?"
function pFind(rng, kind) {
  kind = kind || pick(rng, ['trip', 'save', 'tank']);
  const Bs = { trip: [200, 150, 250, 300, 120, 400, 80], save: [20, 40, 50, 25, 60, 80], tank: [20, 25, 12, 15, 30] }[kind];
  let A, B, P;
  do { B = pick(rng, Bs); P = 5 * ri(rng, 1, 19); A = B * P / 100; } while (!Number.isInteger(A) || P === 50 || (kind === 'save' && P > 75));
  const txt = {
    trip: ['Today\'s leg is <b>' + B + ' miles</b> long. So far the van has gone <b>' + A + ' miles</b>. What percent of the leg is done?', 'miles', 'road', A + ' miles out of ' + B + ' miles'],
    save: ['A camping lantern costs <b>' + money(B) + '</b>. With a coupon, Muffin saves <b>' + money(A) + '</b>. What percent off is the coupon?', USD, 'shop', money(A) + ' out of ' + money(B)],
    tank: ['The tank holds <b>' + B + ' gallons</b>. Right now there are <b>' + A + ' gallons</b> in it. What percent full is the tank?', 'gallons', 'gas', A + ' gallons out of ' + B + ' gallons']
  }[kind];
  return item(txt[2], 'What percent?', 'percent', {
    prompt: txt[0], visual: kind === 'tank' ? gauge(P) : '',
    fields: [F('Work: ' + A + ' ÷ ' + B + '  (decimal or fraction)', A / B, null, null, 1, 0, A + '/' + B), F('Answer: the percent', P, unitOpts(rng, PCT, [txt[1], USD, 'hundredths']), PCT)],
    hint: 'Write it as a fraction: ' + A + ' out of ' + B + '. Then turn ' + A + '/' + B + ' into hundredths — that number of hundredths is the percent.',
    model: [txt[3] + ' = ' + A + ' ÷ ' + B + ' = ' + fmt(A / B), fmt(A / B) + ' = ' + P + ' hundredths = ' + P + '%', 'Answer: <b>' + P + '%</b>  (the label is %, not ' + (kind === 'save' ? '$' : txt[1]) + ')'], printSpace: 3
  });
}
// "90 miles is 60% of the trip. How long is the whole trip?"
function pWhole(rng, kind) {
  kind = kind || pick(rng, ['trip', 'coupon', 'tank']);
  const Ws = { trip: [200, 300, 400, 500, 250, 150, 120], coupon: [40, 60, 80, 120, 200, 50], tank: [20, 30, 40, 15, 25] }[kind];
  let W, P, A, b, bv;
  do {
    W = pick(rng, Ws); P = pick(rng, [20, 30, 40, 60, 70, 80, 15, 35, 45, 25, 75]);
    b = P % 10 === 0 ? 10 : P % 25 === 0 ? 25 : 5; A = W * P / 100; bv = W * b / 100;
  } while (!Number.isInteger(A * 2) || !Number.isInteger(bv * 4));
  const n = P / b, show = kind === 'coupon' ? money : (x => fmt(x) + (kind === 'trip' ? ' miles' : ' gallons'));
  const txt = {
    trip: ['Muffin has driven <b>' + fmt(A) + ' miles</b>. The GPS says that is <b>' + P + '%</b> of the whole trip. How long is the whole trip?', 'miles', 'road', 'the whole trip'],
    coupon: ['A <b>' + P + '%-off</b> coupon saved Muffin <b>' + money(A) + '</b> on a tent. What was the tent\'s original price?', USD, 'camp', 'the original price'],
    tank: ['Muffin pumped <b>' + fmt(A) + ' gallons</b> into an empty tank, and the gauge now reads <b>' + P + '%</b>. How many gallons does a full tank hold?', 'gallons', 'gas', 'a full tank']
  }[kind];
  return item(txt[2], 'Find the whole', 'percent', {
    prompt: txt[0], visual: kind === 'tank' ? gauge(P) : '',
    fields: [F('Work: ' + b + '% of ' + txt[3], bv), F('Answer: ' + txt[3], W, unitOpts(rng, txt[1], [PCT, USD, 'miles', 'hours']), txt[1])],
    hint: 'Work backwards: ' + P + '% is ' + n + ' pieces of ' + b + '%. Divide by ' + n + ' to get one piece, then build up to 100%.',
    model: [P + '% is ' + show(A) + ', and ' + P + '% is ' + n + ' pieces of ' + b + '%.', show(A) + ' ÷ ' + n + ' = ' + show(bv) + '   (that is ' + b + '%)', show(bv) + ' × ' + 100 / b + ' = ' + show(W) + '   (that is 100%)', 'Answer: <b>' + show(W) + '</b>'], printSpace: 3
  });
}

// ============================================================
// RATES
// ============================================================
// "150 miles in 3 hours. Speed? How far in 5 hours?"
function rSpeed(rng) {
  const v = pick(rng, [40, 45, 50, 55, 60, 65, 70]), t1 = pick(rng, [2, 3, 4]); let t2; do { t2 = pick(rng, [5, 6, 7, 8]); } while (t2 === t1);
  const units = unitOpts(rng, 'miles per hour', ['hours per mile', 'miles', 'hours']);
  return item('road', 'Constant speed', 'rate', {
    prompt: 'On the open highway the van covers <b>' + v * t1 + ' miles in ' + t1 + ' hours</b> at a constant speed. What is its speed? At that speed, how far does it go in <b>' + t2 + ' hours</b>?',
    fields: [F('Work: the speed', v, units, 'miles per hour'), F('Answer: distance in ' + t2 + ' hours', v * t2, units, 'miles')],
    hint: 'Speed is the distance for ONE hour: divide the miles by the hours.',
    model: [v * t1 + ' miles ÷ ' + t1 + ' hours = ' + v + ' miles per hour', v + ' × ' + t2 + ' = ' + v * t2, 'Answer: <b>' + v + ' miles per hour, ' + v * t2 + ' miles</b>'], printSpace: 3
  });
}
// "At 60 mph, how long to drive 150 miles? In minutes?"
function rTime(rng) {
  let v, t; do { v = pick(rng, [40, 50, 60, 45, 55, 65]); t = pick(rng, [2, 3, 4, 1.5, 2.5, 3.5]); } while (!Number.isInteger(v * t));
  return item('sign', 'Speed & time', 'rate', {
    prompt: 'A sign says the next campground is <b>' + v * t + ' miles</b> away. The van cruises at <b>' + v + ' miles per hour</b>. How long will the drive take?',
    fields: [F('Answer: driving time', t, unitOpts(rng, 'hours', ['miles', 'miles per hour', 'minutes']), 'hours'), F('The same time in minutes', t * 60, null, null, 1)],
    hint: 'Each hour covers ' + v + ' miles. How many ' + v + 's fit into ' + v * t + '? Divide the distance by the speed.',
    model: [v * t + ' miles ÷ ' + v + ' miles per hour = ' + t + ' hours', t + ' × 60 = ' + t * 60 + ' minutes', 'Answer: <b>' + t + ' hours</b> (' + t * 60 + ' minutes)'], printSpace: 3
  });
}
// "6 gallons for 150 miles. Miles per gallon? Gallons for 400 miles?"
function rMpg(rng) {
  const mpg = pick(rng, [20, 24, 25, 30, 32, 18]), g1 = pick(rng, [4, 5, 6, 8]); let g2; do { g2 = pick(rng, [10, 12, 15, 3, 7]); } while (g2 === g1);
  const units = unitOpts(rng, 'miles per gallon', ['gallons per mile', 'miles', 'gallons']);
  return item('gas', 'Unit rate', 'rate', {
    prompt: 'The van used <b>' + g1 + ' gallons</b> of gas to drive <b>' + mpg * g1 + ' miles</b>. How many miles does it get per gallon? At that rate, how many gallons does it need for a <b>' + mpg * g2 + '-mile</b> drive?',
    fields: [F('Work: the unit rate', mpg, units, 'miles per gallon'), F('Answer: gas for ' + mpg * g2 + ' miles', g2, units, 'gallons')],
    hint: 'Find the miles for ONE gallon first: divide the miles by the gallons.',
    model: [mpg * g1 + ' miles ÷ ' + g1 + ' gallons = ' + mpg + ' miles per gallon', mpg * g2 + ' ÷ ' + mpg + ' = ' + g2, 'Answer: <b>' + mpg + ' miles per gallon, ' + g2 + ' gallons</b>'], printSpace: 3
  });
}
// "Muffin bikes 3 miles in 24 minutes." Both unit rates.
function rTwoRates(rng) {
  const d = ri(rng, 2, 5), k = pick(rng, [4, 5, 8, 10]);
  const units = unitOpts(rng, 'minutes per mile', ['miles per minute', 'miles', 'minutes']);
  return item('bike', 'Two unit rates', 'rate', {
    prompt: 'Muffin rents a bike and rides <b>' + d + ' miles in ' + d * k + ' minutes</b> at a steady pace. Find BOTH unit rates.',
    fields: [F('How many minutes for 1 mile?', k, units, 'minutes per mile'), F('How many miles in 1 minute?', 1 / k, units, 'miles per minute', 1, 0.5, '1/' + k)],
    hint: 'For “1 mile”, divide both numbers by ' + d + '. For “1 minute”, divide both numbers by ' + d * k + ' — a fraction is a fine answer.',
    model: [d + ' miles : ' + d * k + ' minutes  → ÷ ' + d + ' →  1 mile : ' + k + ' minutes', '1 mile : ' + k + ' minutes  → ÷ ' + k + ' →  1/' + k + ' mile : 1 minute', 'Answer: <b>' + k + ' minutes per mile</b> and <b>1/' + k + ' mile per minute</b>'], printSpace: 3
  });
}
// "8 gallons for $28 or 12 gallons for $39 — which is the better deal?"
function rBetterDeal(rng, kind) {
  kind = kind || pick(rng, ['gas', 'snack']);
  const c = kind === 'gas'
    ? { place: 'gas', a: 'Sunny Gas', b: 'Pine Stop', one: 'gallon', many: 'gallons', ns: [5, 8, 10, 12, 6, 4], us: [3.25, 3.5, 3.75, 4, 4.25, 4.5, 3, 2.75], lead: 'Two stations at this exit.' }
    : { place: 'market', a: 'Camp Store', b: 'Farm Stand', one: 'granola bar', many: 'granola bars', ns: [3, 4, 5, 6, 8, 10], us: [0.75, 1.25, 1.5, 0.5, 1.75, 1.2], lead: 'Snack run.' };
  let na, nb, ua, ub;
  do { na = pick(rng, c.ns); nb = pick(rng, c.ns); ua = pick(rng, c.us); ub = pick(rng, c.us); } while (na === nb || ua === ub);
  const units = unitOpts(rng, USD, [c.many, PCT, 'cents (¢)']);
  return item(c.place, 'Better deal', 'rate', {
    prompt: c.lead + ' <b>' + c.a + '</b>: ' + na + ' ' + c.many + ' for <b>' + money(na * ua) + '</b>. <b>' + c.b + '</b>: ' + nb + ' ' + c.many + ' for <b>' + money(nb * ub) + '</b>. Which is the better deal?',
    fields: [F('Work: ' + c.a + ' — price of 1 ' + c.one, ua, units, USD), F('Work: ' + c.b + ' — price of 1 ' + c.one, ub, units, USD)],
    choice: { label: 'Answer: the better deal is', options: [c.a, c.b], correct: ua < ub ? 0 : 1, pts: 1 },
    hint: 'You can\'t compare the totals — the amounts are different. Find the price of ONE ' + c.one + ' at each place.',
    model: [c.a + ': ' + money(na * ua) + ' ÷ ' + na + ' = ' + money(ua) + ' per ' + c.one, c.b + ': ' + money(nb * ub) + ' ÷ ' + nb + ' = ' + money(ub) + ' per ' + c.one, 'Answer: <b>' + (ua < ub ? c.a : c.b) + '</b> — the lower price for 1 ' + c.one], printSpace: 4
  });
}
// "4 postcards cost $5. How much do 9 cost?"
function rScale(rng) {
  const [one, many] = pick(rng, [['postcard', 'postcards'], ['souvenir pin', 'souvenir pins'], ['trail map', 'trail maps'], ['bottle of water', 'bottles of water']]);
  const n = pick(rng, [3, 4, 5, 6]), u = pick(rng, [1.25, 1.75, 2.25, 0.75, 2.5, 3.5]), m = ri(rng, 7, 12);
  const units = unitOpts(rng, USD, [many, 'cents (¢)', PCT]);
  return item('shop', 'Unit price', 'rate', {
    prompt: '<b>' + n + ' ' + many + '</b> cost <b>' + money(n * u) + '</b>. At this rate, how much do <b>' + m + ' ' + many + '</b> cost?',
    fields: [F('Work: price of 1 ' + one, u, units, USD), F('Answer: price of ' + m + ' ' + many, m * u, units, USD)],
    hint: 'Find the price of ONE ' + one + ' first, then multiply.',
    model: [money(n * u) + ' ÷ ' + n + ' = ' + money(u) + ' for 1 ' + one, money(u) + ' × ' + m + ' = ' + money(m * u), 'Answer: <b>' + money(m * u) + '</b>'], printSpace: 3
  });
}

// ============================================================
// UNIT CONVERSIONS
// ============================================================
// "8 km ≈ 5 miles. The sign says 40 km — how many miles?"
function cKm(rng, rev) {
  const g = pick(rng, [3, 5, 7, 9, 15, 25, 4, 6]), km = 8 * g, mi = 5 * g;
  const from = rev ? [mi, 'miles', 5] : [km, 'kilometers', 8], to = rev ? [km, 'kilometers', 8] : [mi, 'miles', 5];
  return item('sign', 'Unit conversion', 'convert', {
    prompt: (rev ? 'Muffin\'s map says the border is <b>' + mi + ' miles</b> away, but the signs up ahead use kilometers. About how many kilometers is that?'
      : 'A road sign says the next town is <b>' + km + ' kilometers</b> away. The van\'s odometer counts miles. About how many miles is that?') +
      ' <span class="fact">8 kilometers ≈ 5 miles</span>',
    fields: [F('Work: how many groups of ' + from[2] + ' ' + from[1] + ' in ' + from[0] + '?', g), F('Answer', to[0], unitOpts(rng, to[1], [from[1], 'hours', 'miles per hour']), to[1])],
    hint: 'Every ' + from[2] + ' ' + from[1] + ' matches ' + to[2] + ' ' + to[1] + '. How many ' + from[2] + 's are in ' + from[0] + '?',
    model: [from[0] + ' ÷ ' + from[2] + ' = ' + g + ' groups of ' + from[2] + ' ' + from[1], g + ' × ' + to[2] + ' = ' + to[0], 'Answer: <b>about ' + to[0] + ' ' + to[1] + '</b>'], printSpace: 3
  });
}
const FACTS = [
  { fact: '1 kilogram ≈ 2.2 pounds', A: 'kilograms', B: 'pounds', f: 2.2, vals: [5, 10, 15, 20, 25, 30], place: 'airport',
    fwd: v => 'Muffin\'s suitcase weighs <b>' + v + ' kilograms</b>. About how many pounds is that?', rev: w => 'The airline allows <b>' + fmt(w) + ' pounds</b> per bag. About how many kilograms is that?' },
  { fact: '1 gallon ≈ 3.8 liters', A: 'gallons', B: 'liters', f: 3.8, vals: [5, 10, 15, 20], place: 'gas',
    fwd: v => 'Across the border, gas is sold in liters. Muffin needs <b>' + v + ' gallons</b>. About how many liters is that?', rev: w => 'The pump shows <b>' + fmt(w) + ' liters</b>. About how many gallons is that?' },
  { fact: '1 inch = 2.54 centimeters', A: 'inches', B: 'centimeters', f: 2.54, vals: [10, 20, 5, 50, 100], place: 'shop',
    fwd: v => 'A souvenir poster is <b>' + v + ' inches</b> wide. The frame shop measures in centimeters. How many centimeters wide is it?', rev: w => 'A picture frame is <b>' + fmt(w) + ' centimeters</b> wide. How many inches is that?' },
  { fact: '1 mile = 5,280 feet', A: 'miles', B: 'feet', f: 5280, vals: [2, 3, 10, 0.5], place: 'trail',
    fwd: v => 'The trail to the waterfall is <b>' + v + ' miles</b> long. How many feet is that?', rev: w => 'A sign says the summit is <b>' + fmt(w) + ' feet</b> up the trail. How many miles is that?' },
  { fact: '1 hour = 60 minutes', A: 'hours', B: 'minutes', f: 60, vals: [1.5, 2.5, 0.75, 3.5, 1.25], place: 'motel',
    fwd: v => 'The GPS says <b>' + v + ' hours</b> to the motel. How many minutes is that?', rev: w => 'The ferry ride takes <b>' + fmt(w) + ' minutes</b>. How many hours is that?' }
];
// One-fact conversion: choose multiply or divide, then the labeled answer.
function cFact(rng, rev, idx) {
  const c = idx == null ? pick(rng, FACTS) : FACTS[idx], v = pick(rng, c.vals), w = clean(v * c.f);
  const target = rev ? c.A : c.B, source = rev ? c.B : c.A, ans = rev ? v : w, f = fmt(c.f);
  return item(c.place, 'Unit conversion', 'convert', {
    prompt: (rev ? c.rev(w) : c.fwd(v)) + ' <span class="fact">' + c.fact + '</span>',
    choiceFirst: true,
    choice: { label: 'Work: to convert, I', options: ['multiply by ' + f, 'divide by ' + f], correct: rev ? 1 : 0, pts: 1 },
    fields: [F('Answer', ans, unitOpts(rng, target, [source, 'miles per hour', PCT]), target)],
    hint: 'Ask: will there be MORE ' + target + ' or FEWER? ' + c.B.charAt(0).toUpperCase() + c.B.slice(1) + ' are the smaller unit, so it takes more of them.',
    model: [c.fact, rev ? fmt(w) + ' ÷ ' + f + ' = ' + fmt(v) : fmt(v) + ' × ' + f + ' = ' + fmt(w),
      'Sense check: ' + c.B + ' are the smaller unit, so the number of ' + c.B + ' is always bigger.', 'Answer: <b>' + fmt(ans) + ' ' + target + '</b>'], printSpace: 3
  });
}
// two-step conversions
function cTwoStep(rng) {
  if (rng() < 0.5) {
    const g = pick(rng, [2, 3, 5, 4]);
    return item('camp', 'Two-step conversion', 'convert', {
      prompt: 'The camp cooler holds <b>' + g + ' gallons</b> of lemonade. How many cups is that? <span class="fact">1 gallon = 4 quarts · 1 quart = 4 cups</span>',
      fields: [F('Work: how many quarts?', 4 * g), F('Answer', 16 * g, unitOpts(rng, 'cups', ['quarts', 'gallons', 'liters']), 'cups')],
      hint: 'Go one step at a time: gallons → quarts first, then quarts → cups.',
      model: [g + ' gallons × 4 = ' + 4 * g + ' quarts', 4 * g + ' quarts × 4 = ' + 16 * g + ' cups', 'Answer: <b>' + 16 * g + ' cups</b>'], printSpace: 3
    });
  }
  const p = pick(rng, [2, 3, 5, 4]);
  return item('market', 'Two-step conversion', 'convert', {
    prompt: 'Muffin buys <b>' + p + ' pounds</b> of fudge and cuts it into <b>4-ounce</b> pieces to share. How many pieces is that? <span class="fact">1 pound = 16 ounces</span>',
    fields: [F('Work: how many ounces of fudge?', 16 * p), F('Answer', 4 * p, unitOpts(rng, 'pieces', ['ounces', 'pounds', PCT]), 'pieces')],
    hint: 'Change the pounds into ounces first. Then see how many 4-ounce pieces fit.',
    model: [p + ' pounds × 16 = ' + 16 * p + ' ounces', 16 * p + ' ounces ÷ 4 = ' + 4 * p + ' pieces', 'Answer: <b>' + 4 * p + ' pieces</b>'], printSpace: 3
  });
}
// "The van covers 15 miles in 20 minutes. Speed in miles per hour?"
function cSpeed(rng) {
  const [d, m] = pick(rng, [[3, 10], [5, 10], [10, 15], [12, 15], [15, 20], [20, 30], [11, 12], [13, 12], [9, 10]]);
  return item('road', 'Rate conversion', 'convert', {
    prompt: 'Between two mile markers, the van covers <b>' + d + ' miles in ' + m + ' minutes</b>. At that rate, what is its speed in miles per hour?',
    fields: [F('Work: how many ' + m + '-minute chunks in 1 hour?', 60 / m), F('Answer: the speed', d * 60 / m, unitOpts(rng, 'miles per hour', ['miles per minute', 'minutes per mile', 'hours']), 'miles per hour')],
    hint: 'One hour is 60 minutes. How many ' + m + '-minute chunks fit in 60 minutes? The van goes ' + d + ' miles in each chunk.',
    model: ['60 minutes ÷ ' + m + ' minutes = ' + 60 / m + ' chunks in 1 hour', 60 / m + ' × ' + d + ' miles = ' + d * 60 / m + ' miles in 1 hour', 'Answer: <b>' + d * 60 / m + ' miles per hour</b>'], printSpace: 3
  });
}

// ============================================================
// RATIO REVIEW (for the Long Haul)
// ============================================================
function qEquiv(rng) {
  const [p, w] = pick(rng, [[3, 5], [2, 3], [2, 5], [3, 4], [4, 7]]), k = ri(rng, 4, 9);
  return item('camp', 'Equivalent ratios', 'ratio', {
    prompt: 'Muffin\'s road lemonade uses <b>' + p + ' scoops of mix for every ' + w + ' cups of water</b>. The big jug gets <b>' + w * k + ' cups of water</b>. How many scoops of mix keep the taste the same?',
    fields: [F('Work: I multiply BOTH numbers by', k), F('Answer', p * k, unitOpts(rng, 'scoops', ['cups', 'gallons', PCT]), 'scoops')],
    hint: 'What times ' + w + ' makes ' + w * k + '? Do the same thing to the scoops.',
    model: [p + ' : ' + w + '  → × ' + k + ' →  ' + p * k + ' : ' + w * k, 'Answer: <b>' + p * k + ' scoops</b>'], printSpace: 3
  });
}
function qParts(rng) {
  const [a, b] = pick(rng, [[5, 3], [7, 2], [4, 3], [9, 4], [5, 2]]), g = ri(rng, 4, 9), T = (a + b) * g;
  return item('trail', 'Parts & total', 'ratio', {
    prompt: 'Trail mix: <b>' + a + ' cups of peanuts for every ' + b + ' cups of raisins</b>. Muffin makes <b>' + T + ' cups</b> of trail mix in all. How many cups of peanuts go in?',
    fields: [F('Work: cups in one batch (' + a + ' + ' + b + ')', a + b, null, null, 0.5), F('Work: number of batches', g), F('Answer', a * g, unitOpts(rng, 'cups of peanuts', ['cups of raisins', 'batches', 'cups of trail mix']), 'cups of peanuts')],
    hint: 'One batch is ' + a + ' + ' + b + ' cups. How many batches make ' + T + ' cups?',
    model: [a + ' + ' + b + ' = ' + (a + b) + ' cups in each batch', T + ' ÷ ' + (a + b) + ' = ' + g + ' batches', a + ' × ' + g + ' = ' + a * g + '   ← check this multiplication', 'Answer: <b>' + a * g + ' cups of peanuts</b>'], printSpace: 4
  });
}

// ============================================================
// ROUTES
// ============================================================
function buildLongHaul(rng) {
  const q = [qEquiv(rng), qParts(rng), rSpeed(rng), rBetterDeal(rng), rMpg(rng), cKm(rng, rng() < 0.5), cFact(rng, rng() < 0.5), cSpeed(rng),
    pPartFuel(rng, true), pFind(rng), pWhole(rng), pSale(rng)];
  q.forEach((it, i) => { it.qnum = String(i + 1); });
  return q;
}
const ROUTES = [
  { id: 'percent', name: 'Percent Pass', icon: '⛰️', end: 'Percent Pass', blurb: 'Any percent of anything: fuel gauges, tips, sales — and working backwards to the whole.',
    build(rng) { return [pPartFuel(rng), pPartTrip(rng), pTip(rng), pFind(rng, 'trip'), pSale(rng), pWhole(rng, 'trip'), pFind(rng, pick(rng, ['save', 'tank'])), pWhole(rng, pick(rng, ['coupon', 'tank']))]; } },
  { id: 'rate', name: 'Rate Road', icon: '🛣️', end: 'Rate Road', blurb: 'Miles per hour, miles per gallon, price for one — and which deal is better.',
    build(rng) { return [rSpeed(rng), rMpg(rng), rScale(rng), rBetterDeal(rng, 'gas'), rTime(rng), rTwoRates(rng), rBetterDeal(rng, 'snack'), cSpeed(rng)]; } },
  { id: 'convert', name: 'Conversion Canyon', icon: '🏜️', end: 'Conversion Canyon', blurb: 'Kilometers, kilograms, liters and cups. Multiply or divide? Label everything.',
    build(rng) { const ix = shuffled(rng, [0, 1, 2, 3, 4]); return [cKm(rng, false), cFact(rng, false, ix[0]), cTwoStep(rng), cFact(rng, true, ix[1]), cKm(rng, true), cFact(rng, rng() < 0.5, ix[2]), cSpeed(rng)]; } },
  { id: 'longhaul', name: 'The Long Haul', icon: '🏁', end: 'the Coast', big: true, blurb: 'The whole unit in one trip — ratios, rates, conversions and percents. Twelve stops.',
    build(rng) { return buildLongHaul(rng); } }
];

if (typeof module !== 'undefined') {
  module.exports = { makeRng, ri, pick, shuffled, approxEq, clean, parseNum, fmt, money, itemPoints, ROUTES, buildLongHaul, FACTS, USD, PCT, pctSteps,
    pPartFuel, pPartTrip, pTip, pSale, pFind, pWhole, rSpeed, rTime, rMpg, rTwoRates, rBetterDeal, rScale, cKm, cFact, cTwoStep, cSpeed, qEquiv, qParts };
}
