(() => { const { mix, mul, mod, ramp, rand, noise, fbm, clamp, smooth } = PX;
const TAU = Math.PI * 2, GROUND = 28;
const BOWL = ['..........y.y..', '.........y.y...', 'PPPPPPPPPPPPPPP', 'P.............P', 'P.ww.ww.ww.ww.P', '.P...........P.', '..PP.......PP..', '....PPPPPPP....'];
const FISH = ['......ccccc......', 'c...cc.....cc....', 'cc.c...c.....c...', 'c.c.....c..w..c..', 'c.c.....c.....c..', 'cc.c...c.....c...', 'c...cc.....cc....', '......ccccc......'];
const MOON = ['...vvv..', '.vv.v...', '.v.v....', 'v.v.....', 'v.v.....', 'v.v.....', '.v.v...v', '.v..vvv.', '..vv..v.', '...vvv..'];
const NEON = { P: ['#ff9cc4', '#ff2f86'], y: ['#fff0b8', '#ffa040'], w: ['#fff4d8', '#ff9a50'], c: ['#aefcff', '#12b8dc'], v: ['#dcc4ff', '#8648ff'] };
// far towers: x, width, top, layer (0 = furthest, palest), crown (0 flat, 1 stepped, 2 mast, 3 slanted, 4 water tank)
const TOWERS = [[68, 7, 11, 0, 1], [77, 6, 7, 0, 0], [87, 7, 4, 0, 2], [96, 6, 9, 0, 3], [104, 7, 5, 0, 1], [113, 5, 10, 0, 0], [120, 7, 6, 0, 0], [150, 7, 5, 0, 3], [160, 6, 3, 0, 1], [169, 7, 7, 0, 0], [179, 8, 4, 0, 2],
  [64, 8, 17, 1, 4], [81, 7, 12, 1, 1], [98, 7, 15, 1, 4], [108, 6, 11, 1, 2], [125, 9, 12, 1, 0], [156, 7, 13, 1, 0], [172, 7, 12, 1, 4], [182, 6, 15, 1, 0]];

// neon tube: coloured halo first, bright core on top
function neon(g, x, y, rows, k) {
  for (let j = 0; j < rows.length; j++) for (let i = 0; i < rows[j].length; i++) { const n = NEON[rows[j][i]]; if (n) g.glow(x + i, y + j, 3.5, n[1], .085 * k); }
  for (let j = 0; j < rows.length; j++) for (let i = 0; i < rows[j].length; i++) { const n = NEON[rows[j][i]]; if (n) g.px(x + i, y + j, mul(n[0], .82 + .18 * k)); }
}
function skyline(g, t) {
  for (let y = 0; y <= GROUND; y++) for (let x = 62; x <= 190; x++) {
    const core = Math.exp(-(((x - 96) / 40) ** 2)), v = y / 25 * (.7 + .45 * core);
    g.px(x, y, mul(ramp(['#0b1238', '#1b2260', '#3a3180', '#6c4594', '#a45c98', '#d0809c'], v), .84 + .3 * fbm(x / 26 + t * .03, y / 6 + 3, 2))); }
  for (const [x, w, top, layer, crown] of TOWERS) for (let i = 0; i < w; i++) {
    const mid = Math.abs(i - (w - 1) / 2);
    const y0 = top + (crown === 1 ? (mid > w / 2 - 1.2 ? 3 : mid > w / 2 - 2.2 ? 1 : 0) : crown === 3 ? Math.floor(i * .6) : crown === 4 ? (i > 0 && i < 4 ? -3 : 0) : 0);
    for (let j = y0; j <= GROUND; j++) {
      const depth = clamp((j - top) / (GROUND - top)), haze = g.get(x + i, j);
      let c = mix(layer ? '#201f5c' : '#4c489c', haze, (layer ? .08 : .25) + .45 * depth * depth);
      if (i === 0 || j === y0) c = mix(c, '#d890d0', layer ? .34 : .28);
      if (j > top + 1 && i > 0 && i < w - 1 && (j - top) % 2 === 0 && i % 2 && rand(x * 7 + i, j) > (layer ? .5 : .66))
        c = mix(c, rand(x + i, j + 50) > .3 ? '#ffc890' : '#88cce0', (layer ? .7 : .4) * (.85 + .15 * Math.sin(t * .2 + i * 5 + j)));
      g.px(x + i, j, c); } }
  for (const [x, y] of [[90, 4], [111, 11], [182, 4]]) { g.rect(x, y - 3, 1, 3, '#38307c'); g.px(x, y - 4, '#ff6078'); g.glow(x, y - 4, 4, '#ff3050', .35 + .25 * Math.sin(t * 1.1 + x)); }
}
function train(g, t) {
  const head = mod(t + 18, 25) * 34 - 20;   // off the right edge long before it comes round again
  for (let i = 0; i < 118; i++) { const x = Math.floor(head - i); if (x < 60 || x > 190) continue;
    const car = i % 29, gapCar = car === 28;
    for (let j = 13; j <= 17; j++) { if (gapCar && j < 16) continue; if ((i === 0) && j < 14) continue;
      let c = j === 13 ? '#7c78b0' : j === 17 ? '#24224c' : '#4c4a88';
      if ((j === 14 || j === 15) && car % 5 < 4 && car > 0 && car < 25) c = j === 14 ? '#ffe4b0' : '#e0a880';
      g.px(x, j, c); }
    if (i % 5 === 2) g.glow(x, 15, 7, '#ffb870', .12); }
  g.glow(head, 16, 16, '#fff0c8', .45);
  g.rect(60, 18, 130, 1, '#4a3f74'); g.rect(60, 19, 130, 1, '#1b1a42');
  for (let x = 72; x < 190; x += 24) { g.rect(x, 20, 2, 9, '#221f4c'); g.px(x - 1, 20, '#221f4c'); g.px(x + 2, 20, '#221f4c'); }
  // street-level mist swallows the feet of everything far away
  for (let y = 19; y <= GROUND; y++) for (let x = 60; x < 190; x++) g.px(x, y, '#b0689c', .72 * smooth(17, 28, y) * (.75 + .6 * noise(x / 16 - t * .12, y / 5)));
}
function buildings(g, t) {
  // left block: deliberately quiet, text sits on it
  for (let y = 0; y <= GROUND; y++) for (let x = 0; x < 65; x++) {
    let c = mix('#0a0c22', '#15143a', x / 65);
    if (y % 3 === 0) c = mul(c, .86);
    if (x > 61) c = mix(c, '#57407c', .3 + .15 * (x - 61));
    g.px(x, y, c); }
  g.rect(0, 13, 65, 1, '#262450'); g.rect(0, 14, 65, 1, '#070818');
  for (const [x, l] of [[6, .10], [20, .24], [34, .08], [50, .5]]) { g.rect(x, 4, 7, 6, mix('#0d1028', '#c07848', l)); g.rect(x + 3, 4, 1, 6, '#0c0d24'); g.rect(x - 1, 10, 9, 1, '#24224a'); }
  for (let x = 4; x < 40; x++) for (let y = 17; y <= GROUND; y++) g.px(x, y, y % 2 ? '#0c0e26' : '#131534');
  // vending machine
  g.rect(50, 17, 9, 12, '#1c5a7c'); g.rect(51, 18, 7, 7, '#b8f4f4');
  for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) g.px(51 + i * 2, 19 + j * 2, ['#ff5c80', '#ffb040', '#3c78e0', '#38b090'][(i + j * 3) % 4]);
  g.rect(51, 26, 7, 2, '#0c2c48'); g.rect(58, 17, 1, 12, '#123c60'); g.glow(54, 21, 19, '#30b0d0', .42);
  // right block: aquarium shop
  for (let y = 0; y <= GROUND; y++) for (let x = 187; x < 232; x++) {
    let c = mix('#1a1740', '#0c0d28', (x - 187) / 45);
    if (y % 3 === 0) c = mul(c, .86);
    if (x < 190) c = mix(c, '#6a4680', .55 - .15 * (x - 187));
    g.px(x, y, c); }
  g.rect(187, 14, 45, 1, '#2c4468'); g.rect(187, 15, 45, 1, '#080a20');
  g.rect(192, 17, 27, 9, '#0a1c38');
  for (let y = 18; y < 25; y++) for (let x = 193; x < 218; x++) {
    const ray = .5 + .5 * Math.sin(x * .55 + y * .35 + t * .5);
    g.px(x, y, mix(mix('#46d4d4', '#0e5288', (y - 18) / 7), '#c4fff0', .22 * ray * (1 - (y - 18) / 7))); }
  for (let i = 0; i < 6; i++) g.line(196 + i * 4, 24, 196 + i * 4 + Math.sin(t * .8 + i) * .9, 22 - rand(i) * 2, '#0c5c58');
  for (let i = 0; i < 4; i++) { const p = t * (.16 + i * .035) + i * 2, x = 205 + 9 * Math.sin(p), d = Math.cos(p) > 0 ? 1 : -1, y = 19 + i * 1.3 + .5 * Math.sin(t + i), c = ['#ff9a50', '#ffe08c', '#ff7088', '#ffb050'][i]; g.px(x, y, c); g.px(x - d, y, c); g.px(x - d * 2, y, c, .55); }
  g.rect(205, 17, 1, 9, '#0c1c38'); g.rect(191, 26, 29, 1, '#36587c');
  g.rect(223, 18, 7, 11, '#0a0b20'); g.rect(224, 19, 5, 6, '#4a2c4c'); g.glow(226, 21, 7, '#ff6890', .25);
  g.glow(205, 21, 24, '#18a0c0', .4);
  // hanging moon sign on its bracket
  g.line(65, 5, 76, 5, '#120f30'); g.line(65, 14, 67, 14, '#120f30');
  for (let j = 0; j < 14; j++) { const n = j === 0 || j === 13 ? 1 : 0; g.rect(67 + n, 4 + j, 12 - 2 * n, 1, n ? '#3a2468' : '#130d34'); }
  g.glow(73, 11, 24, '#7840f0', .42); neon(g, 69, 6, MOON, .9 + .1 * Math.sin(t * .7)); neon(g, 74, 9, ['.y.', 'yyy', '.y.'].map(r => r.replace(/y/g, 'v')), .8);
  g.glow(207, 7, 26, '#1098c8', .45); neon(g, 199, 3, FISH, .9 + .1 * Math.sin(t * .6 + 2));
  // cables sag between the blocks
  for (const [a, b, s] of [[1, 0, 5], [3, 2, 7]]) for (let x = 65; x < 188; x++) { const u = (x - 65) / 123; g.px(x, a + (b - a) * u + s * 4 * u * (1 - u) * (1 + .03 * Math.sin(t * .7)) * .6, '#0c0a28'); }
}
function walker(g, t) {
  const x = Math.round(250 - mod(t + 14, 76) * 5.5), bob = Math.sin(t * 6) > .3 ? 1 : 0, s = Math.sin(t * 3) * 2.2;
  if (x < -17 || x > 246) return;
  g.glow(x - 1, 14 + bob, 15, '#28d0b8', .42);
  g.line(x + 1, 24, x + 1 - s, 28, '#2c3868'); g.line(x, 24, x + s, 28, '#40588c');
  for (let j = 19 + bob; j < 25; j++) for (let i = -1; i < 3; i++) g.px(x + i, j, mix(i < 1 ? '#f0c860' : '#b08040', '#5c4458', (j - 19) / 8));
  g.rect(x - 1, 16 + bob, 3, 3, '#d8a850'); g.rect(x - 1, 17 + bob, 2, 2, '#ffc8a0'); g.rect(x - 1, 16 + bob, 3, 1, '#3a2028'); g.px(x + 1, 17 + bob, '#3a2028'); g.px(x - 2, 21 + bob, '#d89c88');
  g.line(x - 2, 12 + bob, x - 2, 21 + bob, '#8cdcd0');
  const r = [2, 5, 6, 7];
  for (let j = 0; j < 4; j++) for (let i = -r[j]; i <= r[j]; i++) { if (j === 3 && mod(i, 4) === 1) continue; g.px(x - 1 + i, 11 + j + bob, mix('#c8fff0', '#1c8c94', clamp(j / 4 + Math.abs(i) / 14 + (mod(i, 4) === 1 ? .2 : 0))), .9); }
}
function scooter(g) {
  g.sprite(84, 18, [
    '..........kkk...',
    '............s...',
    '............Ml..',
    '.RRR.......MM...',
    '.RRRkkkk...MM...',
    '..MMMMMM....MM..',
    '.MMMMMMM....MM..',
    '.MMMMMMMM...MMM.',
    '.MkkkMMmmmmMkkkM',
    '.kkgkk.....kkgkk',
    '..kkk.......kkk.'], { k: '#100c28', s: '#c8c0e8', M: '#8cf0d8', m: '#3c9c9c', R: '#f04868', g: '#b0a0d0', l: '#fff8d0' });
  g.glow(98, 20, 5, '#ffe0a0', .3);
}
function lantern(g, x, y, t, i) {
  const s = Math.sin(t * .9 + i * 2) * .8, w = [1, 2, 2, 2, 1];
  g.line(x, y - 2, x + s * .4, y, '#1c1024');
  g.glow(x + s, y + 3, 15, '#ff7828', .42);
  for (let j = 0; j < 5; j++) for (let k = -w[j]; k <= w[j]; k++) g.px(x + Math.round(s * (j + 1) / 5) + k, y + j, j === 0 || j === 4 ? '#c83c28' : mix('#fff0b0', '#ff7430', Math.abs(k) / 2.6 + (j === 3 ? .15 : 0)));
  g.px(x + Math.round(s), y + 5, '#ffb050');
}
function stall(g, t) {
  g.glow(138, 18, 46, '#ff7a30', .5);
  // lit interior
  for (let y = 12; y <= 22; y++) for (let x = 111; x <= 158; x++) { const d = Math.hypot((x - 138) / 24, (y - 14) / 10); g.px(x, y, ramp(['#ffc868', '#f49a40', '#c05c28', '#702c24'], d)); }
  g.rect(121, 17, 11, 1, '#8c4424'); for (let i = 0; i < 4; i++) { g.rect(122 + i * 3, 15, 2, 2, i % 2 ? '#d8583c' : '#fff0cc'); }
  g.rect(152, 15, 5, 5, '#a04c2c'); g.rect(153, 16, 3, 1, '#ffd890'); g.rect(153, 18, 2, 1, '#ffd890');
  // cook lifts noodles out of the pot, then lowers them
  const lift = .5 - .5 * Math.cos(t * TAU / 5), hy = Math.round(19 - 3 * lift), nod = lift > .6 ? 0 : 1;
  g.rect(137, 18, 6, 5, '#34507c'); g.rect(138, 19, 4, 4, '#f4ecd8'); g.px(142, 18, '#24385c');
  g.rect(138, 14 + nod, 4, 4, '#e8a070'); g.rect(138, 13 + nod, 4, 2, '#3c5c94'); g.rect(138, 14 + nod, 4, 1, '#fff4e0'); g.px(140, 14 + nod, '#e04038'); g.rect(138, 15 + nod, 1, 2, '#3a2028');
  g.px(141, 16 + nod, '#40201c'); g.rect(140, 17 + nod, 2, 1, '#5c3024');
  g.line(142, 19, 145, hy + 1, '#4a6c9c'); g.px(146, hy, '#e8a070'); g.line(146, hy, 150, hy - 1, '#5c2c1c');
  for (let i = 0; i < 3; i++) for (let y = hy; y < 21; y++) g.px(147 + i + (y > hy + 1 ? Math.round(.6 * Math.sin(t * 2 + y)) : 0), y, i % 2 ? '#e8b850' : '#fff4c0');
  g.rect(145, 20, 7, 3, '#4a4660'); g.rect(145, 20, 7, 1, '#b0a0a8');
  // counter
  g.rect(122, 22, 39, 1, '#ffc880'); g.rect(122, 23, 39, 1, '#a85430');
  for (let y = 24; y <= GROUND; y++) for (let x = 123; x <= 159; x++) g.px(x, y, mul(x % 5 === 0 ? '#3c1a28' : '#6c3030', 1.1 - .11 * (y - 24)));
  g.rect(123, 20, 4, 1, '#fff0d8'); g.rect(124, 21, 2, 1, '#d84c40'); g.rect(130, 20, 1, 2, '#c83830'); g.rect(132, 21, 1, 1, '#58884c');
  // posts and awning; stripes fan out with the slope
  g.rect(110, 13, 1, 16, '#2c1830'); g.rect(166, 13, 1, 16, '#2c1830');
  for (let j = 0; j < 5; j++) { const l = 113 - j * 1.5, r = 163 + j * 1.5; for (let x = Math.round(l); x <= r; x++) { const s = Math.floor((x - l) / (r - l) * 14) % 2, back = clamp(1 - Math.abs(x - 138) / 26); g.px(x, 8 + j, mix(s ? '#e8c8c0' : '#b02c44', '#2c1444', .5 - .09 * j - .1 * back)); } }
  for (let x = 107; x <= 169; x++) { const s = Math.floor((x - 107) / 63 * 14) % 2, c = s ? '#ffe0a8' : '#ec5438'; if (Math.sin(t * 1.1 + x * .16) + ((x - 107) % 4.5 > 1 && (x - 107) % 4.5 < 3.6 ? 1 : -.4) > .1) g.px(x, 13, c); }
  // rooftop bowl sign
  g.rect(132, 7, 1, 2, '#1a1030'); g.rect(144, 7, 1, 2, '#1a1030');
  g.glow(138, 4, 24, '#ff2878', .26); for (let j = 3; j < 6; j++) g.rect(j < 5 ? 132 : 133, j, j < 5 ? 13 : 11, 1, '#4c1040', .75); neon(g, 131, 0, BOWL, .92 + .08 * Math.sin(t * .8 + 1));
  lantern(g, 107, 15, t, 0); lantern(g, 169, 15, t, 1);
  // customer: leans in for a mouthful now and then
  const e = smooth(.3, .9, Math.sin(t * TAU / 9)), hx = 113 + Math.round(e * 2), y = 16 + Math.round(e);
  g.rect(111, 25, 6, 1, '#ffb868'); g.rect(113, 26, 2, 3, '#1c1030'); g.rect(112, 28, 4, 1, '#1c1030');
  g.rect(112, 20, 4, 5, '#1c6478'); g.rect(112, 20, 1, 5, '#70e0e0'); g.rect(116, 20, 1, 5, '#f0a060'); g.rect(116, 24, 3, 1, '#1c2448'); g.rect(118, 25, 1, 2, '#1c2448'); g.rect(118, 27, 2, 1, '#d07048');
  g.line(114, 21, 119, 20 + Math.round(e), '#3c7c88'); g.px(119, 20, '#ffc090');
  g.rect(hx, y, 4, 4, '#2a1830'); g.rect(hx + 2, y + 1, 2, 3, '#f0a878'); g.px(hx + 3, y + 1, '#ffd0a0'); g.rect(hx, y + 3, 3, 1, '#d84848');
  // cat, looking up at the counter
  const tail = Math.round(Math.sin(t * 1.3) * 1.4), K = '#140e28', O = '#ff9c58';
  g.sprite(171, 20, ['o..o....', 'okkk....', 'eekk....', 'okkk....', '.okkk...', '.okkkk..', '.okkkk..', '.okkkkk.', '.ookokk.'], { k: K, o: O, e: mod(t, 5.3) < .18 ? K : '#e8ff90' });
  g.px(172, 22, K); g.rect(178, 28, 2, 1, K); g.px(180, 27, K); g.px(180 + Math.round(tail / 2), 26, K); g.px(180 + tail, 25, K);
}
function steam(g, t) {
  // pot steam curls out over the awning and takes the sign's colour
  for (let y = 18; y >= 0; y--) { const p = (18 - y) / 18, c = mix('#fff0cc', '#f0a8d4', smooth(.2, .7, p));
    for (let k = 0; k < 2; k++) {
      const x = 149 + k * 2 + p * 13 + (.4 + 3.4 * p) * Math.sin(p * 6 - t * 1.1 + k * 2.1), w = .8 + 2.6 * p;
      const a = (.62 - .38 * p) * smooth(0, .12, p) * (.45 + .75 * noise(y / 3.5 + t * 1.3, k * 9));
      for (let i = Math.floor(x - w); i <= x + w + 1; i++) g.px(i, y, c, a * clamp(1 - Math.abs(i - x) / (w + .6))); } }
  for (let i = 0; i < 4; i++) { const p = mod(t / 3.2 + i / 4, 1); g.glow(123 + Math.sin(p * 6 + i) * 1.2, 19 - p * 6, 2.5, '#fff0d0', .3 * Math.sin(p * Math.PI)); }
}
// where water pools; fixed, so worked out once
const WET = Float32Array.from({ length: 232 * 12 }, (_, i) => smooth(.36, .6, fbm((i % 232) / 34 + 8, Math.floor(i / 232) / 4, 2)));
function road(g, t) {
  for (let x = 0; x < 232; x++) { const a = g.get(x, 27), b = g.get(x, 22); g.px(x, 29, [0, 1, 2].map(k => 14 + .3 * a[k] + .22 * b[k])); }
  for (let y = 30; y < 42; y++) { const d = y - 30, near = d / 11;
    const sway = (.3 + 1.9 * near) * (Math.sin(y * 2.2 - t * 1.6) + .5 * Math.sin(y * 3.7 + t * .9));
    for (let x = 0; x < 232; x++) {
      const wet = WET[d * 232 + x], sx = x + sway + .4 * Math.sin(x * .21 + t * .8);
      let r = 0, gg = 0, b = 0;   // smear upwards: wet asphalt stretches lights into columns
      for (let k = 0; k < 6; k++) { const c = g.get(sx + (k & 1) * .8 - .4, Math.min(GROUND, 28.5 - d * 1.9 - (k - 2) * 1.9)); r += c[0]; gg += c[1]; b += c[2]; }
      const f = (.075 + .05 * wet + .03 * near) * (.9 + .18 * Math.sin(y * 2.1 - t * 1.1 + x * .06));
      g.px(x, y, [7 + r * f, 7 + gg * f, 20 + b * f * 1.08]); } }
}
function rain(g, t, far) {
  const n = far ? 90 : 56, v = far ? 38 : 74, len = far ? 2 : 5;
  for (let i = 0; i < n; i++) { const T = (far ? 1.25 : 1) + rand(i, 9) * .5, q = t / T + rand(i, 3), cyc = Math.floor(q), s = (q - cyc) * T, x0 = rand(i + (far ? 500 : 0), cyc) * 246, land = far ? 28 : 31 + rand(i, cyc + 77) * 10, y = s * v - 6;
    for (let k = 0; k < len; k++) { const yy = y - k; if (yy > land || yy < 0) continue; const x = x0 - yy * .16, c = g.get(x, yy), lum = (c[0] + c[1] + c[2]) / 765;
      g.add(x, yy, mix('#8ca0e0', c, .45), (far ? .16 + .4 * lum : (.26 + .5 * lum) * (1 - k / len * .7))); }
    if (!far) { const q2 = s - (land + 6) / v; if (q2 > 0 && q2 < .35) { const x = x0 - land * .16, p = q2 / .35, r = 1 + p * 3, c = g.get(x, land); const a = (1 - p) * .4; for (const d of [-1, 1]) { g.add(x + d * r, land, mix('#7088c0', c, .4), a); if (p < .5) g.add(x + d * r * .7, land - 1, '#90a8e0', a * .35); } } } }
}
function drips(g, t) {
  for (let i = 0; i < 12; i++) { const T = 1.6 + rand(i) * 1.4, q = mod(t + rand(i, 4) * T, T), x = 108 + i * 5.5, y = 13 + 60 * q * q; if (y < 28) { g.add(x, y, '#ffc890', .5); g.add(x, y - 1, '#ffc890', .25); } else { const p = (q - .5) / .3; if (p < 1) for (const d of [-1, 1]) g.add(x + d * (1 + p * 2), 28 - Math.sin(p * Math.PI), '#ffc890', .4 * (1 - p)); } }
}
PX.scenes.neon_a = { title: 'Noodle bar in the rain', note: 'A warm stall on a wet neon street', levels: 52, draw(g, t) {
  skyline(g, t); train(g, t); rain(g, t, true); buildings(g, t); scooter(g); walker(g, t); stall(g, t); steam(g, t); drips(g, t); road(g, t); rain(g, t, false);
} }; })();
