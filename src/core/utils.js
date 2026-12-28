// Utilidades matemáticas, de color, Canvas y DOM.

export const TAU = Math.PI * 2;

export function clamp(v, min, max) {
  return v < min ? min : v > max ? max : v;
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function invLerp(a, b, v) {
  if (a === b) return 0;
  return clamp((v - a) / (b - a), 0, 1);
}

/** Mueve `current` hacia `target` como máximo `maxDelta`. */
export function approach(current, target, maxDelta) {
  if (current < target) return Math.min(current + maxDelta, target);
  if (current > target) return Math.max(current - maxDelta, target);
  return target;
}

export function rand(min = 1, max) {
  if (max === undefined) {
    max = min;
    min = 0;
  }
  return min + Math.random() * (max - min);
}

export function randInt(min, max) {
  return Math.floor(rand(min, max + 1));
}

export function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function shuffle(arr) {
  const copy = arr.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** RNG determinista (mulberry32) por si se necesita un trazado reproducible. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function easeOutCubic(t) {
  return 1 - Math.pow(1 - clamp(t, 0, 1), 3);
}

export function easeInOutSine(t) {
  return -(Math.cos(Math.PI * clamp(t, 0, 1)) - 1) / 2;
}

export function easeOutBack(t) {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const x = clamp(t, 0, 1);
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

export function damp(current, target, lambda, dt) {
  return lerp(current, target, 1 - Math.exp(-lambda * dt));
}

/** Elige una clave de un objeto de pesos: { a: 0.5, b: 0.5 }. */
export function pickWeighted(weights) {
  let total = 0;
  for (const key in weights) total += Math.max(0, weights[key]);
  let r = Math.random() * total;
  for (const key in weights) {
    r -= Math.max(0, weights[key]);
    if (r <= 0) return key;
  }
  return Object.keys(weights)[0];
}

// ---------------------------------------------------------------------------
// Color
// ---------------------------------------------------------------------------
function parseHex(hex) {
  let h = String(hex || '#FFB7D5').replace('#', '').trim();
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  if (h.length !== 6 || /[^0-9a-f]/i.test(h)) return { r: 255, g: 183, b: 213 };
  return {
    r: parseInt(h.slice(0, 2), 16),
    g: parseInt(h.slice(2, 4), 16),
    b: parseInt(h.slice(4, 6), 16),
  };
}

export function rgba(hex, alpha = 1) {
  const { r, g, b } = parseHex(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/** Mezcla un color hex con blanco (amount > 0) o con negro (amount < 0). */
export function shade(hex, amount) {
  const { r, g, b } = parseHex(hex);
  const t = amount < 0 ? 0 : 255;
  const p = Math.abs(amount);
  const nr = Math.round(lerp(r, t, p));
  const ng = Math.round(lerp(g, t, p));
  const nb = Math.round(lerp(b, t, p));
  return `#${[nr, ng, nb].map((v) => clamp(v, 0, 255).toString(16).padStart(2, '0')).join('')}`;
}

export function mixHex(hexA, hexB, t) {
  const a = parseHex(hexA);
  const b = parseHex(hexB);
  const k = clamp(t, 0, 1);
  const to = (v) => Math.round(v).toString(16).padStart(2, '0');
  return `#${to(lerp(a.r, b.r, k))}${to(lerp(a.g, b.g, k))}${to(lerp(a.b, b.b, k))}`;
}

export function isLightColor(hex) {
  const { r, g, b } = parseHex(hex);
  return (r * 299 + g * 587 + b * 114) / 1000 > 185;
}

// ---------------------------------------------------------------------------
// Canvas
// ---------------------------------------------------------------------------
export function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(typeof r === 'number' ? r : 8, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

export function fillRoundRect(ctx, x, y, w, h, r, fill, stroke, lineWidth = 2) {
  roundRect(ctx, x, y, w, h, r);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
}

export function starPath(ctx, cx, cy, outer, inner, points = 5, rotation = -Math.PI / 2) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = rotation + (i * Math.PI) / points;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

export function drawStar(ctx, cx, cy, outer, inner, fill, stroke, lineWidth = 2, points = 5, rotation = -Math.PI / 2) {
  starPath(ctx, cx, cy, outer, inner, points, rotation);
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
}

export function drawHeart(ctx, cx, cy, size, fill, stroke, lineWidth = 2) {
  ctx.save();
  ctx.translate(cx, cy);
  const s = size / 16;
  ctx.beginPath();
  ctx.moveTo(0, 6 * s);
  ctx.bezierCurveTo(-10 * s, -2 * s, -7.5 * s, -10 * s, 0, -4.5 * s);
  ctx.bezierCurveTo(7.5 * s, -10 * s, 10 * s, -2 * s, 0, 6 * s);
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = lineWidth;
    ctx.lineJoin = 'round';
    ctx.stroke();
  }
  ctx.restore();
}

export function starPathD(cx, cy, outer, inner, points = 5, rotation = -Math.PI / 2) {
  let d = '';
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = rotation + (i * Math.PI) / points;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    d += `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)} `;
  }
  return `${d}Z`;
}

// ---------------------------------------------------------------------------
// DOM / texto
// ---------------------------------------------------------------------------
export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

const numberFormatter = new Intl.NumberFormat('es-ES');

export function formatNumber(n) {
  return numberFormatter.format(Math.round(Number(n) || 0));
}

export function formatDate(ts) {
  try {
    return new Date(ts).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
  } catch {
    return '';
  }
}

/** Carga un string SVG como Image (data URL local, sin red). */
export function svgToImage(svgMarkup, width = 400, height = 460) {
  return new Promise((resolve, reject) => {
    try {
      let svg = svgMarkup.trim();
      const close = svg.indexOf('>');
      if (close < 0) throw new Error('SVG inválido');
      let openTag = svg.slice(0, close + 1);
      const rest = svg.slice(close + 1);
      // Solo modificamos la etiqueta raíz: nunca atributos como stroke-width.
      if (!/\sxmlns=/.test(openTag)) {
        openTag = openTag.replace(/^<svg\b/i, '<svg xmlns="http://www.w3.org/2000/svg"');
      }
      openTag = openTag
        .replace(/\swidth="[^"]*"/g, '')
        .replace(/\sheight="[^"]*"/g, '')
        .replace(/^<svg\b/i, `<svg width="${width}" height="${height}"`);
      svg = openTag + rest;
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('No se pudo cargar el SVG'));
      img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
    } catch (err) {
      reject(err);
    }
  });
}

export function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
