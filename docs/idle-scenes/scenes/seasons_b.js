// One tree, four seasons: a girl on a swing, her dog, and one patch of ground that is a flower, a leaf pile and a snowman in turn.
(() => { const { C, clamp, smooth, mix, mul, mod, rand, noise, fbm, ramp } = PX;
const W = 232, H = 42, TAU = Math.PI * 2, YEAR = 60;
// ---- time helpers: everything is keyed on the 60 s year ----
// periodic keyframes [[time, value|array]...], eased between keys
const key = (ks, t) => { t = mod(t, YEAR); const n = ks.length; let i = n - 1; while (i >= 0 && ks[i][0] > t) i--; const a = ks[(i + n) % n], b = ks[(i + 1) % n], ta = i < 0 ? a[0] - YEAR : a[0], tb = i === n - 1 ? b[0] + YEAR : b[0], u = smooth(ta, tb, t); return typeof a[1] === 'number' ? a[1] + (b[1] - a[1]) * u : a[1].map((v, k) => v + (b[1][k] - v) * u); };
const cols = ks => ks.map(([t, c]) => [t, typeof c === 'string' ? C(c) : c]);
// seasonal value: holds, then melts into the next over 4 s around each boundary (0, 15, 30, 45)
const season = (v, t) => { const p = mod(t, YEAR) / 15, i = Math.floor(p + .13), u = smooth(i - .13, i + .13, p), a = v[(i + 3) % 4], b = v[i % 4]; return typeof b === 'string' || Array.isArray(b) ? mix(a, b, u) : a + (b - a) * u; };
// ---- light through the year: two evenings, one in summer and one in winter ----
const SKY = [
  cols([[3, '#5b9bd8'], [12, '#4f97dc'], [18, '#2b7fd2'], [21, '#2b78c8'], [25.5, '#1d2a66'], [28, '#1b2356'], [33, '#5c7fb0'], [41, '#5f7fa8'], [47, '#7891b4'], [50, '#6f88b0'], [54.5, '#141d47'], [57.5, '#141d47']]),
  cols([[3, '#a3cdec'], [12, '#9accf0'], [18, '#62b2ea'], [21, '#7dbbe6'], [25.5, '#7a4f93'], [28, '#4d3f86'], [33, '#d9b79a'], [41, '#d8b592'], [47, '#aebfd3'], [50, '#a9b7d2'], [54.5, '#34487f'], [57.5, '#3a4a84']]),
  cols([[3, '#ffe6d6'], [12, '#f1f1e4'], [18, '#d2f0ea'], [21, '#ffe9b8'], [25.5, '#ff9a62'], [28, '#c96a78'], [33, '#ffdc96'], [41, '#ffd08a'], [47, '#e6ebf1'], [50, '#f3dcd8'], [54.5, '#8f7fae'], [57.5, '#d99aa6']])];
const AMB = [[3, [1, .97, .98]], [12, [1, 1, 1]], [21, [1.04, 1, .93]], [25.5, [.66, .56, .74]], [28, [.44, .48, .76]], [33, [1.04, .95, .86]], [41, [1.04, .94, .84]], [47, [.93, .97, 1.02]], [50, [.92, .92, 1]], [54.5, [.46, .56, .88]], [57.5, [.5, .57, .88]]];
const DARK = [[3, 0], [22.5, 0], [26.5, 1], [28.5, 1], [32, 0], [50.5, 0], [54.5, 1], [57.5, 1]];
const SUNY = [[3, 11], [14, 6], [20, 7], [27.5, 34], [28.5, 34], [35, 12], [42, 13], [48, 15], [54, 34], [57, 34]];
const SUNC = cols([[3, '#fff2d8'], [18, '#fffbe0'], [24, '#ffd08a'], [28, '#ff9a60'], [35, '#ffe7a8'], [46, '#fff4e4'], [53, '#ffc0a0']]);
// ---- the tree ----
const wood = new Float32Array(W * H).fill(-1), thick = new Float32Array(W * H);
const stamp = (x, y, w, dx, dy) => { const steep = Math.abs(dy) > Math.abs(dx) * .8, n = Math.max(1, Math.round(w)); for (let k = 0; k < n; k++) { const o = k - (n - 1) / 2, X = Math.round(steep ? x + o : x), Y = Math.round(steep ? y : y + o); if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const i = Y * W + X; if (thick[i] <= n) { thick[i] = n; wood[i] = n === 1 ? .45 : k / (n - 1); } } };
const limb = (pts, w0, w1) => { const N = pts.length - 1; for (let s = 0; s < N; s++) { const p = pts[Math.max(0, s - 1)], a = pts[s], b = pts[s + 1], q = pts[Math.min(N, s + 2)], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 1.5); for (let i = 0; i <= n; i++) { const u = i / n, cr = k => .5 * (2 * a[k] + (b[k] - p[k]) * u + (2 * p[k] - 5 * a[k] + 4 * b[k] - q[k]) * u * u + (3 * a[k] - p[k] - 3 * b[k] + q[k]) * u * u * u); stamp(cr(0), cr(1), w0 + (w1 - w0) * (s + u) / N, b[0] - a[0], b[1] - a[1]); } } };
[[[[152, 37], [156, 33], [157, 27], [156, 22]], 5, 5], [[[164, 37], [160, 33], [159, 27], [160, 21]], 5, 4], [[[158, 37], [158, 30], [158, 22]], 5, 6],
 [[[157, 24], [148, 19], [136, 18], [124, 17], [113, 14]], 4, 1], [[[156, 22], [150, 15], [141, 11], [133, 7]], 3, 1], [[[158, 23], [157, 14], [153, 7], [151, 2]], 4, 1],
 [[[160, 22], [166, 14], [170, 8], [172, 2]], 3, 1], [[[160, 24], [170, 18], [182, 16], [194, 15], [204, 13]], 4, 1], [[[172, 17], [180, 11], [189, 7]], 2, 1],
 [[[136, 18], [128, 13], [121, 9]], 2, 1], [[[126, 17], [118, 18], [111, 19]], 1, 1], [[[150, 15], [146, 8], [142, 3]], 2, 1], [[[157, 14], [162, 8], [163, 2]], 1.6, 1], [[[166, 14], [174, 12], [181, 5]], 1.6, 1],
 [[[182, 16], [192, 11], [199, 8]], 1.6, 1], [[[190, 15], [199, 18], [205, 18]], 1, 1], [[[141, 11], [134, 12], [129, 10]], 1, 1], [[[143, 18], [138, 14], [131, 15]], 1, 1], [[[153, 7], [148, 5], [146, 1]], 1, 1], [[[170, 8], [176, 7], [177, 2]], 1, 1], [[[133, 7], [130, 4]], 1, 1], [[[133, 7], [126, 6]], 1, 1], [[[189, 7], [192, 4]], 1, 1], [[[121, 9], [116, 8]], 1, 1]].forEach(a => limb(...a));
// leaf clusters, back to front: x, y, radius
const PUFF = [[122, 13, 7], [139, 9, 9], [157, 8, 10], [176, 9, 9], [193, 13, 7.5], [116, 16, 5], [201, 17, 5], [148, 14, 6], [168, 15, 6],
  [110, 17, 4], [207, 18, 4], [129, 16, 5.5], [185, 17, 5.5], [141, 16, 5], [174, 17, 4.6], [120, 11, 5], [196, 11, 5], [131, 8, 6], [187, 8, 5.5], [161, 11, 6.5], [150, 9, 6], [177, 10, 5.5], [142, 5, 5.5], [168, 5, 6], [155, 4, 5.5], [125, 17, 3.6], [191, 18, 3.6], [138, 12, 4.5], [170, 11, 4.4]];
const LEAF = [['#7a3560', '#b45582', '#e384a6', '#f8b3c6', '#ffe4e6'], ['#123a34', '#1d5c3c', '#378445', '#74b04c', '#c0dc6c'], ['#5e1f28', '#9c3024', '#d85c22', '#f29a30', '#ffd968']].map(r => r.map(C));
const GOLD = ['#7a3a1c', '#b8621c', '#e8962a', '#fbc548', '#fff09a'].map(C);
// how far each leaf has turned (0 blossom, 1 green, 2 autumn) and how many leaves are up
const TURN = [[13, 0], [19, 1], [28.5, 1], [35.5, 2], [58, 2], [59, 2]], FULL = [[0, .02], [5, 1.02], [37, 1.02], [41, .8], [47, -.02], [58, -.02]];
// ---- land ----
const hillY = new Float32Array(W), bare = new Float32Array(W * H);
for (let x = 0; x < W; x++) hillY[x] = Math.round(35 - 1.6 * Math.exp(-(((x - 158) / 16) ** 2)) + 9 * smooth(112, 66, x) + 5 * smooth(196, 240, x) + .8 * (noise(x / 9, 4) - .5));
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) bare[y * W + x] = .7 * noise(x / 2.6, y / 1.6 + 50) + .3 * rand(x, y);
const GRASS = [['#a9d86a', '#c4e070', '#e0b04e', '#b9a878'], ['#6fb457', '#58a048', '#b98238', '#8f8468'], ['#3f8450', '#2f743e', '#7c5230', '#625c5a']];
const FAR = ['#7fa9cc', '#5f9dbd', '#a48c98', '#93a5c2'], MID = ['#8cc480', '#5fa95c', '#cf9a4c', '#a3a08c'], FIELD = ['#b9d47c', '#d9cf62', '#a8743c', '#97917e'];
const HOUSE = [[52, 30, 4], [57, 31, 5], [63, 29, 4], [74, 30, 5], [80, 31, 4], [68, 32, 5]];
// ---- people: the girl faces the valley (left) ----
const GIRL = ['..hhhh.', '.hhhhhh', '.sehhhh', '.sssh.r', '..cccc.', '.sscCc.', '..cccC.', 'pppccC.'];
const LEGS = [['pp.....', 'b......'], ['.p.....', '.b.....'], ['..p....', '..bb...']];
const HAT = { straw: ['..www..', '.wwwww.', 'vwwwwwv'], wool: ['...o...', '..aaaa.', '.aaaaaa', '.nnnnnn'] };
const DOG = { sit: ['.kk....', 'wekk...', 'nwkk...', '..ww...', '..wkk..', '..wwkk.', '..w.wkk'], run: [['.kk......', 'wekk.....', 'nwkkkkkk.', '..wwwkkw.', '.ww...wk.', 'w......w.'], ['.kk......', 'wekk.....', 'nwkkkkkk.', '..wwwkkw.', '..ww.wk..', '...w.w...']], lie: ['.........', '.kk..kkk.', 'wdkkkkkkk', 'nwwwwwwkk'] };
const DOGC = { k: '#a8602f', w: '#fff3df', e: '#2a1a1c', n: '#2a1a1c', d: '#6b3a22' };

