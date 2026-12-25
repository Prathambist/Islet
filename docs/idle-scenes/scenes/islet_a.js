// The tiny islet: one 48 s day (0 dawn, 12 noon, 24 dusk, 36 midnight).
(() => { const { C, clamp, smooth, mix, mod, rand, noise, fbm, ramp } = PX;
const BX = 64, DAY = 48, HZ = 27, TAU = Math.PI * 2, W = 232, H = 42;
// [time, sky top, sky mid, sky low, cloud shade, cloud light, deep water, ambient light]
const KEYS = [
  [0, '#38488c', '#a4709f', '#ffb184', '#75629c', '#ffc7a2', '#2c4a78', '#8f7f9e'],
  [3.5, '#3f83cc', '#8fc4e2', '#ffe3b4', '#8fa9d0', '#fff1d8', '#1f6d9c', '#9aa8bc'],
  [12, '#1c6ec6', '#4fb0ea', '#bdeef2', '#8dbfe6', '#ffffff', '#0f6fae', '#a4bccc'],
  [19, '#3472be', '#8eb4cc', '#ffdc92', '#8d93bd', '#ffeab8', '#20648f', '#a89f9c'],
  [22.3, '#3d3f8e', '#c9607f', '#ffa04e', '#7a4a86', '#ffb06a', '#3b4275', '#8c6a80'],
  [25, '#231f5c', '#83437f', '#f4776a', '#43306e', '#e0727c', '#2a2c60', '#574a78'],
  [28.5, '#0d1440', '#282a68', '#6a4680', '#1c2050', '#4e4a86', '#121c48', '#30406e'],
  [36, '#050a22', '#0c1d48', '#1e4672', '#0f1f48', '#41639a', '#071634', '#283c68'],
  [43, '#0a1438', '#22316e', '#5a5890', '#1c2756', '#54609c', '#0e2048', '#324470'],
  [46, '#202c6c', '#6a5492', '#e88a88', '#4c4684', '#d98f98', '#1e3462', '#5e5c88'],
  [48]];
KEYS[10] = [48].concat(KEYS[0].slice(1));
const key = d => { let i = 0; while (i < 9 && d >= KEYS[i + 1][0]) i++; const a = KEYS[i], b = KEYS[i + 1], u = (d - a[0]) / (b[0] - a[0]); return a.slice(1).map((c, k) => mix(c, b[k + 1], u)); };
// clouds: [start x, base y, scale, speed px/s, seed]; lanes are wider than the strip, so they wrap out of sight
const LANE = W + 90, CLOUDS = [[25, 25, .8, .3, 1], [118, 26, 1, .3, 2], [196, 25, .7, .3, 3], [262, 26, 1.05, .3, 4], [66, 13, .8, .8, 5], [150, 9, .5, .8, 9], [250, 12, .9, .8, 7]];
const PUFFS = CLOUDS.map(([, , s, , n]) => Array.from({ length: 15 }, (_, i) => { const row = i < 8 ? 0 : i < 13 ? 1 : 2, m = [8, 5, 2][row], u = ((i - [0, 8, 13][row]) + .5) / m * 2 - 1, peak = (rand(n, 50) - .5) * 9, r = ([2.1, 2.7, 2.6][row] + 1.5 * rand(n, i)) * s; return [(u * [18, 9.5, 3.5][row] + peak * row * .5 + rand(i, n) * 2) * s, (-[.8, 4.1, 7.2][row] - rand(n, i + 20) * 1.5) * s, r]; }));
const shoreY = x => { const u = (x - 155) / 43; return Math.abs(u) >= 1 ? 0 : 30 + 3.6 * Math.sqrt(1 - u * u); };
const hill = x => 30 - 8.5 * Math.exp(-(((x - 172) / 15) ** 2)) - 5 * Math.exp(-(((x - 148) / 11) ** 2)) - .8 * noise(x * .7, 4);

const MILKY = Array.from({ length: W * 24 }, (_, i) => { const x = i % W, y = Math.floor(i / W), b = (y - 24 + (x - 20) * .13) / 6; return Math.exp(-b * b) * smooth(.35, .8, fbm(x / 11, y / 5 + 40, 3)); });

PX.scenes.islet_a = { title: 'The tiny islet', note: 'A whole day around one small island', levels: 44, draw(g, t) {
  const d = mod(t, DAY), [top, mid, low, cShade, cLight, deep, ambC] = key(d), elev = Math.sin(TAU * d / DAY);
  const night = smooth(-.12, -.6, elev) , lamp = smooth(.22, -.12, elev), amb = ambC.map(v => v / 200);
  const q = d > 36 ? (d - 48) / 24 : d / 24, qm = (d < 12 ? d + 24 : d - 24) / 24;
  const arc = q => [62 + 48 * q + 104 * q * q, 30 - 24 * Math.sin(Math.PI * q)], [sx, sy] = arc(q), [mx, my] = arc(qm);
  const day = smooth(0, .22, elev), moonUp = smooth(0, .3, -elev), warm = 1 - smooth(.1, .75, elev), sunC = mix('#fff6dc', '#ff9c48', warm), moonC = C('#bcd4ff');
  const dir = (x, y) => { const a = (x - 155) / 60, b = (y - 34) / 30, l = Math.hypot(a, b, .35); return [a / l, b / l]; }, sd = dir(sx, sy), md = dir(mx, my);
  const flick = .9 + .1 * Math.sin(t * 3.1) * Math.sin(t * 1.7 + 1);
  const bob = Math.round(Math.sin(t * .9) * .8), sway = Math.sin(t * .8) * .6 + Math.sin(t * .47 + 1) * .4;
  const LAMPS = [[139, 29, 21, 1.05 * flick, [1, .5, .18]], [175, 20, 13, .9, [1, .66, .28]], [102, 24, 13, 1, [1, .68, .3]], [BX + 13, 26 + bob, 13, 1.5, [1, .68, .3]]];
  const lampAt = (x, y) => { const o = [0, 0, 0]; if (lamp > 0) for (const [lx, ly, r, a, c] of LAMPS) { const k = 1 - Math.hypot(x - lx, (y - ly) * 1.2) / r; if (k > 0) for (let i = 0; i < 3; i++) o[i] += c[i] * k * k * a * lamp; } return o; };
  const lit = (x, y, c, nx = 0, ny = -.7) => { c = C(c); const s = Math.max(0, nx * sd[0] + ny * sd[1]) * day * .95, m = Math.max(0, nx * md[0] + ny * md[1]) * moonUp * .5, l = lampAt(x, y); return c.map((v, i) => v * (amb[i] + s * sunC[i] / 255 + m * moonC[i] / 255 + l[i])); };

  // --- sky
  const low1 = 1 - smooth(.15, .6, Math.abs(elev)), sunOn = smooth(-.3, .02, elev), rays = sunOn * low1;
  g.each((x, y) => { if (y >= HZ) return null;
    const v = y / (HZ - 1), c = v < .55 ? mix(top, mid, v / .55) : mix(mid, low, (v - .55) / .45);
    const dx = x - sx, dy = y - Math.min(sy, 30), r = Math.hypot(dx * .6, dy), h = sunOn * (Math.exp(-r / 14) * (.5 - .2 * low1) + Math.exp(-r / 4) * .2);
    const ray = rays * smooth(.42, .8, noise(Math.atan2(dy, dx) * 6 + 20, t * .05)) * Math.exp(-r / 32) * .34;
    const rm = Math.hypot(x - mx, y - my), hm = moonUp * (Math.exp(-rm / 9) * .28 + Math.exp(-rm / 30) * .12);
    return [c[0] + (h + ray) * sunC[0] + hm * 110, c[1] + (h + ray) * sunC[1] * .8 + hm * 150, c[2] + (h + ray) * sunC[2] * .55 + hm * 210]; });
  if (night > 0) {
    MILKY.forEach((k, i) => { if (k > .02) g.add(i % W, Math.floor(i / W), '#5a63b0', k * night * .55); });
    for (let i = 0; i < 95; i++) { const x = Math.floor(rand(i, 3) * W), y = Math.floor(rand(i, 4) ** 1.4 * 24), b = rand(i, 5) ** 3; if (Math.hypot(x - mx, y - my) < 7) continue;
      const a = night * (.22 + .75 * b) * (.82 + .18 * Math.sin(t * (.6 + rand(i, 6)) + i)); g.add(x, y, rand(i, 7) > .75 ? '#ffd9b0' : '#cfe0ff', a); if (b > .62) for (const [i1, j1] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) g.add(x + i1, y + j1, '#9fbcff', a * .28); }
    const s = (d - 33) / 1.5; if (s > 0 && s < 1) for (let i = 0; i < 16; i++) g.add(212 - s * 40 + i, 3 + s * 9 - i * .28, '#e6f0ff', Math.sin(s * Math.PI) * (1 - i / 16) * .9);
  }
  if (sy < 34) g.disc(sx, sy, 4.6, (u, v) => mix(mix('#ffffff', '#fff6c8', warm), mix('#fffbe0', '#ffb060', warm), v * .5 + .5));
  if (my < 34) g.disc(mx, my, 3.9, (u, v) => { const cr = noise(u * 2.4 + 5, v * 2.4 + 9) > .6 ? .84 : 1; return mix(low, ['#f6f3e2', '#dfe6f2'][u + v * .4 > .35 ? 1 : 0], (.25 + .75 * smooth(0, .3, -elev)) * cr); });

  // --- clouds, each puff shaded by whichever of sun or moon is up
  CLOUDS.forEach(([x0, by, s, sp], n) => { const cx = Math.floor(mod(x0 + t * sp, LANE) - 45), R = 24 * s, lx = (day >= moonUp ? sx : mx) - cx;
    const w = Math.max(day, moonUp), dirx = clamp(lx / 60, -1, 1) * w;
    for (let y = Math.floor(by - 14 * s); y <= by; y++) for (let x = cx - Math.ceil(R); x <= cx + R; x++) { let best = 0, nx = 0, ny = 0;
      for (const [px, py, r] of PUFFS[n]) { const u = (x + .5 - cx - px) / r, v = (y + .5 - by - py) / r, k = 1 - u * u - v * v; if (k > best) { best = k; nx = u; ny = v; } }
      if (best <= 0) continue; const hgt = (by - y) / (11 * s); let L = .2 + .42 * hgt - ny * .36 + nx * dirx * .36; L = Math.floor(clamp(L) * 6) / 5;
      const far = n < 4 ? .3 : 0; g.px(x, y, mix(mix(cShade, cLight, clamp(L)), low, far + (y >= by ? .25 : 0)), y >= by ? .55 : .94); } });

  // --- far islands and a sail on the horizon
  for (let x = 0; x < W; x++) { const a = 6.5 * Math.exp(-(((x - 33) / 11) ** 2)) + 3.6 * Math.exp(-(((x - 53) / 9) ** 2)) + 6 * Math.exp(-(((x - 226) / 10) ** 2)) - 1.6 + noise(x * .5, 8) * 1.2; for (let j = 0; j < a; j++) g.px(x, HZ - 1 - j, mix(mix(deep, cShade, .5), low, .28 - j * .03)); }
  { const x = Math.floor(mod(t * 1.1 + 30, W + 40) - 20), c = mix(cLight, low, .15); for (let j = 0; j < 5; j++) g.rect(x - Math.floor(j * .6), HZ - 6 + j, 1 + Math.floor(j * .6), 1, c); g.rect(x + 1, HZ - 4, 1, 3, cShade); g.rect(x - 3, HZ - 1, 6, 1, mix(deep, '#000000', .3)); }

  // --- sea: mirrored sky, lagoon, ripples, light path
  const src = g.buf.slice(0, W * HZ * 3), glowC = ambC.map((v, i) => v * [.2, 1.12, .98][i]);
  for (let y = HZ; y < H; y++) { const r = y - HZ, p = r / (H - HZ), f = .34 / (1 + r * .16);
    for (let x = 0; x < W; x++) { const n = noise(x * f * .55 + t * .22 + r * 9.7, r * 3.7 + t * .4);
      const xx = clamp(Math.floor(x + (n - .5) * (2 + r)), 0, W - 1), yy = clamp(Math.floor(HZ - 1 - r * 1.65), 0, HZ - 1), i = (yy * W + xx) * 3;
      let c = mix([src[i], src[i + 1], src[i + 2]], deep, .38 + .32 * p);
      const e = Math.hypot((x - 153) / 62, (y - 31.5) / 6.2), lag = smooth(1.08, .55, e + (n - .5) * .22); if (lag > 0) c = mix(c, glowC, lag * .72);
      const k = (n - .5) * (16 + 26 * (1 - Math.abs(p - .5))); c = [c[0] + k * amb[0], c[1] + k * amb[1], c[2] + k * amb[2]];
      if (r === 0) c = mix(c, low, .35); g.px(x, y, c);
      const s = noise(x * f * 1.5 + r * 5.3 - t * .15, t * .85 + r * 4.1), path = (X, wide, a, col) => { const u = (x - X) / (wide + r * 1.15), b = Math.exp(-u * u) * a * (smooth(.5, .72, s) + .16); if (b > .01) g.add(x, y, col, b); };
      if (sunOn > 0) path(sx, 4 + 5 * day, sunOn * (.5 + .35 * low1), sunC); if (moonUp > 0) path(mx, 3.5, moonUp * .68, moonC);
      const sp = smooth(.78, .9, s) * day * (1 - warm) * .3; if (sp > 0) g.add(x, y, '#ffffff', sp); } }

  // --- the islet. P draws and remembers which pixels belong to it, for the reflection
  const own = new Uint8Array(W * H), P = (x, y, c) => { x = Math.floor(x); y = Math.floor(y); if (x < 0 || y < 0 || x >= W || y >= H) return; own[y * W + x] = 1; g.px(x, y, c); };
  const Q = (x, y, c, nx, ny) => P(x, y, lit(Math.floor(x), Math.floor(y), c, nx, ny));
  const palm = (x0, y0, x1, y1, bend, L, seed) => { const cx = x1 + sway * L * .09, cy = y1, n = Math.ceil(y0 - y1) * 2;
    for (let i = 0; i <= n; i++) { const u = i / n, x = x0 + (cx - x0) * u + bend * Math.sin(Math.PI * u), y = y0 + (cy - y0) * u, w = L > 10 ? (u < .12 ? 3 : 2) : (u < .3 ? 2 : 1), ring = Math.floor(y) % 3 === 0; for (let k = 0; k < w; k++) Q(x + k, y, ring ? '#6e4a38' : k === 0 ? '#a87850' : '#8a5e44', k === 0 ? -.8 : .8, -.3); }
    // fronds: angle, length share, back row first
    const F = [[3.05, .8, 0], [.1, .78, 0], [1.72, .66, 0], [3.75, .72, 1], [-.62, .72, 1], [2.72, 1.08, 1], [.42, 1.08, 1], [2.1, .92, 1], [1.02, .9, 1]];
    F.forEach(([a, l, front], k) => { a += sway * .07 + Math.sin(t * 1.3 + k * 1.9 + seed) * .045; const len = L * l, m = Math.ceil(len * 1.4), dx = Math.cos(a);
      for (let i = 0; i <= m; i++) { const u = i / m, x = cx + dx * len * u, y = cy - Math.sin(a) * len * .8 * u + len * .56 * u * u, hang = Math.round((L > 10 ? 2.7 : 1.7) * Math.sin(Math.PI * Math.min(1, u * .8 + .12)));
        for (let j = 1; j <= hang; j++) if ((i + j) % 3 || j === 1) Q(x + dx * j * .35, y + j, front ? (j === 1 ? '#3f9a4c' : '#2a7348') : '#1f5a44', dx * .7, .1);
        Q(x, y, front ? '#8ed05a' : '#3a8a4c', dx * .55, -.75); } });
    if (L > 10) for (const [i, j] of [[-1, 2], [1, 2], [0, 3]]) Q(cx + i, cy + j, '#8a5230', i * .6, -.3); };

  palm(186, 25, 194, 13, 1.5, 8, 5);
  for (let x = 112; x < 199; x++) { const sh = shoreY(x); if (!sh) continue; const tp = hill(x), wash = Math.sin(t * .7 + x * .05) * .6, end = Math.floor(sh + wash * .5), slope = clamp((hill(x + 2) - hill(x - 2)) * -.25, -.8, .8), grass = 30 - tp > 1.6;
    for (let y = Math.floor(grass ? tp : 29.5 + Math.abs(x - 155) / 60); y <= end; y++) { const dg = y - tp, edge = 28.4 + 1.3 * noise(x * .45, 2);
      if (grass && y < edge) { const n = noise(x * .55, y * .8 + 3); Q(x, y, dg < 1 ? '#8ecb58' : dg < 2.4 ? '#6cb84e' : n > .55 ? '#469a4a' : '#2f7a46', -slope, dg < 1.5 ? -.9 : -.45); }
      else Q(x, y, y >= end - 0 ? '#c79a6c' : grass && y < edge + 1 ? '#c8a468' : noise(x * .8, y * 2) > .62 ? '#e4c084' : '#f0d49c', (x - 155) / 60, -.75); } }
  // rocks
  for (const [x, y, r] of [[193, 30, 3.2], [198, 31.5, 2.2], [115, 31.5, 1.7]]) for (let j = -4; j <= 1; j++) for (let i = -4; i <= 4; i++) { const u = i / r, v = j / r; if (u * u + v * v <= 1) Q(x + i, y + j, v < -.45 ? '#a9a2a6' : u + v > .3 ? '#5c5a70' : '#7f7a88', u, v - .2); }
  // hut on short stilts
  { const X = 169, Y = 14; for (const i of [2, 6, 11]) for (let j = 8; j < 10; j++) Q(X + i, Y + j, '#5a3c34');
    for (let j = 2; j < 8; j++) for (let i = 2; i < 12; i++) Q(X + i, Y + j, j === 2 ? '#6b4434' : i % 3 === 0 ? '#9c6a46' : '#c08a58', i < 7 ? -.6 : .6, -.25);
    for (let i = 0; i < 14; i++) Q(X + i, Y + 8, '#d8a870', 0, -.8);
    for (let j = 0; j < 6; j++) { const a = Math.round(4.2 - j * 1.05), b = 13 - a; for (let i = a; i <= b; i++) { const e = i === a || i === b; Q(X + i, Y + j - 3, j === 0 ? '#f0cf80' : j === 5 ? ((i & 1) ? '#8a6238' : '#b8874a') : e ? '#d8ac60' : (i * 2 + j * 3) % 5 === 0 ? '#a87840' : '#cf9f56', i < 7 ? -.7 : .7, -.6); } }
    const win = mix(lit(174, 19, '#3a3040'), [255, 208, 112], lamp), hot = mix(lit(174, 19, '#4c4454'), [255, 238, 170], lamp);
    for (const [i, j, c] of [[4, 4, hot], [5, 4, win], [4, 5, win], [5, 5, win]]) P(X + i, Y + j, c); for (let j = 4; j < 8; j++) for (let i = 8; i < 10; i++) P(X + i, Y + j, mix(lit(178, 19, '#4a2e30'), [226, 128, 58], lamp * (.6 + .08 * j))); }
  // bushes in front of the hut
  for (const [x, y, r, c] of [[167, 23, 2.6, '#3f9a4c'], [184, 24, 3, '#3a8f4a'], [159, 26, 2.1, '#58ac4c']]) { for (let j = -3; j <= 2; j++) for (let i = -3; i <= 3; i++) { const u = i / r, v = j / r; if (u * u + v * v <= 1) Q(x + i, y + j, v < -.3 ? mix(c, '#b8e868', .4) : v > .35 ? mix(c, '#1c4c44', .55) : c, u, v - .3); } }
  for (const [x, y, c] of [[166, 22, '#ff7a8a'], [168, 23, '#ffd8e0'], [184, 23, '#ff7a8a'], [186, 24, '#ffb04a'], [159, 25, '#ffd8e0']]) Q(x, y, c);
  palm(158, 27, 159, 15, 2, 8.5, 2); palm(149, 27, 134, 10, -4, 14.5, 0);
  // campfire
  Q(137, 30, '#6a4436'); Q(138, 30, '#8a5c40'); Q(139, 30, '#6a4436'); Q(140, 30, '#8a5c40'); Q(141, 30, '#6a4436');
  // jetty, lantern post
  for (let x = 101; x < 121; x++) { Q(x, 30, x % 4 === 0 ? '#8a6248' : '#d0a074', 0, -.9); if (x % 6 === 5 || x === 102) for (let y = 31; y < 34; y++) Q(x, y, '#5c4038', .4, 0); else Q(x, 31, '#6e4c3c', 0, .2); }
  for (let y = 23; y < 30; y++) Q(101, y, '#6e4c3c', -.6, 0); Q(102, 23, '#6e4c3c');
  const lantern = (x, y) => { P(x, y, mix(lit(x, y, '#c8a060'), [255, 226, 140], lamp)); P(x, y + 1, mix(lit(x, y, '#a87c48'), [255, 176, 80], lamp)); };
  lantern(102, 24);
  // boat with a fisher
  { const X = BX, Y = 30 + bob; for (let j = 0; j < 3; j++) for (let i = j; i < 15 - j; i++) Q(X + i, Y + j, j === 0 ? '#f0cc94' : j === 1 ? '#d2553f' : '#8c3440', i < 7 ? -.5 : .5, j ? 0 : -.8);
    Q(X - 1, Y - 1, '#f0e2c4'); Q(X + 15, Y - 1, '#f0e2c4'); Q(X + 14, Y - 1, '#6e4c3c'); Q(X + 14, Y - 2, '#6e4c3c'); lantern(X + 14, Y - 4);
    for (let i = 7; i < 10; i++) { Q(X + i, Y - 1, '#c8b8a0', -.4, -.2); Q(X + i, Y - 2, '#f4ead4', i === 7 ? -.6 : .3, -.3); } Q(X + 6, Y - 2, '#e0a078'); Q(X + 7, Y - 3, '#d89468'); Q(X + 8, Y - 3, '#a86a4c'); for (let i = 5; i < 11; i++) Q(X + i, Y - 4, i < 9 ? '#f0c860' : '#c89440', 0, -.8); Q(X + 7, Y - 5, '#a83c3c'); Q(X + 8, Y - 5, '#a83c3c'); Q(X + 7, Y - 6, '#f0c860'); Q(X + 8, Y - 6, '#d8a84c');
    for (let i = 0; i < 9; i++) g.px(X + 6 - i, Y - 2 - i * .55, lit(X, Y, '#8a6a4a')); for (let y = Y - 6; y < Y + 2; y++) g.px(X - 3, y, cLight, .35); g.px(X - 3, Y + 2, lit(X, 34, '#ff5a4a')); }

  // --- reflection of all that, then foam
  const snap = g.buf.slice(), edgeAt = x => x >= 112 && x < 199 && shoreY(x) ? shoreY(x) : 32.5;
  for (let y = 31; y < H; y++) for (let x = 70; x < 212; x++) { if (own[y * W + x]) continue; const ax = edgeAt(x), r = y - ax; if (r < 0) continue; const w = (noise(x * .2 + t * .3, y * 2.3 + t * .5) - .5) * (1 + r * .35), xx = Math.floor(clamp(x + w, 0, W - 1)), yy = Math.floor(ax - .5 - r * 2.3); if (yy < 0 || !own[yy * W + xx]) continue; const i = (yy * W + xx) * 3; g.px(x, y, mix([snap[i], snap[i + 1], snap[i + 2]], deep, .3), .74 - r * .03); }
  for (let x = 111; x < 201; x++) { const sh = shoreY(x) || 31, wash = Math.sin(t * .7 + x * .05) * .6; if (x > 189 && x < 201) continue; const y = Math.floor(sh + wash * .5) + 1, n = noise(x * .3 + t * .12, 7 + t * .1); g.px(x, y, mix(cLight, '#ffffff', .4 * day), .35 + .5 * smooth(.35, .7, n)); const n2 = smooth(.5, .75, noise(x * .16 - t * .1, 17 + t * .16)); g.px(x, y + 2, cLight, n2 * .4); if (night > 0) { g.add(x, y, '#28e0d8', night * .5 * n); g.add(x, y + 2, '#18b8d8', night * .5 * n2); g.add(x, y + 1, '#1090b0', night * .3 * n); } }
  // lamp light on the water
  if (lamp > 0) for (const [lx, y0, w, a] of [[139, 34, 5, .6], [102, 34, 2, .55], [BX + 14, 33, 1.6, .55], [174, 35, 2, .35]]) for (let y = y0; y < H; y++) for (let x = lx - 10; x <= lx + 10; x++) if (!own[y * W + x]) { const u = (x - lx + (noise(y * 1.7, t * .8) - .5) * 3) / (w + (y - y0) * .22); g.add(x, y, '#ff9a40', Math.exp(-u * u) * a * lamp * (.35 + .8 * noise(x * .3, y * 2.1 - t * .9)) * (1 - (y - y0) / 12)); }

  // --- fire, glows, smoke
  if (lamp > 0) { const f = lamp; for (let i = -2; i <= 2; i++) { const hh = (6.2 - Math.abs(i) * 2.2 + 1.8 * noise(t * 2 + i * 3, i + 9)) * f; for (let j = 0; j < hh; j++) { const e = j / hh; g.px(139 + i, 29 - j, e < .35 && Math.abs(i) < 2 ? '#fff6c0' : e < .65 ? '#ffb83c' : '#ff5a28', clamp(hh - j)); } }
    for (const [x, y, r, a] of [[139, 27, 17, .2], [174, 18, 9, .3], [102, 24, 8, .42], [BX + 14, 26 + bob, 7, .46]]) g.glow(x, y, r, '#ff9038', a * f * (r === 17 ? flick : 1));
    for (let i = 0; i < 5; i++) { const u = mod(t * .3 + i / 5, 1); g.add(139 + Math.sin(u * 5 + i * 2) * 2 + u * 3, 26 - u * 13, '#ffa050', Math.sin(u * Math.PI) * .7 * f); } }
  // fireflies
  if (night > 0) for (let i = 0; i < 9; i++) { const x = 150 + i * 5.3 + 4 * Math.sin(t * .31 + i * 2.3), y = 23 + 3 * Math.sin(t * .43 + i * 1.7), a = night * smooth(-.1, .8, Math.sin(t * .9 + i * 2.4)); g.px(x, y, '#e8ff90', a * .9); g.glow(x, y, 3, '#90c840', a * .3); }
  // dawn mist
  const mist = Math.max(smooth(44, 47.5, d), 1 - smooth(1, 6, d)) * (d > 40 || d < 7 ? 1 : 0);
  if (mist > 0) for (let y = 21; y < 38; y++) for (let x = 0; x < W; x++) { const k = Math.exp(-(((y - 28.5) / 3.6) ** 2)) * smooth(.38, .72, fbm(x / 26 + t * .06, y / 5 + 3, 3)); g.px(x, y, mix(cLight, low, .4), k * mist * .62); }
  // gulls by day, crossing from edge to edge
  for (let i = 0; i < 4; i++) { const u = (d - 3.5 - i * .5 - (i > 2 ? 5 : 0)) / 14; if (u <= 0 || u >= 1) continue; const x = Math.floor(-8 + u * (W + 16)), y = Math.floor(8 + [0, 3, -2, 5][i] + 2.5 * Math.sin(u * 7 + i)), fl = Math.round(Math.sin(t * 5 + i * 1.4) * (Math.sin(t * .8 + i) > -.2 ? 1 : .3)), c = mix('#ffffff', cShade, .1), s = mix(cShade, '#40507a', .55); g.px(x, y, c); g.px(x + 1, y, c); g.px(x - 1, y - (fl > 0 ? 1 : 0), c); g.px(x + 2, y - (fl > 0 ? 1 : 0), c); g.px(x - 2, y - fl, s); g.px(x + 3, y - fl, s); }
  // a fish leaps
  { const T = 1.5, u = (d - 15.5) / T, X = 58; if (u > 0 && u < 1) for (let i = 0; i < 6; i++) { const v = u - i * .045, x = X + v * 15, y = 36 - 34 * v * (1 - v); if (v > 0 && y < 35) { g.px(x, y, lit(x, y, '#dff0f4', 0, -.9)); if (i > 0 && i < 4) g.px(x, y + 1, lit(x, y, '#6fa0b8')); if (i === 5) g.px(x, y - 1, lit(x, y, '#8fb8cc')); } }
    for (const [x, s] of [[X, d - 15.5], [X + 15, d - 15.5 - T]]) if (s > 0 && s < 2.4) { const r = 1 + s * 3.6, a = (1 - s / 2.4) * Math.min(1, s * 5); for (let k = 0; k < 40; k++) g.px(x + Math.cos(k / 40 * TAU) * r, 36 + Math.sin(k / 40 * TAU) * r * .28, '#f0ffff', a * .4); if (s < .7) for (let k = -2; k <= 2; k++) g.px(x + k * (1 + s * 3), 35 - Math.sin(s / .7 * Math.PI) * (4 - Math.abs(k)), '#f0ffff', .8); } }
} }; })();
