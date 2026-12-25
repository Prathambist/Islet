(() => { const { C, clamp, smooth, mix, mod, rand, noise, fbm, ramp } = PX;
const W = 232, HZ = 29, H = 42, TAU = Math.PI * 2;
const WARM = [255, 142, 46];

// ---------- fixed backdrop: sky, snow range, ridges (baked once at load)
const peaks = [[6, 16, .5], [30, 13, .6], [50, 15, .7], [82, 4.5, .8], [97, 10, .85], [117, 14, .7], [153, 9, .75], [168, 14, .7], [210, 9, .6], [231, 13, .7]];
const range = x => { let best = 99, k = 0; peaks.forEach((p, i) => { const d = Math.abs(x - p[0]), y = p[1] + d * p[2] + (noise(x * .45, i) - .5) * Math.min(2.4, d * .5); if (y < best) { best = y; k = i; } }); return [best, k]; };
const ridgeA = x => 21.5 - 5 * fbm(x / 26, 3, 3) + 2.2 * Math.cos(x / 37);
const ridgeB = x => 26 - 5 * fbm(x / 17, 8, 3) + 1.2 * Math.cos(x / 23 + 2);
const back = new Float32Array(W * HZ * 3), top = new Float32Array(W);
for (let x = 0; x < W; x++) {
  const [ry, k] = range(x), p = peaks[k], a = ridgeA(x), b = ridgeB(x); top[x] = Math.min(ry, a);
  for (let y = 0; y < HZ; y++) {
    let c = ramp(['#070b26', '#0c1638', '#16264f', '#2a3f6c', '#4a5f8a'], y / 27);
    const band = Math.exp(-(((y - 13 + x * .075) / 5) ** 2));
    c = mix(c, '#3b4a80', band * .5 * fbm(x / 13, y / 5 + 40, 3));
    if (y >= ry) {
      const dep = y - p[1], side = x - p[0] - (noise(y * .55, k + 20) - .5) * 4 - dep * .12;
      const lit = side < 0, gully = noise(x * .55 + y * .5 * (lit ? 1 : -1), y * .22 + k * 7);
      c = lit ? mix('#cfdcf4', '#7f98c6', clamp(dep / 11)) : mix('#566ea3', '#3b528a', clamp(dep / 11));
      if (gully > .60) c = mix(c, lit ? '#6580b2' : '#30457a', .75);
      if (dep > 5 + 5 * noise(x * .3, 5)) c = mix(c, '#38507f', .55);
      if (y - ry < 1) c = mix(c, lit ? '#f4f7ff' : '#90a9d8', .75); else if (lit && dep < 4) c = mix(c, '#e4edff', .45);
      c = mix(c, '#3a5382', smooth(10, 21, y)); if (x < 60) c = mix(c, '#24386a', .45 * smooth(60, 40, x));
    }
    if (y >= a) c = mix(y - a < 1 ? '#3d5786' : '#2b4270', '#5a7399', smooth(a + 1, a + 9, y) * .9);
    if (y >= b) c = mix(y - b < 1 ? '#29406a' : '#1a2c52', '#3f5880', smooth(b + 1, 30, y) * .8);
    c = C(c); back.set(c, (y * W + x) * 3);
  }
}

// ---------- built things: [x, y, colour, own light 0..1, seed]
const solid = [], front = [], put = (x, y, c, e = 0, to = solid) => to.push([x, y, C(c), e, rand(x, y) * 40]);
const deck = x => 21.4 + 6.6 * ((x - 138) / 23) ** 2;
// temple island and the far bank the bridge lands on
for (let x = 158; x < W; x++) { const y0 = Math.round(27 - 2.4 * smooth(166, 176, x) + 1.4 * smooth(204, 212, x) - 3 * smooth(214, 230, x)); for (let y = y0; y < HZ; y++) put(x, y, y === y0 ? '#4c6a5c' : (x + (y & 1) * 2) % 4 === 0 ? '#2c3450' : '#424c69'); }
for (let x = 103; x < 119; x++) { const y0 = Math.round(28.4 - 2.2 * Math.sqrt(Math.max(0, 1 - ((x - 112) / 9) ** 2))); for (let y = y0; y < HZ; y++) put(x, y, y === y0 ? '#4c6a5c' : '#333d5a'); }
// landing steps down to the water, and two stone lamps on the quay
for (let y = 25; y < HZ; y++) for (let x = -(y - 21); x <= y - 21; x++) put(190 + x, y, y % 2 ? '#6d6478' : '#b09a8c', y % 2 ? .12 : .3);
for (const x of [176, 205]) { put(x, 26, '#6d6478'); put(x, 25, '#ffd98a', 1); put(x, 24, '#8d8098'); }
// pagoda
const TX = 190, eaves = [];
[[14, 9], [11, 7], [9, 5], [6, 3]].forEach(([rw, ww], i) => {
  const y = 24 - i * 5;
  for (let j = 0; j < 3; j++) for (let x = -ww; x <= ww; x++) {
    const post = Math.abs(x) === ww || mod(x + 1, 3) === 0 && Math.abs(x) > 1, win = !post && j !== 0;
    put(TX + x, y - 2 + j, post ? '#a8452f' : win ? '#ffcf73' : '#7c2f2c', win ? (j === 1 ? 1 : .82) : 0);
  }
  const ry = y - 3;
  for (let x = -rw; x <= rw; x++) { const u = Math.abs(x);
    if (u < rw) put(TX + x, ry, u % 2 ? '#c98a45' : '#8d5a3a', .1);
    if (u < rw - 1 || u === rw) put(TX + x, ry - 1, u === rw ? '#e0a552' : u % 3 === 1 ? '#3b6377' : '#2b4a62');
    if (u < rw - 4) put(TX + x, ry - 2, '#4b7c8d');
  }
  if (i < 3) eaves.push([TX - rw, ry + 1], [TX + rw, ry + 1]);
});
for (let y = 1; y < 6; y++) put(TX, y, y === 3 ? '#ffe2a0' : '#d99e4d', y === 3 ? .7 : .25);
put(TX - 1, 5, '#d99e4d', .1); put(TX + 1, 5, '#d99e4d', .1);
// layered pines
const pine = (cx, base, h, w, to) => { for (let j = 0; j < h; j++) { const v = j / h, hw = Math.round(w * (v * .75 + (mod(j, 3) / 3) * .38)); for (let x = -hw; x <= hw; x++) put(cx + x, base - h + j, mod(j, 3) === 2 ? '#1c3a40' : x < 0 ? '#3f6f62' : '#2c5450', 0, to); } put(cx, base, '#3a2b30', 0, to); };
pine(212, 25, 12, 4, solid); pine(219, 24, 15, 5, solid); pine(227, 23, 11, 5, solid);
pine(170, 26, 9, 3, front); pine(165, 27, 6, 3, front); pine(107, 27, 8, 3, front); pine(112, 26, 11, 4, front);
// moon bridge: the opening and its reflection close into a ring
for (let x = 115; x <= 161; x++) { const d = Math.round(deck(x));
  for (let y = d; y < HZ; y++) { const r = Math.hypot(x - 138, y - 29); if (r < 6.3) continue; put(x, y, y === d ? '#a8927f' : r < 7.6 ? '#857c88' : (x + (y & 1) * 2) % 4 === 0 ? '#2f3553' : '#454b69'); } }
for (let x = 116; x <= 160; x++) { const d = Math.round(deck(x)); put(x, d - 3, '#d4553a', 0, front); if (mod(x - 138, 4) === 0) { put(x, d - 1, '#a83c30', 0, front); put(x, d - 2, '#a83c30', 0, front); } }
const lamps = [126, 150].map(x => [x, Math.round(deck(x)) - 5]);
lamps.forEach(([x, y]) => { put(x, y + 1, '#5a3a3a', 0, front); put(x, y, '#ffd98a', 1, front); });

const fixed = [[176, 26, 4, .7], [205, 26, 4, .7], [TX, 22, 9, .75], [TX, 14, 7, .5], [138, 27, 6, .15]].concat(lamps.map(l => [l[0], l[1], 5, .9]), eaves.map(e => [e[0], e[1], 3, .5]));

// ---------- sky lanterns: k = size class, returns [x, y, radius, strength]
const lanes = [66, 98, 128, 156, 218, 82];
const lantern = (i, k, t) => {
  const per = [150, 88, 74][k] * (.8 + .4 * rand(i, k)), age = t / per + (k === 2 ? i * .37 + .1 : rand(i, k + 5)), n = Math.floor(age), f = age - n, s = i * 31 + k * 7;
  const r = k === 0 ? .5 + .5 * rand(s, 1) : k === 1 ? 1.3 + .8 * rand(s, 2) : 3.2 + 1.4 * rand(s, 3);
  const x0 = k === 2 ? lanes[i] + (rand(n, s) - .5) * 12 : 48 + 184 * ((i + rand(n, s)) / [68, 21][k]);
  const from = [26, 27, 30][k], y = from - f * (from + r * 3 + 3);
  const grow = k === 0 ? 1 : .25 + .75 * smooth(0, .22, f);
  return [(k === 0 && i % 6 === 0 ? x0 - 45 : x0) + f * 8 + Math.sin(t * .23 + s) * (1 + r * .5), y, r * grow, smooth(0, k === 0 ? .12 : .07, f) * smooth(1, .91, f)];
};
const drawLantern = (g, [x, y, r, a], t, s) => {
  const fl = .93 + .07 * Math.sin(t * 1.7 + s * 2.3);
  if (r < 1.1) { const X = Math.floor(x), Y = Math.floor(y), u = x - X, v = y - Y, e = a * fl * (.6 + r * .55); for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) g.px(X + i, Y + j, '#ffab4a', Math.min(1, 1.25 * e) * (i ? u : 1 - u) * (j ? v : 1 - v)); g.glow(x + .5, y + .5, 3.2, '#ff7a2c', .24 * e); return; }
  g.glow(x, y, r * 4.6, '#ff8b3d', .34 * a * fl); g.glow(x, y + r * .5, r * 2.2, '#ffb566', .22 * a * fl);
  const hh = r * 1.3;
  for (let py = Math.floor(y - hh - 1); py <= y + hh + 1; py++) { const v = (py + .5 - y) / hh; if (v < -1.3 || v > 1.3) continue;
    const hw = r * (v < -.3 ? Math.sqrt(Math.max(0, 1 - ((v + .3) / .72) ** 2)) ** 1.25 : 1 - .34 * ((v + .3) / 1.3) ** 1.3), cy = clamp((1 - Math.abs(v)) * hh + .5);
    for (let px = Math.floor(x - r - 1); px <= x + r + 1; px++) { const u = px + .5 - x, cov = clamp(hw - Math.abs(u) + .5) * cy; if (cov <= 0) continue;
      const q = u / r, heat = clamp(1.05 - Math.hypot(q * .9, (v - .55) * .62));
      let c = ramp(['#8e2f2a', '#d95b2c', '#ff9a3e', '#ffcf6e', '#fff3c4'], heat * fl);
      if (r > 3 && (Math.abs(Math.abs(q) - .45) < .13)) c = mix(c, '#c9502c', .3);
      if (r > 3 && v > .8) c = mix(c, '#7a2f2a', .65);
      g.px(px, py, c, cov * a); } }
};

const lightAt = (L, x, y) => { let s = 0; for (const l of L) { const d = ((x - l[0]) ** 2 + (y - l[1]) ** 2) / (l[2] * l[2]); if (d < 9) s += l[3] * (1 - d / 9) / (1 + d * 1.6); } return s; };
const shade = (c, l) => [c[0] * (.34 + l * 1.15), c[1] * (.44 + l * .82), c[2] * (.62 + l * .42)];
const build = (g, list, L, t) => { for (const [x, y, c, e, s] of list) { const lit = shade(c, lightAt(L, x, y)); g.px(x, y, e ? mix(lit, c, clamp(e * (.93 + .07 * Math.sin(t * .9 + s)))) : lit); } };
const person = (g, x, y, coat, L, lamp, on) => { const l = lightAt(L, x, y - 3) + .5; g.rect(x, y - 4, 2, 4, shade(C(coat), l)); g.px(x, y - 5, shade(C('#f0c39a'), l)); g.px(x + 1, y - 5, shade(C('#f0c39a'), l)); g.px(x, y - 6, '#4a3a52'); g.px(x + 1, y - 6, '#4a3a52'); if (lamp) { g.px(x + lamp, y - 4, '#ffe09a', on); g.glow(x + lamp + .5, y - 3.5, 4, '#ff9a45', .45 * on); } };

const streak = (g, x, k0, len, w, a, t) => { // broken column of light on the water
  for (let k = Math.max(0, Math.floor(k0)); k < Math.min(H - HZ, k0 + len); k++) {
    const env = Math.sin(Math.PI * clamp((k + .5 - k0) / len)), sway = Math.sin(k * .9 - t * 1.1 + x * .2) * (.3 + k * .05), hw = w * (.75 + .45 * Math.sin(k * 2.7 + t * .9 + x * .3));
    for (let i = Math.floor(x + sway - hw - 1); i <= x + sway + hw + 1; i++) { const cov = clamp(hw - Math.abs(i + .5 - x - sway) + .5); if (cov > 0) g.add(i, HZ + k, WARM, a * env * cov); }
  } };

PX.scenes.lanterns_a = { title: 'Festival of lanterns', note: 'Paper lanterns rise over a temple river', levels: 40, draw(g, t) {
  const b = g.buf; b.set(back);
  for (let i = 0; i < 70; i++) { const x = Math.floor(rand(i, 60) * W), y = Math.floor(rand(i, 61) ** 1.4 * 17); if (y < top[x] - 1) g.add(x, y, i % 5 ? '#b9cdf5' : '#ffe6c8', (.2 + .5 * rand(i, 62)) * (.8 + .2 * Math.sin(t * .8 + i * 2))); }
  const far = [], mid = [], near = [];
  for (let i = 0; i < 68; i++) far.push(lantern(i, 0, t)); for (let i = 0; i < 21; i++) mid.push(lantern(i, 1, t)); for (let i = 0; i < 6; i++) near.push(lantern(i, 2, t));
  far.forEach((l, i) => drawLantern(g, l, t, i));
  // mist lying in the valley, slowly drifting
  for (let y = 17; y < HZ; y++) for (let x = 0; x < W; x++) { const m = noise(x / 24 - t * .035, y / 3.5) * .6 + noise(x / 11 + t * .05, y / 2.5 + 9) * .4; const a = smooth(.42, .8, m) * smooth(17, 25, y) * .6; if (a > 0) g.px(x, y, '#8aa2c4', a); }
  // village lamps on the far shore
  for (let x = 0; x < W; x++) { const h = 1 + Math.round(1.6 * noise(x / 3.2, 77)); g.rect(x, HZ - h, 1, h, '#14223f'); }
  for (let i = 0; i < 5; i++) { const x = 47 + i * 12 + Math.floor(rand(i, 90) * 6); g.px(x, HZ - 2, '#ffbf6b', .85); g.glow(x + .5, HZ - 1.5, 3, '#ff9340', .3); }
  mid.forEach((l, i) => drawLantern(g, l, t, i + 50));
  g.glow(TX, 17, 34, '#e0853f', .3);
  const L = fixed.concat(mid.map(l => [l[0], l[1], l[2] * 4, l[3] * .4]), near.map(l => [l[0], l[1], l[2] * 4.2, l[3] * .8]));
  build(g, solid, L, t);
  eaves.forEach(([x, y], i) => { g.px(x, y, '#ffb050'); g.glow(x + .5, y + .5, 4, '#ff8030', .3); });
  const wk = t / 58, trip = mod(wk, 2), wx = trip < 1 ? 111 + 55 * trip : 166 - 55 * (trip - 1);
  person(g, Math.floor(wx), Math.round(deck(clamp(wx, 116, 160))) , '#c9b26a', L, trip < 1 ? 2 : -1, smooth(0, .12, trip % 1) * smooth(1, .88, trip % 1));
  person(g, 137, Math.round(deck(137)), '#4f7fb0', L, 0); person(g, 140, Math.round(deck(140)) , '#b8506e', L, 0);
  build(g, front, L, t);
  lamps.forEach(([x, y]) => g.glow(x + .5, y + .5, 6, '#ff9a45', .45));

  // river: mirror of everything above, rippled and cooled
  for (let k = 0; k < H - HZ; k++) for (let x = 0; x < W; x++) {
    const rip = Math.sin(k * 1.7 - t * 1.2 + x * .09) * (.2 + k * .11) + Math.sin(k * .8 + t * .7 - x * .05) * .5, br = smooth(19, 7, Math.abs(x - 138)), wob = br * Math.sin(k * 2.4 - t * 1.5 + x * .3) * (.3 + k * .26), sx = clamp(Math.floor(x + rip + wob + .5), 0, W - 1), s = ((HZ - 1 - k) * W + sx) * 3, i = ((HZ + k) * W + x) * 3, f = .66 - k * .028;
    const cr = noise(x / 9 + t * .12, k * 1.3 - t * .22), hi = cr > .7 ? (cr - .7) * 60 : 0;
    b[i] = b[s] * f * .82 + 3 + hi * .5; b[i + 1] = b[s + 1] * f * .86 + 6 + hi * .8; b[i + 2] = b[s + 2] * f * .95 + 16 + hi;
    const soft = br * smooth(0, 7, k) * .55; b[i] += (24 - b[i]) * soft; b[i + 1] += (37 - b[i + 1]) * soft; b[i + 2] += (70 - b[i + 2]) * soft;  }
  for (let k = 2; k < 12; k += 2) for (let x = 122; x <= 154; x++) { const a = smooth(.5, .8, noise(x / 4.5 - t * (k % 4 ? .5 : -.4), k * 7)) * smooth(16, 7, Math.abs(x - 138)); if (a > 0) g.add(x, HZ + k, '#7f9fd0', .24 * a); } // glints breaking the arch ring
  for (let x = 0; x < W; x++) g.add(x, HZ, '#7fa0cc', .07 + .12 * noise(x / 6 - t * .3, 4)); // thin bright waterline
  for (let k = 0; k < 9; k++) for (let x = TX - 15; x <= TX + 15; x++) { const u = (x - TX) / (15 - k * .4), q = Math.sin(k * 2.2 + t * .8 + x * .16); if (u * u < 1 && q > 0) g.add(x, HZ + 2 + k, WARM, .2 * q * (1 - u * u)); } // temple gold on the river
  far.forEach(l => { if (l[1] < 15) streak(g, l[0], (HZ - l[1]) * .3, 4, .5, .16 * l[3], t); });
  mid.forEach(l => streak(g, l[0], (HZ - l[1]) * .3, 6, l[2] * .7, .3 * l[3] * smooth(24, 14, l[1]) , t));
  near.forEach(l => streak(g, l[0], (HZ - l[1]) * .22, 9, l[2] * .8, .5 * l[3] * smooth(-14, 4, l[1]), t));
  near.forEach((l, i) => drawLantern(g, l, t, i + 90));

  // floating candles in little paper lotuses
  for (let i = 0; i < 9; i++) { const z = i / 9, y = 31 + Math.floor(z * 10), sp = .5 + z * .9, x = mod(rand(i, 200) * 252 - t * sp, 252) - 10, big = z > .45;
    streak(g, x + .5, y - HZ + 1, big ? 5 : 3, big ? 1.1 : .5, .4, t); g.glow(x + .5, y, big ? 6 : 3.5, '#ff9340', .35);
    const X = Math.floor(x); if (big) { g.px(X - 1, y, '#e8788a'); g.px(X, y, '#ffb09a'); g.px(X + 1, y, '#c9566f'); } g.px(X, y - 1, '#fff0b8'); if (!big) g.px(X, y, '#d9805a'); }

  // boat
  const bx = Math.round(80 + 9 * Math.sin(t * TAU / 190)), by = 37, lx = bx + 11, ly = by - 6 , LB = L.concat([[lx, ly, 6, 1.1], [bx + 1, by - 2, 4, .8]]);
  for (let y = HZ + 1; y <= by + 2; y++) for (let x = bx - 26; x <= bx + 6; x++) { const d = Math.hypot((x - bx + 9) / 16, (y - by + 4) / 7); if (d < 1) g.add(x, y, '#6f92c8', (1 - d * d) * (.06 + .28 * smooth(.3, .75, noise(x / 6 - t * .25, y * 1.9)))); } // lit water behind the boatman
  const P = (x, y, c, e = 0) => { const s = shade(C(c), lightAt(LB, bx + x, by + y)); g.px(bx + x, by + y, e ? mix(s, c, e) : s); };
  for (let k = 0; k < 4; k++) for (let x = -12 + k; x <= 12 - k; x++) g.px(bx + x + Math.sin(k * 2 - t * 1.2) * .8, by + 2 + k, '#0a1230', .65 - k * .14);
  streak(g, lx + .5, by - HZ + 1, 6, 1.3, .75, t); g.glow(lx + .5, ly + .5, 13, '#ff9540', .42);
  for (let x = -12; x <= 12; x++) { const u = Math.abs(x) / 12, y0 = -Math.round(3 * u ** 3), y1 = u > .9 ? -1 : u > .7 ? 0 : 1; for (let y = y0; y <= y1; y++) P(x, y, y === y0 ? '#eab072' : y === y0 + 1 ? '#6e4232' : '#2c1d2c'); }
  for (let x = -3; x <= 5; x++) { const u = (x - 1) / 4.6, y0 = -Math.round(4.2 * Math.sqrt(1 - u * u)) - 1; for (let y = y0; y < 0; y++) { const inn = y > y0 + 1 && Math.abs(x - 1) < 3; P(x, y, inn ? '#ffc56a' : (x + y) & 1 ? '#b08a58' : '#8a6845', inn ? .8 : 0); } }
  // boatman with a pole, leaning gently into each stroke
  const st = Math.sin(t * .8), lean = st > .3 ? 1 : 0;
  g.line(bx - 9 + st, by - 5, bx - 15 - st, by + 3, '#0d1228', .95);
  const Q = (x, y, c) => g.px(bx + x, by + y, c), INK = '#0e1330', RIM = '#ffac5c';
  for (let y = -5; y < -1; y++) { Q(-9, y, INK); Q(-8, y, INK); Q(-7, y, RIM); }
  Q(-10, -4, INK); Q(-9, -1, INK); Q(-7, -1, INK);
  Q(-8 + lean, -6, INK); Q(-7 + lean, -6, '#f0b688'); for (let x = -11; x <= -5; x++) Q(x + lean, -7, x > -8 ? '#e0b470' : '#8c6c48'); for (let x = -9; x <= -6; x++) Q(x + lean, -8, x > -8 ? '#f4d492' : '#c4a066'); Q(-8 + lean, -9, '#d8bc80'); Q(-7 + lean, -9, '#ffe4a8');
  for (let y = -7; y < -2; y++) P(12, y, '#7a5040'); P(11, -7, '#7a5040');
  g.px(lx, ly, '#fff0b8'); g.px(lx, ly + 1, '#ffb850');
} }; })();
