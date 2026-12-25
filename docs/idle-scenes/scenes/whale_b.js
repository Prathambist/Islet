(() => { const { C, mix, mul, mod, rand, clamp, smooth, ramp, noise } = PX, sin = Math.sin, cos = Math.cos, TAU = Math.PI * 2;
// ---- whale outline: [share of length from the nose, back, belly], pixels from the body axis
const L = 120, NOSE = 209, AXIS = 24.5;
const P = [[0, .6, 1.4], [.012, -2.2, 3.4], [.035, -4.2, 5.2], [.08, -6, 7], [.15, -7.6, 8.6], [.24, -9, 9.6], [.34, -9.6, 9.7], [.46, -9.3, 8.5], [.58, -8, 6.2], [.7, -6, 3.6], [.82, -3.9, 1.6], [.92, -2.4, .7], [1, -1.7, .6]];
const outline = (s, k) => { let i = 0; while (i < P.length - 2 && s > P[i + 1][0]) i++; const tan = j => j <= 0 || j >= P.length - 1 ? 0 : (P[j + 1][k] - P[j - 1][k]) / (P[j + 1][0] - P[j - 1][0]);
  const a = P[i], b = P[i + 1], h = b[0] - a[0], u = (s - a[0]) / h, u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * a[k] + (u3 - 2 * u2 + u) * h * tan(i) + (3 * u2 - 2 * u3) * b[k] + (u3 - u2) * h * tan(i + 1); };
const BACK = [], BELLY = []; for (let d = 0; d <= L; d++) { BACK.push(outline(d / L, 1)); BELLY.push(outline(d / L, 2)); }
const swim = (s, t) => sin(t * .5) * .7 + (.35 + 3.6 * s * s * s) * sin(t * 1.05 - s * 3.4) - 8.5 * Math.pow(s, 5);
// filled shape with soft edges, 3x3 samples a pixel
function poly(g, p, c, a = 1) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const q of p) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }
  for (let y = Math.floor(y0); y <= y1; y++) for (let x = Math.floor(x0); x <= x1; x++) { let n = 0; for (let k = 0; k < 9; k++) { const X = x + (k % 3 + .5) / 3, Y = y + (Math.floor(k / 3) + .5) / 3; let inside = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > Y) !== (p[j][1] > Y) && X < (p[j][0] - p[i][0]) * (Y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) inside = !inside; if (inside) n++; } if (n) g.px(x, y, typeof c === 'function' ? c(x, y) : c, a * n / 9); } }
