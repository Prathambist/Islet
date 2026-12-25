(() => { const { C, clamp, smooth, mix, mul, mod, rand, noise, ramp } = PX;
const W = 232, H = 42, G = 28; // G: first road row; feet stand on row G-1
const sin = Math.sin, TAU = Math.PI * 2;
// eased keyframes [[time, value], ...]
const key = (p, k) => { if (p <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (p < k[i][0]) return k[i - 1][1] + (k[i][1] - k[i - 1][1]) * smooth(k[i - 1][0], k[i][0], p); return k[k.length - 1][1]; };
// light that falls on the street: x, y, radius, r, g, b
const BACK = 1;
const LIGHTS = [[134, 15, 62, 1.5, .82, .36], [164, 15, 20, .9, .4, .16], [180, 8, 30, 1.1, .26, .66], [207, 7, 30, .16, .85, 1.05], [221, 21, 26, .45, .85, 1.0], [51, 8, 30, .75, .42, 1.25]];
const LM = new Float32Array(W * H * 3);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const l = [.3, .3, .46]; for (const q of LIGHTS) { const d = Math.hypot(x - q[0], (y - q[1]) * 1.3) / q[2]; if (d < 1) { const k = (1 - d) * (1 - d); for (let i = 0; i < 3; i++) l[i] += q[3 + i] * k; } } for (let i = 0; i < 3; i++) LM[(y * W + x) * 3 + i] = l[i]; }
const lit = (x, y, c) => { const i = (clamp(Math.floor(y), 0, H - 1) * W + clamp(Math.floor(x), 0, W - 1)) * 3; c = C(c); return [c[0] * LM[i], c[1] * LM[i + 1], c[2] * LM[i + 2]]; };

// x, half width, colour, strength
const STREAKS = [[50, 2, '#a26bff', .34], [116, 2, '#ff7a30', .36], [134, 7, '#ffb050', .2], [163, 2, '#ff6a30', .4], [181, 6, '#ff3f8e', .36], [208, 6, '#2fd8ff', .34], [221, 3, '#a8ecff', .24]];
const BOWL = ['....s...s...s....', '...s...s...s.....', '....s...s...s..cc', '...s...s...s.cc..', '...........cc....', 'ppppppppppppppppp', 'p...............p', '.p.............p.', '..p...........p..', '...pp.......pp...', '.....ppppppp.....'];
const FISH = ['.......cccc........', '.....cc....cc....c.', '...cc...f....c..cc.', '..c......f....cc.c.', '.c..w....f.......c.', '..c......f....cc.c.', '...cc...f....c..cc.', '.....cc....cc....c.', '.......cccc........'];
const MOON = ['...vvv...', '.vvv.....', '.vv...y..', 'vvv......', 'vvv.....y', 'vvv......', '.vv......', '.vvvv..vv', '...vvvv..'];
const COOK = ['...hhhhh...', '..wwwwwww..', '..wrwwwrw..', '..sssssss..', '..sssssss..', '..bsssssb..', '..mmmsmmm..', '..ummmmmu..', '.uuuwwwuuu.', '.uuuwwwuuu.', '.uuuaaauuu.'];
const GIRL = ['..k......', '.kkkkkk..', 'kkkkkkkk.', 'kkkkkksss', 'kkkkkssss', 'kkkkssbss', '.kkkssss.', '..rrrrr..', '.rrrrrr..', '.cccccc..', '.cccccc..', '.cccccc..', '.ccccccc.'];
const CAT = ['.o...o....', '.oo.oo....', '.odood....', 'ooooooo...', 'ooooooo...', 'owwwwoo...', '.wwwoo....', '.owwoooo..', '.owwoodoo.', '.owwoodoo.', '.ww.wwooo.'];

function neon(g, x, y, rows, key, amt) {
  rows.forEach((r, j) => [...r].forEach((ch, i) => { const c = key[ch]; if (!c) return; const a = amt(ch, i, j); if (a <= 0) return;
    for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) if (u || v) g.add(x + i + u, y + j + v, c, .1 * a / Math.hypot(u, v));
    g.px(x + i, y + j, mix(c, '#ffffff', .38), .25 + .75 * a); }));
}
function lamp(g, x, y, t, s) { // paper lamp, swinging a touch
  const o = Math.round(sin(t * 1.1 + s) * .6); g.px(x, y - 1, '#2a1420');
  g.glow(x + o + .5, y + 3, 11, '#ff7a30', .5);
  ['.aaa.', 'abcba', 'bcdcb', 'bcdcb', 'abcba', '.aaa.'].forEach((r, j) => [...r].forEach((c, i) => { if (c !== '.') g.px(x - 2 + i + (j > 1 ? o : 0), y + j, { a: '#c22c22', b: '#f2542c', c: '#ff9a48', d: '#ffe2a0' }[c]); }));
  g.px(x + o, y + 6, '#ffb050');
}
function person(g, x, step, c) { // walker on the far side of the pavement; x is the body's centre
  const s = sin(step), up = Math.abs(s) > .7 ? 0 : -1, y = G - BACK + up;
  g.glow(x + 2, y - 15, 15, c, .34);
  for (let k = 0; k < 5; k++) { g.px(x + s * k * .55, G - BACK - 5 + k, lit(x, 24, '#6a5a90')); g.px(x - 1 - s * k * .55, G - BACK - 5 + k, lit(x, 24, '#8a78b0')); }
  g.px(x + s * 2.4 + 1, G - BACK - 1, '#ff9ac0'); g.px(x - 1 - s * 2.4 + 1, G - BACK - 1, '#ff9ac0');
  for (let j = 0; j < 7; j++) for (let i = 0; i < (j < 2 ? 4 : 5); i++) g.px(x - 2 + i, y - 11 + j, mix(i > 2 ? '#ffd8e0' : '#e08ab0', '#8a4a90', j * .09));
  g.rect(x - 2, y - 15, 4, 2, '#3a2348'); g.rect(x - 2, y - 14, 2, 3, '#3a2348'); g.rect(x, y - 14, 3, 3, '#f2b9a0'); g.px(x + 1, y - 13, '#2a1830'); g.px(x - 2, y - 11, '#ff9ac0'); g.rect(x - 1, y - 11, 3, 1, '#ff9ac0');
  g.line(x + 3, y - 18, x + 3, y - 8, '#e8d8ff', .8); g.px(x + 2, y - 8, '#f2b9a0');
  for (let i = -8; i <= 8; i++) { const h = Math.round(5 * Math.sqrt(1 - (i / 8.6) ** 2)); for (let j = 0; j < h; j++) { const rib = i === -4 || i === 4 || i === 0; g.px(x + 3 + i, y - 16 - j, mix(mul(c, rib ? .72 : 1), '#fff6ff', clamp(.55 - Math.abs(i - 1) * .06 + (j === h - 1 ? .15 : 0)))); } if (mod(i, 4) !== 0) g.px(x + 3 + i, y - 16, mul(c, .8)); }
  g.px(x + 3, y - 21, '#ffffff');
}

// everything that never moves, painted once
const TOWERS = [[42, 9, 5, 0], [52, 7, 2, 1], [60, 11, 6, 2], [72, 8, 1, 3], [81, 10, 5, 0], [92, 8, 3, 1], [101, 12, 0, 0], [150, 12, 0, 0], [162, 8, 2, 0], [47, 8, 11, 4], [57, 7, 9, 2], [67, 6, 12, 4], [76, 8, 10, 4], [88, 7, 8, 2]]; // x, width, top, kind of roof
function backdrop(g) {
  g.each((x, y) => ramp(['#141544', '#3a2a7c', '#7a3f98', '#c85f94', '#f08c8c'], y / 25));
  TOWERS.forEach(([x, w, top, kind], n) => { const near = n > 8, a = near ? '#231a54' : '#3a2c7e', b = near ? '#5a3078' : '#a05290';
    for (let y = top; y < G; y++) for (let k = 0; k < w; k++) g.px(x + k, y, mix(mix(a, b, clamp((y - top) / 18)), '#ff9ab0', k === w - 1 ? .16 : 0));
    if (kind === 1) { g.rect(x + 3, top - 4, 1, 4, a); g.rect(x + 2, top - 1, 3, 1, a); }
    if (kind === 2) g.rect(x + 2, top - 1, w - 4, 1, a);
    if (kind === 3) { g.rect(x + 1, top - 1, w - 2, 1, a); }
    if (kind === 4) { g.rect(x + 2, top - 3, 3, 2, a); g.px(x + 2, top - 1, a); g.px(x + 4, top - 1, a); }
    for (let y = top + 2; y < 19; y += 2) for (let k = 1; k < w - 1; k += 2) if (rand(n * 40 + k, y) > (near ? .72 : .8)) g.px(x + k, y, rand(k, y + n) > .4 ? '#ffc890' : '#9ad0ff', near ? .7 : .4); });
  for (const x of [66, 94]) { g.rect(x, 17, 3, G - 17, '#20173f'); g.rect(x - 1, 17, 5, 1, '#20173f'); g.rect(x, 17, 1, G - 17, '#4a3570'); }
  // --- low shops across the street
  for (let x = 43; x < 100; x++) { const s = x < 63 ? 0 : x < 84 ? 1 : 2, top = [20, 18, 21][s]; for (let y = top; y < G; y++) g.px(x, y, mix(['#1e1440', '#181444', '#20133c'][s], '#38205a', (y - top) / 12)); g.px(x, top, '#6a4c98'); }
  for (let x = 65; x < 82; x++) for (let y = 20; y < 22; y++) g.px(x, y, (x >> 1) % 2 ? '#3a78b0' : '#a8c8e8', .8);
  for (const x of [47, 61, 87, 91, 95]) { g.px(x, 23, '#ff6a40'); g.px(x, 24, '#ffb060'); g.glow(x, 23.5, 4, '#ff6a30', .4); }
  g.rect(86, 26, 11, 2, '#140e2c');
  for (const [x, w, c, d] of [[49, 10, '#ff8fb0', '#8a3a78'], [71, 9, '#7fd8ff', '#2f5a9c']]) { for (let j = 0; j < 4; j++) for (let i = 0; i < w; i++) g.px(x + i, 22 + j, mix(d, c, i % 5 === 4 ? 0 : .55 - j * .1)); g.glow(x + w / 2, 24, 12, c, .16); }
  // --- near buildings
  for (let x = 0; x < W; x++) if (x < 42 || x > 169) for (let y = 0; y < G; y++) { const br = y % 3 === 2 || (x + (y % 6 > 2 ? 3 : 0)) % 6 === 0; g.px(x, y, lit(x, y, br ? '#241a3a' : '#33264c')); }
  g.rect(41, 0, 1, G, '#5a4690'); for (let y = 0; y < G; y++) g.px(170, y, lit(170, y, '#4a3458'));
  for (let y = 15; y < G; y++) for (let x = 8; x < 34; x++) g.px(x, y, lit(x, y, x === 8 || x === 33 || y === 15 ? '#4a3a66' : y % 2 ? '#2e2648' : '#221b3a'));
  for (const x of [6, 24]) { g.rect(x, 4, 9, 6, '#120f28'); g.rect(x + 1, 5, 7, 4, '#1c1a40'); g.px(x + 4, 5, '#120f28'); g.rect(x + 4, 5, 1, 4, '#120f28'); }
  // violet shop window with bottles, below the signs
  for (let y = 17; y < 26; y++) for (let x = 176; x < 203; x++) { const f = x === 176 || x === 202 || y === 17 || y === 25 || x === 189; g.px(x, y, f ? '#2a1838' : mix('#c24aa8', '#4a2288', (y - 17) / 8 + .12 * sin(x * .5))); }
  for (let i = 0; i < 6; i++) { const x = 178 + i * 4 + (i > 2 ? 1 : 0), h = 2 + (i * 7 % 3); g.rect(x, 25 - h, 2, h, ['#3a1660', '#2a4a9a', '#5a1a5a'][i % 3]); g.px(x, 24 - h, '#ffb0e0'); }
  g.rect(174, 15, 31, 2, lit(188, 15, '#5a3a68'));
  for (let y = 9; y < G; y++) for (let x = 92; x < 170; x++) g.px(x, y, '#1c1036', .72 * smooth(92, 102, x)); // shade beside the stall, so the customer and cat stand out
}
let plate; // cache only: same pixels every time

PX.scenes.neon_b = { title: 'Noodle bar in the rain', note: 'A cook, a customer, a hopeful cat', levels: 40, draw(g, t) {
  const p = mod(t, 24); // the stall's little story
  if (!plate) { backdrop(g); plate = g.buf.slice(); } else g.buf.set(plate);
  // --- elevated track and train
  const tr = mod(t + 34, 40) * 42 - 110;
  for (let c = 0; c < 4; c++) { const x0 = Math.floor(tr) + c * 25; if (x0 > W || x0 < -26) continue;
    for (let i = 0; i < 24; i++) for (let j = 0; j < 6; j++) { if (x0 + i < 42 || x0 + i > 169) continue; if (c === 3 && i > 21 && j < i - 21) continue; const win = j > 0 && j < 4 && i % 4 !== 0; g.px(x0 + i, 9 + j, win ? mix('#ffe9b0', '#ffc070', j / 3) : j === 0 ? '#8a7ab8' : j === 4 ? '#ff5d9a' : '#4a3f7c'); if (win && j > 1 && rand(c * 9 + (i >> 2)) > .45 && i % 4 === 2) g.px(x0 + i, 9 + j, '#7a3a58'); }
    if (c === 3) for (let i = 0; i < 14; i++) for (let j = -1; j < 2; j++) if (x0 + 24 + i > 41 && x0 + 24 + i < 170) g.add(x0 + 24 + i, 13 + j, '#ffe0a0', (1 - i / 14) * (j ? .2 : .5)); }
  for (let x = 42; x < 170; x++) { const k = clamp(1 - Math.abs(x - tr - 50) / 60); g.px(x, 15, mix('#4b3a78', '#ffc890', k * .7)); g.px(x, 16, '#1d1540'); if (x % 5 === 0) g.px(x, 17, '#1d1540'); }
  // far rain
  for (let i = 0; i < 40; i++) { const y = mod(rand(i, 5) * 40 + t * (30 + 8 * rand(i, 6)), 40) - 6, x = 48 + rand(i, 7) * 120 - y * .15; for (let k = 0; k < 3; k++) if (y + k < 19) g.add(x - k * .15, y + k, '#a8b0ff', .2); }
  // fine rain, the whole street deep
  for (let i = 0; i < 90; i++) { const y = mod(rand(i, 25) * 40 + t * (42 + 8 * rand(i, 26)), 40) - 4, x = rand(i, 27) * 240 - y * .18, a = x < 45 ? .14 : .24; for (let k = 0; k < 3; k++) if (y + k < G) g.add(x - k * .18, y + k, '#b4bcff', a * (.5 + k * .3)); }
  // vending machine
  g.rect(214, 13, 14, 15, '#1c4a78'); g.rect(214, 13, 1, 15, '#4aa0d0'); g.rect(214, 13, 14, 1, '#6ac8f0');
  for (let j = 0; j < 8; j++) for (let i = 0; i < 10; i++) g.px(216 + i, 15 + j, j === 3 || j === 7 ? '#3f8fc0' : i % 2 ? '#d8f8ff' : ['#ff6a7a', '#ffc24a', '#58d890', '#5a80ff', '#ff8ad0'][(i / 2 + (j > 3 ? 2 : 0)) % 5]);
  g.rect(217, 25, 8, 2, '#0c2038'); g.glow(221, 19, 15, '#7fe0ff', .32);
  // cables
  for (let x = 41; x <= 106; x++) { const u = (x - 41) / 65, y = 1 + u + 18 * u * (1 - u); g.px(x, y, '#0d0a26'); if (x > 58 && x % 7 === 2) { const a = .75 + .25 * sin(t * .8 + x); g.px(x, y + 1, '#ffd890', a); g.glow(x, y + 1, 4, '#ff9a50', .4 * a); } } // string of bulbs
  // --- neon signs
  g.rect(42, 7, 5, 1, '#0b0820');
  neon(g, 46, 3, MOON, { v: '#a26bff', y: '#ffd76a' }, (c, i, j) => c === 'y' ? .65 + .35 * sin(t * .9 + j) : .95);
  neon(g, 173, 2, BOWL, { p: '#ff3f8e', c: '#5ae0ff', s: '#ffb46a' }, (c, i, j) => c === 's' ? .6 + .4 * sin(t * 1.6 + j * 1.3 + i * .25) : .95);
  neon(g, 199, 2, FISH, { c: '#2fd8ff', w: '#ffffff', f: '#ff6fb8' }, (c, i, j) => c === 'f' ? .6 + .3 * sin(t * 1.4 + j) : .95);
  for (let i = 0; i < 3; i++) neon(g, 195 - (i % 2), 7 - i * 3, ['b'], { b: '#8ff0ff' }, () => .5 + .5 * sin(t * 1.2 - i * 1.4));
  // --- walkers, on the pavement behind the stall
  const wx = mod(t + 6, 60) * 6 - 30;
  const under = g.buf.slice();
  if (wx < W + 40) { person(g, wx, wx * .42, '#4af0c0');
    const kx = wx - 15, hop = Math.abs(sin(kx * .3)), ky = G - BACK - Math.round(hop * 3); // child in a raincoat, hopping
    ['..yyyy..', '.yyyyyy.', 'yyyhhhy.', 'yyssess.', 'yysssbs.', '.yyyyy..', '.yyoyys.', 'yyyoyyy.', '.g..g...', '.gg.gg..'].forEach((r, j) => [...r].forEach((c, i) => { if (c !== '.') g.px(kx - 3 + i, ky - 10 + j, { y: j === 5 ? '#c07a1c' : i < 2 ? '#e0a02c' : '#ffd24a', s: '#ffd0b0', h: '#5a2f40', e: '#2a1830', b: '#ff8a80', o: '#c07a1c', g: '#ff5a6a' }[c]); }));
    if (hop < .45) for (const s of [-1, 1]) g.add(kx + s * (3 + hop * 6), G - BACK - 1 - hop * 4, '#a8c8ff', .8 - hop * 1.6); }
  // thin dark rim so their shapes hold against the lit shops and the train
  const solid = (x, y) => { const i = (y * W + x) * 3; return x >= 0 && x < W && y >= 0 && y < G && Math.abs(g.buf[i] - under[i]) + Math.abs(g.buf[i + 1] - under[i + 1]) + Math.abs(g.buf[i + 2] - under[i + 2]) > 90; };
  const rim = [];
  if (wx < W + 40) for (let y = 0; y < G; y++) for (let x = Math.max(0, Math.floor(wx) - 24); x < Math.min(W, wx + 16); x++) if (!solid(x, y) && (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1))) rim.push(x, y);
  for (let i = 0; i < rim.length; i += 2) g.px(rim[i], rim[i + 1], '#0e0824', .5);
  // fade them into the night air, more so beside the customer so she stays in front
  for (let y = 0; y < G; y++) for (let x = 0; x < W; x++) { const a = .95 - .55 * clamp(1.5 - Math.abs(x - 103) / 16); for (let i = (y * W + x) * 3, e = i + 3; i < e; i++) g.buf[i] = under[i] + (g.buf[i] - under[i]) * a; }
  // ==================== THE STALL
  g.glow(134, 15, 52, '#ff8a3a', .3);
  // back wall, shelf, bottles
  for (let y = 9; y < 20; y++) for (let x = 109; x < 157; x++) { const d = Math.min(Math.hypot(x - 122, (y - 9) * 1.6), Math.hypot(x - 146, (y - 9) * 1.6)); g.px(x, y, ramp(['#ffd27a', '#f29a44', '#c4622c', '#8a3c26'], d / 19)); }
  g.rect(111, 14, 17, 1, '#7a3420');
  for (let i = 0; i < 6; i++) { const h = [3, 2, 3, 2, 2, 3][i], x = 113 + i * 3 - (i > 2 ? 1 : 0); g.rect(x, 14 - h, 2, h, ['#3f8a6a', '#f4e6c8', '#b83a34', '#f4e6c8', '#3a6a9a', '#a8502c'][i]); g.px(x, 14 - h, '#fff0c0', .7); }
  // cook
  const throwing = p > 15 && p < 21, cat = key(p, [[14.6, 0], [15.2, 1], [21, 1], [21.8, 0]]), happy = p > 18.5 && p < 21;
  const cb = Math.round(.5 + .5 * sin(t * 1.25)) * (throwing ? 0 : 1), cx = 130, cy = 9 + cb;
  g.sprite(cx, cy, COOK, { h: '#5a3a48', w: '#fff8ea', r: '#e8402c', s: '#f8bd8c', b: '#f28a6c', m: '#fffaf0', u: '#2c4a8c', a: '#f0e4d0' });
  const look = cat > .5 ? 1 : mod(p, 10) > 7 ? -1 : 0, blink = mod(t, 4.7) < .16;
  for (const e of [3, 7]) { const ex = cx + e + (look > 0 ? (e === 7 ? 0 : 1) : look < 0 ? (e === 3 ? 0 : -1) : 0); if (happy) { g.px(ex, cy + 3, '#3a1c20'); g.px(ex - 1, cy + 4, '#3a1c20'); g.px(ex + 1, cy + 4, '#3a1c20'); } else { g.px(ex, cy + 4, '#3a1c20'); if (!blink) g.px(ex, cy + 3, '#3a1c20'); } }
  // pot, on the counter at the right
  const lift = key(mod(p, 5), [[.6, 0], [2, 1], [3, 1], [4.2, 0]]) * (p < 15 ? 1 : 0);
  const hx = key(p, [[15, 147], [15.6, 142], [17.3, 142], [17.7, 147], [18.6, 146], [19.4, 142], [20.6, 142], [21.4, 147]]);
  const hy = key(p, [[15, 15], [15.6, 22], [16, 22], [16.7, 11], [17.3, 13], [17.6, 10], [18.6, 12], [19.8, 22], [20.4, 22], [21.4, 15]]) - lift * 4;
  if (lift > .05) for (let s = 0; s < 4; s++) for (let y = hy + 1; y < 16; y++) g.px(148 + s + .5 * sin(t * 3 + s + y * .7) * (1 - lift * .5), y, s % 2 ? '#fff0b8' : '#f0c060');
  if (p < 15.7 || p > 20.2) g.line(hx - 1, hy - 1, hx + 5, hy + 1, '#7a2c20');
  g.line(cx + 9, cy + 9, hx - 1, hy + 1, '#24407c'); g.line(cx + 9, cy + 10, hx - 2, hy + 2, '#36589c'); g.rect(hx - 1, hy, 2, 2, '#f8bd8c');
  const fishAt = (x, y, f) => { g.px(x, y, '#e8fbff'); g.px(x + 1, y, '#a8dcf0'); g.px(x + 2, y, '#a8dcf0'); g.px(x + 1, y + 1, '#d8f4ff'); g.px(x + 3, y - 1, '#7ac0e0'); g.px(x + 3, y + 1, '#7ac0e0'); g.px(x, y + 1, '#a8dcf0'); };
  if (p > 15.7 && p < 17.7) fishAt(hx - 1, hy - 2);
  // pot body
  g.rect(145, 15, 10, 5, '#5a5f78'); g.rect(145, 15, 10, 1, '#c8c4cc'); g.rect(146, 16, 2, 4, '#9a9cb0'); g.rect(153, 16, 2, 4, '#3a3c54'); g.px(144, 16, '#8a8ca0'); g.px(155, 16, '#8a8ca0');
  // counter
  for (let x = 107; x < 158; x++) { g.px(x, 20, '#ffcf86'); g.px(x, 21, '#a85a30'); for (let y = 22; y < G; y++) g.px(x, y, mix(x % 6 === 0 ? '#4a2024' : '#82402c', '#2e1626', (y - 22) / 8)); }
  g.rect(107, 27, 51, 1, '#24121f');
  // short noren-like cloth on the counter front, with a wave crest pattern
  for (let k = 0; k < 4; k++) for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) g.px(112 + k * 11 + i, 22 + j, (i - 4) ** 2 + (j - 2.2) ** 2 * 1.6 < 5 ? '#ffe8c8' : mul('#d8403a', 1 - j * .1));
  // bowls waiting on the counter
  for (const x of [122]) for (let k = 0; k < 2; k++) { g.rect(x, 18 - k * 2, 6, 1, '#fff4e0'); g.rect(x + 1, 19 - k * 2, 4, 1, '#4a78b8'); }
  // posts, roof, awning
  for (const x of [108, 157]) for (let y = 9; y < G; y++) { g.px(x, y, '#5a2a24'); g.px(x + (x < 120 ? 1 : -1), y, '#a8562e', y < 20 ? 1 : 0); }
  g.rect(106, 2, 56, 2, '#1a1030'); g.rect(106, 2, 56, 1, '#4a3a78'); g.rect(150, 0, 3, 2, '#2a2044');
  for (let x = 99; x < 170; x++) { const s = Math.floor((x - 99) / 5.92), e = mod(x - 99, 5.92);
    for (let y = 4; y < 10; y++) { if (x < 104 - (y - 3) || x > 164 + (y - 3)) continue; if (y === 9 && (e < 1 || e >= 5)) continue; g.px(x, y, mul(s % 2 ? '#fff0d8' : '#e23a3a', .62 + (y - 4) * .075)); }
    g.px(x, 8, '#ffb060', .22); }
  // --- customer
  const q = mod(t + 2, 9); // dip, lift, slurp, sigh
  const up = key(q, [[1, 0], [2, 1], [2.8, 1], [4.6, 1], [5.4, 0]]), suck = smooth(2.8, 4.5, q), sigh = q > 5.6 && q < 8.2, gy = 10 + (up > .5 ? 1 : 0), gx = 97;
  g.rect(99, 23, 7, 1, '#f0604a'); g.rect(102, 24, 1, 4, '#b08098'); g.rect(100, 27, 5, 1, '#b08098');
  g.rect(100, 22, 8, 1, '#6a78c0'); g.rect(106, 23, 2, 4, '#5560a8'); g.rect(106, 27, 3, 1, '#e8e0f0');
  const GK = { k: '#4a2438', s: '#ffc79a', b: '#ff8f7a', r: '#ff5a4a', c: '#2a9a94' };
  GIRL.forEach((r, j) => [...r].forEach((ch, i) => { const yy = (j < 9 ? gy : 10) + j; if (ch !== '.' && yy < 23) for (const [u, v] of [[-1, 0], [1, 0], [0, -1]]) if ((r[i + u] || '.') === '.' || v) g.px(gx + i + u, yy + v, '#140a28', .55); }));
  GIRL.forEach((r, j) => [...r].forEach((ch, i) => { if (ch === '.') return; const yy = (j < 9 ? gy : 10) + j; let c = GK[ch]; if (ch === 'k' && (j === 1 || i > 5)) c = '#a85a48'; if (ch === 'c' || ch === 'r') c = mix(mul(c, .5), c, i / 7); if (ch === 'c' && i > 5) c = '#7ad8b0'; if (yy < 23) g.px(gx + i, yy, c); }));
  if (sigh || mod(t, 3.9) < .15) { g.px(gx + 6, gy + 4, '#5a2430'); g.px(gx + 7, gy + 4, '#5a2430'); } else { g.px(gx + 7, gy + 4, '#3a1828'); g.px(gx + 7, gy + 3, '#3a1828'); }
  // her bowl, chopsticks and noodles
  const ny = 17 - up * 1.4, bend = Math.round(ny);
  if (up > .1) for (let s = 0; s < 2; s++) for (let y = gy + 6; y < 18; y++) if (y < 18 - suck * (18 - gy - 6)) g.px(107 + s * 2 - (y < gy + 7 ? 1 : 0), y, '#fff0b0');
  g.line(gx + 6, 20, 105, bend + 1, '#48b8a4'); g.px(105, bend, '#ffc79a'); g.line(106, bend, 111, bend + 1, '#8a2c24');
  g.rect(107, 18, 7, 1, '#fff6e4'); g.rect(108, 19, 5, 1, '#5a90d0');
  if (sigh) { const s = (q - 5.6) / 2.6; for (let i = 0; i < 3; i++) g.glow(gx + 10 + s * 5 + i * 1.5, gy + 5 - s * 3 - i % 2, 2.4, '#fff0e0', .5 * sin(s * Math.PI)); }
  // --- lamps
  lamp(g, 116, 10, t, 0); lamp(g, 163, 10, t, 2);
  // --- cat
  const kx = 159, crouch = p > 16.6 && p < 17.7, catchy = key(p, [[17.7, 0], [18.25, 1], [18.6, 1], [19, 0]]), ky = 17 - Math.round(catchy * 3) ;
  const CK = { o: '#f59a3c', d: '#b8582a', w: '#fff0dc' }, wig = crouch ? Math.round(sin(t * 9) * .6) : 0;
  for (let k = 0; k < 9; k++) { const a = sin(t * (1.3) - k * .35) * k * .32; g.px(167 + Math.min(k, 3) + (k > 3 ? a : 0), 27 - Math.max(0, k - 2) - Math.round(catchy * 3), k > 6 ? '#fff0dc' : '#f59a3c'); }
  const tilt = cat < .5 && mod(p, 12) > 8 ? 1 : 0; // glances back at the street
  CAT.forEach((r, j) => [...r].forEach((ch, i) => { if (ch === '.') return; let c = CK[ch]; if (i > 5 && j > 5) c = mul(c, .8); g.px(kx + i + (j < 7 ? tilt : wig), ky + j, c); }));
  const eat = p > 18.3 && p < 21, ey = ky + 4, ax = kx + tilt;
  if (eat || mod(t + 1, 5.3) < .16) { g.px(ax + 1, ey, '#5a2418'); g.px(ax + 2, ey, '#5a2418', eat ? 1 : 0); g.px(ax + 4, ey, '#5a2418'); g.px(ax + 5, ey, '#5a2418', eat ? 1 : 0); }
  else for (const e of [1, 5]) { g.px(ax + e, ey - 1, '#1a3a30'); g.px(ax + e, ey, cat > .5 ? '#1a3a30' : '#7ae0a0'); }
  g.px(ax + 3, ey + 1, '#e86a6a');
  if (p > 17.9 && p < 18.3) g.rect(ax + 2, ey + 2, 2, 1, '#8a2430');
  // fish in the air, then its tail going down
  if (p >= 17.7 && p < 18.3) { const u = (p - 17.7) / .6; fishAt(146 + 14 * u, 8 + 10 * u * u - 5 * u + 4 * u, 0); }
  if (p >= 18.3 && p < 20.4) { const n = Math.round(3 * (1 - smooth(18.9, 20.4, p))), m = Math.round(.5 + .5 * sin(t * 10)); for (let i = 0; i < n; i++) g.px(ax - i, ey + 2 + (p > 19 ? m : 0), i === 2 ? '#7ac0e0' : '#d8f4ff'); }
  // happy heart
  if (p > 19.4 && p < 22.4) { const s = (p - 19.4) / 3, a = sin(s * Math.PI), x = kx + 9 + sin(s * 5), y = 17 - s * 6; ['r.r', 'rrr', '.r.'].forEach((r, j) => [...r].forEach((c, i) => { if (c === 'r') g.px(x + i, y + j, '#ff6a9a', Math.min(1, a * 1.6)); })); }
  // --- steam from pot and bowl
  for (const [sx, sy, n, hgt, k] of [[149, 14, 7, 5, .42], [110, 17, 5, 6, .32]]) for (let i = 0; i < n; i++) { const u = mod(t * .22 + i / n, 1); if (sy - u * hgt > 11) g.glow(sx + sin(u * 5 + i * 2 + t * .4) * (1 + 2.5 * u) + u * 3, sy - u * hgt, 2 + 3 * u, '#ffe6cc', k * sin(u * Math.PI) * .8); }
  for (let i = 0; i < 7; i++) { const u = mod(t * .13 + i / 7, 1), x = 151 + u * 14 + sin(u * 6 + i), y = -u * 3, q = 2 + 3 * u; for (let v = 0; v < 4; v++) for (let k = -5; k <= 5; k++) { const d = Math.hypot(k, v - y) / q; if (d < 1) g.add(x + k, v, '#c89ab8', (1 - d) * .5 * sin(u * Math.PI)); } } // chimney
  // --- pavement edge
  for (let x = 0; x < W; x++) g.px(x, G, lit(x, G, x % 11 === 0 ? '#5a4a70' : '#a08cb4'));
  // awning drips
  for (let i = 0; i < 12; i++) { const u = mod(t * .55 + rand(i, 60), 1), x = 101 + i * 5.92, y = 10 + (u - .35) / .65 * (u - .35) / .65 * 18; if (u < .35) g.px(x, 10, '#ffe0b0', u * 2); else if (y < G) g.px(x, y, '#cfe0ff', .55); }
  // ==================== wet road: a tall, soft, saturated mirror of everything above
  for (let y = G + 1; y < H; y++) { const d = y - G, sy = G - 1 - d * (1 + d * .03);
    for (let x = 0; x < W; x++) { const o = sin(y * .95 - t * 1.5 + sin(x * .09 + t * .4) * 1.5) * (.15 + d * .08), xf = clamp(x + o, 0, W - 1.001), x0 = Math.floor(xf), f = xf - x0, pud = smooth(.25, .75, noise(x / 21 + 3, y / 5)), k = (.6 + .22 * pud) * (1 - d * .022); let r = 0, gg = 0, b = 0;
      for (let v = -3; v <= 3; v++) { const c = (clamp(Math.floor(sy + v * (.7 + d * .16)), 0, G - 1) * W + x0) * 3, w = (4 - Math.abs(v)) / 16; r += (g.buf[c] * (1 - f) + g.buf[c + 3] * f) * w; gg += (g.buf[c + 1] * (1 - f) + g.buf[c + 4] * f) * w; b += (g.buf[c + 2] * (1 - f) + g.buf[c + 5] * f) * w; }
      const l = (r + gg + b) / 3;
      r = Math.max(0, l + (r - l) * 1.3); gg = Math.max(0, l + (gg - l) * 1.3); b = Math.max(0, l + (b - l) * 1.3);
      const i = (y * W + x) * 3; g.buf[i] = r * k + 4; g.buf[i + 1] = gg * k * .93 + 5; g.buf[i + 2] = b * k * 1.05 + 15; } }
  // long streaks of neon and lamplight smeared down the road
  for (const [sx, w, c, a] of STREAKS) for (let y = G + 1; y < H; y++) { const d = y - G, o = sin(y * .95 - t * 1.5 + sx) * (.2 + d * .12), swell = .7 + .3 * sin(y * 1.7 - t * 2.1 + sx * .7), k = a * swell * (1 - d / 18);
    for (let x = Math.floor(sx - w - 3); x <= sx + w + 3; x++) { const q = 1 - Math.abs(x - sx - o) / (w + 1); if (q > 0) g.add(x, y, c, k * q); } }
  // ripples and splashes where drops land
  for (let i = 0; i < 26; i++) { const T = 1.1 + rand(i, 40) * .8, n = Math.floor(t / T + rand(i, 41)), u = mod(t / T + rand(i, 41), 1), x = rand(i, n + 50) * W, y = G + 2 + Math.floor(rand(i, n + 90) * 12), w = 1 + u * 4, a = (1 - u) * .34, c = lit(x, 24, '#a8b4e8');
    g.add(x - w, y, c, a); g.add(x + w, y, c, a); if (u > .3) { g.add(x - w + 1, y, c, a * .7); g.add(x + w - 1, y, c, a * .7); }
    if (u < .3) { const s = u / .3; g.add(x - 1 - s, y - 2 * sin(s * Math.PI), c, .8 * (1 - s)); g.add(x + 1 + s, y - 2 * sin(s * Math.PI), c, .8 * (1 - s)); } }
  // near rain, coloured by the light it falls through
  for (let i = 0; i < 34; i++) { const y = mod(rand(i, 15) * 54 + t * (58 + 14 * rand(i, 16)), 54) - 8, x = rand(i, 17) * 246 - y * .2, end = 30 + rand(i, 18) * 12; for (let k = 0; k < 5; k++) if (y + k < end) { const c = lit(x, y + k, '#b8c0ff'); g.add(x - k * .2, y + k, c, .14 + k * .075); } }
} }; })();
