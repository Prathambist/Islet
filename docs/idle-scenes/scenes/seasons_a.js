// One tree, four seasons, one long day: spring morning, summer evening gold, autumn sunset, winter moonlight.
(() => { const { C, clamp, smooth, mix, mod, rand, noise, fbm } = PX;
const W = 232, H = 42, TAU = Math.PI * 2;
// every row: spring, summer, autumn, winter
const RAW = {
  sky0: ['#4f97c6', '#17629a', '#2c2358', '#070e2e'], sky1: ['#8cc4de', '#3fa3b8', '#8b3a70', '#14265a'],
  sky2: ['#d9dfe4', '#a9d9b4', '#e8693f', '#2c4b8c'], sky3: ['#ffe3cf', '#fff0a6', '#ffc258', '#6d93c8'],
  cloudL: ['#fff6ee', '#fff6cf', '#ffb067', '#6684bd'], cloudD: ['#c3c6dc', '#6fb3bf', '#93406c', '#1f3570'],
  sun: ['#fff4d0', '#fff3b0', '#ffe28a', '#dfeaff'], glow: ['#ffdca8', '#ffe07a', '#ff8a35', '#6f98e0'],
  farL: ['#c3cbe0', '#86bfc0', '#c8607a', '#8fb0e0'], farD: ['#93a9cc', '#4f94a8', '#7d3f72', '#3a5896'],
  midL: ['#a5cda0', '#6cb07c', '#c0604e', '#5f82c0'], midD: ['#6fa394', '#2f7c72', '#6a3155', '#263f7c'],
  valL: ['#d3e6a6', '#b2dc78', '#f2a850', '#86a4dc'], valD: ['#86bd92', '#4f9f72', '#a34e50', '#40609f'],
  river: ['#d2eef2', '#c4f0dc', '#ffd08a', '#d5e8ff'], riverD: ['#7fbfd2', '#4aa8b0', '#d9705a', '#86a8dc'],
  grL: ['#d3e67c', '#b4dc58', '#ffae4a', '#dfeaff'], grM: ['#7fb95c', '#4c9c4c', '#b8553a', '#9db8ea'], grD: ['#2f6d54', '#164f47', '#4b1f3e', '#3e5a9e'],
  l0: ['#7a3a74', '#0f3a3e', '#4a1636', '#4a1636'], l1: ['#b9598f', '#1b6148', '#8f2433', '#8f2433'], l2: ['#ea8db6', '#3a9148', '#d4482a', '#d4482a'],
  l3: ['#ffc4d6', '#86c448', '#f88a2c', '#f88a2c'], l4: ['#fff3ee', '#e6f07c', '#ffd862', '#ffd862'],
  trD: ['#3f2a40', '#24262e', '#2a1430', '#0d1433'], trL: ['#b08470', '#a88350', '#e07a42', '#8fabe2'],
  coat: ['#f06a8c', '#f4f0dc', '#c23a2c', '#e23a40'], hat: ['#5a3428', '#f0c85a', '#5a2c28', '#f4f4ff'], scarf: ['#f8d8e0', '#58b8d0', '#ffd060', '#ffffff'],
  dogs: ['#fff2da', '#fff0cc', '#ffe8c0', '#e0a070'], roof: ['#c0685c', '#b85c48', '#6e2444', '#e4eeff'], wall: ['#fff0dc', '#fff0c8', '#ffd8a0', '#2f4684']
};
for (const k in RAW) RAW[k] = RAW[k].map(C);
const FRESH = ['#2f6e3a', '#4f9c3c', '#86c844', '#bfe862', '#f0fca8'].map(C);     // new leaves, between blossom and summer
const blend = (row, p) => { p = mod(p, 4); const i = Math.floor(p), f = smooth(.2, .8, p - i), q = mix(row[i], row[(i + 1) & 3], f);
  if (i !== 2) return q;                                                                    // orange to navy averages to grey: keep it a rich twilight
  const l = (q[0] + q[1] + q[2]) / 3, k = 3.2 * f * (1 - f); return [clamp(l + (q[0] - l) * (1 + k * .5), 0, 255), clamp(l + (q[1] - l) * (1 + k * .5) - 10 * k, 0, 255), clamp(l + (q[2] - l) * (1 + k * .5) + 14 * k, 0, 255)]; };
const mix2 = (a, b, k) => a + (b - a) * k;
const near = (p, c) => { const d = Math.abs(p - c); return Math.min(d, 4 - d); };          // distance on the season ring
const bump = (p, c, full, end) => 1 - smooth(full, end, near(p, c));

// ---- static geometry ----
// peaks: x, half width, height; earlier ones stand in front
const PK = [[90, 16, 7], [33, 26, 12], [66, 30, 16], [-4, 44, 10], [136, 26, 8], [236, 22, 11], [213, 34, 16], [170, 32, 11]], rockLit = new Float32Array(W * H), rockSnow = new Float32Array(W * H);
const far = [], mid = [], m1 = [], m2 = [], m3 = [], hill = [];
for (let x = 0; x < W; x++) {
  let best = 0; for (const [c, w, h] of PK) best = Math.max(best, h * (1 - Math.abs(x - c) / w));
  far[x] = 27.5 - best - 1.6 * noise(x / 3, 5);
  mid[x] = 27.8 - 3.6 * noise(x / 21, 31) * clamp(Math.abs(x - 108) / 26, .15) - .9 * noise(x / 3, 8);
  m1[x] = 29.6 + 1.1 * Math.sin(x / 17 + 1) + .6 * Math.sin(x / 41); m2[x] = 33.4 + 1.5 * Math.sin(x / 23 + 4) + .5 * Math.sin(x / 9); m3[x] = 37.5 + 1.3 * Math.sin(x / 19 + 2.2);
  hill[x] = 34.6 + 8.5 * Math.pow(clamp((150 - x) / 92), 1.5) + 2.4 * Math.pow(clamp((x - 172) / 60), 1.6);
}
for (let y = 0; y < 32; y++) for (let x = 0; x < W; x++) { let o = PK.findIndex(([c, w, h]) => y + 1.5 >= 27.5 - h * (1 - Math.abs(x - c) / w)); if (o < 0) o = 0;
  const [pc, , ph] = PK[o], dn = y - 27.5 + ph, sd = x - pc - dn * .32 - 2.6 * (noise(dn / 2.3, o + 11) - .4), i = y * W + x;
  rockLit[i] = sd < 0 ? (noise((x - y * .9) / 2.6, o) > .66 ? .62 : 1) : (noise((x + y * .9) / 2.8, o + 5) > .7 ? .3 : 0); rockSnow[i] = ph > 9 ? ph * .42 + 2.4 * noise(x / 1.6, 9) - dn : -9; }
const riv = y => { const v = (y - 28) / 13; return [108 - 44 * v + 11 * Math.sin(v * 6.2) * (1 - v * .2), 1.5 + 6.6 * v * v]; };
// clusters: x, y, radius, back layer?
const CL = [[127, 18, 5.5, 1], [140, 12, 7, 1], [156, 9, 7.5, 1], [172, 11, 7.4, 1], [183, 15, 6.6, 1], [150, 16, 5, 1], [168, 16, 5, 1],
  [133, 15, 6, 0], [146, 9.5, 6.4, 0], [161, 7.5, 6.6, 0], [176, 11, 6.2, 0], [187, 18, 5, 0], [124, 20, 3.8, 0], [140, 18, 4.8, 0], [154, 13.5, 5.6, 0], [170, 15.5, 5, 0]];
// wood[y*W+x]: 0 none, else 1..2 where the fraction is how lit the pixel is
const wood = new Float32Array(W * H);
const limb = (x0, y0, cx, cy, x1, y1, r0, r1) => { for (let i = 0; i <= 60; i++) { const u = i / 60, a = (1 - u) * (1 - u), b = 2 * u * (1 - u), c = u * u, x = a * x0 + b * cx + c * x1, y = a * y0 + b * cy + c * y1, r = r0 + (r1 - r0) * u;
  const e = r < .75 ? 0 : r; for (let py = Math.floor(y - e); py <= y + e; py++) for (let px = Math.floor(x - e); px <= x + e; px++) { if (px < 0 || py < 0 || px >= W || py >= H) continue; const dx = px + .5 - x, dy = py + .5 - y; if (r > .75 && dx * dx + dy * dy > r * r) continue; wood[py * W + px] = 1.05 + .9 * clamp(.5 - (dx * .8 + dy * .5) / (r + .3) * .6); } } };
for (const [x, y, r, back] of CL) { if (back) continue; const s = x < 157 ? -1 : 1;                  // twigs first so limbs sit over them
  for (let k = 0; k < 4; k++) { const a = -Math.PI / 2 + s * .35 + (k - 1.5) * .7 + (rand(k, x) - .5) * .3, l = r * (.8 + .25 * rand(x, k)), ex = x + Math.cos(a) * l, ey = y + 1 + Math.sin(a) * l * .9, bx = x + Math.cos(a) * l * .45, by = y + 1.5 + Math.sin(a) * l * .3;
    limb(x, y + 2, bx, by + .6, ex, ey, .6, .4); for (const f of [-1, 1]) { const b = a + f * .75; limb(bx, by, bx + Math.cos(a) * l * .25, by + Math.sin(a) * l * .25, bx + Math.cos(b) * l * .62, by + Math.sin(b) * l * .56, .5, .4); } } }
limb(156, 24, 145, 23, 133, 17, 1.7, .7); limb(142, 21, 134, 22, 124, 21, 1, .6); limb(157, 23, 150, 18, 146, 11, 1.6, .7); limb(150, 20, 144, 20, 140, 19, .9, .6);
limb(159, 22, 157, 15, 161, 9, 1.6, .7); limb(158, 17, 155, 14, 155, 11, .9, .6); limb(160, 23, 170, 19, 176, 12, 1.7, .7); limb(161, 24, 174, 21, 197, 18, 1.7, .8); limb(167, 18, 170, 16, 170, 14, .9, .6);
limb(158, 36, 156.5, 29, 158.5, 22, 3.1, 2.4); limb(157, 32, 155.5, 35, 151, 36, 1.7, .6); limb(159, 32, 160.5, 35, 165, 36, 1.7, .6); limb(158, 33, 158, 35, 156, 37, 1.8, 1);

const HOUSES = [[64, 31, 4], [69, 30, 3], [73, 32, 4], [79, 31, 3], [84, 32, 4], [59, 33, 3]];
const GIRL = ['..hh..', '.hhhh.', '.fkh..', '.ssss.', '..ccs.', '..ccc.', '.cccc.'];
const DOG = ['...d.d.', '...dddd', '...dkdk', '.ddsss.', 'ddddd..', 'dd.d.d.'];

PX.scenes.seasons_a = { title: 'One tree, four seasons', note: 'A year around one old tree', levels: 40, draw(g, t) {
  const p = mod(t / 15 - .5, 4);                                                           // 0 spring, 1 summer, 2 autumn, 3 winter
  const c = {}; for (const k in RAW) c[k] = blend(RAW[k], p);
  const spring = bump(p, 0, .3, .75), summer = bump(p, 1.05, .3, .75), autumn = bump(p, 2, .35, .8), winter = bump(p, 3, .3, .75), night = bump(p, 3, .25, .8);
  // sun climbs from the left horizon and sets beside the tree; the moon simply brightens as the sky darkens
  const day = clamp(mod(p + .62, 4) / 3.05), sx = 64 + 46 * day, sy = 30 - 21 * Math.sin(Math.PI * Math.pow(day, .85)), mx = 92 + 4 * (mod(p - 2, 4) - 1), my = 9;
  const low = smooth(8, 24, sy), u = mod(p + .62, 4), risen = smooth(0, .3, u) * (1 - smooth(3.7, 4, u));
  // ---- sky ----
  const row = []; for (let y = 0; y < 30; y++) { const v = y / 27 * 3, i = Math.min(2, Math.floor(v)), s = [c.sky0, c.sky1, c.sky2, c.sky3]; row[y] = mix(s[i], s[i + 1], smooth(0, 1, v - i) * .5 + clamp(v - i) * .5); }
  const sunUp = (1 - night) * risen;
  const den = []; for (let y = 0; y < 25; y++) for (let x = 0; x < W; x++) den.push(y > far[x] ? 0 : fbm((x - t * .55) / 21, y / 7.5 + 40, 3) + .05 * Math.sin(y * .5));
  for (let y = 0; y < 30; y++) for (let x = 0; x < W; x++) {
    if (y > far[x] + 1) continue; let q = row[y]; const ds = Math.hypot(x - sx, (y - sy) * 1.25), dm = Math.hypot(x - mx, y - my);
    const G = sunUp * Math.exp(-ds / 26) * .75, M = night * Math.exp(-dm / 15) * .55;
    q = mix(q, c.glow, clamp(G + M));
    if (y < 25) { const d = den[y * W + x], a = smooth(.52, .66, d) * (1 - y / 30) * (.85 - .35 * winter);
      if (a > .02) { const lit = clamp((d - den[Math.max(0, y - 2) * W + Math.max(0, x - 1)]) * 7 + .45 + G * .6 + M * .7); q = mix(q, mix(c.cloudD, c.cloudL, Math.round(lit * 4) / 4), a); } }
    g.px(x, y, q);
  }
  for (let i = 0; i < 46; i++) { const x = rand(i, 3) * W, y = rand(i, 4) * 21; if (Math.hypot(x - mx, y - my) > 9) g.add(x, y, '#dfe8ff', night * (.25 + .6 * rand(i, 5) * rand(i, 6)) * (.75 + .25 * Math.sin(t * (.5 + rand(i, 7)) + i))); }
  const orb = (cx, cy, r, col, a) => { for (let y = Math.floor(cy - r - 1); y <= cy + r + 1; y++) for (let x = Math.floor(cx - r - 1); x <= cx + r + 1; x++) g.px(x, y, col, a * clamp(r + .5 - Math.hypot(x + .5 - cx, y + .5 - cy))); };
  orb(sx, sy, 3.6 + 1.6 * smooth(12, 26, sy) * smooth(1, 2, p), c.sun, (1 - smooth(.3, .7, night)) * risen);
  orb(mx, my, 4.4, '#eef4ff', night); g.disc(mx - 1, my - 1, 1, '#c3d2f2', night * .8); g.disc(mx + 2, my + 1.5, .9, '#c9d7f4', night * .8);
  // geese head south through autumn, from edge to edge
  const gu = (p - 1.62) / 1.0; if (gu > 0 && gu < 1) for (let i = 0; i < 7; i++) { const k = i ? (i + 1) >> 1 : 0, bx = 262 - gu * 300 + k * 5, by = 6 + (i & 1 ? k * 1.6 : -k * 1.1) + Math.sin(gu * 9) * 1.2, f = Math.sin(t * 5 + i * .9); g.px(bx, by, '#2a1638', .85); g.px(bx - 1, by - (f > 0 ? 1 : 0), '#2a1638', .75); g.px(bx + 1, by - (f > 0 ? 1 : 0), '#2a1638', .75); }
  // ---- far range, hills, valley ----
  const snowy = mix(c.farL, c.sun, .7);
  for (let x = 0; x < W; x++) { const f = far[x], m = mid[x], hz = Math.exp(-Math.abs(x - sx) / 26) * sunUp;
    for (let y = Math.floor(f); y < H; y++) {
      if (y < m) { const lit = rockLit[y * W + x]; let q = mix(c.farD, c.farL, lit); if (rockSnow[y * W + x] > 1.6 * summer) q = mix(q, snowy, .3 + .6 * lit); g.px(x, y, mix(q, c.sky3, clamp((y - 15) / 13) * .5 + hz * .3)); }
      else if (y < m1[x]) g.px(x, y, mix(mix(c.midD, c.midL, y - m < 1 ? .85 : .15), c.sky3, .1 + hz * .35));
      else { const k = y < m2[x] ? 0 : y < m3[x] ? 1 : 2, d = y - [m1, m2, m3][k][x]; let l = 1 - d * .24 + hz * .3 - (noise(x / 13 + k * 9, y / 2.2) > .62 ? .22 : 0); l = Math.round(clamp(l) * 4) / 4;
        g.px(x, y, mix(mix(c.valD, c.valL, l), c.sky3, .24 - k * .1)); } } }
  // river mirrors the sky; the frozen one stops glittering
  for (let y = 28; y < H; y++) { const [cx, w] = riv(y + .5); for (let x = Math.floor(cx - w); x <= cx + w; x++) { const e = Math.abs(x + .5 - cx) / w, s = mix2(Math.exp(-Math.abs(x - sx) / 14) * risen, Math.exp(-Math.abs(x - mx) / 14), night);
    let q = mix(c.riverD, c.river, clamp(.6 + s * .6 - (e > .8 ? .6 : 0))); g.px(x, y, q, clamp(w + .5 - Math.abs(x + .5 - cx)));
    const tw = noise(x * .9 + 5, y * 1.7 + t * 1.3); g.add(x, y, c.glow, smooth(.62, .85, tw) * .7 * (1 - winter)); } }
  // valley trees and village
  for (let i = 0; i < 34; i++) { const x = 46 + rand(i, 21) * 186, y = 29 + rand(i, 22) * 5, [rx, rw] = riv(y); if (Math.abs(x - rx) < rw + 2 || y > hill[Math.floor(x)] || (x > 56 && x < 90 && y > 28.5)) continue; const q = mix(c.midD, c.valD, .25); g.px(x, y, q); g.px(x + 1, y, mix(q, '#000820', .18)); g.px(x, y - 1, mix(q, c.valL, .55)); }
  HOUSES.forEach(([x, y, w], i) => { g.rect(x, y - 1, w, 2, c.wall); g.rect(x + w - 1, y - 1, 1, 2, mix(c.wall, c.midD, .5)); g.rect(x, y - 2, w, 1, c.roof); g.rect(x + 1, y - 3, w - 2, 1, mix(c.roof, c.sun, .25));
    const on = clamp(autumn * .8 + night); g.px(x + 1, y - 1 + (i & 1), mix(c.midD, '#ffd070', on)); g.glow(x + 1.5, y, 4, '#ff9a3c', .3 * on);
    if (i % 2 === 0) for (let k = 0; k < 9; k++) { const u = mod(k / 9 + t * .05, 1); g.px(x + w - 1 + Math.sin(u * 5 + i + t * .2) * u * 1.6 + u * 3, y - 3 - u * 9, mix(c.cloudL, '#ffffff', .3), (1 - u) * .5 * smooth(0, .1, u) * clamp(autumn * .7 + winter + spring * .35)); } });
  g.rect(77, 28, 2, 4, c.wall); g.rect(77, 26, 1, 2, c.roof); g.px(78, 27, c.roof); g.px(77, 29, mix(c.midD, '#ffd070', clamp(autumn + night)));
  // mist lies in the valley when the light is low
  for (let y = 24; y < 40; y++) for (let x = 0; x < W; x++) { const a = (.5 * spring + .32 * autumn + .3 * winter) * smooth(.42, .75, noise(x / 24 - t * .035, y / 3 + 7)) * (1 - Math.abs(y - 30) / 10); if (a > .01) g.px(x, y, mix(c.sky3, c.sun, .3), a); }
  // light shafts fan from the sun
  const shaft = (.1 * summer + .24 * autumn) * low + .05 * summer;
  if (shaft > .005) for (let y = 0; y < H; y++) for (let x = 60; x < W; x++) { const dx = x - sx, dy = y - sy, d = Math.hypot(dx, dy); if (d < 5 || d > 95) continue; const b = smooth(.45, .75, noise(Math.atan2(dy, dx) * 7 + 50, t * .06)); g.add(x, y, c.glow, b * shaft * (1 - d / 95) * smooth(5, 16, d)); }
  // ---- the hill ----
  const gr = []; for (let k = 0; k < 8; k++) { const q = p + (k - 3.5) * .05; gr[k] = [blend(RAW.grD, q), blend(RAW.grM, q), blend(RAW.grL, q)]; }
  for (let x = 40; x < W; x++) { const h = hill[x], wind = Math.sin(x * .21 - t * 1.1) + .6 * Math.sin(x * .47 - t * .7 + 2), tuft = rand(x, 90) > .55 && Math.abs(x - 158) > 6 ? 1 : 0;
    for (let y = Math.floor(h) - 1; y < H; y++) { const top = y - Math.floor(h); if (top < 0) { if (tuft) g.px(x, y, gr[3][1], .75 * (1 - .8 * winter)); continue; }
      const k = Math.floor(noise(x / 4, y / 1.6 + 200) * 7.99), n = noise(x / 5 + y, y / 1.3 + 90);
      const sh = clamp(1.25 - Math.hypot((x - 177) / 40, (y - 36.5) / 3.6)) * 1.3 * (1 - .3 * winter);
      let l = 1.45 - top * .2 + n * .5 + (top === 0 ? .5 : 0) + .12 * wind - clamp(sh) * .95 - smooth(170, 232, x) * .3; l = clamp(Math.round(l * 3) / 3, 0, 2);
      g.px(x, y, l < 1 ? mix(gr[k][0], gr[k][1], l) : mix(gr[k][1], gr[k][2], l - 1)); } }
  // flowers in spring, fallen leaves in autumn
  const drop = bump(p, 2.35, .25, .55);                                          // gone before the snow settles
  for (let i = 0; i < 60; i++) { const x = 104 + rand(i, 41) * 126, y = Math.floor(hill[Math.floor(x)]) + 1 + rand(i, 42) * 6; g.px(x, y, i % 3 ? '#ffd3e2' : '#fff7c8', spring * .85 * smooth(i / 90, i / 90 + .3, spring)); if (Math.abs(x - 160) < 48) g.px(x, y, i % 3 ? c.l3 : c.l2, drop * .9); }
  // ---- the tree ----
  const sway = Math.sin(t * .55) * .6 + Math.sin(t * .23 + 1) * .5, off = cl => Math.round(sway * (1 - CL[cl][1] / 26) * 1.1 + .45 * Math.sin(t * .8 + cl * 1.7));
  const foliage = back => CL.forEach(([cx, cy, r, b], n) => { if (b !== back) return;
    const q = p + (rand(n, 61) - .5) * .3 + (cx - 156) * -.003, pal = [0, 1, 2, 3, 4].map(k => blend(RAW['l' + k], mod(q, 4) > 2 && mod(q, 4) < 3.2 ? 2 : mod(q, 4) >= 3.2 ? 0 : q));
    const turn = p < 1 ? clamp((p - .16 - .4 * rand(n, 62)) / .24) : -1, ripe = smooth(.58, .97, p);
    const w4 = mod(q, 4), cover = w4 < 3 ? 1 - smooth(1.95, 2.72, w4) : smooth(3.3, 3.85, w4); if (cover <= 0) return;
    const ox = off(n), R = r + 1.5;
    for (let y = Math.max(0, Math.floor(cy - R)); y <= cy + R; y++) for (let x = Math.floor(cx - R); x <= cx + R; x++) {
      const u = (x + .5 - cx) / r, v = (y + .5 - cy) / (r * .82), e = Math.sqrt(u * u + v * v) + (noise(x / 1.7 + n * 9, y / 1.5) - .5) * .5; if (e > 1) continue;
      const a = clamp((cover * 1.25 - rand(x + n * 31, y)) * 5); if (a <= 0) continue;
      let l = 2.1 - u * 1.25 - v * 1.6 + (noise(x / 1.9 + n * 7, y / 1.4 + 3) - .5) * 1.9 - (back ? 1.3 : 0) + (156 - cx) * .012 - (cy - 10) * .05;
      const k = Math.round(clamp(l, 0, 4));
      let col = pal[k]; if (turn >= 0) col = mix(RAW['l' + k][0], mix(FRESH[k], RAW['l' + k][1], ripe), clamp((turn * 1.2 - rand(x, y + n * 17)) * 5));
      g.px(x + ox, y, col, a); } });
  foliage(1);
  const snow = bump(p, 3, .32, .7);
  for (let y = 0; y < 37; y++) for (let x = 115; x < 205; x++) { const w = wood[y * W + x]; if (!w) continue; const l = w - 1, bark = y > 31 ? .25 : noise(x / 1.1, y / 4 + 20) * .35, ox = y < 12 ? Math.round(sway * .5) : 0;
    g.px(x + ox, y, mix(c.trD, c.trL, clamp(Math.round((l * 1.25 - bark) * 4) / 4)));
    if (y > 0 && y < 33 && !wood[(y - 1) * W + x] && wood[y * W + x - 1] && wood[y * W + x + 1]) g.px(x + ox, y, '#e6f0ff', snow * .92); }
  foliage(0);
  // a lantern on the left bough is the warm heart of the dark half of the year
  const lamp = clamp(night + autumn * .75 + summer * .15), lx0 = 138 + Math.round(Math.sin(t * .9) * .6), fl = .92 + .08 * Math.sin(t * 2.1);
  g.line(138, 21, lx0, 23, c.trD); g.rect(lx0 - 1, 24, 3, 3, mix('#8a5a4a', '#ffc65a', lamp)); g.px(lx0, 25, mix('#d0a070', '#fff6c8', lamp)); g.rect(lx0 - 1, 23, 3, 1, c.trD);
  g.glow(lx0 + .5, 25.5, 13, '#ff8a30', .6 * lamp * fl); for (let x = 118; x < 160; x++) for (let y = Math.floor(hill[x]); y < H; y++) g.px(x, y, '#ffc071', .75 * lamp * fl * Math.exp(-(((x - lx0) / 10) ** 2) - ((y - 34) / 5) ** 2));
  for (let i = 0; i < 6; i++) { const x = 207 + i * 5, y = Math.floor(hill[x]); g.rect(x, y - 3, 1, 4, c.trD); g.px(x, y - 4, mix(c.trL, '#ffffff', winter * .8)); if (i < 5) for (let k = 1; k < 5; k++) { const yy = Math.floor(hill[x + k]); g.px(x + k, yy - 3, c.trL); g.px(x + k, yy - 1, mix(c.trD, c.trL, .4)); } }
  // ---- dog and swing ----
  const dy0 = 29; g.sprite(174, dy0, DOG, { d: c.dogs, k: '#2a1a20', s: mix(c.dogs, c.coat, clamp(autumn + winter)) }); const wag = Math.sin(t * 6) * smooth(-.2, .5, Math.sin(t * .4)); g.px(173, dy0 + 3 + (wag > 0 ? 0 : 1), c.dogs);
  const sw = Math.sin(t * 1.35) * (.2 + .04 * Math.sin(t * .17)), px0 = 192, len = 13, hx = px0 + Math.sin(sw) * len, hy = 18.5 + Math.cos(sw) * len;
  const gx = Math.round(hx) - 3, gy = Math.round(hy) - 7;
  g.line(px0 + 1, 19, gx + 5, gy + 6, mix(c.trD, c.trL, .3)); g.sprite(gx, gy, GIRL, { h: c.hat, f: '#ffd2b0', k: '#ffd2b0', s: c.scarf, c: c.coat });
  g.line(px0 - 1, 19, gx + 1, gy + 5, mix(c.trD, c.trL, .55)); g.rect(gx, gy + 7, 6, 1, c.trD); const kick = sw < 0 ? 1 : 0; g.px(gx, gy + 6, c.coat); g.px(gx - kick, gy + 7, mix(c.trD, '#6a4a5a', .5)); g.px(gx - kick, gy + 8 - kick, '#3a2438');
  // ---- what the air carries ----
  const wind = 1 + .3 * Math.sin(t * .1);
  const petal = autumn > spring ? [c.l3, c.l4] : [RAW.l3[0], RAW.l4[0]];
  for (let i = 0; i < 46; i++) { const T = 7 + 5 * rand(i, 70), s = t / T + rand(i, 71), k = Math.floor(s), u = s - k, leaf = i < 26; const am = Math.max(spring * .95, leaf ? bump(p, 2.2, .45, .75) : 0) * smooth(0, .1, u) * (1 - smooth(.88, 1, u)); if (am < .02) continue;
    const x = 128 + rand(i, k) * 66 + u * 34 * (rand(i, k + 500) - .15) * -1 + Math.sin(u * 9 + i) * 2.5, y0 = 8 + rand(i, k + 900) * 12, gy2 = hill[clamp(Math.floor(x), 0, W - 1)] + 1 + rand(i, k + 77) * 5, y = y0 + (gy2 - y0) * Math.pow(Math.min(1, u * 1.12), 1.2);
    g.px(x, y, petal[i % 2], am); if (autumn > spring && i % 3) g.px(x + (Math.sin(u * 14 + i) > 0 ? 1 : 0), y + (Math.sin(u * 14 + i) > 0 ? 0 : 1), c.l2, am); }
  const ff = bump(p, 1.2, .25, .6);
  if (ff > .01) for (let i = 0; i < 20; i++) { const x = 110 + rand(i, 80) * 116 + 5 * Math.sin(t * (.2 + .15 * rand(i, 81)) + i), y = 23 + rand(i, 82) * 16 + 2.2 * Math.sin(t * (.3 + .2 * rand(i, 83)) + i * 2), a = ff * Math.pow(.5 + .5 * Math.sin(t * (.7 + .5 * rand(i, 84)) + i * 2.4), 2); g.glow(Math.floor(x) + .0, Math.floor(y), 3.5, '#d8f050', .45 * a); g.px(x, y, '#fbffc0', a); }
  if (winter > .01) for (let i = 0; i < 95; i++) { const near2 = i < 26, v = near2 ? 5.5 + rand(i, 91) * 2 : 2.6 + rand(i, 91) * 1.6, y = mod(rand(i, 92) * 46 + t * v, 46) - 2, x = mod(rand(i, 93) * 250 - t * v * .35 * wind + 2 * Math.sin(t * .6 + i), 250) - 9; g.px(x, y, near2 ? '#ffffff' : '#bcd0f4', winter * (near2 ? .95 : .55)); }
} }; })();
