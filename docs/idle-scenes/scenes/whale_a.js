(() => { const { C, clamp, smooth, mix, mul, mod, rand, noise, ramp } = PX;
const SX = 211, SY = 24;                       // the low sun
const SKY = ['#12163f', '#262662', '#553a80', '#a04f86', '#e3786f', '#ffb469', '#ffd98c'];

// ---------- clouds: rows of shaded puffs, hashed per cell so they scroll for ever ----------
const LAYERS = [ // y: foot of the bank, up: how high its towers climb
  { s: 1, y: 36, up: 10, gap: 4, r: 2.6, v: .5, lit: '#ffd0a0', mid: '#e08a8c', dark: '#a8668f', haze: .25 },
  { s: 2, y: 41, up: 9, gap: 5, r: 3.2, v: 1.7, lit: '#ffb98a', mid: '#ad5c8b', dark: '#563c7e', haze: 0 },
  { s: 3, y: 46, up: 9, gap: 6, r: 4, v: 4.2, lit: '#f2907f', mid: '#5b3b7b', dark: '#232354', haze: 0, rim: '#ffb596' },
];
function clouds(g, t, L, shadow) {
  const off = t * L.v, first = Math.floor((off - 10) / L.gap) - 1, last = Math.ceil((off + g.w + 10) / L.gap) + 1, puffs = [];
  for (let i = first; i <= last; i++) {
    const h = L.up * smooth(.2, .85, noise(i * L.gap / 19, L.s * 31));
    for (let k = 0; k < 3; k++) { const r = L.r * (.75 + .75 * rand(i, L.s * 7 + k)) * (1 + k * .2); puffs.push([(i + rand(i, L.s * 3 + k)) * L.gap - off, L.y - h * [1, .55, .1][k] + rand(i, L.s * 5 + k) * 1.5, r]); }
  }
  const lit = C(L.lit), mid = C(L.mid), dark = C(L.dark), top = Math.floor(L.y - L.up - L.r * 2);
  const best = new Float32Array(g.w * (g.h - top)).fill(-99), shade = new Float32Array(best.length), cov = new Float32Array(best.length);
  for (const [cx, cy, r] of puffs) for (let y = Math.max(top, Math.floor(cy - r - 1)); y < g.h; y++) for (let x = Math.max(0, Math.floor(cx - r - 1)); x <= Math.min(g.w - 1, cx + r + 1); x++) {
    const dx = (x + .5 - cx) / r, dy = Math.min(0, (y + .5 - cy) / r), d = Math.sqrt(dx * dx + dy * dy), a = clamp((1 - d) * r + .5), i = (y - top) * g.w + x;
    if (a > cov[i]) cov[i] = a;
    const z = Math.sqrt(Math.max(0, 1 - d * d)) * r + cy * .9;
    if (a > 0 && z > best[i]) { best[i] = z; const sx = clamp((SX - x) / 60, -1, 1); const up = -(y + .5 - cy) / r; shade[i] = (up * .8 + dx * sx * .5) * smooth(-.5, .5, up) - Math.max(0, y - L.y + 2) * .05; }
  }
  const crest = new Float32Array(g.w).fill(99);   // soft height of the bank in each column
  for (let x = 0; x < g.w; x++) for (let y = Math.max(0, top); y < g.h; y++) { const a = cov[(y - top) * g.w + x]; if (a > 0) { crest[x] = y + 1 - a; break; } }
  for (let y = Math.max(0, top); y < g.h; y++) for (let x = 0; x < g.w; x++) {
    const i = (y - top) * g.w + x, a = cov[i]; if (a <= 0) continue;
    const near = Math.exp(-Math.abs(x - SX) / 70), deep = y + .5 - crest[x], form = smooth(10, 2, deep), s = shade[i] * (.25 + .75 * form) + near * .16 + .2 * smooth(3, .5, deep) - .06;
    let c = s > .42 ? mix(mid, lit, clamp((s - .42) / .4) * (.45 + .55 * near)) : mix(dark, mid, clamp(s / .42) * (.35 + .65 * form));
    if (L.rim) c = mix(c, L.rim, smooth(2.6, .4, deep) * (.3 + .5 * near) * smooth(20, 70, x));
    if (shadow) c = mix(c, "#3d2c68", .42 * Math.exp(-(((x - 128) / 46) ** 2)) * smooth(30, 36, y));
    g.px(x, y, L.haze ? mix(c, '#f09a86', L.haze) : c, a);
  }
}

// ---------- whale ----------
const TOP = [[0, .3], [.025, 2.2], [.09, 4.1], [.2, 6.2], [.36, 7.6], [.52, 7], [.68, 5], [.84, 2.9], [1, 1.7]];
const BOT = [[0, .5], [.025, 3.2], [.08, 5.8], [.17, 8], [.3, 8.8], [.45, 7.6], [.62, 5.2], [.8, 2.9], [1, 1.5]];
const curve = (k, u) => { let i = 0; while (i < k.length - 2 && u > k[i + 1][0]) i++; const a = k[i], b = k[i + 1], p = k[Math.max(0, i - 1)], n = k[Math.min(k.length - 1, i + 2)], h = b[0] - a[0], s = clamp((u - a[0]) / h), m0 = (b[1] - p[1]) / (b[0] - p[0] || 1) * h, m1 = (n[1] - a[1]) / (n[0] - a[0] || 1) * h, s2 = s * s, s3 = s2 * s; return (2 * s3 - 3 * s2 + 1) * a[1] + (s3 - 2 * s2 + s) * m0 + (3 * s2 - 2 * s3) * b[1] + (s3 - s2) * m1; };
// a tapering limb along a curve; col(s, side) gives its colour, side -1..1 across it
function limb(g, p, wid, col) {
  const n = 18, q = []; for (let i = 0; i <= n; i++) { const s = i / n, r = 1 - s; q.push([r * r * p[0] + 2 * r * s * p[2] + s * s * p[4], r * r * p[1] + 2 * r * s * p[3] + s * s * p[5], wid(s)]); }
  const x0 = Math.min(p[0], p[2], p[4]) - 4, x1 = Math.max(p[0], p[2], p[4]) + 4, y0 = Math.min(p[1], p[3], p[5]) - 4, y1 = Math.max(p[1], p[3], p[5]) + 4;
  for (let y = Math.floor(y0); y <= y1; y++) for (let x = Math.floor(x0); x <= x1; x++) {
    let b = 9, bi = 0; for (let i = 0; i <= n; i++) { const dx = x + .5 - q[i][0], dy = y + .5 - q[i][1], d = Math.sqrt(dx * dx + dy * dy) - q[i][2]; if (d < b) { b = d; bi = i; } }
    if (b < .5) g.px(x, y, col(bi / n, clamp((y + .5 - q[bi][1]) / (q[bi][2] + .01), -1, 1)), clamp(.5 - b));
  }
}
function whale(g, t, o) {
  const { x: nose, y: base, L, k, haze } = o, big = k === 1, hz = c => haze ? mix(c, '#d9808a', haze) : c;
  const w = big ? .9 : 1.4;                  // tail beat, radians a second
  const mid = u => base + k * (1.1 * Math.sin(t * w * .5) - 10 * Math.pow(Math.max(0, u - .52) / .48, 2.1) + (.35 + 4.4 * u * u) * Math.sin(t * w - u * 2.6) + 1.2 * smooth(.25, 0, u));
  const top = u => mid(u) - k * (curve(TOP, u) + 2.6 * smooth(.835, .79, u) * smooth(.70, .78, u));
  const bot = u => mid(u) + k * curve(BOT, u);
  if (o.behind) o.behind(u => top(u), nose, L);
  // flukes
  const ex = nose - L, ey = mid(1), beat = Math.cos(t * w - 2.6) * 2.2 * k;
  const fw = s => k * (1.3 + 2.9 * Math.sin(Math.PI * Math.min(1, s * .85 + .1)) * (1 - s * .5) - 1.1 * s);
  limb(g, [ex + 2 * k, ey, ex + 4 * k, ey - 6 * k, ex + 13 * k, ey - 7 * k + beat], s => fw(s) * .85, (s, v) => hz(mix('#2f4273', '#9384b0', clamp(-v * .4 + s * .6))));
  limb(g, [ex + 2 * k, ey, ex - 6 * k, ey - 6 * k, ex - 13 * k, ey - .5 * k + beat], fw, (s, v) => hz(v > .25 ? '#d98d8b' : mix('#33477a', '#5d74a4', clamp(.3 - v * .6))));
  // body, column by column
  for (let x = Math.floor(nose - L); x <= nose; x++) {
    const u = (nose - x - .5) / L; if (u < 0 || u > 1) continue;
    const a = top(u), b = bot(u), H = b - a, m = mid(u), front = smooth(.5, 0, u);
    for (let y = Math.floor(a); y <= b; y++) {
      const al = clamp(y + 1 - a) * clamp(b - y); if (al <= 0) continue;
      const v = (y + .5 - a) / H;                // 0 back .. 1 belly
      const line = .54 + .16 * smooth(.04, .2, u) * smooth(.5, .2, u) - .1 * smooth(.02, 0, u) + .16 * smooth(.5, .95, u);
      let c;
      if (v < line) {
        c = ramp(['#22315f', '#30477a', '#46609a', '#6d78a8'], v / line);
        c = mix(c, '#d08a90', front * .32 * smooth(.1, .9, v));
        if (big) { const sp = rand(x - 7, Math.round(y - m) + 40); if (sp > .93 && v > .16) c = mix(c, '#a9bfe0', .36); }
      } else {
        const w2 = (v - line) / (1 - line);
        c = ramp(['#c58592', '#f0b79a', '#ffdcae', '#ffe9bd'], w2 * .8 + front * .3);
        c = mix(c, '#8d6a96', .5 * smooth(.45, .85, u));
        if (big && u > .035 && u < .56) { const gr = Math.floor((v - line) * H * (1 + .15 * u)); if (gr % 2 === 1) c = mix(c, '#a05f7c', .55 * smooth(.56, .42, u)); }
      }
      if (b - y < 1.6) c = mix(c, '#fff0b8', .55 * smooth(.8, .1, u));
      if (y - a < 1) c = mix(c, '#8fa6dc', .35);
      g.px(x, y, hz(c), al);
    }
  }
  const at = (u, v) => [nose - u * L, top(u) + v * (bot(u) - top(u))];
  if (big) {
    for (let x = 0; x < 24; x++) { const u = .012 + x / L, p = at(u, .5 + .17 * smooth(.03, .2, u)); g.px(p[0], p[1], '#3a2c55', .8); }  // mouth
    const [ix, iy] = at(.205, .47), ph = mod(t, 7.3), lid = smooth(.0, .16, ph) * smooth(.5, .3, ph);
    g.rect(ix - 1, iy - 1, 3, 3, '#7d8fbd', .55); g.rect(ix, iy, 2, 2, '#141631'); g.px(ix + 1, iy, '#fff3d2'); g.rect(ix, iy, 2, 1, '#6377a8', lid); g.rect(ix, iy + 1, 2, 1, '#2a2f58', lid);
  }
  else g.px(...at(.22, .5), '#141631', .9);
  // near fin
  const [fx, fy] = at(.3, .74), sw = Math.sin(t * w * .8 + .6);
  limb(g, [fx, fy, fx - 7 * k, fy + (7 + 1.5 * sw) * k, fx - 21 * k, fy + (6.5 + 4 * sw) * k], s => k * (2.5 - 1.9 * s * s), (s, v) => hz(v > .3 ? '#f0a98f' : v < -.4 ? '#6980b0' : '#354a7d'));
}

// ---------- village ----------
const KEY = { c: '#5b3f5c', r: '#8c3b52', R: '#c9584f', t: '#2f5f78', T: '#4c95a0', y: '#8a5a3f', Y: '#d8924c', a: '#8f6a80', b: '#c99a90', s: '#ffd5a0', w: '#ffc23a', W: '#ffd97a', d: '#4b2f45', g: '#24605a', G: '#4f9a66', H: '#c3c466', k: '#4a3144', m: '#7c86a8' };
const HOUSES = [ // [u along the back, rows]; sky shows between neighbours
  [.672, ['.gG.', 'gGGH', 'gGHH', '.gH.', '.k..']],
  [.643, ['....Yc..', '...yYc..', '..yyYY..', '.yyyYYY.', 'yyyyYYYY', '.abbbbs.', '.wbabws.', '.wbdbws.']],
  [.464, ['..rR....', '.crRR...', '.crRRR..', '.rrRRRR.', 'rrrRRRRR', '.abbbbs.', '.wbaabw.', '.wbddbw.']],
  [.366, ['...t..', '..tT..', '.ttTT.', 'ttTTTT', '.abbs.', '.awbs.', '.awbs.', '.abbs.', '.abbs.', '.awbs.', '.abbs.', '.abds.']],
  [.286, ['....Yc..', '..yyYY..', '.yyyYYY.', 'yyyyYYYY', '.abbbbs.', '.wbabws.', '.wbdbws.']],
  [.19, ['.gGH.', 'gGGHH', 'ggGHH', '.gGH.', '..k..']],
];
function village(g, t, top, nose, L) {
  const X = u => Math.round(nose - u * L), Y = u => Math.round(top(u));
  // chimney smoke, streaming astern
  for (const [u, h, s] of [[.6, 8, 0], [.423, 8, 3], [.246, 7, 6]]) for (let i = 0; i < 11; i++) {
    const a = mod(t * .12 + i / 11 + s * .13, 1), x = X(u) - a * 15, y = Y(u) - h - 5 * Math.sqrt(a) + Math.sin(a * 7 + t * .5 + s) * 1.1 * a, r = .7 + a * 1.3;
    for (let yy = Math.floor(y - r); yy <= y + r; yy++) for (let xx = Math.floor(x - r); xx <= x + r; xx++) { const d = Math.sqrt((xx + .5 - x) ** 2 + (yy + .5 - y) ** 2); g.px(xx, yy, '#e8b7b4', clamp(r - d + .5) * .5 * smooth(0, .1, a) * (1 - a)); }
  }
  // windmill
  const mx = X(.53), my = Y(.53) - 1; g.sprite(mx - 2, my - 7, ['.yY..', '.aYs.', '.abs.', '.abs.', '.aws.', 'aabss', 'aabss', 'aabss', 'aabss', 'aabss'], KEY);
  for (let b = 0; b < 4; b++) { const A = t * .55 + b * Math.PI / 2, cx = Math.cos(A), sy = Math.sin(A); for (let i = 1; i <= 11; i++) { const r = i / 2; g.px(mx + .5 + cx * r, my - 5.5 + sy * r, '#ffe6bd', .85); if (r > 1.6) g.px(mx + .5 + cx * r - sy, my - 5.5 + sy * r + cx, '#d79a92', .6); } }
  for (const [u, rows] of HOUSES) {
    const x = X(u), y = Y(u + .02) - rows.length + 1; g.sprite(x, y, rows, KEY);
    rows.forEach((r, j) => [...r].forEach((ch, i) => { if (ch === 'w' || ch === 'W') g.glow(x + i, y + j, 3, '#ff7a20', .17 + .03 * Math.sin(t * 1.3 + u * 90)); }));
  }
}
function lanterns(g, t, top, nose, L) { // garland and turf, over the back
  for (let x = Math.round(nose - .67 * L); x < nose - .17 * L; x++) { const u = (nose - x - .5) / L, y = Math.round(top(u)), d = 1 + Math.round(2 * noise(x / 2.3, 5) * smooth(.17, .24, u) * smooth(.67, .6, u)); for (let j = 0; j < d; j++) g.px(x, y + j, j ? '#234a55' : mix('#4d8a62', '#c8b765', .5 * noise(x / 3, 9))); }
  for (const u of [.64, .575, .475, .415, .305, .245]) { const x = Math.round(nose - u * L), y = Math.round(top(u)); g.px(x, y + 2, '#3a2c44'); g.px(x, y + 3, '#ffcf5e'); g.glow(x, y + 3, 4.5, '#ff9a3c', .42 + .08 * Math.sin(t * 1.1 + u * 50)); }
}

PX.scenes.whale_a = { title: 'Village on a sky whale', note: 'A gentle giant carries home at dusk', levels: 30, draw(g, t) {
  // sky, warmed around the sun, with slow shafts of light
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
    const dx = x - SX, dy = (y - SY) * 1.7, d = Math.sqrt(dx * dx + dy * dy), near = Math.exp(-d / 48);
    let c = ramp(SKY, y / 36 * .76 + near * .36 - .05);
    if (y < SY + 1 && d > 6) { const an = Math.atan2(SY - y, -dx), ray = smooth(.48, .8, noise(an * 5 + t * .02, t * .04)) * smooth(SY + 1, SY - 6, y) * smooth(6, 22, d); c = [c[0] + 46 * ray * Math.exp(-d / 85), c[1] + 26 * ray * Math.exp(-d / 85), c[2] + 12 * ray * Math.exp(-d / 85)]; }
    g.px(x, y, c);
  }
  for (let i = 0; i < 44; i++) { const x = mod(i * .61803, 1) * 200, y = mod(i * .75488 + .3, 1) * 16; g.add(x, y, '#cdd6ff', (.22 + .4 * rand(i, 3)) * (1 - y / 17) * (1 - x / 260) * (.8 + .2 * Math.sin(t * .7 + i * 2))); }
  g.glow(101, 8, 17, '#8088dc', .3); g.disc(100.5, 7.5, 4.6, (u, v) => { const k = smooth(.75, 1.05, Math.hypot(u + .55, v + .3)); return mix('#4a4684', '#fff1dc', k); });   // moon
  g.glow(SX, SY, 30, '#ff9a4a', .5); g.disc(SX, SY, 6.2, (u, v) => mix('#fffbe0', '#ffd678', v * .5 + .5));
  clouds(g, t, LAYERS[0]);
  // a straggling flock, crossing once in a while
  const fly = mod(t + 40, 70) * 4.2; for (let i = 0; i < 6; i++) { const x = 250 - fly + Math.abs(i - 2) * 5 + rand(i, 60) * 2, y = 9 + (i - 2) * 1.7 + Math.sin(t * .4 + i) * .8, f = Math.sin(t * 5 + i * 1.7) * smooth(-.3, .5, Math.sin(t * .6 + i)); g.px(x, y, '#2b2450', .9); g.px(x - 1, y - (f > .2 ? 1 : 0), '#2b2450', .75); g.px(x + 1, y - (f > .2 ? 1 : 0), '#2b2450', .75); }
  clouds(g, t, LAYERS[1], true);
  whale(g, t + 1.3, { x: 80 + 3 * Math.sin(t * .05), y: 27 + 1 * Math.sin(t * .17), L: 29, k: .34, haze: .08 });   // her calf, in front of the mid bank so it never sinks into it
  let tp; whale(g, t, { x: 191, y: 23.5, L: 112, k: 1, haze: 0, behind: (top, n, L) => { tp = [top, n, L]; village(g, t, top, n, L); } });
  lanterns(g, t, ...tp);
  for (let i = 0; i < 16; i++) { const p = mod(t * .035 + rand(i, 70), 1), x = 200 - p * 130 + rand(i, 71) * 20, y = 6 + rand(i, 72) * 26 + Math.sin(t * .5 + i * 2) * 1.5; g.add(x, y, '#ffb45e', .55 * Math.sin(Math.PI * p) * (.7 + .3 * Math.sin(t * .9 + i))); }
  clouds(g, t, LAYERS[2]);
} };
})();
