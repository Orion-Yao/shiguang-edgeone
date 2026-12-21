(function () {
  'use strict';

  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const finite = (v, fallback) => Number.isFinite(Number(v)) ? Number(v) : fallback;
  function random(seed) {
    let value = (finite(seed, 1) >>> 0) || 1;
    return function () {
      value += 0x6D2B79F5;
      let t = value;
      t = Math.imul(t ^ t >>> 15, t | 1);
      t ^= t + Math.imul(t ^ t >>> 7, t | 61);
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function shuffled(count, rng) {
    const order = Array.from({ length: count }, (_, i) => i);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }
    return order;
  }

  /** Rectangles are in canvas pixels. A zero photo count produces index -1. */
  function layout(config, photoCount) {
    config = config || {};
    const width = Math.max(1, Math.round(finite(config.width, 1920)));
    const height = Math.max(1, Math.round(finite(config.height, 1080)));
    const tall = height > width;
    const density = ['airy', 'balanced', 'dense'].indexOf(config.density);
    const d = density < 0 ? 1 : density;
    const count = Math.max(0, Math.floor(finite(photoCount, 0)));
    const rng = random(config.seed);
    const order = shuffled(count, rng);
    const slots = [];
    const centerHeight = Math.round(height * (tall ? 0.23 : 0.40));
    const centerTop = Math.round((height - centerHeight) * (tall ? 0.46 : 0.50));
    const centerBottom = centerTop + centerHeight;
    function add(x, y, w, h) {
      if (w <= 0 || h <= 0) return;
      slots.push({ x, y, w, h, index: count ? order[slots.length % count] : -1 });
    }
    function cuts(start, extent, n, irregular) {
      const weights = Array.from({ length: n }, () => irregular ? 0.72 + rng() * 0.56 : 1);
      const sum = weights.reduce((a, b) => a + b, 0);
      let used = 0;
      const result = [start];
      weights.forEach((w, i) => {
        used += w;
        result.push(i === n - 1 ? start + extent : start + Math.round(extent * used / sum));
      });
      return result;
    }
    function rows(y, h, rowCount, cols, irregular) {
      const ys = cuts(y, h, rowCount, false);
      for (let row = 0; row < rowCount; row++) {
        const xs = cuts(0, width, cols, irregular);
        for (let col = 0; col < cols; col++) add(xs[col], ys[row], xs[col + 1] - xs[col], ys[row + 1] - ys[row]);
      }
    }
    function masonry(y, h, cols, usualRows) {
      const xs = cuts(0, width, cols, true);
      for (let col = 0; col < cols; col++) {
        const n = Math.max(1, usualRows + (col % 3 === 0 ? -1 : 0));
        const ys = cuts(y, h, n, true);
        for (let row = 0; row < n; row++) add(xs[col], ys[row], xs[col + 1] - xs[col], ys[row + 1] - ys[row]);
      }
    }
    const cols = tall ? [4, 6, 8][d] : [5, 7, 9][d];
    const upperRows = tall ? [2, 3, 3][d] : [1, 2, 2][d];
    const lowerRows = tall ? [3, 4, 4][d] : [1, 2, 2][d];
    const middleCols = [4, 4, 6][d];
    if (config.layout === 'mosaic') masonry(0, centerTop, cols, Math.max(2, upperRows));
    else rows(0, centerTop, upperRows, cols, false);
    rows(centerTop, centerHeight, 1, middleCols, config.layout === 'mosaic');
    if (config.layout === 'mosaic') masonry(centerBottom, height - centerBottom, cols, Math.max(2, lowerRows));
    else rows(centerBottom, height - centerBottom, lowerRows, cols, false);
    return slots;
  }


 window.legacyLayout=(c,n)=>{
 const [a,b]=Layout.ratios[c.ratio],w=Math.round(1600*a/Math.max(a,b)),h=Math.round(1600*b/Math.max(a,b));
 return layout({...c,width:w,height:h},n).map(s=>({index:s.index,x:s.x/w,y:s.y/h,w:s.w/w,h:s.h/h,main:s.h/h>=.22}))
 };
})();