// one round billow lit from the low sun on the right
function puff(g, cx, cy, r, pal, a) { for (let y = Math.max(0, Math.floor(cy - r - 1)); y <= Math.min(41, cy + r); y++) for (let x = Math.max(0, Math.floor(cx - r - 1)); x <= Math.min(231, cx + r + 1); x++) { const u = (x + .5 - cx) / r, v = (y + .5 - cy) / r, e = clamp((1 - Math.sqrt(u * u + v * v)) * r + .5); if (e <= 0) continue; const l = u * .45 - v * .85; g.px(x, y, l > .72 ? mix(pal[1], pal[0], smooth(.72, .84, l)) : l > .2 ? mix(pal[2], pal[1], smooth(.2, .42, l)) : mix(pal[3], pal[2], smooth(-.5, -.1, l)), e * a); } }
// cloud bank: varied billows, each a big dome with three lobes, lit along its top and sinking into a shaded base
// palettes are [rim, mid, body, shadow]; rose-violet away from the sun (left), peach towards it
const shades = (away, sunny) => Array.from({ length: 232 }, (_, x) => away.map((c, k) => mix(c, sunny[k], smooth(0, 220, x))));
const FAR = shades(['#d596bc', '#b277ac', '#9a649f', '#7e5391'], ['#ffdcb0', '#f6a794', '#de8896', '#bf6e92']);
const MID = shades(['#cc88b2', '#98629e', '#764a8c', '#573874'], ['#ffc6a4', '#d97c90', '#a65a8c', '#74437f']);
const NEAR = shades(['#c87ca8', '#805292', '#5c3c7a', '#3c2a62'], ['#ffd0aa', '#c97a92', '#7e4c86', '#4a316c']);
function bank(g, t, speed, step, base, size, seed, col) { const off = t * speed, i0 = Math.floor((off - 40) / step), i1 = Math.ceil((off + 272) / step);
  for (let y = base; y < 42; y++) for (let x = 0; x < 232; x++) g.px(x, y, mix(col[x][2], col[x][3], clamp((y - base + 1) / 3)));
  for (let i = i0; i <= i1; i++) { const k = rand(i, seed), r = size * (.82 + .85 * k * k + .25 * noise(i * .5, seed)), cx = i * step - off + (rand(i, seed + 1) - .5) * step * .5, cy = base + r * .12 + rand(i, seed + 2) * 2, lobes = [[cx, cy, r]];
    for (let n = 0; n < 3; n++) { const a = -2.25 + n * .68 + (rand(i, seed + 3 + n) - .5) * .5; lobes.push([cx + cos(a) * r * .72, cy + sin(a) * r * .72, r * (.3 + .2 * rand(i, seed + 6 + n))]); }
    for (let x = Math.max(0, Math.floor(cx - r)); x <= Math.min(231, cx + r); x++) { let top = 1e9; for (const [lx, ly, lr] of lobes) { const dx = x + .5 - lx; if (dx > -lr && dx < lr) top = Math.min(top, ly - Math.sqrt(lr * lr - dx * dx)); }
      if (top > 42) continue; const p = col[x], side = (x + .5 - cx) / r, rim = mix(p[1], p[0], clamp(.65 + .6 * side)), stops = [rim, p[1], p[2], p[3]];
      for (let y = Math.max(0, Math.floor(top)); y < 42; y++) { const d = Math.max(0, y + .5 - top), c = ramp(stops, d / (Math.min(r, 10) * (1.05 + .35 * side))); g.px(x, y, mix(c, p[3], .8 * smooth(base - 2, base + 5, y)), clamp(y + 1 - top) * smooth(1, .75, Math.abs(side))); } } } }
