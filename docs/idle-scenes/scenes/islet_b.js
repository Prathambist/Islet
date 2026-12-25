(() => { const { C, clamp, smooth, mix, mod, rand, noise, ramp } = PX;
const DAY = 48, HZ = 27, TAU = Math.PI * 2;
// hour: sky top, middle, horizon | sea far, near | cloud lit, shade | ambient, key light
const HOURS = [
  [0, '#4a4a92', '#d987a4', '#ffd09a', '#e8a59c', '#3c4d86', '#ffe0c0', '#b0739a', '#a18ca8', '#ff9a68'],
  [4, '#3b8ad2', '#8ccbea', '#ffeccb', '#8fd3d6', '#2272a4', '#fffaf0', '#a9c3de', '#8f9dbd', '#c79a62'],
  [12, '#1f7fd6', '#56b8ee', '#c9f2f2', '#62d4d8', '#1277ac', '#ffffff', '#a5d0ea', '#93a4b8', '#a8946c'],
  [18.5, '#3f7cc6', '#a3bedc', '#ffe2a4', '#a9c4b8', '#23659a', '#fff3d4', '#b3a6c8', '#9793a6', '#c98a48'],
  [23, '#46397f', '#d65f7c', '#ffb25c', '#f0906c', '#3a3a78', '#ffc48a', '#93508a', '#8a6a8c', '#ee7440'],
  [26.5, '#20215a', '#663f8a', '#dc7486', '#9a5a8c', '#1f2558', '#c07098', '#4c3676', '#53528a', '#40407a'],
  [31, '#0b1238', '#1b2c66', '#3f5c98', '#2c4a84', '#0b1a40', '#5871ac', '#263a74', '#37477a', '#4c608c'],
  [40, '#0b1238', '#1b2c66', '#3c5a98', '#2a4882', '#0b1a40', '#546eaa', '#243871', '#37477a', '#4c608c'],
  [44.5, '#23285f', '#6a5496', '#cf8a9c', '#8d6a98', '#26346a', '#c98fae', '#5d4b88', '#5c5f94', '#5a5a80']
].map(r => [r[0], ...r.slice(1).map(C)]);
function light(h) {
  let i = HOURS.length - 1; while (HOURS[i][0] > h) i--;
  const a = HOURS[i], b = HOURS[(i + 1) % HOURS.length], f = (h - a[0]) / ((b[0] || DAY) - a[0]);
  return a.slice(1).map((c, k) => mix(c, b[k + 1], f));
}
// [time, value] pairs, eased between
const track = (k, h) => { if (h <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (h < k[i][0]) return k[i - 1][1] + (k[i][1] - k[i - 1][1]) * ((h - k[i - 1][0]) / (k[i][0] - k[i - 1][0])); return k[k.length - 1][1]; };
const during = (h, a, b, e = .5) => smooth(a, a + e, h) * (1 - smooth(b - e, b, h));

const IX = 129, IW = 45, FIRE = 131, DECK = 31;
const bulge = x => { const u = (x - IX) / IW; return Math.abs(u) < 1 ? Math.sqrt(1 - u * u) : 0; };
const sandTop = x => 32 - 3.4 * smooth(0, .75, bulge(x));
const shore = x => 32 + 4 * bulge(x);
const ground = x => x > 164 ? DECK : Math.min(DECK, Math.round(sandTop(x)) + 1);

const HAT = '#f4cf74', KEY = { h: HAT, H: '#cf9440', s: '#e9a679', e: '#3a2230', r: '#e8503e', R: '#b8323a', b: '#35528c', w: '#fff2dc' };
const HEAD = ['  hhh  ', 'hhhhhhh', ' HsssH ', '  sses ', '  sss  '];
const BODY = {
  a: [' RrrRr ', '  rrr  ', '  bbb  ', '  b b  '], b: ['  rRrr ', '  rrr  ', '  bbb  ', ' b   b '],
  up: ['  rrr  ', '  rrr  ', '  bbb  ', '  b b  '], sit: ['  rrRs ', '  rrr  ', '  bbbbb', '      s']
};

const TAIL = ['ww                 ww', 'mwww             wwwm', ' mdmwwww     wwwwmdm ', '  mddddmwwwwwmddddm  ', '    mdddddddddddm    ', '       mddddm        ', '         mdd         ', '         mdd         ', '         mddd        ', '        mdddd        ', '        mddddd       ', '       mdddddd       ', '       mddddddd      ', '      mdddddddd      ', '      mdddddddd      '];
const FISH_UP = ['    ooo ', '   ooeoo', '  oooooy', '  ooooy ', 'o oooy  ', 'oooo    ', ' ooo    ', '  oo    '], FISH_FLAT = ['   ooo    ', ' ooooooo o', 'oeoooooooo', ' yyyyyoo o', '   yy     '];

PX.scenes.islet_b = { title: 'The tiny islet', note: 'One castaway, one crab, one whole day', levels: 30, draw(g, t) {
  const h = mod(t, DAY), L = light(h), [sky0, sky1, sky2, sea0, sea1, cLit, cSh, amb, keyC] = L;
  const day = h < 24, p = (h % 24) / 24, alt = Math.sin(Math.PI * p), bx = 62 + 158 * p, by = 33 - 27 * alt;
  const dark = smooth(23, 28, h) * (1 - smooth(43, 47, h)), kI = smooth(0, .16, alt);
  const ll = Math.hypot((bx - 130) / 75, alt + .25), lx = (bx - 130) / 75 / ll, ly = -(alt + .25) / ll;
  const breeze = Math.sin(t * .9) * .6 + Math.sin(t * .37 + 1) * .4;
  const fire = smooth(26.6, 28, h) * (1 - .85 * smooth(41.5, 45, h)) * (1 - smooth(45, 47.5, h)), flick = .9 + .1 * Math.sin(t * 5) * Math.sin(t * 3.1);
  const win = smooth(22.5, 24.5, h) * (1 - smooth(43.8, 45, h)), lamp = smooth(23, 25, h) * (1 - smooth(45.5, 47.5, h));
  const bob = Math.sin(t * 1.1) * .8, boatY = 34 + Math.round(bob), lampX = 217, lampY = boatY - 12;
  const lamps = [[FIRE, 27, 30, C('#ff9a48'), 1.35 * fire * flick], [105, 24, 17, C('#ffc060'), .9 * win], [lampX, lampY + 2, 17, C('#ffbe60'), 1.3 * lamp]].filter(l => l[4] > .01);
  // paint a solid pixel: its own colour, lit by sky, sun or moon, and any flame nearby
  const S = (x, y, c, nx = 0, ny = -1) => {
    x = Math.floor(x); y = Math.floor(y); c = C(c); const d = kI * Math.max(0, nx * lx + ny * ly);
    let r = amb[0] + keyC[0] * d, gr = amb[1] + keyC[1] * d, b = amb[2] + keyC[2] * d;
    for (const l of lamps) { const q = 1 - Math.hypot(x - l[0], y - l[1]) / l[2]; if (q > 0) { const k = q * q * l[4]; r += l[3][0] * k; gr += l[3][1] * k; b += l[3][2] * k; } }
    g.px(x, y, [c[0] * r / 235, c[1] * gr / 235, c[2] * b / 235]);
  };
  const SP = (x, y, rows, key, flip) => rows.forEach((row, j) => { for (let i = 0; i < row.length; i++) { const c = key[row[i]]; if (c) S(x + (flip ? row.length - 1 - i : i), y + j, c, (i / row.length - .5) * (flip ? -1 : 1), -.7); } });

  // --- sky
  for (let y = 0; y < HZ; y++) { const c = ramp([sky0, sky1, sky2], Math.pow(y / HZ, 1.15)); for (let x = 0; x < 232; x++) g.px(x, y, c); }
  const starA = smooth(26, 30, h) * (1 - smooth(42.5, 46, h));
  if (starA > 0) for (let y = 0; y < 24; y++) for (let x = 48; x < 232; x++) { const d = (y - 19 + (x - 48) * .11 + 3 * noise(x / 23, 7)) / 5.5; if (Math.abs(d) >= 1) continue; const a = starA * (1 - d * d) * smooth(48, 80, x), n = noise(x / 7, y / 4); g.add(x, y, '#8a7cc8', a * (.04 + .2 * n * n)); if (rand(x, y + 90) > .965) g.add(x, y, '#cfd8ff', a * (.25 + .15 * Math.sin(t * .9 + x))); }
  if (starA > 0) for (let i = 0; i < 70; i++) { const y = rand(i, 1) * 23, big = i % 9 === 0; const a = starA * (big ? .9 : .25 + .4 * rand(i, 2)) * (.8 + .2 * Math.sin(t * (.6 + rand(i, 3)) + i)) * (1 - y / 32), x = rand(i) * 232; g.add(x, y, '#dfe8ff', a); if (big) { g.add(x + 1, y, '#8fa8ff', a * .25); g.add(x - 1, y, '#8fa8ff', a * .25); g.add(x, y + 1, '#8fa8ff', a * .25); g.add(x, y - 1, '#8fa8ff', a * .25); } }
  const sh = (h - 33) / 1.3; if (sh > 0 && sh < 1) for (let k = 0; k < 14; k++) g.add(212 - sh * 34 + k, 3 + sh * 12 - k * .35, '#dfe8ff', Math.sin(Math.PI * sh) * (1 - k / 14) * .9);
  const low = 1 - smooth(.1, .75, alt);
  // twilight outlasts the sun, so handing the sky to the moon never shows
  const dusk = during(h, 17, 28, 5), dawn = smooth(42.5, 48, h) + (h < 6 ? 1 - smooth(0, 6, h) : 0);
  if (dusk > 0) g.glow(219, 28, 50, '#ff8a4a', .5 * dusk); if (dawn > 0) g.glow(62, 28, 50, '#ff9a68', .5 * dawn);
  g.glow(bx, by, day ? 26 + 26 * low : 20, day ? mix('#fff0c0', '#ff9a50', low) : '#7f9ee0', (day ? .16 + .2 * low : .38) * kI);
  g.disc(bx, by, day ? 5.6 : 5, day ? (u, v) => mix(mix('#fffbe0', '#ffe9a8', low), mix('#ffe58a', '#ff8a52', low), v * .5 + .5) : (u, v) => (u + .25) ** 2 + (v + .3) ** 2 < .06 || (u - .2) ** 2 + (v - .3) ** 2 < .07 ? '#d3d8e6' : u * .7 + v * .7 > .55 ? '#b4c0e2' : '#f8f4e2');
  // cumulus: heaps of round lobes on a flat base, wrapped far off screen
  [[0, 24, .55, [[-15, 3], [-9, 6], [-1, 9.5], [8, 7], [15, 4]]], [105, 25, .55, [[-17, 3], [-11, 5.5], [-3, 7.5], [6, 10], [14, 6], [20, 3]]], [190, 21, .8, [[-8, 3], [-2, 5.5], [5, 4], [10, 2.5]]], [255, 15, 1, [[-5, 2.5], [0, 3.8], [5, 2.8]]]].forEach(([x0, base, v, lobes]) => {
    const cx = mod(x0 + t * v, 310) - 38;
    for (let x = Math.floor(cx - 24); x < cx + 24; x++) { let top = 0; for (const [ox, r] of lobes) { const d = (x + .5 - cx - ox) / (r * 1.35); if (Math.abs(d) < 1) top += (r * .85 * Math.sqrt(1 - d * d)) ** 6; } top = Math.cbrt(Math.sqrt(top));
      if (top > .6) { const y0 = Math.round(base - top); for (let y = y0; y <= base; y++) { const near = (y - y0) / 6.5 - lx * kI * (x - cx) / 60; g.px(x, y, near < .32 ? cLit : near < .62 ? mix(cLit, cSh, .45) : cSh, (.92 - .5 * smooth(base - 4, base + 1, y))); } } }
  });
  // far isles in the haze
  for (let x = 0; x < 232; x++) { const a = 5 * Math.exp(-(((x - 30) / 15) ** 2)) + 3.4 * Math.exp(-(((x - 50) / 8) ** 2)), b = 3.6 * Math.exp(-(((x - 184) / 9) ** 2)); const hh = Math.round(Math.max(a, b)); for (let k = 0; k < hh; k++) g.px(x, HZ - 1 - k, mix(cSh, sky2, .25 + .1 * (1 - k / hh)), .85); }

  // lighthouse on the far isle
  for (let y = 18; y < 25; y++) { const c = y % 4 < 2 ? '#f4e6e8' : '#c0485c'; [0, 1, 2].forEach(i => g.px(49 + i, y, mix(mix(cSh, c, .7 - .35 * dark), '#2a2850', i * .18))); }
  for (let y = 24; y < HZ; y++) for (let x = 48 - 2 * (y - 24); x <= 52 + 2 * (y - 24); x++) g.px(x, y, mix(cSh, '#2a2850', y === 24 ? .45 : .3));
  for (let x = 48; x <= 52; x++) g.px(x, 17, mix(cSh, '#3a3058', .6));
  if (dark > 0) { const a = dark * (.55 + .45 * Math.sin(t * TAU / 6)); g.px(50, 16, '#fff2b0', dark); g.px(51, 16, '#ffd070', dark); g.px(50, 15, '#8a4858', dark); g.glow(50.5, 16, 6, '#ffc868', .6 * a); for (let i = 3; i < 16; i++) { g.add(50 - i, 16, '#ffdc90', .2 * a * (1 - i / 16)); g.add(51 + i, 16, '#ffdc90', .2 * a * (1 - i / 16)); } for (let y = 28; y < 36; y += 2) g.add(50 + Math.round(Math.sin(y + t * 1.6)), y, '#ffc868', a * .5 * (1 - (y - 28) / 10)); }

  // gulls cross once by day
  for (let i = 0; i < 3; i++) { const k = (h - 5 - i * .5) / 15; if (k > 0 && k < 1) { const x = -8 + 250 * k, y = 9 + i * 3 + 2 * Math.sin(k * 9 + i), f = Math.sin(t * 5 + i * 2) * smooth(-.3, .4, Math.sin(t * .8 + i)), w = mix('#ffffff', cSh, .1); for (let s = -3; s <= 3; s++) g.px(x + s, y + (s ? -f * (Math.abs(s) - 1) * .8 - (Math.abs(s) === 2 ? .6 : 0) : .4), Math.abs(s) === 3 ? '#47506e' : w); } }

  // --- sea
  const gl = day ? mix('#fff6cf', '#ffb468', low) : C('#cfdcff'), glI = kI;
  for (let y = HZ; y < 42; y++) { const d = (y - HZ) / 14, base = mix(sea0, sea1, Math.pow(d, .7)), sx = 3 + d * 10;
    for (let x = 0; x < 232; x++) {
      const n = noise(x / sx + t * .12 + y * 7.3, y * 3.1 + t * .32), n2 = noise(x / (sx * .6) - t * .2 + y * 3.7, y * 5.3 - t * .45);
      let c = base; const q = Math.hypot((x - IX) / (IW + 15), (y - 32) / 8.5); if (q < 1) c = mix(c, mix('#58ded0', amb, .25).map((v, k) => v * (amb[k] + keyC[k] * .4 * kI) / 235), .6 * (1 - q) + .12);
      c = n > .66 ? mix(c, sky2, .28) : n < .3 ? mix(c, sea1, .4) : c;
      const w = 3 + d * 13, e = 1 - Math.abs(x - bx) / w; if (e > 0 && n2 > .74 - .42 * e) c = mix(c, gl, glI * (.45 + .45 * e));
      g.px(x, y, c); } }
  if (h > 34 && h < 40) { // midnight visitor: a whale's tail lifts, tips and slides under
    const up = smooth(34, 36, h) * (1 - smooth(37.4, 40, h)), X = 63, wl = 33, top = Math.round(wl + 1 - 15 * up);
    TAIL.forEach((r, j) => { if (top + j < wl) [...r].forEach((c, i) => { if (c !== ' ') g.px(X + i, top + j, c === 'w' ? '#b9cef4' : c === 'm' ? '#40598f' : '#121d42'); }); });
    for (const i of [2, 18]) for (let k = 0; k < 3; k++) { const q = mod(t * .5 + k / 3 + i, 1), y = top + 3 + q * 11; if (y < wl && up > .5) g.px(X + i, y, '#cfe0ff', (1 - q) * .8 * smooth(.5, .9, up)); }
    for (let x = -11; x <= 11; x++) { const a = up * (1 - Math.abs(x) / 13); g.px(X + 10 + x * .7, wl, '#d4e4ff', a * .9); g.px(X + 10 + x * 1.2, wl + 1 + (x & 1), '#8fa8dc', a * .5); }
  }

  // --- the islet
  for (let x = IX - IW; x <= IX + IW; x++) { const a = Math.round(sandTop(x)), b = Math.round(shore(x)), u = (x - IX) / IW;
    for (let y = a; y < b; y++) { const wet = y >= b - 1; S(x, y, wet ? '#c79a6c' : (rand(x, y) > .93 ? '#e0b880' : '#f5d79c'), u * .9, y < a + 2 ? -1 : -.55); } }
  // surf slides up and down the sand; it glows faintly in the deep of night
  const bio = smooth(31, 34, h) * (1 - smooth(41, 44, h));
  for (let x = IX - IW - 2; x <= IX + IW + 2; x++) { const s = Math.sin(t * .8 + x * .09), y = Math.round(shore(x) + .4 + s * .7), c = mix(mix(cLit, '#ffffff', .3 * (1 - dark)), '#4ff0e0', bio * .7); g.px(x, y, c, .85); if (noise(x / 5, t * .3) > .5) g.px(x, y + 2, c, .32); }
  // grass tufts and flowers
  [[92, 2], [124, 3], [143, 3], [151, 4], [155, 2], [161, 2]].forEach(([x, n]) => { const y = Math.round(sandTop(x)); for (let i = -1; i <= 1; i++) for (let k = 0; k < n - Math.abs(i); k++) S(x + i * (1 + k * .4) + (k > 1 ? breeze * .7 : 0), y - k, k ? '#6fb548' : '#3f8a48', i, -.7); });
  S(91, 27, '#ff7d9a'); S(153, 26, '#ffd86a');

  // --- hut
  const hy = 30;
  for (let y = 19; y < hy; y++) for (let x = 101; x <= 120; x++) S(x, y, x === 101 || x === 120 ? '#7a4a34' : (x + (y >> 1) * 2) % 4 < 2 ? '#d29a5c' : '#bd8149', x > 118 ? .8 : x < 103 ? -.8 : 0, y < 21 ? .8 : -.35);
  const door = during(h, 2.2, 4.6, .6) + during(h, 42.4, 44.6, .6), inside = mix(mix('#2a1a2a', amb, .06), '#ffb850', win * .85);
  for (let y = 20; y < hy; y++) for (let x = 111; x <= 117; x++) { if (y === 20 && (x === 111 || x === 117)) continue; if (x - 111 < 7 * (1 - door * .8)) S(x, y, x === 111 || y === 20 ? '#2f6e78' : x === 114 ? '#3a8a90' : '#46a3a4', 0, -.4); else g.px(x, y, inside); }
  if (door < .1) S(116, 25, '#ffe08a');
  for (let y = 22; y < 27; y++) for (let x = 103; x < 109; x++) { const edge = y === 22 || y === 26 || x === 103 || x === 108; if (edge) S(x, y, '#8a5638', 0, -.6); else g.px(x, y, mix(mix('#3a4a6a', sky1, .35), y === 23 ? '#fff0a8' : '#ffc050', win)); }
  if (win > .02) g.glow(105.5, 24.5, 9, '#ffb048', .4 * win);
  // thatch: three overlapping tiers with ragged fringes
  for (let y = 7; y <= 20; y++) { const half = 1.5 + (y - 7) * .92 + ((y - 7) % 5 === 4 ? .8 : 0); for (let x = Math.ceil(110.5 - half); x <= 110.5 + half; x++) { const u = x - 110.5, k = (y - 7) % 5; if (y === 20 && (x % 3 === 0)) continue; S(x, y, k === 4 ? '#a4703c' : (x * 3 + y) % 7 === 0 ? '#c99344' : k === 0 && y > 7 ? '#f3cf74' : '#e2b154', u > 0 ? .85 : -.85, -.6); } }
  for (let k = 0; k < 4; k++) S(110, 3 + k, '#8a5638', .5); for (let x = 0; x < 6; x++) { const o = Math.sin(x * .8 - t * 3) * x * .16; for (let k = 0; k < 3 - (x >> 1); k++) S(111 + x, 3 + k + (x >> 2) + o + .3, '#ee5a4a', 0, -.7); }
  // surfboard leaning on the wall: pointed nose, cream deck, coral stringer
  [1, 3, 3, 5, 5, 5, 5, 5, 5, 5, 5, 3, 3].forEach((w, j) => { const y = 17 + j, x0 = 96 - (w >> 1) + (j < 7 ? 1 : 0); for (let i = 0; i < w; i++) S(x0 + i, y, w > 1 && i === w >> 1 ? '#fff6e0' : i === w - 1 ? '#c8463c' : '#ff7a62', (i - w / 2) / 3, -.6); });

  // --- palm
  const top = [156 + breeze * 1.2, 9 + Math.abs(breeze) * .3], P = k => [(1 - k) ** 2 * 147 + 2 * k * (1 - k) * 146 + k * k * top[0], (1 - k) ** 2 * 31 + 2 * k * (1 - k) * 17 + k * k * top[1]];
  const frond = (a, len, back) => { a += breeze * .06 * (1 + .3 * Math.sin(a * 5)) + Math.sin(t * 1.7 + a * 3) * .025; const cx = Math.cos(a), cy = Math.sin(a);
    for (let i = 0; i <= len * 1.6; i++) { const s = i / 1.6, k = s / len, x = top[0] + cx * s, y = top[1] + cy * s + k * k * len * .62, leaf = Math.round((1 - Math.abs(k - .45) * 1.5) * (back ? 2.4 : 3.6)); 
      for (let j = Math.max(0, leaf); j > 0; j--) if (j < leaf || i % 3) S(x - cx * j * .35, y + j, back ? '#256b52' : j > 1 ? '#2f8a50' : '#4bab52', cx * .7, .1);
      S(x, y, back ? '#358258' : '#8fd45e', cx * .6, -.9); } };
  frond(-2.55, 11, 1); frond(-.75, 11, 1); frond(-1.75, 7, 1);
  for (let k = 0; k <= 1; k += .02) { const [x, y] = P(k), w = k < .12 ? 4 : k < .6 ? 3 : 2; for (let i = 0; i < w; i++) S(x - w / 2 + i + .5, y, Math.floor(y) % 3 === 0 ? '#8a5a3e' : i === 0 || i === w - 1 ? '#ad7a50' : '#c8935e', i === 0 ? -.9 : i === w - 1 ? .9 : 0, -.3); }
  [[-1, 2], [1, 3], [3, 1]].forEach(([a, b]) => { for (let i = 0; i < 4; i++) S(top[0] + a - 1 + (i & 1), top[1] + b + (i >> 1), i ? '#7a4530' : '#b87a50', 0, -.7); });
  frond(-3.0, 15); frond(-2.2, 13); frond(-.95, 12); frond(-.2, 15); frond(.75, 9); frond(2.5, 9);

  // --- campfire
  [-3, -2, 2, 3].forEach(i => S(FIRE + i, 30, '#9a92a0', i / 3, -.8)); for (let i = -2; i <= 2; i++) { S(FIRE + i, 29, i % 2 ? '#7a4a34' : '#5c3628'); }
  if (fire > .01) { for (let i = -2; i <= 2; i++) { const H = fire * (6.5 - Math.abs(i) * 2 + 1.4 * Math.sin(t * 6 + i * 1.7) * Math.sin(t * 3.7 + i)); for (let k = 0; k < H; k++) g.px(FIRE + i + (k > 3 ? Math.sin(t * 4 + k) * .7 + .5 : 0), 29 - k, k < H * .35 && Math.abs(i) < 2 ? '#fff2b0' : k < H * .7 ? '#ffb648' : '#f2643a', clamp(H - k)); }
    g.glow(FIRE, 27, 15, '#ff8a3a', .45 * fire * flick);
    for (let i = 0; i < 5; i++) { const k = mod(t * .35 + i / 5, 1); g.add(FIRE + Math.sin(k * 7 + i * 2) * 2.5 + k * 4, 24 - k * 18, '#ffa850', fire * Math.sin(Math.PI * k) * .9); } }

  // --- jetty and boat
  [170, 178, 186].forEach(x => { for (let y = 29; y < 37; y++) { S(x, y, y > 34 ? '#4c3a44' : '#9a6a48', -.7, -.2); S(x + 1, y, y > 34 ? '#3f303c' : '#74493a', .7, -.2); } });
  for (let x = 164; x <= 188; x++) { S(x, DECK, x % 4 === 0 ? '#a87650' : '#dba870', 0, -1); S(x, DECK + 1, '#7a4e3a', 0, .2); }
  for (let k = 0; k <= 1; k += .06) S(187 + 13 * k, 31 + 3 * Math.sin(Math.PI * k) + k * bob, '#e8d8b0');
  const HULL = ['w                w', 'ww              ww', 'wwwwwwwwwwwwwwwwww', ' tttttttttttttttt ', ' dtttttttttttttd  ', '   dddddddddddd   '];
  for (let y = 0; y < 13; y++) S(lampX - 3, boatY - 14 + y, '#8a5a40', .4); S(lampX - 2, boatY - 14, '#8a5a40'); S(lampX - 1, boatY - 14, '#8a5a40'); S(lampX, boatY - 14, '#8a5a40'); 
  SP(200, boatY - 4, HULL, { w: '#fff0d6', t: '#e8604c', d: '#a83c48' });
  S(205, boatY - 3, '#8a5a40'); S(206, boatY - 3, '#8a5a40'); S(211, boatY - 3, '#8a5a40'); S(210, boatY - 3, '#8a5a40');
  for (let j = 0; j < 4; j++) for (let i = -1; i <= 1; i++) { const x = lampX + i + Math.round(Math.sin(t * 1.1 + .8) * .4), y = boatY - 13 + j; if (j % 3 === 0) S(x, y, '#6a4838'); else g.px(x, y, mix(mix('#9ab0b8', amb, .4), i ? '#ffc45a' : '#fff4bc', lamp)); }
  if (lamp > .02) g.glow(lampX, lampY + 1, 12, '#ffb048', .5 * lamp);

  // --- reflections, squeezed and rippled
  for (let x = 84; x < 222; x++) { const boat = x >= 200 && x < 219, wl = boat ? boatY + 2 : Math.round(shore(x)) + 2; if (!boat && bulge(x) === 0) continue;
    for (let y = wl; y < 42; y++) { const d = y - wl, dx = Math.round(Math.sin(y * 1.9 + t * 1.6) * (.6 + d * .22)); g.px(x, y, g.get(clamp(x + dx, 84, 221), wl - (boat ? 1 : 4) - d * (boat ? 1.7 : 3)), (.42 + .16 * dark) * (1 - d / 12) * (boat ? smooth(9.5, 6, Math.abs(x - 209)) : smooth(.05, .6, bulge(x)))); } }
  lamps.forEach(l => { for (let y = 36; y < 42; y++) for (let i = -2; i <= 2; i++) if (noise(i * .7 + y * 5, t * .9 + y) > .42) g.add(l[0] + i + Math.sin(y * 2 + t * 1.6), y, l[3], .2 * Math.min(1, l[4]) * (1 - Math.abs(i) / 3)); });

  // --- the castaway's day
  const wx = track([[4.8, 114], [12.4, 183], [20.4, 183], [26, 139], [41, 139], [43.4, 114]], h), walking = (h > 4.8 && h < 12.4) || (h > 20.4 && h < 26) || (h > 41 && h < 43.4);
  const vis = smooth(2.8, 3.5, h) * (1 - smooth(43.5, 44.2, h)), left = (h > 20.4 && h < 43.6);
  const fishing = h >= 12.4 && h < 20.4, sit = fishing || (h >= 26 && h < 41), step = walking ? Math.floor(mod(wx / 2.5, 2)) : 0;
  const gx = Math.round(wx) - 3, gy = (fishing ? DECK : ground(wx)) + (sit ? 1 : 0) - 9 - step;
  if (vis > 0) {
    // blend towards what is behind, so stepping through the doorway is soft
    const back = vis < 1 ? Array.from({ length: 90 }, (_, i) => g.get(gx - 1 + i % 9, gy + Math.floor(i / 9))) : null;
    const nod = h > 29 && h < 41 ? (Math.sin(t * 2.4) > 0 ? 1 : 0) : 0, blink = mod(t, 3.7) < .16;
    SP(gx, gy + 4 + 1, BODY[sit ? 'sit' : during(h, 3.4, 4.7, .1) > .5 ? 'up' : step ? 'b' : 'a'], KEY, left);
    SP(gx, gy + nod, HEAD, blink ? { ...KEY, e: KEY.s } : KEY, left);
    if (h > 3.5 && h < 4.6) { S(gx, gy + 3, KEY.s); S(gx, gy + 4, KEY.r); S(gx + 6, gy + 3, KEY.s); S(gx + 6, gy + 4, KEY.r); }
    if (back) for (let i = 0; i < 90; i++) g.px(gx - 1 + i % 9, gy + Math.floor(i / 9), back[i], 1 - vis);
  }
  // rod over the shoulder, then out over the water
  const cast = smooth(12.4, 13.4, h) * (1 - smooth(19.6, 20.4, h)), bite = during(h, 17.6, 19, .3), lift = smooth(18.6, 19.4, h);
  if (vis > .9 && h > 4.8 && h < 26) { const dir = left ? -1 : 1, hx = gx + 3 + dir * 2, hyy = gy + 6, tx = hx + dir * (-7 + 16 * cast), ty = hyy - 9 + 2 * cast + bite * (3 + Math.sin(t * 9)) - lift * 3 * cast;
    const mx = (hx + tx) / 2 + dir * cast, my = (hyy + ty) / 2 - 1 - cast * 2; for (let k = 0; k <= 1; k += .07) S(hx * (1 - k) ** 2 + 2 * k * (1 - k) * mx + k * k * tx, hyy * (1 - k) ** 2 + 2 * k * (1 - k) * my + k * k * ty, '#a8683c');
    if (cast > .9 && lift < .1) { const fy = 36 + bite * 1.5 + Math.sin(t * 1.7) * .6; for (let y = ty + 1; y < fy; y++) g.px(tx, y, '#ffffff', .4); g.px(tx, fy, '#ff5a4a'); g.px(tx, fy - 1, '#ffffff'); for (let i = -3; i <= 3; i++) g.px(tx + i, fy + 1, cLit, .3 + bite * .4); }
  }
  // fish: a teasing leap, then the catch, then supper
  const FISH = ['  oo   o', 'ooooo oo', 'eoooooo ', ' yyyy oo'], fk = { o: '#ff9a4c', e: '#3a2230', y: '#ffe0a0' };
  const leap = (h - 14.6) / 1.5; if (leap > 0 && leap < 1) { const X = 78 - 24 * leap, Y = 32 - 19 * 4 * leap * (1 - leap) * .9, sp = Math.abs(leap - .5) < .17 ? FISH_FLAT : FISH_UP, down = leap > .5; sp.forEach((r, j) => [...(down || sp === FISH_FLAT ? r : [...r].reverse())].forEach((c, i) => { const y = Y + (sp === FISH_UP && down ? 7 - j : j), k = sp === FISH_UP && down ? r.length - 1 - i : i; if (fk[c] && y < 33) S(X + k, y, fk[c], 0, -.7); })); }
  [[14.6, 82], [16.0, 59]].forEach(([s, X]) => { const k = (h - s) / 1.3; if (k > 0 && k < 1) { for (let i = -1; i <= 1; i += .5) g.px(X + i * 6 * k, 33 - Math.sin(Math.PI * k) * (5 - Math.abs(i) * 3), '#ffffff', (1 - k) * .9); for (const s2 of [-1, 1]) for (let i = 0; i < 3; i++) g.px(X + s2 * (2 + k * 8 + i), 34, cLit, (1 - k) * .7); } });
  if (h > 18.8 && h < 33.2) { const f = smooth(18.8, 19.9, h), cook = smooth(26.4, 27.4, h), eat = smooth(32, 33.2, h), X = (196 - 9 * f) * (1 - smooth(20, 20.6, h)) + (gx - 8) * smooth(20, 20.6, h), Y = 36 - 13 * Math.sin(f * Math.PI * .62) + 4 * smooth(20, 20.8, h);
    const fx = X + (FIRE - 3 - X) * cook, fy = Y - 2 * smooth(20, 20.6, h) * (1 - cook) + (20 - Y) * cook, col = { o: mix('#c4f0ff', '#c98a4a', smooth(28, 31, h)), e: fk.e, y: mix('#ffffff', '#f0c078', smooth(28, 31, h)) };
    if (cook > .9) for (let k = 0; k <= 1; k += .08) S(FIRE + 1 + (gx - FIRE) * k, 22 + 4 * k, '#8a5a40');
    const held = smooth(20, 20.6, h) * (1 - cook);
    if (held > .5) { S(gx, gy + 6, KEY.s); S(gx - 1, gy + 6, KEY.s); }
    if (held > .01) FISH.forEach((r, j) => [...r].forEach((c, i) => { if (col[c]) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) g.px(fx + i + dx, fy + j + dy, '#1c1836', .5 * held); }));
    if (fy < 34 || f > .1) FISH.forEach((r, j) => [...r].forEach((c, i) => { if (col[c] && i > eat * 8.5 - .5) { S(fx + i, fy + j, col[c], 0, -.7); g.px(fx + i, fy + j, col[c], .5 * (1 - smooth(27, 31, h))); } })); }
  // ukulele by the fire, small notes drifting off
  const uke = during(h, 33.4, 41, .5); if (uke > .5) { const s = Math.round(Math.sin(t * 4.8) * .5); SP(gx - 3, gy + 5, ['nn     ', '  nnuuu', '    uou', '    uuu'], { n: '#7a4a34', u: '#f0a850', o: '#5a3028' }); S(gx + 2, gy + 6 + s, KEY.s); }
  for (let i = 0; i < 3; i++) { const k = mod(h * .22 + i / 3, 1), a = uke * Math.sin(Math.PI * k), x = 136 - k * 12 + Math.sin(k * 8 + i) * 2, y = 18 - k * 15; if (a > .05) { g.px(x, y + 2, '#ffe6a0', a); g.px(x + 1, y + 2, '#ffe6a0', a); for (let j = 0; j < 3; j++) g.px(x + 1, y + j, '#ffe6a0', a); g.px(x + 2, y, '#ffe6a0', a); } }

  // --- the crab: hides from footsteps, comes to the concert
  const cx = track([[13.5, 160], [16, 150], [19, 155], [23.5, 155], [29, 123], [41.8, 123], [46, 160]], h), out = Math.max(during(h, 7, 9.2, .5) * .5, smooth(12.6, 13.5, h) * (1 - smooth(46, 46.9, h))), moving = (h > 13.5 && h < 19) || (h > 23.5 && h < 29) || (h > 41.8 && h < 46);
  if (out > .02) { const base = 34, y = base - Math.round(5 * out), wave = uke > .5 ? (Math.sin(t * 4.8) > 0 ? 1 : 0) : (h > 19 && h < 20.6 ? 1 : 0), rows = [wave ? 'c e   e  ' : '  e   e  ', wave ? 'cc e e  c' : 'c  e e  c', wave ? ' c ccc cc' : 'cc ccc cc', '  ccCcc  ', moving && Math.sin(t * 10) > 0 ? ' l l l l ' : '  l l l l'];
    const X = Math.round(cx) - 4 + (uke > .5 ? wave : 0); rows.slice(0, base - y).forEach((r, j) => [...r].forEach((c, i) => { const col = { c: '#f0523e', C: '#ff9a70', e: '#fff4e0', l: '#b8303a' }[c]; if (col) S(X + i, y + j, col, (i - 4) / 6, -.8); })) }

  // fireflies in the palm's shade
  if (starA > 0) for (let i = 0; i < 9; i++) { const x = 155 + 13 * Math.sin(t * .23 + i * 2.1) + 5 * Math.sin(t * .6 + i), y = 22 + 6 * Math.sin(t * .31 + i * 1.7), a = starA * smooth(-.2, .8, Math.sin(t * 1.1 + i * 2.4)); g.px(x, y, '#e2ff6a', a); g.glow(x, y, 2.5, '#7ab020', a * .35); }
  // sleep, seen from outside
  const zz = Math.max(smooth(44.8, 46, h), 1 - smooth(1.2, 2.4, h)); for (let i = 0; i < 2; i++) { const k = mod(h / 3 + i / 2, 1), a = zz * Math.sin(Math.PI * k) * .9, x = 95 - k * 8, y = 14 - k * 12, w = 2 + Math.round(k); if (a > .05) for (let j = 0; j <= w; j++) { g.px(x + j, y, '#fff4e0', a); g.px(x + j, y + w, '#fff4e0', a); if (j && j < w) g.px(x + w - j, y + j, '#fff4e0', a); } }
  // dawn mist on the water
  const mist = smooth(43, 47, h) + (h < 6 ? 1 - smooth(1, 6, h) : 0); if (mist > .01) for (let y = 23; y < 36; y++) for (let x = 0; x < 232; x++) { const a = smooth(.42, .75, noise(x / 26 - t * .1, y / 5 + 3)) * (1 - Math.abs(y - 29) / 7) * .6 * Math.min(1, mist); if (a > 0) g.px(x, y, sky2, a); }
} }; })();
