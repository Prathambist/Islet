(() => { const { clamp, smooth, mix, mul, mod, rand, noise, fbm, ramp } = PX, W = 232, H = 42, sin = Math.sin, TAU = Math.PI * 2;
// ---- static set, built once: tone (0 = empty, else 0..1 of front-lit shade) per pixel for the ruins, plus ground heights
const tone = new Float32Array(W * H), solid = new Uint8Array(W * H);
const ground = x => 35.5 - 3 * fbm(x / 26, 3, 3) + 2.2 * smooth(70, 40, x) * noise(x / 9, 5) + 1.6 * smooth(140, 156, x) * smooth(190, 176, x) + 1.5 * smooth(100, 78, x) * smooth(55, 78, x);
const far = x => 30 - 8 * fbm(x / 34, 11, 3) + 2;
const G = Array.from({ length: W }, (_, x) => ground(x)), F = Array.from({ length: W }, (_, x) => far(x));
const WATER = Array.from({ length: W * H }, (_, i) => ramp(['#0d3553', '#092642', '#061930', '#041022', '#030a18'], Math.floor(i / W) / 36 + .1 * sin(i % W / 40 + 1)));
const set = (x, y, v, s = 0) => { if (x >= 0 && y >= 0 && x < W && y < H) { tone[y * W + x] = v; solid[y * W + x] = s; } };
// fluted column: x = left edge, w wide, from y0 down; broken = ragged top without a capital
const column = (x, w, y0, broken) => { for (let i = 0; i < w; i++) { const u = (i + .5) / w, sh = clamp(1.05 - u * .95) * (i % 2 ? .72 : 1), top = y0 + (broken ? Math.floor(3.2 * noise(i * .8, x)) : 0);
  for (let y = top; y < H; y++) set(x + i, y, Math.max(.1, sh * (y === top ? 1.15 : 1) * ((y - y0) % 8 === 7 ? .55 : 1))); }
  if (!broken) for (let j = 0; j < 3; j++) for (let i = -2 + j; i < w + 2 - j; i++) set(x + i, y0 - 3 + j, [1, .8, .45][j] * (1 - .55 * (i + 2) / (w + 4))); };
column(119, 6, 24, true); column(131, 6, 12, false);
// arch: two piers, a ring of wedge stones, right side fallen away
{ const cx = 203, cy = 19, r0 = 9.5, r1 = 14.5; for (let y = 0; y < H; y++) for (let x = 180; x < 226; x++) { const dx = x + .5 - cx, dy = y + .5 - cy, d = Math.hypot(dx, dy), a = Math.atan2(-dy, dx); let v = 0;
  if (dy < 0 && d > r0 && d < r1 && a > .62 + .12 * sin(d * 2)) { v = .72 - dx / 42 + (d > r1 - 1.2 ? .22 : 0) - (d < r0 + 1.2 ? .3 : 0); if (mod(a * 13 / Math.PI, 1) < .16) v *= .5; }
  if (dy >= 0 && Math.abs(dx) > r0 && Math.abs(dx) < r1 && (dx < 0 || dy > 3 + 2 * noise(x * .9, 3))) { const u = (Math.abs(dx) - r0) / 5; v = dx < 0 ? .45 + .5 * u : .75 - .45 * u; if ((y - 19) % 5 === 4) v *= .55; else if (((x + (Math.floor((y - 19) / 5) & 1) * 2) % 4) === 0) v *= .8; }
  if (v) set(x, y, Math.max(.1, v)); }
  for (let i = -16; i < -7; i++) { set(cx + i, 18, .95); set(cx + i, 19, .4); } }
// great stone head in profile, gazing back at the light
const head = [
'...........7777766.........',
'........88877777666655.....',
'......888333377733366554...',
'.....8833888833377663355...',
'....833888773388773366433..',
'....8388773387733776643443.',
'...99977737777377664433443.',
'...55555544444444333333332.',
'...99888888777777666555443.',
'...44444333333333332222222.',
'...9988888777773766433543..',
'...9998888877773376643354..',
'...9999888877777337664433..',
'...9998888777777733766433..',
'...9999988777777755366543..',
'..99999888887777653336443..',
'....8999999887776563553443.',
'....866555678877653663543..',
'....989999886877656533443..',
'....999999998777665533543..',
'....939888837777666533433..',
'....993333388777666554333..',
'...9999898887777666554332..',
'...9999998887777666544322..',
'..999999988877766665443322.',
'.99999988888777666554433222',
'.7999998888877766655443322.',
'...65599888877666554433222.',
'...999998888776655544332...',
'...888883888776655443322...',
'...553338888776554433222...',
'...99998888877554433222....',
'....899988877755443322.....',
'....566688877754433222.....',
'...9999888776644332221.....',
'...8877665544332211111.....',
'.......554433221111111.....'];
head.forEach((r, j) => { const sh = Math.round((18 - j) * .12); [...r].forEach((c, i) => { if (c !== '.') set(150 + i + sh, 3 + j, .04 + (c / 9) ** 1.7, 1); }); });
[[165, 3], [166, 4], [166, 5], [167, 6], [168, 7], [167, 8], [167, 9], [168, 10]].forEach(([x, y]) => { tone[y * W + x] *= .35; }); // crack

const CORAL = [[8, 0, '#2fd6c4', 7], [27, 0, '#8f6bff', 7], [52, 2, '#7d7bff', 7], [108, 1, '#ff6f8f', 9], [186, 2, '#38d8c8', 6], [224, 1, '#ff5f9e', 11]];
const glowC = (i, t) => .72 + .28 * sin(t * (.5 + .07 * i) + i * 2);

function jelly(g, x, y, r, c, hot, t, ph, a) {
  const p = sin(t * 1.5 + ph), w = r * (1 - .13 * p), h = r * (.95 + .13 * p), L = r * 3; g.glow(x, y, r * 3.2, c, .3 * a);
  for (let k = 0; k < Math.max(3, r); k++) { const n = Math.max(3, r), u = (k + .5) / n * 2 - 1, len = L * (.7 + .3 * sin(k * 2.4)); for (let j = 0; j < len; j++) { const q = j / len; g.add(x + u * w * (.85 - .3 * q) + sin(j * .32 - t * 1.5 + k * .7 + ph) * 2.2 * q, y + 1 + j, c, a * .5 * (1 - q)); } }
  for (let k = -1; k <= 1; k++) for (let j = 0; j < r * 1.5; j++) { const q = j / (r * 1.5); g.add(x + k * r * .28 + sin(j * .7 - t * 1.5 + k * 2 + ph) * (.4 + q), y + 1 + j, hot, a * .5 * (1 - q)); }
  for (let j = -Math.ceil(h); j <= 0; j++) { const hw = w * Math.sqrt(Math.max(0, 1 - (j / h) * (j / h))); for (let i = -Math.ceil(w); i <= w; i++) { const e = Math.abs(i) / Math.max(hw, .5); if (e > 1) continue; const d = Math.hypot(i / w, j / h);
    g.px(x + i, y + j, mix(mul(c, .35), c, d * d), a * .55); g.add(x + i, y + j, mix(c, hot, .5), a * (.16 + .7 * smooth(.74, 1, d) + (j > -1 ? .35 : 0))); } }
  g.glow(x, y - h * .35, r * .62, hot, a * .9); g.add(x - w * .4, y - h * .62, '#ffffff', a * .5);
}
const BR = ['#2a1420', '#6b3425', '#b8682c', '#eaa445', '#ffe39a'];
function sub(g, x, y, t) { // x,y = whole pixels, centre of the hull
  const pr = Math.cos(t * 2.6); // propeller: blade height swings as it turns
  for (let j = -4; j <= 4; j++) if (Math.abs(j) <= .6 + 3.6 * Math.abs(pr)) g.px(x - 16, y + 1 + j, j * pr < 0 ? '#ffcf7a' : '#8a4c2a'); g.px(x - 15, y + 1, '#c98a45');
  for (let i = 0; i < 8; i++) { const h = 1.2 + i * .52; for (let j = -Math.floor(h); j <= h; j++) g.px(x - 14 + i, y + 1 + j, ramp(BR, .62 - j / h * .38 - (i % 3 === 2 ? .15 : 0))); }
  for (let i = 0; i < 4; i++) { g.rect(x - 13 + i, y - 4 + (3 - i > 1 ? -1 : 0), 1, 3, '#9a3f3a'); g.px(x - 13 + i, y - 5, '#e0705a'); }
  g.rect(x - 3, y - 10, 6, 4, '#8a4a28'); g.rect(x - 3, y - 10, 6, 1, '#ffd98a'); g.rect(x - 2, y - 9, 2, 3, '#d28a3a'); g.px(x + 2, y - 9, '#ffe9a8'); g.rect(x - 1, y - 13, 1, 3, '#a8703c'); g.rect(x - 1, y - 13, 3, 1, '#d9a050');
  for (let j = -7; j <= 7; j++) for (let i = -8; i <= 8; i++) { const u = i / 8.4, v = j / 7.3, d = u * u + v * v; if (d > 1) continue; const z = Math.sqrt(1 - d); let k = clamp(.12 + .5 * z - .5 * v + .1 * u); if (d > .78 && v > .1) k += .1; if (i === -5) k -= .18; g.px(x + i, y + j, ramp(BR, k)); }
  g.disc(x + 1, y, 5.4, '#8a5030'); g.disc(x + 1, y, 5, (u, v) => ramp(BR, .8 - v * .3)); g.disc(x + 1, y, 3.9, (u, v) => mix('#d8fbf0', '#5fb8c0', clamp(.45 + v * .55))); // cool cabin glass, so the face stands out
  const look = sin(t * .31) > .2 ? 1 : 0; // pilot in profile: captain's cap, one eye, navy shoulders
  g.sprite(x - 2 + look, y - 3, ['..ccc..', '.ccgcc.', '.hsssbb', '.hssks.', '..sss..'], { c: '#24305c', g: '#ffd24a', b: '#141a34', h: '#5a2a1c', s: '#e8906a', k: '#1a0f1c' });
  g.sprite(x - 2, y + 2, ['.nnwnn.', 'nnnwnnn'], { n: '#2b4a8c', w: '#f4f1e6' });
  g.rect(x - 5, y + 8, 11, 1, '#7a4428'); g.px(x - 4, y + 7, '#5b2c22'); g.px(x + 4, y + 7, '#5b2c22');
  g.rect(x + 8, y + 1, 2, 4, '#7a4428'); g.rect(x + 10, y, 1, 6, '#ffd27a'); g.rect(x + 11, y + 1, 1, 4, '#fffbe0');
}
PX.scenes.deepsea_a = { title: 'Lights of the deep', note: 'A little submarine finds a sunken face', levels: 44, draw(g, t) {
  const sx = 80 + 7 * sin(t * .09), sy = 17.5 + 2.6 * sin(t * .23) + .7 * sin(t * .61), ix = Math.round(sx), iy = Math.round(sy), ox = sx + 11, oy = sy + 3;
  const aim = .02 + .2 * sin(t * .19 + .4) + .05 * sin(t * .43), HALF = .235, N = 72;
  // how far each slice of the beam gets before the great head stops it
  const stop = []; for (let k = 0; k < N; k++) { const a = aim + (k / (N - 1) * 2 - 1) * HALF * 1.3, ca = Math.cos(a), sa = sin(a); let d = 0; for (; d < 160; d++) { const x = Math.floor(ox + ca * d), y = Math.floor(oy + sa * d); if (x >= W || y < 0 || y >= H || y > G[x] + 1 || solid[y * W + x]) break; } stop.push(d); }
  let open = 0; const beam = (x, y) => { open = 0; const dx = x - ox, dy = y - oy; if (dx < 0) return 0; const q = Math.abs(dy - dx * aim); if (q > dx * .46 + 1) return 0; const d = Math.hypot(dx, dy), a = (Math.atan2(dy, dx) - aim) / HALF, e = Math.abs(a), far = clamp(d / 110); if (e > 1.15 + .4 * far) return 0;
    const k = clamp((a / 1.3 + 1) / 2) * (N - 1), i = Math.min(N - 2, Math.floor(k)), s = stop[i] + (stop[i + 1] - stop[i]) * (k - i); open = smooth(1.15 + .4 * far, .65 - .65 * far, e) * smooth(0, 5, d) / (1 + (d / 78) * (d / 78)); return open * (1 - .93 * smooth(s + 3, s + 9, d)); };
  const B = new Float32Array(W * H), S = new Float32Array(W * H); for (let y = 0; y < H; y++) for (let x = Math.floor(ox); x < W; x++) { B[y * W + x] = beam(x + .5, y + .5); S[y * W + x] = solid[y * W + x] && y < Math.floor(G[x]) ? open * .8 : B[y * W + x] * .78; }
  // water, far ridge with drowned towers
  g.each((x, y) => { const c = WATER[y * W + x], s = y < 26 ? noise(x / 13 + y * .12 + t * .05, 40 + t * .04) * smooth(26, 0, y) : 0; return mul(c, .75 + .6 * s); });
  { const u = mod(t + 32, 150), hx = 250 - u * 3.6, LEN = 128; // the enormous thing
    if (hx < 250 && hx + LEN > 0) { const cy = q => 14 + 1.8 * sin(q * 4 - t * .35) - 2 * q;
      for (let x = Math.max(0, Math.floor(hx)); x < Math.min(W, hx + LEN); x++) { const q = (x - hx) / LEN, body = 9.5 * Math.pow(smooth(0, .17, q), .6) * (1 - .93 * smooth(.25, .88, q)), fl = 7 * smooth(.88, .99, q) * smooth(1.001, .985, q), h = body + fl, c = cy(q); for (let y = Math.max(0, Math.floor(c - h)); y <= c + h * .85; y++) g.px(x, y, y < c - h + 1.5 ? '#123b57' : '#04101f', y < c - h + 1.5 ? .5 : .62); }
      for (let k = 0; k < 14; k++) { const q = .2 + k * .048; g.add(hx + q * LEN, cy(q) + 1.5, '#3fc7d8', .22 + .2 * sin(t * .8 - k * .6)); }
      const ex = hx + 13, ey = cy(.1) - .5, op = smooth(0, .06, Math.abs(mod(t, 11) - 5) / 5); g.glow(ex, ey, 7, '#8fe0a0', .3 * op); g.rect(ex, ey, 2, 1, '#d8f5b0', .85 * op); } }
  for (let x = 0; x < W; x++) { const f = F[x]; for (let y = Math.floor(f); y < H; y++) g.px(x, y, mix('#0b2743', '#071a31', (y - f) / 12)); }
  for (let x = 0; x < 29; x++) { const c = mix('#10324d', '#0b2743', x / 29), T = 14, e = Math.abs(x - 14); for (let y = T - 1; y < F[x + 50] + 1; y++) if (y < T + 5 ? y >= T + e * .36 - 1 : y < T + 7 || (x % 6 < 3 && !(x > 23 && y < T + 11))) g.px(50 + x, y, mul(c, y < T + e * .36 + .5 && y < T + 5 ? 1.7 : y === T + 5 ? .7 : x % 6 === 2 && y > T + 6 ? .75 : 1), .9); } // far temple
  jelly(g, 170 + 5 * sin(t * .05), 60 - mod(t * .9 + 30, 84), 2.6, '#2f6fa8', '#7fc6e8', t, 1, .6); jelly(g, 112 + 6 * sin(t * .04), 60 - mod(t * .75 + 5, 84), 2.2, '#5a4fa8', '#a89cf0', t, 3, .55);
  // beam in the water
  const hazy = k => { for (let y = 0; y < H; y++) for (let x = Math.floor(ox); x < W; x++) { const b = B[y * W + x]; if (b > .004) { const d = (x - ox) / 130; g.add(x, y, mix('#ffe2a0', '#5fc4c0', clamp(d * 1.25)), b * k * (k > .2 ? .8 + .4 * noise(x / 9 - t * .25, y / 5 + t * .1) : 1)); } } };
  hazy(.4);
  jelly(g, 203 + 1.5 * sin(t * .21), 19 + 2.5 * sin(t * .17), 5, '#c04fd0', '#ffb0f0', t, 0, .95);
  // ruins and sea bed, lit by beam, corals, the submarine and the jelly in the arch
  const lights = CORAL.map(([x, , c, r], i) => [x, G[x] - 2, r * 2, PX.C(c), glowC(i, t) * .9]); lights.push([sx + 1, sy + 4, 26, PX.C('#ffb45a'), .9], [203, 19, 22, PX.C('#d060e0'), 1.2]);
  const lit = (x, y, k, base) => { let r = base[0], v = base[1], b = base[2]; const e = S[y * W + x] * k * 1.5; r += 255 * e; v += 226 * e; b += 168 * e; for (const [lx, ly, lr, C, a] of lights) { const dx = x - lx; if (dx > lr || dx < -lr) continue; const dy = y - ly, d2 = dx * dx + dy * dy; if (d2 < lr * lr) { const q = 1 - Math.sqrt(d2) / lr, m = q * q * a * (.35 + k * .5); r += C[0] * m; v += C[1] * m; b += C[2] * m; } } const m = Math.max(r, v, b), f = m > 150 ? (150 + 95 * (1 - Math.exp((150 - m) / 95))) / m : 1; return [r * f, v * f, b * f * .97]; };
  for (let x = 0; x < W; x++) { const h = Math.floor(G[x]), sl = clamp(.55 + (G[Math.max(0, x - 2)] - G[Math.min(W - 1, x + 2)]) * .25, .2, 1);
    for (let y = 0; y < H; y++) { const v = tone[y * W + x]; if (y >= h) { const q = y - h, rip = .8 + .2 * sin(x * .55 + q * 1.9); g.px(x, y, lit(x, y, clamp(sl * rip * (q ? .62 : 1) * (1 - q * .07)), q ? mul('#0a2036', 1 - q * .07) : [18, 52, 74])); } else if (v) g.px(x, y, lit(x, y, v, [7 + 16 * v, 24 + 46 * v, 42 + 56 * v])); } }
  // the sea has claimed the head: moss over the crown and down the neck, a small coral on top
  for (let x = 150; x < 180; x++) for (let y = 2; y < 34; y++) { const i = y * W + x; if (!solid[i] || y >= G[x]) continue; const top = !solid[i - W] || !solid[i - 2 * W], m = noise(x / 3.6, y / 3 + 80) + (top ? .18 : 0) + .25 * smooth(169, 176, x) - (x < 164 && y > 9 ? 1 : 0); if (m > .7) { const tuft = noise(x / 1.4, y / 1.2 + 90); g.px(x, y, mul(g.get(x, y), tuft > .6 ? [.66, 1.16, .76] : tuft < .36 ? [.45, .74, .66] : [.56, .96, .74]), smooth(.66, .8, m)); } }
  [[170, 8], [170, 9], [171, 10], [171, 11], [171, 12], [175, 19], [175, 20], [176, 21]].forEach(([x, y]) => g.px(x, y, '#2f8f74', .7));
  { const a = glowC(2, t); g.glow(172, 3, 6, '#ff7f9a', .3 * a); g.sprite(169, 0, ['.t...t.', '.r.t.r.', '..rr.r.', 't..rr..', '.rrr...'], { r: '#c4506e', t: '#ffc0cc' }); }
  // fish: one path, each a little later than the last, so a turn runs through the shoal
  for (let i = 0; i < 24; i++) { const s = t - rand(i, 21) * 2.6, P = s => 128 + 34 * sin(s * .13) + 9 * sin(s * .31 + 1), v = (P(s + .2) - P(s - .2)) / .4, x = P(s) + (rand(i, 22) + rand(i, 23) - 1) * 14, y = 8 + 4 * sin(s * .21) + (rand(i, 24) + rand(i, 25) - 1) * 7 + .7 * sin(t * 1.3 + i), d = v > 0 ? 1 : -1, b = B[clamp(Math.floor(y), 0, H - 1) * W + clamp(Math.floor(x), 0, W - 1)], f = clamp(Math.abs(v) / 2.5), c = mix('#3f8fb0', '#fff2c8', clamp(b * 1.6)); g.px(x, y, c, .95); g.px(x - d, y, mul(c, .65), .35 + .55 * f); g.px(x - 2 * d, y, mul(c, .45), .6 * f); }
  { const n = Math.floor((t + 22) / 58), y = 66 - mod(t + 22, 58) * 1.9; jelly(g, 52 + 9 * rand(n, 70) + 3 * sin(t * .13), y + .8 * sin(t * 1.5 + 3.6), 6, '#2f9fd8', '#c8f6ff', t, 2, .9); }
  g.glow(sx + 1, sy, 20, '#ff9f45', .22); sub(g, ix, iy, t); g.glow(ix + 12, iy + 3, 9, '#ffe9b0', .75);
  hazy(.1);
  // marine snow: hardly there until the light finds it
  for (let i = 0; i < 110; i++) { const z = .4 + .6 * rand(i, 31), x = mod(rand(i, 32) * 240 - t * (.5 + z) + 2 * sin(t * .3 + i), 240) - 4, y = mod(rand(i, 33) * 46 + t * .55 * z, 46) - 2, X = Math.floor(x), Y = Math.floor(y); if (X < 0 || X >= W || Y < 0 || Y >= G[X]) continue; g.add(X, Y, '#ffeec4', B[Y * W + X] * .75 * z); g.add(X, Y, '#4f9fc0', .16 * z); }
  // bubbles from the submarine and a vent in the sand
  for (let i = 0; i < 9; i++) { const T = 9, k = Math.floor(t / T + i / 9), q = mod(t / T + i / 9, 1), born = (k - i / 9) * T, bx = 80 + 7 * sin(born * .09) - 17, by = 17.5 + 2.6 * sin(born * .23); const y = by - q * 27, x = bx + 1.6 * sin(q * 14 + i) - q * 4; g.px(x, y, '#9fe4f0', .75 * smooth(0, .06, q)); if (i % 3 === 0) { g.px(x + 1, y, '#4fa8c0', .6 * smooth(0, .1, q)); g.px(x, y + 1, '#4fa8c0', .6 * smooth(0, .1, q)); } }
  // corals
  CORAL.forEach(([x, kind, c, r], i) => { const y = Math.floor(G[x]) + 1, a = glowC(i, t); g.glow(x, y - 3, r * 1.7, c, .4 * a); const tip = mix(c, '#ffffff', .55);
    if (kind === 0) for (let k = -3; k <= 3; k++) { const h = 3 + Math.floor(rand(k + 9, i) * 5); for (let j = 0; j < h; j++) g.px(x + k * 2 + (j > 2 ? sin(t * .9 + k + i) * .8 : 0), y - j, j === h - 1 ? tip : mul(c, .25 + .5 * j / h), .95); }
    if (kind === 1) { const br = (bx, by, an, l, d) => { const ex = bx + Math.cos(an) * l, ey = by - sin(an) * l; g.line(bx, by, ex, ey, d ? mul(c, .5 + .25 * (3 - d) * a) : tip, .95); if (d) { const q = rand(x, d + Math.floor(an * 9)) * .3; br(ex, ey, an + .4 + q, l * (.62 + q), d - 1); br(ex, ey, an - .65 + q, l * (.9 - q), d - 1); } }; br(x, y, 1.57, r * .4, 3); }
    if (kind === 2) for (let k = -4; k <= 4; k++) { const h = 6 - Math.abs(k) * .7; for (let j = 0; j < h; j++) g.px(x + k * (.7 + j * .12) + sin(t * .8 + j * .5 + k * .3) * j * .2, y - j, j > h - 1.2 ? tip : mul(c, .3 + .45 * j / h), .9); } });
  // nearest plane: black rocks and weed that frame the view
  for (let x = 0; x < W; x++) { const h = 9 * smooth(26, 0, x) * (.6 + .6 * noise(x / 5, 60)) + 8 * smooth(206, 232, x) * (.6 + .5 * noise(x / 5, 61)) - 1; for (let j = 0; j < h; j++) g.px(x, H - 1 - j, j > h - 1 ? '#0d2a40' : '#030a16'); }
  for (const [x, h] of [[4, 24], [8, 17], [13, 12], [228, 25], [221, 15]]) for (let j = 0; j < h; j++) { const w = sin(t * .7 + j * .22 + x) * j * .11, X = x + w; g.px(X, 39 - j, '#04111f'); if (j % 4 < 2 && j > 3) g.px(X + (j % 8 < 4 ? 1 : -1), 39 - j, '#071a2b'); }
} }; })();
