// Shared pixel engine. Colours are '#rrggbb' or [r,g,b] 0..255. All drawing goes into a float RGB buffer.
(function (root) {
  const cache = {};
  const C = c => typeof c !== 'string' ? c : cache[c] || (cache[c] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)));
  const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
  const smooth = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
  const mix = (a, b, t) => { a = C(a); b = C(b); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };
  const mul = (c, k) => { c = C(c); k = typeof k === 'number' ? [k, k, k] : k; return [c[0] * k[0], c[1] * k[1], c[2] * k[2]]; };
  const mod = (a, b) => ((a % b) + b) % b;
  const rand = (n, m = 0) => { let h = Math.imul(Math.floor(n) ^ 0x9E3779B9, 374761393) + Math.imul(Math.floor(m) + 1013, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const noise = (x, y = 0) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const a = rand(i, j), b = rand(i + 1, j), c = rand(i, j + 1), d = rand(i + 1, j + 1); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
  const fbm = (x, y = 0, n = 4) => { let s = 0, a = .5, m = 0; for (let k = 0; k < n; k++) { s += a * noise(x, y); m += a; a *= .5; x = x * 2 + 17.3; y = y * 2 + 9.1; } return s / m; };
  const ramp = (stops, t) => { t = clamp(t) * (stops.length - 1); const i = Math.min(stops.length - 2, Math.floor(t)); return mix(stops[i], stops[i + 1], t - i); };
  const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  function Canvas(w, h) {
    const buf = new Float32Array(w * h * 3), out = new Uint8ClampedArray(w * h * 4);
    const g = {
      w, h, buf,
      get(x, y) { x = clamp(Math.floor(x), 0, w - 1); y = clamp(Math.floor(y), 0, h - 1); const i = (y * w + x) * 3; return [buf[i], buf[i + 1], buf[i + 2]]; },
      px(x, y, c, a = 1) { x = Math.floor(x); y = Math.floor(y); if (x < 0 || y < 0 || x >= w || y >= h || a <= 0) return; c = C(c); const i = (y * w + x) * 3; buf[i] += (c[0] - buf[i]) * a; buf[i + 1] += (c[1] - buf[i + 1]) * a; buf[i + 2] += (c[2] - buf[i + 2]) * a; },
      add(x, y, c, a = 1) { x = Math.floor(x); y = Math.floor(y); if (x < 0 || y < 0 || x >= w || y >= h || a <= 0) return; c = C(c); const i = (y * w + x) * 3; buf[i] += c[0] * a; buf[i + 1] += c[1] * a; buf[i + 2] += c[2] * a; },
      rect(x, y, ww, hh, c, a = 1) { for (let j = 0; j < hh; j++) for (let i = 0; i < ww; i++) g.px(x + i, y + j, c, a); },
      each(f) { for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = f(x, y); if (c) g.px(x, y, c); } },
      disc(cx, cy, r, c, a = 1) { for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) g.px(x, y, typeof c === 'function' ? c((x - cx) / r, (y - cy) / r) : c, a); },
      glow(cx, cy, r, c, a = 1) { for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) { const d = Math.hypot(x - cx, y - cy) / r; if (d < 1) g.add(x, y, c, a * (1 - d) * (1 - d)); } },
      line(x0, y0, x1, y1, c, a = 1) { const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))); for (let i = 0; i <= n; i++) g.px(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, c, a); },
      // rows of text; each character looked up in key ('#rrggbb'), anything not in it is see-through
      sprite(x, y, rows, key, { flip = false, a = 1, tint = null } = {}) { rows.forEach((row, j) => [...row].forEach((ch, i) => { if (key[ch]) g.px(x + (flip ? row.length - 1 - i : i), y + j, tint ? mul(key[ch], tint) : key[ch], a); })); },
      // levels: colour steps per channel; ordered dithering between them gives the pixel-art look
      image(levels = 28) { const s = 255 / levels; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x), d = (bayer[(y & 3) * 4 + (x & 3)] + .5) / 16; for (let k = 0; k < 3; k++) out[i * 4 + k] = Math.floor(Math.min(255, Math.max(0, buf[i * 3 + k])) / s + d) * s; out[i * 4 + 3] = 255; } return out; }
    };
    return g;
  }
  root.PX = { C, clamp, smooth, mix, mul, mod, rand, noise, fbm, ramp, Canvas, scenes: {} };
})(typeof window !== 'undefined' ? window : globalThis);
