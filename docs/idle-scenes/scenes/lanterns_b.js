(() => { const { C, clamp, smooth, mix, mul, mod, rand, noise, fbm, ramp } = PX;
const HZ = 29, BOATX = 80, STORY = 44;
const WARM = [1.0, .60, .28];
// ---- lights: everything solid is shaded by lit(), so lanterns really fall on wood, stone and cloth
let L = [];
const lit = (c, x, y, amb = .5) => { amb *= 1.12; let s = 0; for (const l of L) { const dx = x - l[0], dy = y - l[1], d = dx * dx + dy * dy, r = l[2]; if (d < r * r) { const k = 1 - Math.sqrt(d) / r; s += l[3] * k * k; } } s = s / (1 + .55 * s); c = C(c); return [c[0] * (amb * .72 + s * WARM[0] * 1.25), c[1] * (amb * .86 + s * WARM[1] * 1.25), c[2] * (amb * 1.25 + s * WARM[2] * 1.2)]; };
const PAPER = ['#7d1f1f', '#c23f24', '#ee7a2c', '#ffb14a', '#ffe08a', '#fff8d8'];
const MARK = [['.#.', '#.#', '.#.'], ['#.#', '###', '.#.'], ['.#.', '###', '.#.']]; // moon, heart, flower
// paper lantern, (cx, by) = middle of its mouth; open 0..1 = how far it is inflated, heat 0..1 = how lit
function lantern(g, cx, by, w, h, heat, mark, y0, y1, open = 1) {
  cx = Math.round(cx); by = Math.round(by); const hh = Math.max(2, Math.round(h * open));
  for (let j = 0; j < hh; j++) { const y = by - hh + 1 + j; if (y < y0 || y >= y1) continue;
    const p = (j + .5) / hh, hw = Math.round((w - 1) / 2 * (p < .28 ? Math.sqrt(1 - (1 - p / .28) ** 2 * .72) : 1 - (p - .28) * .42));
    for (let i = -hw; i <= hw; i++) { const u = i / ((w - 1) / 2), rib = w > 7 && Math.abs(i) === 2 ? -.06 : 0;
      let v = .30 + p * .62 - Math.abs(u) * .34 + rib + (u < 0 ? .04 : 0);
      let c = ramp(PAPER, v);
      if (j === hh - 1) c = i === 0 ? C('#fffbe6') : Math.abs(i) === hw ? C('#8a2c1c') : C('#ffd272');
      g.px(cx + i, y, mix(mul(mix('#b79c96', '#6f6a86', p), .55 + .2 * (1 - Math.abs(u))), c, heat)); } }
  if (mark >= 0 && open > .95) MARK[mark].forEach((r, j) => { const y = by - hh + 5 + j; if (y >= y0 && y < y1) for (let i = 0; i < 3; i++) if (r[i] === '#') g.px(cx - 1 + i, y, '#8a2018', .85 * heat); });
}
const glowClip = (g, cx, cy, r, c, a, y0, y1) => { for (let y = Math.max(y0, Math.floor(cy - r)); y <= cy + r && y < y1; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) { const d = Math.hypot(x - cx, y - cy) / r; if (d < 1) g.add(x, y, c, a * (1 - d) * (1 - d)); } };
const PEAKS = [[-4, 12, .5], [17, 9, .62], [44, 13, .5], [66, 11, .6], [84, 8, .7], [100, 2, .85], [121, 9, .62], [143, 6, .7], [166, 11, .5], [187, 7, .62], [226, 8, .6]];
const deck = x => 28 - 9 * Math.sqrt(Math.max(0, 1 - ((x - 147) / 37) ** 2));
const KOI = ['#fff2cc', '#ffc870', '#ff8a3a', '#d9452a'];

function sky(g, t) {
  g.each((x, y) => { if (y >= HZ) return; return ramp(['#0a1030', '#12204e', '#1f3a72', '#3a5c93', '#5f7fae'], y / 30); });
  for (let i = 0; i < 46; i++) { const x = rand(i, 3) * 232, y = rand(i, 4) * 17; g.add(x, y, '#cfe0ff', (.18 + .4 * rand(i, 5) ** 2) * (.8 + .2 * Math.sin(t * .8 + i * 2)) * (1 - y / 20)); }
}
function range(g) {
  for (let x = 0; x < 232; x++) {
    let top = 99, pk = 0; for (const p of PEAKS) { const y = p[1] + Math.abs(x - p[0]) * p[2] + (noise(x / 2.6, p[0]) - .5) * 3 * Math.min(1, Math.abs(x - p[0]) / 4); if (y < top) { top = y; pk = p; } }
    top = Math.round(top);
    for (let y = top; y < HZ; y++) { const d = y - top;
      const ridge = pk[0] + (noise(y / 2.2, pk[0] + 7) - .5) * 5 + (y - pk[1]) * .18, sun = x < ridge; // moonlight from the left
      const line = 13.5 + (noise(x / 1.8, 9) - .5) * 7, snow = y < line || d < 1;
      let c = snow ? (sun ? '#dbe8fb' : '#7f9ccb') : (sun ? '#54709f' : '#3f5c8d');
      if (snow && sun && noise(x / 1.6 + y * .5, y / 2.1) > .72) c = '#a9c0e4';
      g.px(x, y, mix(c, '#6d8cb8', smooth(14, 28, y) * .7)); } }
}
function ridges(g, t) {
  for (let x = 0; x < 232; x++) {
    const a = Math.round(20 + 4.5 * Math.sin(x / 23 + 1) + 5 * (fbm(x / 13, 5, 3) - .5)), b = Math.round(25 + 2 * Math.sin(x / 17 + 4) + 4 * (fbm(x / 6, 8, 3) - .5));
    for (let y = a; y < HZ; y++) g.px(x, y, mix('#2f4f82', '#6585b2', smooth(a, 29, y) * .9));
    const m = .5 * smooth(.35, .75, noise(x / 24 - t * .035, 3)); for (let y = 21; y < HZ; y++) g.px(x, y, '#8aa6cb', m * (1 - Math.abs(y - 24.5) / 4.5));
    for (let y = b; y < HZ; y++) g.px(x, y, mix('#1c3560', '#33568a', (y - b) / 6));
  }
}
// small and middle-distance lanterns: born in the mist, leave through the top
function swarm(g, t, near) {
  const n = near ? 11 : 38;
  for (let i = 0; i < n; i++) {
    const T = near ? 34 + 14 * rand(i, 21) : 60 + 40 * rand(i, 22), q = t / T + rand(i, 23 + near), k = Math.floor(q), u = q - k;
    const x0 = near ? 100 + 72 * rand(i * 7 + 1, k + 50) : 50 + 178 * rand(i * 5 + 2, k + 90) ;
    const y = 27 - u * (near ? 35 : 30), x = x0 + u * 9 + Math.sin(t * .35 + i * 2.4) * 1.3, a = smooth(0, .12, u), f = .94 + .06 * Math.sin(t * 1.7 + i);
    if (near) { const big = i % 3 === 0; g.glow(x, y, big ? 8 : 6, '#ff9038', .42 * a * f); const X = Math.round(x), Y = Math.round(y), w = big ? 2 : 1;
      for (let j = big ? -3 : -2; j <= 1; j++) for (let e = -w; e <= w; e++) { if ((j === (big ? -3 : -2) || j === 1) && Math.abs(e) === w) continue; g.px(X + e, Y + j, ramp(PAPER, .42 + (j + 3) * .13 - Math.abs(e) * .12), a); } }
    else { g.glow(x, y, 3.2, '#ff8a3c', .4 * a * f); g.px(x, y, '#ffc873', a * f); if (i % 3 === 0) g.px(x, y - 1, '#f08238', a * f); }
  }
}
// a paper koi lantern that swims up out of the pagoda's shadow and over the peaks
function koi(g, t) {
  const q = mod(t + 22, 76) / 48; if (q > 1) return;
  const hx = 236 - q * 186, hy = 9.8 - q * 1.6 + .9 * Math.sin(t * .5), al = smooth(50, 70, hx);
  g.glow(hx + 8, hy + 1, 15, '#ff8a3a', .42 * al);
  const mid = i => hy + Math.sin(t * 2.1 - i * .3) * (.2 + i / 20 * 1.7) + i * .12, X = Math.round(hx);
  for (let i = 0; i < 24; i++) { const y = Math.round(mid(i));
    if (i > 15) { const w = 1 + (i - 16) * .5; for (let j = -Math.round(w); j <= Math.round(w); j++) if (i < 20 || Math.abs(j) >= (i - 19) * .8) g.px(X + i, y + j, mix('#ffc06a', '#e2582c', (i - 16) / 7 + Math.abs(j) * .06), al); continue; }
    const hw = [1, 2, 2, 3, 3, 3, 3, 3, 3, 3, 2, 2, 2, 1, 1, 1][i];
    for (let j = -hw; j <= hw; j++) { const red = (i >= 1 && i <= 3 && j < 0) || (i >= 6 && i <= 9 && j < 1) || (i >= 12 && i <= 14 && j < 1); g.px(X + i, y + j, red ? (j === -hw ? '#ff7a3a' : '#dd4a28') : mix('#fffbe0', '#ffbe62', (j + hw) / (2 * hw)), al); }
    if (i === 6 || i === 7 || i === 8) g.px(X + i, y - 4, '#e8602c', al);
    if (i === 5) for (let k = 0; k < 4; k++) g.px(X + 5 + k, y + 3 + Math.round(k * (.5 + .4 * Math.sin(t * 2.1))), '#ffa04a', al);
    if (i === 2) g.px(X + 2, y, '#3a1420', al); }
}
function pagoda(g, t) {
  const cx = 207;
  // the temple's rock and its trees
  for (let x = 178; x < 232; x++) { const y0 = Math.round(27 - 2 * smooth(178, 190, x) + .8 * Math.sin(x)); for (let y = y0; y < HZ; y++) g.px(x, y, lit(y === y0 ? '#4d6f86' : '#2b4262', x, y, .62)); }
  for (const [tx, r, ty] of [[187, 4, 22], [228, 5, 20], [221, 3.6, 23]]) g.disc(tx, ty, r, (u, v) => lit(noise(u * 5 + tx, v * 5) > .55 ? '#3b6a78' : '#23435f', tx + u * r, ty + v * r, .8 - v * .3));
  const tiers = [[27, 29, 17], [22, 25, 13], [17, 20, 9], [12, 15, 7]]; // base row, eave width, wall width
  for (const [by, ew, ww] of tiers) {
    const h = (ww - 1) / 2;
    for (let y = by - 2; y <= by; y++) for (let i = -h; i <= h; i++) { const win = Math.abs(i) !== h && mod(i + h, 4) !== 0 && y < by + (by === 27 ? 1 : 0); g.px(cx + i, y, win ? mix('#ffd77a', '#f38a36', (y - by + 2) / 2.6) : '#7a2f30'); }
    const e = (ew - 1) / 2;
    for (let r = 0; r < 3; r++) { const y = by - 5 + r, w = Math.round(e - (2 - r) * 2.6); for (let i = -w; i <= w; i++) { const left = i < 0; g.px(cx + i, y, r === 0 ? (left ? '#a9c1e2' : '#6d8abb') : r === 2 ? (Math.abs(i) <= h + 1 ? '#b0502f' : '#3c2c50') : left ? '#4d5f93' : '#37467a'); } }
    g.px(cx - e, by - 4, '#8fabd6'); g.px(cx + e, by - 4, '#5f7cb0'); g.px(cx - e - 1, by - 5, '#8fabd6'); g.px(cx + e + 1, by - 5, '#5f7cb0');
    for (const s of [-1, 1]) { g.px(cx + s * (e - 1), by - 2, '#ffb24e'); g.glow(cx + s * (e - 1), by - 2, 4, '#ff8a34', .35); }
  }
  g.rect(cx, 2, 1, 5, '#ffcf73'); g.rect(cx - 1, 5, 3, 1, '#d98a3c'); g.px(cx, 1, '#ffe9b0');
  g.glow(cx, 25, 20, '#ff8c3a', .22); g.glow(cx, 14, 15, '#ff8c3a', .13);
  // doorway with steps
  g.rect(cx - 1, 25, 3, 3, '#fff0b4');
}
const COAT = ['#c2475a', '#3f8f9c', '#d9a24a', '#7a68b8', '#58935e'];
function person(g, x, y, i, { kid = 0, lean = 0 } = {}) { // feet at y
  const h = kid ? 2 : 3; for (let j = 0; j < h; j++) { g.px(x, y - j, lit(COAT[i % 5], x, y - j, .75)); g.px(x + 1, y - j, lit(mul(COAT[i % 5], .75), x + 1, y - j, .75)); }
  g.px(x + lean, y - h, lit('#ffd9ae', x, y - h, 1.15)); g.px(x + 1 + lean, y - h, lit('#e8b08a', x, y - h, 1.1)); g.px(x + lean, y - h - 1, lit('#33233a', x, y - h, .8)); g.px(x + 1 + lean, y - h - 1, lit('#33233a', x, y - h, .8));
}
// someone strolls out from behind the temple, over the bridge and down behind the pine rock
function walker(g, t) {
  const x = Math.round(207 - mod(t + 25, 100) * 1.05); if (x < 100) return;
  const y = x > 183 ? 26 : x < 114 ? 26 + (114 - x) : Math.min(26, Math.round(deck(x)) - 2);
  person(g, x, y, 2); g.px(x - 1, y - 2, '#7a5236'); g.px(x - 2, y - 3, '#7a5236'); g.px(x - 3, y - 2, '#ffd98a'); g.px(x - 3, y - 1, '#ff9a40'); g.glow(x - 3, y - 2, 5, '#ff9a40', .5);
}
function bridge(g, t) {
  // people first: the railing hides their feet
  const on = (x, coat, h) => { const y = Math.round(deck(x)) - 1;
    g.rect(x - 1, y - h - 1, 4, h + 1, '#141838', .8); g.rect(x, y - h - 2, 2, 1, '#141838', .8); // dark rim against the snow
    for (let j = 0; j < h; j++) { g.px(x, y - j, coat); g.px(x + 1, y - j, mul(coat, .68)); }
    g.px(x, y - h, '#ffd9ae'); g.px(x + 1, y - h, '#d99a78'); g.px(x, y - h - 1, '#2a1a30'); g.px(x + 1, y - h - 1, '#2a1a30'); };
  on(135, '#f0506a', 5); on(141, '#ffc24a', 4); on(157, '#3fc0b0', 5);
  for (let x = 110; x <= 184; x++) { const y = Math.round(deck(x)), e = Math.sqrt(Math.max(0, 1 - ((x - 147) / 25) ** 2)), arch = Math.round(31 - 8.6 * e);
    let pool = 0; for (const l of [123, 147, 171]) pool = Math.max(pool, 1 - Math.abs(x - l) / 15);
    for (let k = y; k < Math.min(HZ, Math.max(y + 3, arch)); k++) { const joint = k > y + 1 && mod(x + (k & 1) * 2, 5) === 0, ring = e > 0 && k >= arch - 1;
      let c = k === y ? '#f2cfa6' : ring ? '#d9a27c' : joint ? '#5a4058' : '#8a6470';
      g.px(x, k, mix(lit(c, x, k, k === y ? .8 : .62), ring ? '#ffc078' : '#e08a50', pool * (ring ? .55 : .38))); }
    // red railing: a lit handrail on posts, open between them
    const post = mod(x - 147, 5) === 0;
    g.px(x, y - 2, mix('#b8382e', '#ff8a50', clamp(pool)));
    if (post) { g.px(x, y - 1, '#a8322c'); g.px(x, y - 3, '#ffc07a'); }
  }
  for (const x of [123, 147, 171]) { const y = Math.round(deck(x)); g.glow(x, y + 3, 7, '#ff8a34', .5); g.px(x, y + 1, '#3a2030'); g.rect(x - 1, y + 2, 3, 2, '#ffb04a'); g.px(x, y + 2, '#fff6c8'); }
  // left landing: a rock and an old pine
  for (let x = 98; x < 118; x++) { const y0 = Math.round(28 - 2.6 * Math.sin((x - 97) / 21 * Math.PI)); for (let y = y0; y < HZ; y++) g.px(x, y, lit(y === y0 ? '#54788a' : '#2c4463', x, y, .62)); }
  const bark = lit('#76505a', 107, 22, .9), bark2 = lit('#4a3344', 107, 22, .8);
  g.line(109, 26, 107, 21, bark2); g.line(108, 26, 106, 21, bark); g.line(107, 21, 109, 16, bark); g.line(106, 22, 102, 21, bark); g.line(108, 20, 113, 19, bark);
  for (const [px, py, r] of [[101, 21, 4], [114, 19, 4], [106, 17, 4], [110, 14, 4]]) for (let i = -r; i <= r; i++) { const e = Math.abs(i);
    if (e < r) g.px(px + i, py + 1, lit('#153a40', px + i, py + 1, .85)); g.px(px + i, py, lit(mod(i + py, 3) ? '#24594f' : '#1b4848', px + i, py, .95)); if (e < r) g.px(px + i, py - 1, lit(i < 1 ? '#5fa88c' : '#357a68', px + i, py - 1, .95)); if (e < r - 1) g.px(px + i, py - 2, lit(i < 1 ? '#9ed4b4' : '#5a9f88', px + i, py - 2, .9)); }
}
function water(g, t) {
  const src = g.buf.slice();
  const S = (x, y, k) => src[(clamp(y, 0, HZ - 1) * 232 + clamp(x, 0, 231)) * 3 + k];
  for (let y = HZ; y < 42; y++) { const d = y - HZ, sy = HZ - 1 - d * 2;
    for (let x = 0; x < 232; x++) {
      const wob = Math.round(Math.sin(y * 2.3 + t * .9 + noise(x / 9, y) * 3) * (.4 + d * .13)), n = noise(x / (5 + d) - t * .12, y * 1.7 + t * .16);
      const c = [0, 0, 0]; for (let k = 0; k < 3; k++) { const a = S(x + wob, sy, k), b = S(x + wob, sy - 1, k); c[k] = Math.max(a, b) * .6 + (a + b) * .2; }
      const warm = clamp((c[0] - c[2]) / 120), f = mix(mul(c, [.42, .5, .62]), mul(c, [.92, .8, .7]), warm);
      g.px(x, y, mix(f, '#0c1c44', .12 + d * .025)); if (n > .66) g.add(x, y, '#5f86bd', (n - .66) * .9); else if (n < .3) g.px(x, y, '#081434', (.3 - n) * 1.2);
    } }
  for (let x = 0; x < 232; x++) { const k = .22 + .3 * noise(x / 15 - t * .06, 40); g.px(x, HZ, '#9db9de', k * .7); g.px(x, HZ - 1, '#0f2246', x < 98 ? .45 : 0); }
}
// the story: a child fills a paper lantern, lets it go, waves, and starts another
function story(t) { const s = mod(t, STORY), up = s - 13, bob = Math.sin(t * .8) > 0 ? 0 : 1;
  const heat = smooth(3, 10, s), lift = up > 0 ? up * up / (up + 5) * 2.6 : 0;
  return { s, bob, heat, open: .3 + .7 * smooth(3, 11, s), x: BOATX + 1 + (up > 0 ? Math.sin(up * .45) * 2.2 + up * .35 : 0), y: 25 + bob * (up > 0 ? 0 : 1) + 12 * (1 - smooth(0, 3, s)) - lift }; }
function boat(g, t, st) {
  const X = BOATX, Y = 36 + st.bob, dn = st.bob;
  // reflection first
  for (let i = -15; i <= 15; i++) for (let j = 0; j < 4; j++) { const w = Math.round(Math.sin(t * 1.1 + j * 1.9)); if (Math.abs(i) < 14 - j * 2.2) g.px(X + i + w, Y + 2 + j, '#0a1230', .72 - j * .15); }
  const lampY = Y - 11; for (let j = 0; j < 5; j++) { const w = Math.sin(t * 1.3 + j * 2) * .9; for (let e = -1; e <= 1; e++) g.px(X + 19 + e + w, 38 + j, '#ffa84a', (e ? .3 : .75) - j * .09); }
  const gl = st.heat * clamp((st.y + 12) / 34); for (let j = 0; j < 4; j++) { const w = Math.sin(t * 1.2 + j * 1.8) * 1.3; for (let e = -4; e <= 4; e++) g.px(st.x + e + w, 38 + j, Math.abs(e) < 2 ? '#ffc060' : '#f07a34', gl * (.75 - j * .1) * (1 - Math.abs(e) / 6)); }
  // boatman, conical hat, long pole
  const bx = X - 10, by = Y - 2, reach = Math.round(Math.sin(t * .5) * 1);
  g.line(bx - 5 + reach, Y + 3, bx - 1 + reach, by - 12, lit('#a07a55', bx, by - 6, .7));
  for (let j = 0; j < 6; j++) for (let i = 0; i < (j < 3 ? 4 : 3); i++) g.px(bx + i, by - j, lit(j === 3 ? '#c98a3e' : i === 0 ? '#33518a' : '#4468a6', bx + i, by - j, .7));
  g.px(bx - 1, by - 5, lit('#4468a6', bx, by - 5, .7)); g.px(bx - 1 + (reach > 0 ? 1 : 0), by - 6, lit('#e8b98d', bx, by - 6, .8));
  g.rect(bx + 1, by - 7, 3, 2, lit('#eebf94', bx + 2, by - 7, .8)); g.px(bx + 3, by - 6, lit('#efe9e0', bx + 3, by - 6, .8));
  g.rect(bx - 1, by - 8, 7, 1, lit('#d9b36a', bx + 2, by - 8, .7)); g.rect(bx + 1, by - 9, 3, 1, lit('#f0cf86', bx + 2, by - 9, .75)); g.px(bx + 2, by - 10, lit('#f7dfa0', bx + 2, by - 10, .8));
  // child
  const kx = X, ky = Y - 2, held = st.s < 13, wave = !held && st.s < 25, hop = st.s > 13 && st.s < 14.2 ? Math.round(Math.sin((st.s - 13) / 1.2 * Math.PI)) : 0, K = ky - hop;
  g.rect(kx, K - 3, 3, 4, lit('#d8404e', kx + 1, K - 2, .72)); g.px(kx, K - 1, lit('#a02a40', kx, K, .7)); g.rect(kx, K - 6, 3, 3, lit('#f6c79c', kx + 1, K - 5, .8)); g.rect(kx, K - 7, 3, 1, lit('#3a2338', kx + 1, K - 6, .9)); g.px(kx, K - 6, lit('#3a2338', kx, K - 6, .9)); g.px(kx - 1, K - 7, lit('#3a2338', kx, K - 7, .9)); g.px(kx + 2, K - 5, '#4a2230');
  const ay = held ? Math.max(-8, Math.round(st.y - K) + 1) : 0, sk = lit('#f6c79c', kx, K - 6, .8);
  const arm = (sx, top) => { for (let j = -3; j >= top; j--) g.px(sx, K + j, j < -4 ? sk : lit('#d8404e', kx, K + j, .75)); };
  if (held) { arm(kx - 1, Math.min(-3, ay)); arm(kx + 3, Math.min(-3, ay)); }
  else if (wave) { const wv = Math.sin(t * 5) > 0 ? 1 : 0; arm(kx - 1, -3); g.px(kx + 3, K - 4, lit('#d8404e', kx, K, .75)); g.px(kx + 3 + wv, K - 5, sk); g.px(kx + 3 + wv, K - 6, sk); }
  else { g.px(kx - 1, K - 2, lit('#a02a40', kx, K, .75)); g.px(kx + 3, K - 2, lit('#d8404e', kx, K, .75)); }
  // cat near the prow; its head follows the lantern
  const cx = X + 8, cy = Y - 2, look = st.s > 13 && st.s < 30, col = lit('#f1e4d6', cx, cy - 1, .75), pat = lit('#e08a3c', cx, cy - 1, .75);
  g.rect(cx, cy - 2, 3, 3, col); g.px(cx, cy - 2, pat); g.px(cx, cy - 1, pat);
  const hx = cx + (look ? 0 : 1), hy = cy - 5; g.rect(hx, hy + 1, 3, 2, col); g.px(hx, hy, pat); g.px(hx + 2, hy, pat); g.px(hx, hy + 1, pat); g.px(hx + (look ? 0 : 2), hy + (look ? 1 : 2), '#3a2430');
  const tw = Math.sin(t * 1.1); g.px(cx - 1, cy, pat); g.px(cx - 2, cy - (tw > 0 ? 1 : 0), pat); g.px(cx - 2, cy - 1 - (tw > 0 ? 1 : 0), col);
  // a little brazier keeps them company
  g.glow(X - 3, Y - 3, 7, '#ff9038', .35); g.px(X - 3, Y - 3, '#fff0b0'); g.px(X - 3, Y - 4, '#ffb04a', .75 + .2 * Math.sin(t * 2.2)); g.px(X - 4, Y - 2, '#b0603a'); g.px(X - 3, Y - 2, '#d98a4a'); g.px(X - 2, Y - 2, '#b0603a');
  // hull
  for (let i = -16; i <= 18; i++) { const e = Math.abs(i - 1) / 17, top = Math.round(Y - 1 - 4 * e ** 4), bot = Math.round(Y + 2 - 3.6 * e ** 3);
    for (let y = top; y <= bot; y++) g.px(X + i, y, lit(y === top ? '#e0a066' : y === top + 1 ? '#8c4f38' : y === bot ? '#43283c' : mod(i, 7) === 0 ? '#5a3338' : '#74413a', X + i, y, .62)); }
  // prow lamp on a bent stick
  g.line(X + 17, Y - 5, X + 17, Y - 12, lit('#9a7350', X + 17, Y - 8, .7)); g.px(X + 18, Y - 13, lit('#9a7350', X + 18, Y - 12, .8)); const sw = Math.round(Math.sin(t * .8) * .8); g.px(X + 19, Y - 12, '#7a4a34');
  g.rect(X + 18 + (sw > 0 ? 1 : 0), Y - 11, 3, 3, '#ffb54e'); g.px(X + 19 + (sw > 0 ? 1 : 0), Y - 10, '#fff6cf');
}
function candles(g, t) {
  for (let i = 0; i < 11; i++) { const row = i % 3, y = [31, 34, 39][row], x = mod(rand(i, 71) * 244 - t * (.35 + row * .22), 244) - 6;
    const b = Math.sin(t * .9 + i * 2) > .2 ? 1 : 0, Y = y + (row ? b : 0), dim = .45 + .55 * smooth(20, 70, x);
    g.glow(x, Y, 4 + row * 1.6, '#ff9a48', .45 * dim);
    if (row) { g.px(x - 1, Y + 1, '#f08aa0', dim); g.px(x, Y + 1, '#ffd0c4', dim); g.px(x + 1, Y + 1, '#d8607f', dim); if (row === 2) { g.px(x - 2, Y, '#f5a0b0', dim); g.px(x + 2, Y, '#c9527a', dim); } }
    g.px(x, Y, '#fff0b8', dim); if (row === 2) g.px(x, Y - 1, '#ffc060', dim);
    for (let j = 2; j < 4 + row; j++) g.px(x + Math.round(Math.sin(t + j * 2 + i) * .8), Y + j, '#ffa850', (.45 - j * .07) * dim); }
}
PX.scenes.lanterns_b = { title: 'Festival of lanterns', note: 'A child sets a lantern free', levels: 44, draw(g, t) {
  const st = story(t), big = [];
  if (st.y > -32) big.push({ x: st.x, y: st.y, w: 9, h: 11, heat: st.heat, open: st.open, mark: 1, own: true });
  for (let i = 0; i < 3; i++) { const T = 68, q = t / T + i / 3 + .1, k = Math.floor(q), u = q - k, y = 68 - u * 98; big.push({ x: [120, 188, 98][i] + 8 * (rand(i, k + 9) - .5) + u * 6 + 2.5 * Math.sin(t * .3 + i * 2), y, w: [9, 7, 7][i], h: [11, 9, 9][i], heat: 1, open: 1, mark: i % 3 }); }
  L = big.map(b => [b.x, b.y - 4, 30, b.heat * 1.0]); L.push([BOATX - 3, 32, 15, .85], [BOATX + 19, 26, 31, 1], [207, 24, 34, .5], [147, 24, 12, .5], [123, 27, 10, .5], [171, 27, 10, .5]);
  const bigs = (y0, y1, own) => { for (const b of big) { if (!!b.own !== own) continue; const f = b.heat * (.96 + .04 * Math.sin(t * 1.6 + b.x)); if (b.y > -30 && b.y < 70) { glowClip(g, b.x, b.y - 4, 21, '#ff7e2e', .5 * f, y0, y1); lantern(g, b.x, b.y, b.w, b.h, b.heat, b.mark, y0, y1, b.open); } } };
  sky(g, t); range(g); swarm(g, t, 0); ridges(g, t); koi(g, t); swarm(g, t, 1); walker(g, t); pagoda(g, t); bridge(g, t);
  bigs(0, HZ, false); water(g, t); candles(g, t); bigs(HZ, 42, false); bigs(0, 42, true);
  g.glow(BOATX + 19, 26, 14, '#ff9038', .5); boat(g, t, st);
} }; })();
