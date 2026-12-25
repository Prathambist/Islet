// 72 s story: the sub explores the arch, startles an octopus in its jar, lights up a fallen stone head, looks away to
// a jellyfish (the head opens an eye), then dims its lamp while something enormous swims past behind.
(() => {
const { mix, mul, ramp, rand, noise, fbm, clamp, smooth, mod } = PX, TAU = Math.PI * 2, LOOP = 72;
// smooth keyframes [time, value], looping
const key = (T, k) => { for (let i = 0; i < k.length; i++) { const a = k[i], b = k[(i + 1) % k.length], e = i + 1 < k.length ? b[0] : LOOP; if (T >= a[0] && T < e) return a[1] + (b[1] - a[1]) * smooth(a[0], e, T); } return k[0][1]; };
const hump = (T, a, b, c, d) => smooth(a, b, T) * (1 - smooth(c, d, T));
const floorY = x => 36.5 + 1.6 * Math.sin(x / 19 + 1) + 1.2 * Math.sin(x / 7.3) - .6 * Math.exp(-(((x - 196) / 9) ** 2));
// serene stone face, front on: left half plus the centre column, mirrored. H highlight, S skin, M shade, D line, a/b curls
const HEAD = ['..........ab', '..........ba', '.......ababa', '.....abababa', '....abababab', '...abaMMMMMM', '...baSSSSSSH', '...aSSSSSSSH', '...SSMMMMSSH',
  '.SDSMSSSSMSH', '.SDSHHHHSSSH', '.SDSDSSSDSSH', '.SDSMDDDMSSH', '.SDSSSSSSSSH', '.SDSSSSSSSSH', '.SDSSSSSSMHH', '.SDSSSSSSDMM', '.S.MSSSSSSSS',
  '.M..SSSDSSSS', '....SSSSDDDD', '....MSSSSHHH', '.....MSSSSSS', '......MSSSHH', '.......MSSSS', '........MMMM', '........MSSS', '......MSSSSS'];
const TONE = { H: .95, S: .73, M: .48, D: .1, a: .54, b: .2 };
const SHAFT = [22, 70, 82];
PX.scenes.deepsea_b = { title: 'Lights of the deep', note: 'A shy submarine wakes something old', levels: 40, draw(g, t) {
  const W = g.w, H = g.h, T = mod(t, LOOP);
  const awe = hump(T, 41, 45, 60, 65);                         // the giant is near
  const sx = Math.round(key(T, [[0, 80], [14, 97], [30, 99], [44, 86], [60, 82]])), sy = Math.round(18 + 1.3 * Math.sin(t * TAU / 9) + 2 * awe);
  const ang = key(T, [[0, -.09], [6, -.16], [12, .3], [16, .3], [21, -.09], [28, -.09], [33, -.3], [40, -.2], [46, .04], [59, -.09]]);
  const lamp = 1 - .86 * awe, lx = sx + 14, ly = sy + 2, ca = Math.cos(ang), sa = Math.sin(ang);
  const beam = (x, y) => {
    const dx = x - lx, dy = y - ly, al = dx * ca + dy * sa; if (al <= 0) return 0;
    const off = Math.abs(dy * ca - dx * sa) / (2 + al * .17); if (off >= 1) return 0;
    return lamp * (off < .62 ? 1 : 1 - smooth(.62, 1, off) * .75) * (1 - smooth(20, 165, al) * .85);
  };
  // stone or sand pixel: cool ambient light plus the lamp
  const lit = (x, y, tone, amb, depth) => { const b = beam(x, y) * depth, c = [14 + 26 * tone, 38 + 48 * tone, 62 + 56 * tone]; return [c[0] * amb + 250 * tone * b, c[1] * amb + 222 * tone * b, c[2] * amb + 160 * tone * b]; };

  // water
  g.each((x, y) => ramp(['#0f4468', '#0b2f50', '#071c38', '#050f22'], y / 38 + .1 * Math.sin(x / 37 + 1) + .3 * smooth(70, 0, x) + .15 * smooth(200, 232, x)));
  // soft shafts of light from far above
  const shaft = [[30, 7, .7], [78, 11, 1], [118, 5, .6], [204, 9, .55]].map(([p, w, a], i) => [p + 5 * Math.sin(t * .13 + i * 2.1), w, a * (.8 + .2 * Math.sin(t * .29 + i * 1.3))]);
  for (let y = 0; y < 34; y++) for (let x = 0; x < W; x++) { let v = 0; for (let i = 0; i < 4; i++) { const S = shaft[i], a = S[2], d = Math.abs(x + y * .5 - S[0]) / (S[1] + y * .12); if (d < 1) v += a * (1 - d * d) * (1 - d * d); } if (v) g.add(x, y, SHAFT, v * (1 - y / 34) * (x < 45 ? .7 : 1) * (1 - .55 * awe)); }
  // a drowned city far off: colonnade, temple front, broken aqueduct
  const far = (x, y, w, h, a) => g.rect(x, y, w, h, '#1d4d6e', a);
  for (const [x, h] of [[4, 13], [13, 17], [22, 17], [31, 8]]) { far(x, 36 - h, 3, h, .3); far(x - 1, 36 - h, 5, 1, .42); }
  far(12, 17, 14, 2, .36);
  for (let j = 0; j < 7; j++) far(77 - j * 3, 12 + j, 1 + j * 6, 1, j ? .34 : .5);   // pediment
  far(58, 19, 39, 2, .46);
  for (let i = 0; i < 6; i++) { far(60 + i * 7, 21, 2, 17, .38); far(59 + i * 7, 21, 4, 1, .38); }
  for (let x = 98; x < 128; x++) { const u = mod(x - 98, 10) - 4.5, top = 22 + (x > 119 ? (x - 119) * .8 : 0), hole = 27 + u * u * .35; for (let y = Math.floor(top); y < 38; y++) if (y < hole || Math.abs(u) > 3.4) g.px(x, y, '#1d4d6e', y < top + 1 ? .45 : .26); }
  for (let i = 0; i < 46; i++) { const x = mod(rand(i, 41) * 150 + t * (.35 + .3 * rand(i, 42)), 150) - 4, y = mod(rand(i, 43) * 30 + t * .16 + 1.5 * Math.sin(t * .23 + i), 30); g.add(x, y, '#4f93ae', Math.min(1, y / 3, (30 - y) / 3, (146 - x) / 20) * (.14 + .22 * rand(i, 44))); }

  // the giant
  if (T > 34) {
    const gx = 345 - (T - 34) * 13.5, tail = Math.sin(t * .7);
    for (let i = 0; i < 190; i++) {
      const x = Math.round(gx) - 60 + i; if (x < 0 || x >= W) continue;
      const u = i / 190, r = i < 42 ? Math.sqrt(1 - ((42 - i) / 42.5) ** 2) : Math.pow(Math.max(0, 1 - (i - 42) / 150), 1.15) + .03;
      const cy = 17 + 3 * tail * u * u, up = 13 * r, dn = 14 * r;
      for (let y = Math.floor(cy - up); y <= cy + dn; y++) { const e = (y - cy) / (y < cy ? up : dn); g.px(x, y, mix('#2a6a8c', '#051226', smooth(-1, -.5, e)), .92 * smooth(1.05, .8, Math.abs(e) * (e > 0 ? 1 : 0))); }
      if (i > 172) { const k = (i - 172) / 18, sp = 9 * k; for (const q of [-1, 1]) for (let y = 0; y < 3.2 - k * 2; y++) g.px(x, cy + q * sp + y, q < 0 && y < 1 ? '#2a6a8c' : '#071a33', .9); }
      if (i > 26 && i < 150 && i % 7 === 0) g.add(x, cy + dn * .35, '#4fd8d0', .28 + .16 * Math.sin(t * 1.1 - i / 9));
      if (i > 8 && i < 90 && i % 4 === 0) for (let y = cy + dn * .5; y < cy + dn - 1; y += 1) g.add(x, y, '#2a6d88', .22);
    }
    for (let j = 0; j < 26; j++) { const y = 20 + (Math.sin(t * .8) + .4) * j * .45 + 2; g.px(gx - 14 + j, y + j * .4, '#2a6a8c', .8); for (let k = 1; k < 7 - j * .22; k++) g.px(gx - 14 + j, y + j * .4 + k, '#071a33', .95); } // flipper
    for (let j = 0; j < 20; j++) g.px(gx - 59 + j, 21 + Math.round(3 * Math.sin(j / 19 * 1.9)), '#1d5270', .8);    // mouth
    const ex = Math.round(gx) - 36, ey = 17, open = 1 - Math.pow(clamp(1 - Math.abs(T - 53.5) / .7), 2);
    g.glow(ex, ey, 9, '#c8943c', .35 * open);
    for (let y = -2; y <= 2; y++) for (let x = -3; x <= 3; x++) if (Math.abs(x) + Math.abs(y) * 1.3 < 4.1 && Math.abs(y) <= 2.4 * open) g.px(ex + x, ey + y, Math.abs(x - clamp((sx - ex) / 30, -1, 1)) < 1 ? '#1a0f0c' : '#c99a4c', .9);
  }
  // faraway ruins
  for (const [x, w, h] of [[30, 4, 11], [41, 4, 17], [52, 4, 14], [205, 5, 25], [217, 5, 18]]) for (let y = Math.floor(38 - h); y < 38; y++) for (let i = 0; i < w; i++) g.px(x + i, y, lit(x + i, y, .3 - i * .05, .8, .35), .75);
  for (let x = 37; x < 58; x++) g.px(x, 21, '#123753', x < 48 ? .8 : 0);

  // lamp light in the water, with drifting motes
  for (let y = 0; y < H; y++) for (let x = lx; x < W; x++) { const b = beam(x, y); if (b) { const k = 1 - clamp((x - lx) / 130), n = b * (.2 + .38 * k * k); g.add(x, y, [70 + 185 * k, 185 + 30 * k, 165 - 25 * k], n); } }
  for (let i = 0; i < 90; i++) { const x = mod(rand(i, 3) * W - t * (.5 + rand(i, 4)), W), y = mod(rand(i, 5) * H + t * .35 + Math.sin(t * .3 + i), H), e = Math.min(1, x / 6, (W - x) / 6, y / 4, (H - y) / 4), b = beam(x, y); g.add(x, y, mix('#4a90a8', '#fff0c8', clamp(b * 3)), e * Math.max(.22, .55 * b)); }

  // the arch
  const AX = 146, AY = 18;
  for (let y = 0; y < 40; y++) for (let x = 124; x < 169; x++) {
    const dx = x - AX, dy = y - AY; let tone = 0;
    if (dy < 0) { const r = Math.hypot(dx, dy * 1.05), a = Math.atan2(-dy, dx); if (r < 17.5 && r > 11.5 && !(a > .42 && a < .8 + .1 * Math.sin(r * 2))) tone = (mod(a * 5.1, 1) < .13 ? .3 : .72 - .025 * dx) * (r > 16.4 ? 1.15 : r < 12.5 ? .7 : 1); }
    else { const p = Math.abs(dx) - 14.5; if (Math.abs(p) <= (dy < 2 ? 4 : 2.9)) tone = dy < 2 ? .85 - .2 * dy : [.8, .5, .75, .45, .62, .35, .35][clamp(Math.floor(dx + 18 - (dx > 0 ? 29 : 0)), 0, 6)] * (dy % 7 === 6 ? .6 : 1); }
    if (tone) g.px(x, y, lit(x, y, tone * .8, .85, .75));
  }

  // sea floor
  for (let x = 0; x < W; x++) { const f = Math.floor(floorY(x)); for (let y = f; y < H; y++) g.px(x, y, lit(x, y, y === f ? .62 : .34 - (y - f) * .04 + (noise(x / 5 + y * 1.7, y) > .62 ? .1 : 0), .72, .8)); }

  // half-buried stone face, leaning a little
  const HX = 180, HY = 10, lean = r => Math.round((13 - r) * .1);
  HEAD.forEach((row, r) => { for (let c = 0; c < 23; c++) { const ch = row[c < 12 ? c : 22 - c]; if (ch === '.') continue;
    let v = TONE[ch] * (c < 8 ? 1.08 : c < 14 ? 1 : c < 18 ? .82 : .64); if (c === 12 && r > 8 && r < 16) v = .42;   // nose casts to the right
    const x = HX + c + lean(r), y = HY + r, moss = noise(x / 2.6, y / 2.6) * smooth(9, 20, c + r * .4);
    if (y < floorY(x) + 1) { g.px(x, y, lit(x, y, v, 1, .9)); if (moss > .6 && ch !== 'D') g.px(x, y, '#2a8a78', .45); } } });
  const wake = hump(T, 32, 33.5, 40, 41.2) * (1 - .95 * clamp(1 - Math.abs(T - 36.4) / .22));
  if (wake > .1) for (const [c, side] of [[4, 0], [14, 1]]) { const ex = HX + c, ey = HY + 11, iris = T < 37.6 ? 1 : 2; g.glow(ex + 2, ey + .5, 7, '#38e0c8', .35 * wake);
    for (let i = 0; i < 5; i++) { if (i > 0 && i < 4) g.px(ex + i, ey, i === iris + side * 0 ? '#06303a' : '#b8fff0', wake); if (wake > .55) g.px(ex + i, ey + 1, i === iris ? '#06303a' : '#b8fff0', i % 4 ? wake : wake * .5); } }

  // glowing corals
  const pulse = i => .72 + .28 * Math.sin(t * .8 + i * 1.7);
  const coral = (x, s, c1, c2, id) => { const y = Math.floor(floorY(x)); g.glow(x, y - s * .7, s * 1.9, c1, .3 * pulse(id));
    for (let b = -2; b <= 2; b++) { let X = x, h = s * (1 - Math.abs(b) * .17); for (let j = 0; j < h; j++) { const k = j / h; X = x + b * s * .24 * Math.sqrt(k) + .5 * Math.sin(t * .6 + j * .4 + id) * k; g.px(X, y - j, mix(c1, c2, k * pulse(id)), .55 + .45 * k); } g.px(X, y - h, c2, .9); } };
  const tubes = (x, c1, c2, id) => { const f = Math.floor(floorY(x)); g.glow(x + 3, f - 4, 10, c1, .28 * pulse(id)); [[0, 4], [3, 7], [6, 5]].forEach(([d, h]) => { for (let j = 0; j < h; j++) { g.px(x + d, f - j, mul(c1, .45 + .4 * j / h)); g.px(x + d + 1, f - j, mul(c1, .25 + .3 * j / h)); } g.px(x + d, f - h, c2, pulse(id)); g.px(x + d + 1, f - h, c2, pulse(id) * .8); }); };
  tubes(56, '#2fb8c8', '#c0fff4', 1); coral(74, 7, '#c23a8e', '#ffb0dc', 2); tubes(116, '#d8702e', '#ffe0a0', 3); coral(172, 8, '#c23a8e', '#ffb0dc', 4); tubes(212, '#7a58d8', '#e2d0ff', 5);
  // coral grown over one side of the head
  for (const [dx, h] of [[0, 4], [2, 6], [4, 3]]) for (let j = 0; j < h; j++) g.px(HX + 16 + dx + (dx - 2) * j * .25, HY + 4 + dx * .6 - j, mix('#1c8f90', '#b8fff0', j / h * pulse(7)));
  g.glow(HX + 18, HY + 2, 7, '#2fd8c8', .3 * pulse(7));

  // jar with a shy octopus: ducks inside whenever the beam finds it
  const jx = 146, jy = 29, shy = smooth(.04, .45, beam(jx, jy - 3)), peek = (1 - shy) * (1 - hump(T, 42, 44, 63, 66)), po = Math.round(8 * peek), look = T > 40 || T < 9 ? -1 : 0, bl = mod(t, 5.3) < .16;
  const skin = (x, y, c) => g.px(x, y, c);
  [[2], [3], [4], [4], [5], [5], [4], [4]].slice(0, po).forEach(([hw], j) => { const y = jy - po + j; for (let x = -hw - 1; x <= hw + 1; x++) if (Math.abs(x) > hw) g.px(jx + x, y, '#0a1e36', .7); else skin(jx + x, y, x > hw - 2 ? '#c04458' : j < 2 && x < 0 ? '#ffb08a' : '#f4705c'); });
  if (po) g.rect(jx - 2, jy - po - 1, 5, 1, '#0a1e36', .6);
  if (po > 2) for (const e of [-3, 1]) { const y = jy - po + Math.min(3, po - 1), h = Math.min(3, po - 2); if (bl) g.rect(jx + e, y, 3, 1, '#8a2c48'); else { g.rect(jx + e, y, 3, h, '#fff6dc'); g.rect(jx + e + 1 + look, y + Math.min(1, h - 1), 1, Math.max(1, h - 1), '#241430'); } }
  if (po > 6) g.px(jx + look, jy - po + 6, '#8a2c48');
  [3, 2, 4, 5, 6, 5, 4, 3, 2].forEach((hw, j) => { for (let x = -hw; x <= hw; x++) g.px(jx + x, jy + j, lit(jx + x, jy + j, (j === 1 ? .35 : j === 4 && mod(x, 2) ? .35 : .8) * (x < -hw * .3 ? 1 : x < hw * .4 ? .72 : .46), 1.05, .55)); });
  if (po > 5) for (const e of [-1, 1]) { const w = Math.sin(t * 1.4 + e) > 0 ? 1 : 0; // two arms draped over the rim
    for (const [u, v, c] of [[4, -1, '#f4705c'], [5, -1, '#f4705c'], [6, 0, '#f4705c'], [6, 1, '#f4705c'], [6, 2, '#f4705c'], [7, 3, '#ff9a78'], [8, 3 - w, '#ffb08a'], [2, 0, '#f4705c'], [3, 1, '#c04458'], [3, 2, '#ff9a78']]) skin(jx + e * u, jy + v, c); }

  // jellyfish
  const jelly = (X, r, v, ph, c1, c2, a) => {
    const span = H + r * 8 + 6, beat = t * TAU / (2.6 + r * .22) + ph, cx = Math.round(X + 3 * Math.sin(t * .21 + ph)), cy = Math.round(H + r * 3 + 2 - mod(t * v + ph * 13 + .9 * Math.sin(beat - .8), span)), sq = Math.sin(beat), rx = r * (1 + .13 * sq), ry = r * (.86 - .12 * sq);
    g.glow(cx, cy, r * 3, c1, .28 * a);
    for (let k = 0; k < 5; k++) { const bx = (k - 2) / 2 * rx * .75, L = r * (k % 2 ? 2 : 2.7); for (let j = 0; j < L; j++) g.px(cx + bx * (1 - j / L * .35) + (.4 + j * .1) * Math.sin(beat - j * .5 + k * .5), cy + 1 + j, c2, a * .75 * (1 - j / L)); }
    for (let y = Math.floor(-ry); y <= 1; y++) for (let x = -Math.ceil(rx); x <= rx; x++) { const d = Math.hypot(x / rx, Math.min(0, y) / ry); if (d > 1 || (y === 1 && mod(x, 3) === 0)) continue; const rim = d > .78 && y < 0; g.px(cx + x, cy + y, rim ? c2 : mix(c1, c2, y === 0 ? .7 : .15), a * (rim ? .85 : y >= 0 ? .75 : .5)); }
    g.px(cx - rx * .4, cy - ry * .55, '#ffffff', a * .8); if (r > 4) for (const x of [-2, 0, 2]) g.px(cx + x, cy - 1, '#ffffff', a * .35);
  };
  jelly(66, 3, .9, 1.2, '#3a78d0', '#a8e0ff', .55); jelly(222, 4, 1.1, 3.1, '#8a4ad0', '#e0b8ff', .75); jelly(170, 3, .8, 4.4, '#3a78d0', '#a8e0ff', .6);
  jelly(127, 6, 1.35, 0.35, '#d0489c', '#ffc4e6', .95);

  // a school that turns together
  for (let i = 0; i < 24; i++) { const ox = (rand(i, 21) - .5) * 30, oy = (rand(i, 22) - .5) * 10 * (1 - Math.abs(ox) / 20), p = TAU * t / 36 - ox * .006 - .5, v = Math.cos(p), x = 176 + 42 * Math.sin(p) + ox * .9, y = 9 + 4 * Math.sin(2 * p + .6) + oy + .6 * Math.sin(t * 1.3 + i), d = v > 0 ? 1 : -1, gl = Math.pow(1 - Math.abs(v), 3), b = beam(x, y), c = mix(mix('#4aa4b8', '#fff2c8', b), '#e8fffa', gl * .8);
    g.px(x, y, c); if (Math.abs(v) > .12) { g.px(x - d, y, mul(c, .8)); if (Math.abs(v) > .3) g.px(x - 2 * d, y, mul(c, .5)); } }

  // bubbles from the exhaust
  for (let i = 0; i < 7; i++) { const k = mod(t / 7 + i / 7 + rand(i, 31) * .08, 1), y = sy - 2 - k * 26, x = sx - 13 - k * 5 + 1.6 * Math.sin(k * 14 + i), a = Math.min(1, k * 8, (1 - k) * 5) * .8; if (i % 3) g.px(x, y, '#a8ecf0', a); else { for (const [u, v] of [[1, 0], [0, 1], [2, 1], [1, 2]]) g.px(x + u, y + v, '#8fdce8', a); } }

  // the submarine
  const spin = Math.cos(t * 3.2), ph = Math.max(1, Math.round(5 * Math.abs(spin)));
  g.glow(sx, sy, 24, '#ffb860', .16);
  for (let y = -ph; y <= ph; y++) { g.px(sx - 17, sy + 1 + y, y * spin > 0 ? '#f0c070' : '#8a5a30'); if (Math.abs(y) > 2) g.px(sx - 16, sy + 1 + y, '#6a4028'); }
  g.rect(sx - 16, sy, 4, 3, '#7a4c2c'); g.rect(sx - 16, sy, 4, 1, '#d09a50');
  for (let i = 0; i < 5; i++) { g.rect(sx - 15 + (i >> 1), sy - 8 + i, 6, 1, i ? '#d84c40' : '#ff8468'); g.rect(sx - 15 + (i >> 1), sy + 9 - i, 6, 1, '#8e2c3c'); }
  g.rect(sx - 4, sy - 12, 8, 4, '#b8783a'); g.rect(sx - 4, sy - 12, 8, 1, '#ffd98a'); g.rect(sx - 5, sy - 10, 10, 1, '#d8984a'); g.rect(sx + 2, sy - 11, 2, 3, '#8a5230');
  const pd = Math.sin(t * TAU / 24) > -.3 ? 1 : -1; g.rect(sx - 2, sy - 16, 1, 4, '#d09a50'); g.rect(pd > 0 ? sx - 2 : sx - 4, sy - 17, 3, 1, '#f0c070'); g.px(sx - 2 + pd * 2, sy - 17, '#a8fff0');
  for (let y = -9; y <= 9; y++) for (let x = -13; x <= 13; x++) { const d = (x / 13.2) ** 2 + (y / 9.3) ** 2; if (d > 1) continue; const s = -.35 * x / 13 - .8 * y / 9 + .15; let c = s > .72 ? '#ffe7a0' : s > .4 ? '#f2bc62' : s > .02 ? '#d08e42' : s > -.4 ? '#9a5e34' : '#64382c'; if (d > .86 && y > 2) c = '#3f5a68'; g.px(sx + x, sy + y, c); }
  for (let y = -8; y <= 8; y++) { g.px(sx - 8, sy + y, y < -4 ? '#c08040' : '#6e4230', Math.abs(y) < 8 ? .8 : 0); } for (const y of [-4, -1, 2, 5]) g.px(sx - 10, sy + y, '#ffe09a', .7);
  // porthole and pilot
  const px = sx + 2, py = sy;
  g.disc(px, py, 6.3, (u, v) => u + v < 0 ? '#fff0b8' : '#7a4a2c'); g.disc(px, py, 5.1, (u, v) => mix('#ffd884', '#e08a48', v * .5 + .5));
  const lookX = Math.round(key(T, [[0, 1], [30, 1], [44, 0], [48, 1], [58, -1], [66, 1]])), lookY = T > 31 && T < 41 ? -1 : T > 11 && T < 18 ? 1 : 0, blink = mod(t, 4.7) < .15 && awe < .5;
  for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) { if (x * x + y * y > 26) continue; const X = px + x, Y = py + y;
    if (y >= 4 && Math.abs(x) <= 4) g.px(X, Y, '#2c5a88'); else if (y >= -1 && y <= 3 && Math.abs(x) <= (y === 3 ? 2 : 3)) g.px(X, Y, x < 2 ? '#ffd9b0' : '#e8a880');
    else if (y === -2 && Math.abs(x) <= 4) g.px(X, Y, '#fff0dc'); else if (y >= -4 && y < -2 && Math.abs(x) <= (y === -4 ? 2 : 3)) g.px(X, Y, x < 0 ? '#e8483c' : '#b82c38'); }
  for (const e of [-1, 1]) { const X = px + e * 1.5 - .5 + lookX * 1 , Y = py + 1 + (lookY < 0 ? -1 : 0); if (blink) g.px(X, py + 1, '#b87858'); else { g.px(X, Y, '#2a1a2c'); if (awe > .4) g.px(X, Y - 1, '#2a1a2c'); } }
  g.px(px + lookX, py + 3, awe > .4 ? '#8a3038' : '#d87868');
  g.px(px - 3, py - 3, '#ffffff', .7); g.px(px - 4, py - 2, '#ffffff', .5);
  // lamp
  g.rect(sx + 11, sy, 3, 5, '#8a5230'); g.rect(sx + 11, sy, 3, 1, '#ffd98a'); g.rect(sx + 14, sy, 1, 5, mix('#a87848', '#fffbe0', lamp)); g.glow(lx, ly, 9, '#ffe8b0', .7 * lamp);

  // near silhouettes: kelp and rock
  for (const [x, h] of [[3, 17], [9, 10], [14, 14], [229, 22], [224, 11]]) for (let j = 0; j < h; j++) { const X = x + j * j * .008 * Math.sin(t * .5 + x - j * .1) + Math.sin(j * .5 + x) * .7; g.px(X, H - j, '#030a18'); if (j < h * .6) g.px(X + 1, H - j, '#030a18'); if (j % 4 === 1 && j < h - 2) { const e = j % 8 === 1 ? 2 : -1; g.px(X + e, H - j - 1, '#030a18'); g.px(X + e * 1.6, H - j - 2, '#030a18'); } }
  for (let x = 0; x < W; x++) { const h = 1.2 + 3 * fbm(x / 13, 7, 2) + 3 * Math.exp(-(((x - 8) / 16) ** 2)) - 1.2; g.rect(x, Math.round(H - h), 1, 8, '#030a18'); }
} };
})();
