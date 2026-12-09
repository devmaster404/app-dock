// Find the dock in a home-screen screenshot and cut out each icon, in the browser.
// The full screenshot never leaves the phone; only the icon cut-outs are posted.
// How: an icon's left and right sides are sharp vertical edges at the same x for many rows; wallpaper gradients,
// blur and the frosted dock are not. Pair those edges into equal-width, evenly spaced squares; the lowest row of them is the dock.
// ponytail: heuristic, no ML. If it isn't sure it says so and falls back to the usual dock spot; the user names every app anyway.
(function () {
  const W = 390;      // work at phone width
  const EDGE = 45;    // colour jump that counts as an edge

  async function load(src) {
    const img = new Image(); img.decoding = 'async';
    img.src = typeof src === 'string' ? src : URL.createObjectURL(src);
    await img.decode();
    return img;
  }
  const jump = (px, w, x, y) => { const i = (y * w + x) * 4, j = i - 4; return Math.abs(px[i] - px[j]) + Math.abs(px[i + 1] - px[j + 1]) + Math.abs(px[i + 2] - px[j + 2]) > EDGE; };

  // Icons in the window y0..y1 (a strip thinner than an icon's straight sides)
  function iconsIn(px, w, y0, y1) {
    const E = new Array(w).fill(0);
    for (let x = 1; x < w; x++) { let n = 0; for (let y = y0; y < y1; y++) if (jump(px, w, x, y)) n++; E[x] = n / (y1 - y0); }
    const peaks = [];
    for (let x = 1; x < w - 1; x++) if (E[x] >= 0.6 && E[x] >= E[x - 1] && E[x] > E[x + 1]) { if (peaks.length && x - peaks.at(-1) <= 3) continue; peaks.push(x); }
    const icons = [];
    for (let i = 0; i < peaks.length - 1;) {
      const width = peaks[i + 1] - peaks[i];
      if (width >= w * 0.09 && width <= w * 0.26) { icons.push([peaks[i], peaks[i + 1]]); i += 2; } else i++;
    }
    if (icons.length < 3 || icons.length > 6) return null;
    const ws = icons.map(([a, b]) => b - a), mw = ws.reduce((s, v) => s + v) / ws.length;
    if (ws.some(v => Math.abs(v - mw) > mw * 0.2)) return null;
    const gaps = icons.slice(1).map(([a], k) => a - icons[k][1]), mg = gaps.reduce((s, v) => s + v) / gaps.length;
    if (gaps.some(v => v < 2 || Math.abs(v - mg) > Math.max(6, mg * 0.5))) return null;
    return icons;
  }

  // Straight part of an icon's left side, found by walking up and down the edge from the window
  function verticalSpan(px, w, h, x, yMid) {
    const walk = dir => { let y = yMid, miss = 0; while (y > 0 && y < h - 1 && miss < 3) { y += dir; miss = jump(px, w, x, y) ? 0 : miss + 1; } return y - dir * miss; };
    return [walk(-1), walk(1)];
  }

  function cut(img, scale, box, out = 96) {
    const c = document.createElement('canvas'); c.width = c.height = out;
    const g = c.getContext('2d');
    g.beginPath(); g.roundRect(0, 0, out, out, out * 0.225); g.clip(); // rounded mask: the icon alone
    g.drawImage(img, box.x / scale, box.y / scale, box.size / scale, box.size / scale, 0, 0, out, out);
    return c.toDataURL('image/png');
  }

  // Returns { icons: [dataURL], boxes, confident, phone }; throws if the file isn't an image
  async function readDock(file) {
    const img = await load(file);
    const scale = W / img.naturalWidth, h = Math.round(img.naturalHeight * scale);
    const c = document.createElement('canvas'); c.width = W; c.height = h;
    const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, W, h);
    const px = g.getImageData(0, 0, W, h).data;
    // slide a thin window up from the bottom; most icons wins, ties go to the lowest row (the dock is the bottom row)
    const hw = Math.round(W * 0.05);
    let found = null, at = 0;
    for (let y0 = Math.round(h * 0.98) - hw; y0 > h * 0.65; y0 -= 2) {
      const f = iconsIn(px, W, y0, y0 + hw);
      if (f && (!found || f.length > found.length)) { found = f; at = y0 + hw / 2; }
    }
    let boxes, confident = !!found;
    if (found) {
      boxes = found.map(([a, b]) => {
        const size = b - a, [top, bottom] = verticalSpan(px, W, h, a, Math.round(at));
        // the straight side is shorter than the icon (rounded corners), so centre the square on it
        return { x: a, y: (top + bottom) / 2 - size / 2, size };
      });
    } else { // fallback: four squares in the usual dock spot
      const size = W * 0.16, gap = (W - 4 * size) / 5, y = h * 0.885 - size / 2;
      boxes = [0, 1, 2, 3].map(i => ({ x: gap + i * (size + gap), y, size }));
    }
    const phone = /iphone|ipad/i.test(navigator.userAgent) ? 'iphone' : /android/i.test(navigator.userAgent) ? 'android' : (h / W > 2.1 ? 'iphone' : 'android');
    return { icons: boxes.map(b => cut(img, scale, b)), boxes, confident, phone };
  }

  window.DockCapture = { readDock };
})();