// ---- village. Right-hand faces catch the sun.
const KEY = { r: '#7a2f4e', R: '#c9524f', q: '#ff9a6a', t: '#28506a', T: '#3f8390', s: '#8fd0b8', o: '#7d4a2c', O: '#d08a3e', d: '#4b355c', w: '#74506f', l: '#e0a184', b: '#3a2440', c: '#5b3f63', g: '#1f4a4c', G: '#3a7a5a', h: '#9cc070', k: '#2a1c38', m: '#8d7790', M: '#cbb0b0' };
const RED = ['....R...', '...rRq..', '..rrRRq.', '.rrrRRRq', '..dwwwl.', '..dwwwl.', '..dwwwl.', '..dwbwl.'];
const TALL = ['.c..t...', '.c.tTs..', '.cttTT..', '.ttTTTs.', 'tttTTTTs', '.dwwwl..', '.dwwwl..', '.dwwwl..', '..dwwwl.', '..dwwwl.', '..dwbwl.'];
const COT = ['..oOOO.c.', '.ooOOOOq.', 'oooOOOOOq', '.dwwwwwl.', '.dwwwwwl.', '.dwbwwwl.'];
const TREE = ['..Gh..', '.gGGh.', 'ggGGGh', 'ggGGGh', '.ggGG.', '..kk..', '..kk..'];
const PINE = ['..h..', '..G..', '.gGh.', '.gGh.', 'ggGGh', 'ggGGh', '..k..'];
const MILL = ['..mMM..', '.mmmMM.', '..dwl..', '..dwl..', '..dwl..', '.ddwwl.', '.ddwwl.', '.ddwwl.', '.ddbwl.'];
let SKY = null; // never changes, so painted once
const paintSky = g => {
  g.each((x, y) => mix(ramp(['#232a5e', '#4a3b7a', '#8b4f8c', '#d4728a', '#f7a583', '#ffcf94'], y / 33), '#ff9f78', .3 * smooth(60, 232, x) * smooth(4, 26, y)));
  g.glow(61, 9, 13, '#9fa4e0', .3); g.disc(61.5, 9.5, 4.6, (u, v) => u * .7 + v * .5 > .55 ? '#c3a9c8' : (u + .35) ** 2 + (v - .1) ** 2 < .07 || (u - .25) ** 2 + (v + .4) ** 2 < .04 ? '#dcc6d2' : '#fbeadb');
  g.glow(221, 26, 58, '#ff9a50', .5); g.glow(221, 26, 20, '#ffdf90', .55); g.disc(221.5, 26.5, 6.6, (u, v) => mix('#fffbe0', '#ffd27a', v * .5 + .5));
};
const WARM = '#fff09a';
PX.scenes.whale_b = { title: 'Village on a sky whale', note: 'She carries them home at dusk', levels: 30, draw(g, t) {
  // sky
  if (!SKY) { const p = PX.Canvas(g.w, g.h); paintSky(p); SKY = p.buf; } g.buf.set(SKY);
  for (let i = 0; i < 26; i++) g.add(rand(i, 3) * 232, rand(i, 4) * 13, '#cfd4ff', (.16 + .3 * rand(i, 5)) * (.7 + .3 * sin(t * (.5 + rand(i, 6)) + i)));
  bank(g, t, 1.1, 15, 34, 7.5, 11, FAR);
  bank(g, t, 2.6, 21, 40, 7.5, 23, MID);
  // the mother
  const at = d => AXIS + swim(d / L, t), top = d => at(d) + BACK[Math.round(d)], bot = d => at(d) + BELLY[Math.round(d)], X = d => NOSE - d;
  const spout = mod(t + 4, 34), happy = smooth(1, 1.6, spout) * (1 - smooth(6.2, 6.8, spout));
  // flukes: lie flat like a real whale's, so the beat tips them towards and away from us
  { const x = X(L), y = at(L) - .6, tip = sin(t * 1.05 - 4.6), f = 6 + 2.4 * tip, w = 1 + .06 * tip;
    const near = [[x + 5, y + 1.3], [x + 1, y - 1.5], [x - 4, y - f * .55 - 1], [x - 13 * w, y - f - .5], [x - 11 * w, y - f * .4 + .8], [x - 7, y + .9], [x - 1, y + 1.4]], far = [[x - 2, y + .5], [x + 1, y - f * .7], [x + 4, y - f - 1.5], [x + 10 * w, y - f * 1.25 - 2], [x + 8 * w, y - f * .6 - 1.4], [x + 4, y - 1.3]];
    poly(g, far, '#4a5f94'); poly(g, near, (a, b) => mix('#5f7db0', '#27406f', smooth(-1, 1.4, (b - y + f * .55 - (a - x) * .1) / 4))); }
  for (let d = 0; d <= L; d++) { const a = top(d), b = bot(d), x = X(d), s = d / L;
    const edge = d < 27 ? at(d) + 1.2 + 1.8 * sin(Math.min(1, d / 24) * Math.PI) - (d > 18 ? (d - 18) * .1 : 0) : at(d) + .3 + (d - 27) * .07, sun = smooth(46, 0, d);
    for (let y = Math.floor(a); y <= b; y++) { const cov = clamp(y + 1 - a) * clamp(b - y), v = (y + .5 - a) / (b - a); if (cov <= 0) continue; let c;
      if (y + .5 < edge || s > .8) { c = ramp(['#5f7db0', '#38578c', '#29457a', '#21376a'], (y + .5 - a) / 11); c = mix(c, '#e08a86', .42 * sun * (1 - v)); }
      else { const q = (y + .5 - edge) / Math.max(1, b - edge); c = ramp(['#ffe9cc', '#fbc7a8', '#e09c9c', '#b87896'], q * .9 + s * .3); if (d > 5 && s < .56 && mod(q * 4.2, 1) < .3 && q > .12) c = mix(c, '#a5607f', .5 * smooth(.56, .4, s)); }
      g.px(x, y, c, cov); } }
  for (let i = 0; i < 46; i++) { const d = Math.floor(8 + rand(i, 41) * 102), k = 2 + rand(i, 42) * 6; if (k < (BELLY[d] - BACK[d]) * .5) g.px(X(d), top(d) + k, '#9fc0e4', .22 + .3 * rand(i, 43)); }
  // mouth and eye
  for (let d = 1; d < 27; d++) g.px(X(d), at(d) + 1.2 + 1.8 * sin(Math.min(1, d / 24) * Math.PI) - (d > 18 ? (d - 18) * .1 : 0), '#1a2850', .85);
  { const x = X(26), y = Math.floor(at(26) - 3), bl = Math.max(happy, mod(t, 6.7) < .24 || mod(t, 20.1) > 19.6 ? 1 : 0);
    if (bl > .5) { g.rect(x - 1, y, 4, 1, '#7f9ccb', .55); g.rect(x - 1, y + 1, 4, 1, '#0c1430'); }
    else { g.rect(x - 1, y - 1, 4, 1, '#7f9ccb', .7); g.rect(x, y, 2, 2, '#0c1430'); g.px(x + 1, y, '#ffffff'); g.px(x - 1, y + 1, '#7f9ccb', .6); g.px(x + 2, y + 1, '#7f9ccb', .6); }
    g.px(x + 1, y + 4, '#ff9d92', .4); g.px(x + 2, y + 4, '#ff9d92', .4); }
  // flipper
  { const sw = sin(t * .8), ang = 2.66 + sw * .17, x = X(38), y = at(38) + 4, up = [], lo = []; for (let i = 0; i <= 8; i++) { const u = i / 8, r = 24 * u, a = ang - u * (.1 + .22 * sw), w = 3.6 * Math.pow(1 - u * u * .98, .6) * (.7 + 1.4 * u * (1 - u)); up.push([x + cos(a) * r - sin(a) * -w * .8, y + sin(a) * r + cos(a) * w * .8]); lo.unshift([x + cos(a) * r + sin(a) * -w * .8, y + sin(a) * r - cos(a) * w * .8]); }
    poly(g, up.concat(lo).map(p => [p[0], p[1] + 1]), '#8a4f7c', .55); poly(g, up.concat(lo), (a, b) => mix('#5f7db0', '#20356a', clamp((b - y + (a - x) * .5) / 5 + .5)));
    for (let i = 0; i < 4; i++) { const p = up[i], q = up[i + 1]; g.line(p[0], p[1], q[0], q[1], '#8fabd6', .5 - i * .08); } }
  // dorsal fin
  { const d = 87, x = X(d), y = top(d) + 1; poly(g, [[x + 4, y + .3], [x + 1, y - 2.4], [x - 4, y - 4], [x - 2.6, y - 1.6], [x - 3.4, y + 1]], '#38578c'); }
  // turf saddle
  for (let d = 28; d < 80; d++) { const y = Math.floor(top(d)), n = Math.min(d - 27, 80 - d) < 3 ? 1 : 2 + (rand(d >> 1, 51) > .55 ? 1 : 0); g.px(X(d), y, d % 5 ? '#8fb866' : '#c4d07a'); for (let k = 1; k < n; k++) g.px(X(d), y + k, k > 1 ? '#22504e' : '#3a7a5a'); }
  const put = (d, rows) => { const y = Math.floor(top(d)) + 1 - rows.length, x = X(d) - Math.floor(rows[0].length / 2); g.sprite(x, y, rows, KEY); return [x, y]; };
  const win = (x, y, n, w = 1) => { const on = .55 + .45 * smooth(-.75, -.5, sin(t * .045 + n * 1.9)), f = on * (.93 + .07 * sin(t * 1.7 + n)); g.rect(x, y, w, 1, mix('#4a3560', WARM, f)); g.glow(x + w / 2, y + .5, 3.6, '#ff8a2c', .2 * f); };
  const smoke = (x, y, n) => { for (let i = 0; i < 9; i++) { const p = mod(t * .11 + i / 9 + n, 1), r = .8 + p * 2.1; puff(g, x - p * 17 - p * p * 6, y - 4.5 * Math.sqrt(p) + sin(t * .7 + p * 7 + n) * p, r, ['#ffe0cc', '#e9b3b4', '#b98aa8', '#9a76a0'], .85 * smooth(0, .08, p) * (1 - p) ** 1.2); } };
  put(47, TREE); put(77, PINE); put(58, PINE);
  let q = put(68, COT); smoke(q[0] + 7, q[1], .3); win(q[0] + 5, q[1] + 4, 1, 2);
  // windmill
  { const m = put(61, MILL), x = m[0] + 4.2, y = m[1] + 1.5, a0 = t * .55; for (let i = 0; i < 4; i++) { const a = a0 + i * TAU / 4, c = cos(a), s = sin(a), f = (r, w) => [x + c * r - s * w, y + s * r + c * w]; poly(g, [f(1.4, -.2), f(5.6, -.2), f(5.6, 1.6), f(1.8, 1.3)], i & 1 ? '#ffe6c4' : '#ffd0a4', .95); poly(g, [f(0, -.4), f(5.6, -.4), f(5.6, .2), f(0, .3)], '#5b3f63'); } g.px(x, y, '#3a2440'); win(m[0] + 3, m[1] + 5, 2); }
  q = put(52, TALL); smoke(q[0] + 1, q[1], 0); win(q[0] + 2, q[1] + 6, 3); win(q[0] + 4, q[1] + 6, 4); win(q[0] + 3, q[1] + 9, 5, 2);
  q = put(40, RED); win(q[0] + 3, q[1] + 5, 6); win(q[0] + 5, q[1] + 5, 7);
  // lantern line from the red house to a pole by the bow
  { const x0 = X(37), y0 = top(37) - 5, x1 = X(30), y1 = top(30) - 6; g.line(x1, y1, x1, top(30), '#3a2440'); for (let i = 0; i <= 10; i++) { const u = i / 10, x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * u + 5 * u * (1 - u); g.px(x, y, '#3a2440', .8); if (i % 3 === 2) { g.px(x, y + 1, ['#ffd36a', '#ff8f7a', '#a8f0d0'][(i - 2) / 3]); g.glow(x + .5, y + 1.5, 3, '#ff9030', .16); } } }
  // lamp let down the flank on a rope
  { const d = 73, x = X(d), y = top(d) + 1, sw = sin(t * 1.3) * 1.3; for (let i = 0; i < 8; i++) g.px(x + sw * (i / 8) ** 2, y + i, '#1a2850', .8); const lx = x + sw, ly = y + 8; g.glow(lx + .5, ly + .8, 8, '#ff9a3c', .5); g.px(lx, ly, '#ffb84a'); g.px(lx, ly + 1, '#fff0b0'); }
  // villager by the blowhole puts up an umbrella when she spouts
  { const d = 23, open = smooth(1.2, 2, spout) * (1 - smooth(8, 9, spout)), hop = Math.abs(sin(spout * 5)) * (spout > 1.9 && spout < 3.16 ? 1.4 : 0), x = X(d), y = Math.floor(top(d) - hop); g.px(x, y - 1, '#2a3a78'); g.px(x, y - 2, '#f0c850'); g.px(x, y - 3, '#ffd9b8'); if (open > .02) { const w = 1 + 2.6 * open; g.px(x, y - 4, '#3a2440', open); poly(g, [[x + .5 - w, y - 4], [x + .5 - w * .6, y - 5.6 - open * .4], [x + .5, y - 6 - open], [x + .5 + w * .6, y - 5.6 - open * .4], [x + .5 + w, y - 4]], a => a >= x + 1 ? '#ff8a6a' : '#d8405a', open); } }
  // child with a kite
  { const d = 82, x = X(d), y = Math.floor(top(d)), kx = x - 19 + 3 * sin(t * .43), ky = 7.5 + 2 * sin(t * .61 + 1) + sin(t * 1.1) * .5; g.px(x, y - 1, '#e8584f'); g.px(x, y - 2, '#ffd9b8'); g.px(x - 1, y - 2, '#ffd9b8', .5); for (let i = 0; i <= 40; i++) { const u = i / 40; g.px(x - 1 + (kx - x + 1) * u, y - 2 + (ky - y + 2) * u + 3 * u * (1 - u), '#ffe9d0', .28); }
    for (let i = 1; i < 9; i++) g.px(kx - 1 - i * .9, ky + 2 + i * .55 + sin(t * 3 - i * .8) * .16 * i, i % 3 ? '#ffd0a0' : '#ff6f6a', .9 - i * .06); const r = sin(t * .9) * .15; poly(g, [[kx + 2.6, ky - 3], [kx + 2.4 + r, ky + 1.6], [kx - 2, ky + 3], [kx - 2.4 - r, ky - 1.6]], a => a > kx ? '#ffb05a' : '#f0504f'); }
  // spout
  if (spout > 1.5 && spout < 13) for (let i = 0; i < 46; i++) { const born = 1.6 + i * .085, p = (spout - born) / (2.6 + 2.4 * rand(i, 71)); if (p <= 0 || p >= 1) continue; const side = rand(i, 72) - .5, x = X(16) + side * 11 * Math.sqrt(p) - p * p * 15, y = top(16) - 15 * (1 - (1 - Math.min(1, p * 1.7)) ** 2) * (.6 + .4 * rand(i, 73)) + 13 * p * p; puff(g, x, y, .8 + 1.5 * p, ['#ffffff', '#ffe9dc', '#e6cfe4', '#c9b4dc'], .75 * smooth(0, .06, p) * (1 - p)); }
  // the calf keeps up behind, half in the clouds, with one small house of its own
  { const p = mod(t, 17) / 17, hop = p < .3 ? sin(p / .3 * Math.PI) : 0, slope = p < .3 ? cos(p / .3 * Math.PI) * .32 * smooth(0, .05, p) * smooth(.3, .25, p) : 0, n = 23, nx = 79 + sin(t * .31) * 2 + hop * 2, cy = 32.5 + sin(t * .9) * .8 - hop * 9;
    const y0 = d => cy + (d - 9) * slope + (d / n) ** 2 * 1.4 * sin(t * 2.3 - 2) - 3 * (d / n) ** 4; const tx = nx - n, ty = y0(n); poly(g, [[tx + 2, ty + 1], [tx, ty - 1.6], [tx - 5, ty - 4], [tx - 4, ty - .8], [tx - 1, ty + 1]], '#38578c'); poly(g, [[tx, ty], [tx + 1, ty - 3], [tx + 4, ty - 4.6], [tx + 2.6, ty - 1]], '#4a6a9c');
    for (let d = 0; d <= n; d++) { const k = Math.round(d / n * L), a = y0(d) + BACK[k] * .5, b = y0(d) + BELLY[k] * .5 + .3; for (let y = Math.floor(a); y <= b; y++) g.px(nx - d, y, y + .5 > y0(d) + .8 && d < 16 ? mix('#ffe0c0', '#d98f98', (y - y0(d)) / 5) : mix('#6f90c4', '#33528a', (y - a) / 4), clamp(y + 1 - a) * clamp(b - y)); }
    const ex = nx - 5, ey = y0(5) - .6; g.px(ex, ey, '#0c1430'); poly(g, [[nx - 8, y0(8) + 2], [nx - 10, y0(10) + 2], [nx - 14, y0(12) + 6]], '#33528a'); const hx = Math.floor(nx - 11), hy = Math.floor(y0(10) - 4.6); g.sprite(hx - 1, hy - 3, ['..R..', '.rRq.', 'rrRRq', '.dwl.', '.dwl.'], KEY); win(hx + 1, hy + 1, 8.2); }
  // near clouds she swims through
  bank(g, t, 6.5, 18, 43.5, 6.5, 37, NEAR);
} }; })();
