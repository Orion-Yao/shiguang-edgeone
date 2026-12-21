(function (global) {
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

  const scaleBox = window.Layout.scaleBox;
  /** The result contains all rectangular strokes; fill them together as one path. */
  function getDigits(year, x, y, width, height, stroke) {
    const digits = String(year == null ? new Date().getFullYear() : year).replace(/[^0-9]/g, '').slice(0, 4) || '2026';
    const gap = digits.length > 1 ? width * 0.10 : 0;
    const dw = (width - gap * (digits.length - 1)) / digits.length;
    const t = Math.min(dw * clamp(finite(stroke, 0.26), 0.14, 0.42), height * 0.30);
    const middle = (height - t) / 2;
    const result = [];
    digits.split('').forEach((digit, digitIndex) => {
      const left = x + digitIndex * (dw + gap);
      function rect(rx, ry, w, h) {
        result.push({ x: left + rx, y: y + ry, w, h, digit, digitIndex });
      }
      const top = () => rect(0, 0, dw, t);
      const mid = () => rect(0, middle, dw, t);
      const bottom = () => rect(0, height - t, dw, t);
      const fullLeft = () => rect(0, 0, t, height);
      const fullRight = () => rect(dw - t, 0, t, height);
      const upperLeft = () => rect(0, 0, t, middle + t);
      const upperRight = () => rect(dw - t, 0, t, middle + t);
      const lowerLeft = () => rect(0, middle, t, height - middle);
      const lowerRight = () => rect(dw - t, middle, t, height - middle);
      switch (digit) {
        case '0': top(); bottom(); fullLeft(); fullRight(); break;
        case '1': rect((dw - t) / 2, 0, t, height); rect(0, 0, (dw + t) / 2, t); bottom(); break;
        case '2': top(); mid(); bottom(); upperRight(); lowerLeft(); break;
        case '3': top(); mid(); bottom(); fullRight(); break;
        case '4': upperLeft(); mid(); fullRight(); break;
        case '5': top(); mid(); bottom(); upperLeft(); lowerRight(); break;
        case '6': top(); mid(); bottom(); fullLeft(); lowerRight(); break;
        case '7': top(); fullRight(); break;
        case '8': top(); mid(); bottom(); fullLeft(); fullRight(); break;
        case '9': top(); mid(); bottom(); upperLeft(); fullRight(); break;
      }
    });
    return result;
  }

  function yearBox(width, height, config) {
    const tall = height > width;
    const scale = clamp(finite(config.yearScale, 1), 0.45, 1.45);
    const w = Math.min(width * 0.97, width * 0.90 * scale);
    const h = Math.min(height * 0.65, height * (config.band || (tall ? 0.23 : 0.40)) * scale);
    const middle = clamp(finite(config.yearY, 0.5), 0, 1) * height;
    return { x: (width - w) / 2, y: clamp(middle - h / 2, 0, height - h), w, h };
  }
  function validColor(value, fallback) {
    return typeof value === 'string' && /^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(value) ? value : fallback;
  }
  function renderYear(ctx, width, height, config) {
    config = config || {};
    if (config.showYear === false) return null;
    const box = yearBox(width, height, config);
    const palette = Array.isArray(config.palette) ? config.palette : [];
    const gradient = ctx.createLinearGradient(0, box.y, 0, box.y + box.h);
    gradient.addColorStop(0, validColor(palette[0], '#F579A4'));
    gradient.addColorStop(1, validColor(palette[1], '#FFE35B'));
    ctx.save();
    ctx.fillStyle = gradient;
    ctx.beginPath();
    getDigits(config.year, box.x, box.y, box.w, box.h, config.stroke).forEach(r => ctx.rect(r.x, r.y, r.w, r.h));
    ctx.fill();
    ctx.restore();
    return box;
  }

  function drawPhoto(ctx, photo, rect, crop) {
    const image = photo && (photo.image || photo);
    const iw = finite(photo && photo.width, image && (image.naturalWidth || image.width));
    const ih = finite(photo && photo.height, image && (image.naturalHeight || image.height));
    if (!image || !(iw > 0 && ih > 0)) return false;
    crop = crop || {};
    const zoom = clamp(finite(crop.zoom, 1), 1, 4);
    const scale = Math.max(rect.w / iw, rect.h / ih) * zoom;
    const dw = iw * scale;
    const dh = ih * scale;
    const dx = rect.x - (dw - rect.w) * clamp(finite(crop.x, 0.5), 0, 1);
    const dy = rect.y - (dh - rect.h) * clamp(finite(crop.y, 0.5), 0, 1);
    try { ctx.drawImage(image, dx, dy, dw, dh); return true; }
    catch (_) { return false; }
  }

  /** options.yearOnly clears the canvas and renders only the transparent year. */
  function render(canvas, photos, config, options) {
    config = config || {};
    options = options || {};
    photos = Array.isArray(photos) ? photos : [];
    const width = canvas.width;
    const height = canvas.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('浏览器无法创建画布。');
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.clearRect(0, 0, width, height);
    if (options.yearOnly) {
      renderYear(ctx, width, height, config);
      ctx.restore();
      return [];
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.fillStyle = '#102235';
    ctx.fillRect(0, 0, width, height);
    const gutter = clamp(finite(config.gap, 0), 0, 60) * Math.max(width, height) / 1920;
    const baseSlots = config.boxes.map(s=>scaleBox(s,width,height));
    const assignments = config.assignments || {};
    const crops = config.crops || {};
    const slots = baseSlots.map((original, slotIndex) => {
      const hasAssignment = Object.prototype.hasOwnProperty.call(assignments, slotIndex);
      const assigned = hasAssignment ? Math.floor(finite(assignments[slotIndex], original.index)) : original.index;
      const index = assigned >= 0 && assigned < photos.length ? assigned : original.index;
      const inset = Math.min(gutter / 2, original.w / 4, original.h / 4);
      const rect = { x: original.x + inset, y: original.y + inset, w: original.w - inset * 2, h: original.h - inset * 2, index };
      ctx.save();
      ctx.beginPath(); ctx.rect(rect.x, rect.y, rect.w, rect.h); ctx.clip();
      drawPhoto(ctx, photos[index], rect, crops[slotIndex]);
      ctx.restore();
      return {...rect, main:original.main};
    });
    if(options.baseOnly){ctx.restore();return slots;}
    return finish(ctx,width,height,config,slots);
  }
  function finish(ctx,width,height,config,slots){
    const dim = clamp(finite(config.dim, 0), 0, 0.8);
    if (dim) { ctx.fillStyle = 'rgba(3,10,19,' + dim + ')'; ctx.fillRect(0, 0, width, height); }
    renderYear(ctx, width, height, config);
    const author = String(config.author || '').trim();
    const subtitle = String(config.subtitle || '').trim();
    if (author || subtitle) {
      const fs = Math.max(10, width * 0.0105);
      const pad = width * 0.027;
      const y = height - pad;
      const shade = ctx.createLinearGradient(0, height - fs * 5, 0, height);
      shade.addColorStop(0, 'rgba(0,0,0,0)'); shade.addColorStop(1, 'rgba(0,0,0,.56)');
      ctx.fillStyle = shade; ctx.fillRect(0, height - fs * 5, width, fs * 5);
      ctx.fillStyle = '#ffffff';
      ctx.font = '500 ' + fs + 'px "Microsoft YaHei", "PingFang SC", Arial, sans-serif';
      ctx.textBaseline = 'alphabetic';
      ctx.textAlign = 'left'; ctx.fillText(author, pad, y, width * .45);
      ctx.textAlign = 'right'; ctx.fillText(subtitle, width - pad, y, width * .45);
    }
    ctx.restore();
    return slots;
  }

  global.CoverEngine = Object.freeze({ ...window.Layout, finish, drawPhoto, render, renderYear, getDigits, yearBox });
})(typeof window !== 'undefined' ? window : globalThis);