PX.scenes.seasons_b = { title: 'The Swing Tree', note: 'A girl, a dog, one whole year', levels: 44, draw(g, t0) {
  const t = mod(t0, YEAR), amb = key(AMB, t), dark = key(DARK, t), snowNow = key([[0, .9], [3.5, 0], [45, 0], [50, 1], [57.5, 1]], t);
  const lit = c => mul(c, amb), near = amb.map(v => v + (1 - v) * .28);
  const put = (x, y, rows, k, o = {}) => g.sprite(x, y, rows, k, { tint: near, ...o });
  // sky, stars, sun, moon
  const sk = SKY.map(k => key(k, t)); for (let y = 0; y < H; y++) { const c = ramp(sk, clamp(y / 27)); for (let x = 0; x < W; x++) g.px(x, y, c); }
  if (dark > 0) for (let i = 0; i < 46; i++) { const y = rand(i, 1) ** 1.5 * 21; g.add(rand(i) * W, y, '#dfe6ff', dark * (1 - y / 24) * (.55 + .2 * Math.sin(TAU * t / 60 * (9 + i % 7) + i))); }
  const sunX = 76, sunY = key(SUNY, t), sunC = key(SUNC, t);
  g.glow(sunX, sunY, 34, sunC, .3 * smooth(34, 24, sunY)); g.glow(sunX, sunY, 11, sunC, .4 * smooth(34, 24, sunY)); g.disc(sunX, sunY, 4.3, sunC);
  const moon = smooth(52, 55, t) * smooth(60, 57.5, t); if (moon > 0) { g.glow(66, 9, 17, '#9db4e8', .32 * moon); for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) if (x * x + y * y <= 17 && (x - 2.4) ** 2 + (y + 1.4) ** 2 > 12) g.px(66 + x, 9 + y, '#fff6dc', moon); }
  // clouds: a flat-bottomed heap of discs, wraps off screen
  const cl = mix(mul('#ffffff', amb), sk[2], .25), cs = mix(cl, sk[1], .6);
  for (let i = 0; i < 4; i++) { const cx = Math.floor(mod(i * 77 + 20 + t0 * (.55 + i * .06), W + 50) - 25), cy = [9, 15, 6, 13][i], s = [1, .7, .8, .9][i];
    for (let y = -7; y <= 0; y++) for (let x = -15; x <= 15; x++) { let top = 9; [[-8, 0, 3.6], [-2, -1, 5.4], [5, 0, 4.4], [10, 0, 2.6]].forEach(([a, b, r]) => { const d = (r * s) ** 2 - (x - a * s) ** 2; if (d > 0) top = Math.min(top, b - Math.sqrt(d)); }); if (y >= top) g.px(cx + x, cy + y, y < top + 2 ? cl : cs, .8 - .45 * dark); } }
  // three ranges behind the valley, each paler with distance, mist pooling at their feet
  const far = lit(season(FAR, t)), mid = lit(season(MID, t)), haze = mix(sk[2], sk[1], .25);
  const R0 = mix(far, sk[1], .2), R1 = mix(mix(far, mid, .45), haze, .1), R2 = mul(mix(mid, far, .15), .9);
  const snowC = lit('#f4f8ff'), snowS = lit('#c2d0ea');
  for (let x = 0; x < W; x++) {
    const peak = u => 1 - Math.abs(2 * noise(u / 27 + 3, 7) - 1);
    const h0 = Math.round(24.5 - 12 * peak(x) ** 1.4 - 2.2 * noise(x / 7, 3)), h1 = Math.round(22 - 2.4 * Math.sin(x / 14 + .6) - 1.1 * Math.sin(x / 6.3 + 2)), h2 = Math.round(25 - 1.4 * Math.sin(x / 10 + 4) - .7 * Math.sin(x / 4.7) - (noise(x / 1.6, 18) > .6 ? 1 : 0));
    for (let y = h0; y < h1; y++) { const d = y - h0, face = smooth(-.04, .04, peak(x + 2 + d * 1.4) - peak(x + d * 1.4)); // slanted spurs
      let c = mix(R0, sunC, face * .2); const cap = smooth(.6, -.4, d - (h0 < 19 ? 1.6 : 0) - 1.6 * noise(x / 2, 9) - 2.5 * snowNow) * Math.max(h0 < 19 ? 1 : 0, snowNow);
      c = mix(c, mix(mix(snowS, snowC, face), sk[2], .15), cap); g.px(x, y, mix(c, haze, smooth(16, 24, y) * .55)); }
    const rim = (h, c, snowK) => mix(mix(c, sunC, .22), snowC, snowNow * snowK);
    for (let y = h1; y < h2; y++) { const d = y - h1; let c = mix(R1, mix(snowS, sk[1], .5), snowNow * .55); if (!d) c = rim(h1, c, .6); g.px(x, y, mix(c, haze, smooth(1, 5, d) * .4)); }
    for (let y = h2; y < 29; y++) { const d = y - h2, tree = noise(x / 1.3, y / 1.2 + 40) > .62; let c = tree ? mul(R2, .86 - .2 * snowNow) : R2; c = mix(c, mix(snowS, sk[1], .1), snowNow * (tree ? 0 : .75)); if (!d) c = rim(h2, c, .7); g.px(x, y, c); } }
  for (let x = 0; x < W; x++) { const T = t + (x - 90) * .018, a = lit(season(MID, T)), b = lit(season(FIELD, T)), sn = key([[0, 1], [3, 0], [45, 0], [49, 1], [57, 1]], T), top = Math.round(26.6 + 1.6 * noise(x / 17, 21)), sno = lit('#e9f1fb'), sns = lit('#c3d3ea');
    for (let y = top; y < H; y++) { if (y >= hillY[x]) break; const f = Math.floor((x + (y - 26) * 2.2) / (9 + (y - 26) * 1.4)), k = Math.floor(Math.sqrt((y - 25) * 2.2)), q = rand(f, k), c = mix(q > .55 ? b : a, sk[2], .3 - (y - 26) * .018), hedge = y === top && noise(x / 9, 31) > .62; g.px(x, y, mix(hedge ? mul(a, .86) : c, hedge || q > .55 ? sns : sno, sn * .95)); } }
  // river: comes down from the hills, widens to the lower left, freezes in winter
  const ice = key([[0, 1], [3, 0], [46, 0], [50, 1], [57, 1]], t), water = mix(sk[1], lit('#4f9fd0'), .45), iceC = lit('#d6ecf6');
  for (let y = 27; y < H; y++) { const v = (y - 27) / 14, c = 92 - 58 * v + 13 * Math.sin(v * 7.5), w = 1 + 7.5 * v; for (let x = Math.floor(c - w); x <= c + w; x++) { if (y >= hillY[x]) continue; const edge = x < c - w + 1, gl = Math.sin(x * .9 + y * 2.3 + TAU * t / 60 * 24 + 3 * noise(x / 3, y)); g.px(x, y, mix(mix(edge ? mul(water, .78) : water, sunC, !edge && gl > .72 ? .55 : .05), edge ? mul(iceC, .84) : rand(x >> 2, y) > .86 ? mix(iceC, '#ffffff', .5) : iceC, ice)); } }
  // summer sailing boat, winter skaters
  const boat = smooth(14, 17, t) * smooth(30, 27, t); if (boat > 0) { const x = 38 + 4 * Math.sin(TAU * t / 60), y = 38; g.line(x, y - 4, x, y - 1, lit('#fffaf0'), boat); g.line(x + 1, y - 3, x + 1, y - 1, lit('#ffe0c0'), boat); g.px(x + 2, y - 1, lit('#ffe0c0'), boat); g.rect(x - 1, y, 4, 1, lit('#a2402f'), boat); }
  const sk8 = smooth(49, 51, t) * smooth(60, 58, t); if (sk8 > 0) for (let i = 0; i < 2; i++) { const a = TAU * t / 6 + i * 2.6, x = 39 + 5 * Math.cos(a), y = 38 + 1.4 * Math.sin(a); g.px(x, y - 2, lit('#5a3a30'), sk8); g.px(x, y - 1, lit(i ? '#d8473f' : '#2f6fb0'), sk8); g.px(x, y, lit('#2b3350'), sk8); }
  // village
  const vs = key([[0, 1], [3, 0], [45, 0], [49, 1], [57, 1]], t), glowW = mix(lit('#4b4a60'), '#ffd070', Math.max(dark, vs));
  const house = (x, y, w, r) => { g.rect(x, y - 1, w, 2, mix(lit('#f3e2c6'), lit('#b98a78'), vs)); g.rect(x + w - 1, y - 1, 1, 2, lit('#cbb39c')); g.rect(x, y - 2, w, 1, mix(lit(r), lit('#8f4a48'), vs)); g.rect(x + 1, y - 3, w - 2, 1, mix(lit(mix(r, '#ffffff', .15)), lit('#f6faff'), vs)); g.px(x + 1, y, glowW); if (w > 4) g.px(x + 3, y, glowW); g.glow(x + 2, y, 5, '#ffa850', .3 * Math.max(dark, vs * .5)); };
  g.rect(70, 24, 2, 7, lit('#f3e2c6')); g.px(71, 27, lit('#cbb39c')); g.rect(70, 23, 2, 1, mix(lit('#5b6f92'), lit('#f6faff'), vs)); g.px(70, 22, lit('#5b6f92')); g.px(70, 26, glowW);
  HOUSE.forEach(([x, y, w], i) => house(x, y, w, ['#c9503c', '#b8473f', '#d06a3f'][i % 3]));
  const smoke = key([[2, 0], [30, 0], [36, .3], [46, .6], [58, .6]], t); for (let k = 0; k < 2; k++) for (let i = 0; i < 6; i++) { const a = mod(t / 7.5 + i / 6 + k * .4, 1), x = [60, 77][k] + a * 5 + Math.sin(a * 6) * .8, y = [28, 27][k] - a * 9; g.px(x, y, mix(sk[2], '#ffffff', .4), smoke * smooth(0, .1, a) * (1 - a)); }
  // the hill
  const cvr = key([[0, .9], [4, -.1], [45, -.1], [50, 1.1], [57, 1.1]], t), carpet = key([[2, 0], [32, 0], [41, .85], [47, .85], [50, 0]], t), petals = key([[4, 0], [11, .5], [16, .3], [20, 0], [58, 0]], t), wind = TAU * t / 60;
  for (let x = 0; x < W; x++) { const T = t + (x - 150) * .02, c0 = lit(season(GRASS[0], T)), c1 = lit(season(GRASS[1], T)), c2 = lit(season(GRASS[2], T)), hy = hillY[x], shade = smooth(66, 30, Math.abs(x - 164)) * .3;
    for (let y = hy; y < H; y++) { const d = y - hy, i = y * W + x; let c = d < 1 ? c0 : d < 3 + 1.5 * noise(x / 5, 8) ? c1 : mix(c1, c2, clamp((d - 1) / 4)); c = mul(c, 1 - shade * (d < 1 ? .5 : 1));
      const under = smooth(60, 34, Math.abs(x - 158)); if (d < 5 && bare[i] < carpet * under * .72 + .12 * carpet) c = lit(LEAF[2][2 + Math.floor(rand(x, y) * 3)]); else if (d < 5 && rand(x, y + 90) < petals * under * .5) c = lit(d < 2 ? '#ffd3dc' : '#eda0b8');
      const sn = smooth(-.08, .08, cvr - bare[i] - d * .02); if (sn > 0) c = mix(c, lit(d < 1 ? '#ffffff' : mix('#e6effa', '#a9bfe0', clamp(d / 6 + shade))), sn); g.px(x, y, c); }
    if (rand(x, 60) > .62 && cvr < .8) { const a = smooth(.8, .2, cvr); g.px(x + (Math.sin(wind * 12 + x * .13) > .55 ? 1 : 0), hy - 1, mul(c0, .9), a); }
    if (rand(x, 61) > .88) { const a = key([[0, 0], [4, 0], [8, 1], [20, 1], [31, 0], [58, 0]], T); g.px(x, hy - 1, lit(['#ffffff', '#ffd84a', '#f07aa0', '#a78bea'][x & 3]), a); } }
  // wood, with a snow line along every upper edge
  for (let y = 0; y < H; y++) for (let x = 100; x < 212; x++) { const i = y * W + x, s = wood[i]; if (s < 0 || y > hillY[x] + 1) continue; const big = thick[i] > 2, bark = big && noise(x * .9, y / 3.2 + 9) > .62 ? -.18 : 0, tone = clamp(1 - s + bark); g.px(x, y, lit(ramp(['#35202e', '#553444', '#7d5148', '#b08058'], tone)));
    if (y && wood[i - W] < 0 && cvr > 0 && y < 34) g.px(x, big ? y : y - (rand(x >> 1, y) > .35 ? 1 : 0), lit('#f8fbff'), smooth(.1 + rand(x, y) * .4, .7 + rand(x, y) * .3, cvr)); }
  g.disc(158, 28, 1.3, lit('#2a1826')); // the hollow; an owl keeps it at night
  const owl = dark * (Math.sin(TAU * t / 5) > .96 ? 0 : 1); g.px(157, 28, '#ffd45a', owl); g.px(159, 28, '#ffd45a', owl);
  // leaves
  const turn = key(TURN, t), full = key(FULL, t), leaf = [0, 1, 2].map(k => LEAF[k].map(lit)), gold = GOLD.map(lit);
  if (full > 0) PUFF.forEach(([px, py, r], n) => { const sx = Math.round(.9 * Math.sin(TAU * t / 6 - px * .05 + n * .2) * smooth(6, 45, Math.abs(px - 158) + (20 - py))), cx = px + sx, pr = rand(n, 5);
    for (let y = Math.max(0, Math.floor(py - r - 1)); y <= py + r + 1; y++) for (let x = Math.floor(cx - r - 1); x <= cx + r + 1; x++) { const dx = x - cx, dy = y - py, d = Math.sqrt(dx * dx + dy * dy * 1.25) / (r * (1 + .1 * Math.sin(Math.atan2(dy, dx) * 5 + n * 2))); if (d > 1) continue;
      const lx = x - sx, q = .75 * noise(lx / 1.9 + n * 7, y / 1.7) + .25 * pr; if (q > full * .8 + .1 * (full > 1 ? 1 : 0) + (full > 1 ? .3 : 0)) continue;
      const gust = .1 * Math.sin(TAU * t / 7.5 - x * .11 + y * .1), l = .47 + .42 * (-dx * .62 - dy * .85) / r + .2 * (12 - py) / 12 - .0022 * (px - 158) + .3 * (noise(lx / 1.6, y / 1.3 + 70) - .5) + gust * .5 - (d > .84 && dy + dx * .4 > 0 ? .2 : 0), k = clamp(Math.floor(l * 5), 0, 4);
      const th = .55 * pr + .45 * noise(lx / 2, y / 2 + 33), a = Math.min(1, Math.floor(turn)), u = smooth(th * .8, th * .8 + .2, turn - a); g.px(x, y, mix(leaf[a][k], a ? (pr > .62 ? gold[k] : leaf[2][k]) : leaf[1][k], u)); } });
  // the lantern on the long limb, lit on the two evenings
  const lx = 141, ly = 23; g.line(lx, 19, lx, 21, lit('#3a2630')); g.rect(lx - 1, ly - 1, 3, 3, mix(lit('#c8553c'), '#ffce6a', dark)); g.px(lx, ly, mix(lit('#e07a4a'), '#fff6cf', dark)); g.px(lx, ly - 2, lit('#3a2630')); g.px(lx, ly + 2, lit('#3a2630'));
  if (dark > 0) g.glow(lx, ly + 2, 25, '#ff9a48', dark * (.42 + .03 * Math.sin(TAU * t / 3)));
  // ---- the patch: flower, sunflower, leaf pile, snowman ----
  const PX0 = 190, gy = hillY[PX0], stalk = key([[3, 0], [9, 5], [15, 6], [20, 10], [29, 10], [34, 0], [58, 0]], t);
  if (stalk > .5) { const hx = PX0 + Math.round(Math.sin(TAU * t / 6) * stalk / 11), hy = Math.round(gy - stalk), sun = smooth(14, 19, t), op = smooth(5, 9, t); g.line(PX0, gy, hx, hy, lit('#3f8a45')); if (stalk > 4) { g.px(PX0 - 1, gy - 2, lit('#6fbc55')); g.px(PX0 + 1, gy - 3, lit('#6fbc55')); g.px(PX0 + 2, gy - 4, lit('#6fbc55'), sun); }
    g.disc(hx, hy, 1.2, lit(mix('#ff7f9e', '#ffc93a', sun)), op); if (sun > 0) { g.sprite(hx - 3, hy - 3, ['.y.y.y.', '..yyy..', 'yyybyyy', '.ybbby.', 'yyybyyy', '..ooo..', '.o.o.o.'], { y: '#ffd95a', o: '#f0a828', b: '#6a3a20' }, { tint: amb, a: sun }); } }
  const pile = key([[30, 0], [37.5, 6], [46, 6], [50, 0], [58, 0]], t), hit = smooth(39.1, 39.4, t) * smooth(43.4, 40, t), pileX = PX0;
  const heap = front => { if (pile > .4) for (let x = -10; x <= 10; x++) { const h = pile * (1 - (x / 10.5) ** 2) - hit * 1.5 * Math.exp(-x * x / 9), n = Math.round(h + noise(x / 1.5, 77)); for (let y = 0; y < n; y++) { if (front && y > n - 1) continue; const s = clamp(Math.floor((y / pile * .7 - x * .025 + .5 * noise(x / 1.4 + 9, y / 1.2)) * 5), 0, 4); g.px(pileX + x, gy - y, mix(lit(rand(x >> 1, y) > .6 ? GOLD[s] : LEAF[2][s]), lit(y === n - 1 ? '#ffffff' : '#d5e2f3'), smooth(bare[(30 - y) * W + pileX + x] * .6, bare[(30 - y) * W + pileX + x] * .6 + .3, cvr))); } } };
  // ---- the dog ----
  const swing = Math.sin(TAU * t / 3), HOME = 128, SIDE = 172; let D = { x: HOME, pose: 'sit', flip: false, up: 0 };
  const run = (a, b, x0, x1) => { D = { x: x0 + (x1 - x0) * clamp((t - a) / (b - a)), pose: 'run', flip: x1 > x0, up: Math.abs(Math.sin(t * 9)) > .7 ? 1 : 0 }; };
  if (t < 2.5) D = { x: SIDE, pose: 'sit', flip: true, up: 0 }; else if (t < 4.7) run(2.5, 4.7, SIDE, HOME + 4); else if (t < 16) D.x = HOME + 4; else if (t < 31) D = { x: HOME + 4, pose: 'lie', up: 0 }; else if (t < 36.4) D = { x: HOME + 4, pose: 'sit', flip: t > 34.6, up: 0 }; else if (t < 38.4) run(36.4, 38.4, HOME + 4, 174);
  else if (t < 39.2) { const u = (t - 38.4) / .8; D = { x: 174 + 12 * u, pose: 'run', flip: true, up: 9 * 4 * u * (1 - u) * .8 + 2 * u, leap: 1 }; } else if (t < 40.6) D = null; else if (t < 43.4) D = { x: 187, pose: 'peek', flip: true, up: 0 };
  else if (t < 44.1) { const u = (t - 43.4) / .7; D = { x: 186 - 14 * u, pose: 'run', flip: false, up: 20 * u * (1 - u) + 3 * (1 - u), leap: 1 }; } else D = { x: SIDE, pose: 'sit', flip: t > 45, up: 0 };
  const dog = () => { if (!D) return; const x = Math.round(D.x), y0 = hillY[clamp(x + 3, 0, W - 1)] - Math.round(D.up), rows = D.pose === 'run' ? DOG.run[D.leap ? 0 : Math.floor(t * 7) % 2] : DOG[D.pose === 'peek' ? 'sit' : D.pose];
    if (D.pose === 'peek') { const r = Math.round(6 * smooth(40.6, 41, t)); put(x, gy - 1 - r, rows.slice(0, 5), DOGC, { flip: true }); g.px(x + 4, gy - 2 - r, lit('#ff7a2a'), r > 5 ? 1 : 0); g.px(x + 5, gy - 2 - r, lit('#ffc040'), r > 5 ? 1 : 0); return; }
    put(x, y0 - rows.length, rows, DOGC, { flip: D.flip }); const w = rows[0].length, X = c => D.flip ? x + w - 1 - c : x + c, ty = y0 - rows.length;
    if (D.pose === 'sit') { const wag = Math.sin(TAU * t * 1.5) > 0 ? 1 : 0; g.px(X(7), y0 - 2 - wag, mul(DOGC.k, near)); g.px(X(8), y0 - 3 - wag, mul(DOGC.w, near)); const sc = smooth(46, 48, t) + smooth(2.5, 0, t); g.rect(Math.min(X(2), X(4)), ty + 3, 3, 1, mul('#2f9c8c', near), sc); g.px(X(4), ty + 4, mul('#2f9c8c', near), sc); }
    if (D.pose === 'run') { g.px(X(8), ty + 1, mul(DOGC.k, near)); g.px(X(9), ty, mul(DOGC.w, near)); }
    if (D.pose === 'lie' && Math.sin(TAU * t / 3) > 0) g.rect(x + 5, ty, 3, 1, mul(DOGC.k, near)); };
  const man = smooth(47.5, 52.5, t) + smooth(3.6, 0, t) * (t < 5 ? 1 : 0), inPile = D && (D.pose === 'peek' || D.leap && t > 39.05 && t < 39.2);
  if (inPile) { dog(); heap(); } else { heap(); }
  if (man > .04) { const m = Math.min(1, man), w = lit('#ffffff'), s = lit('#b4c8e6'), ball = (cy, r) => r > .5 && g.disc(PX0, cy, r, (u, v) => u * .7 + v * .7 > .35 ? s : w), r1 = 4.3 * smooth(0, .5, m), r2 = 3.2 * smooth(.4, .85, m), y1 = gy - r1 + 1, y2 = y1 - r1 - r2 + 1.6; ball(y1, r1); ball(y2, r2); const f = smooth(.85, 1, m), hy = Math.round(y2), tip = Math.round(2.4 * smooth(55.2, 55.6, t) * smooth(56.8, 56.4, t));
    if (f > 0) { const blink = Math.abs(t - 54.2) < .1; if (!blink) { g.px(PX0 - 2, hy - 1, '#22253c', f); g.px(PX0, hy - 1, '#22253c', f); } g.rect(PX0 - 4, hy, 3, 1, mul('#ff8a2e', near), f); g.rect(PX0 - 2, hy + 2, 5, 1, mul('#d6403c', near), f); g.rect(PX0 + 2, hy + 3, 1, 3, mul('#b43236', near), f); g.rect(PX0 - 3, hy - 3 - tip, 7, 1, mul('#3a3450', near), f); g.rect(PX0 - 2, hy - 6 - tip, 5, 3, mul('#3a3450', near), f); g.rect(PX0 - 2, hy - 4 - tip, 5, 1, mul('#d6403c', near), f); g.line(PX0 + 4, gy - 5, PX0 + 7, gy - 8 - tip, mul('#5b3a34', near), f); g.line(PX0 - 4, gy - 5, PX0 - 6, gy - 6, mul('#5b3a34', near), f); } }
  // leaves thrown up when the dog lands
  if (t > 39.1 && t < 41.5) for (let i = 0; i < 26; i++) { const a = t - 39.15, vx = (rand(i, 40) - .5) * 22, vy = 9 + rand(i, 41) * 13, x = PX0 + vx * (1 - Math.exp(-a * 1.5)) / 1.2, y = gy - 5 - vy * a + 13 * a * a; if (a > 0 && y < gy) g.px(x, y, lit([LEAF[2][3], LEAF[2][2], GOLD[3]][i % 3])); }
  if (!inPile) dog();
  // ---- the swing ----
  const amp = key([[2, .25], [6, .5], [15, .42], [22, .3], [28, .16], [36, .36], [45, .2], [50, .08], [58, .1]], t), ang = amp * swing, ax = 119, ay = 17, L = 15, bx = ax + Math.sin(ang) * L, by = ay + Math.cos(ang) * L, vel = Math.cos(TAU * t / 3) * amp, X = Math.round(bx), Y = Math.round(by);
  const rope = lit('#e9cf9c'); g.line(ax - 1, ay, X - 2, Y, mul(rope, .75)); 
  g.rect(X - 3, Y, 7, 1, mul('#8a5434', near));
  const hair = '#7a3b2a', K = { h: hair, r: hair, s: '#ffd2ae', e: '#33202c', c: season(['#ffd23f', '#38b6c8', '#7d4fa0', '#d93a3f'], t), C: season(['#e0a22c', '#2690ac', '#5d3884', '#aa2836'], t), p: season(['#4f79c4', '#ffd2ae', '#4a5078', '#3a4670'], t), b: season(['#e0453c', '#f4efe2', '#7b4630', '#6b3e34'], t) };
  const lean = vel > .12 ? 1 : 0; put(X - 3, Y - 8, GIRL, K); g.px(X + 4, Y - 5 + (vel > 0 ? 1 : 0), mul(hair, near)); put(X - 4 + 0, Y, LEGS[swing < -.35 && amp > .15 ? 0 : swing > .35 && amp > .15 ? 2 : 1].slice(0, 2), K);
  const hs = smooth(15, 18, t) * smooth(31, 28.5, t), hw = smooth(44.5, 47.5, t) + smooth(3, 0, t), sc = smooth(30, 33, t) + smooth(3, 0, t); put(X - 3, Y - 10, HAT.straw, { w: '#ffe39a', v: '#e2b45c' }, { a: hs }); if (hs > 0) g.rect(X - 2, Y - 8, 5, 1, mul('#e2574c', near), hs * .9); put(X - 3, Y - 11, HAT.wool, { o: '#ffffff', a: '#2f9c8c', n: '#f4f4f0' }, { a: Math.min(1, hw) });
  if (sc > 0) { const c = mul(season(['#2f9c8c', '#ee7a2c', '#ee7a2c', '#f5f1e6'], t), near), w = vel > .08 ? -1 : vel < -.08 ? 1 : 0; g.rect(X - 1, Y - 4, 4, 1, c, sc); g.px(X + 3, Y - 4 - w, c, sc); g.px(X + 4, Y - 4 - w, c, sc); }
  g.line(ax + 1, ay, X + 1, Y - 1, rope); g.px(X, Y - 3, mul('#ffd2ae', near)); void lean;
  // ---- the air ----
  // falling petals and leaves: the season is judged when each leaves the tree, so none fade in the air
  for (let i = 0; i < 46; i++) { const P = i % 2 ? 7.5 : 10, ph = t / P + rand(i, 11), c = Math.floor(ph), a = ph - c, born = mod(t - a * P, YEAR), n = c * 97 % 600 + i * 1000, fall = born < 13 && born > 3.5 ? .5 : born < 17 && born > 3 ? .8 : born > 32 && born < 46 ? .95 : 0; if (rand(i, 12) > fall) continue;
    const x0 = 112 + 92 * rand(i, 13), y0 = 10 + 8 * rand(i, 14), x = x0 + a * (16 + 14 * rand(i, 15)) + 2.6 * Math.sin(a * 11 + i), y = y0 + a * 36; if (x >= W || y >= hillY[Math.floor(x)] + 2) continue; void n;
    const c1 = born < 20 ? ['#ffe4ea', '#f9aec4'] : [LEAF[2][3], i % 3 ? '#e2602a' : GOLD[3]], f = Math.sin(a * 22 + i) > 0; g.px(x, y, lit(c1[+f])); if (f && born > 20) g.px(x + 1, y, lit(c1[0])); }
  // butterfly: from the flower to the dog's nose and up into the blossom
  if (t > 7.5 && t < 15) { const p = key([[7.5, [190, 30]], [8.5, [184, 24]], [10, [158, 23]], [11, [131, 26.4]], [13, [131, 26.4]], [14, [138, 20]], [15, [146, 11]], [16, [146, 11]]], t), rest = t > 11 && t < 13, a = smooth(7.5, 8, t) * smooth(15, 14.6, t), x = p[0] + (rest ? 0 : 1.5 * Math.sin(t * 5)), y = p[1] + (rest ? 0 : 1.4 * Math.sin(t * 7)), o = Math.sin(t * (rest ? 5 : 17)) > 0; g.px(x, y, '#5a4a9a', a); g.px(x - 1, y - 1, '#8f7cf0', a); if (o) { g.px(x + 1, y - 1, '#b9a8ff', a); } else g.px(x, y - 1, '#b9a8ff', a); }
  // fireflies
  const ff = smooth(23, 25.5, t) * smooth(31, 28.5, t); if (ff > 0) for (let i = 0; i < 20; i++) { const x = 88 + 138 * rand(i, 20) + 5 * Math.sin(TAU * t / 60 * (5 + i % 4) + i), y = 21 + 13 * rand(i, 21) + 2.5 * Math.sin(TAU * t / 60 * (7 + i % 5) + i * 2), b = ff * smooth(-.4, .7, Math.sin(TAU * t / 60 * (14 + i % 6) + i * 1.7)); g.glow(x, y, 3.6, '#b8e84a', .5 * b); g.px(x, y, '#f8ffb0', b); }
  // snow, far and near
  for (let i = 0; i < 110; i++) { const nr = i % 4 === 0, P = nr ? 6 : 10, ph = t / P + rand(i, 30), a = ph - Math.floor(ph), born = mod(t - a * P, YEAR); if (rand(i, 31) > smooth(41, 46, born) * smooth(56, 52, born)) continue; const y = -1 + a * 44, x = mod(rand(i, 32) * W + a * 14 + 2 * Math.sin(a * 9 + i), W), xi = Math.floor(x); if (y > hillY[xi] + (nr ? 5 : 0)) continue; g.px(x, y, mix(lit('#ffffff'), '#ffffff', .35), nr ? 1 : .65); }
} }; })();
