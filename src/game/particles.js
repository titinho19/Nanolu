// Sistema de partículas, textos flotantes y ondas de choque para el "juice".

import { TAU, rand, pick, starPath, drawHeart, rgba } from '../core/utils.js';

const FONT = '900 20px "Baloo 2", "Nunito", "Arial Rounded MT Bold", "Segoe UI", sans-serif';

export class Effects {
  constructor() {
    this.particles = [];
    this.texts = [];
    this.rings = [];
  }

  clear() {
    this.particles.length = 0;
    this.texts.length = 0;
    this.rings.length = 0;
  }

  _add(p) {
    if (this.particles.length > 420) this.particles.shift();
    this.particles.push(p);
  }

  burst(x, y, opts = {}) {
    const {
      count = 8,
      colors = ['#FFFFFF', '#FFE27A', '#FFB7D5'],
      speed = [40, 160],
      angle = [0, TAU],
      gravity = 240,
      life = [0.35, 0.8],
      size = [3, 7],
      shape = 'circle',
      drag = 0.98,
      spread = 0,
    } = opts;
    for (let i = 0; i < count; i++) {
      const a = rand(angle[0], angle[1]);
      const sp = rand(speed[0], speed[1]);
      const l = rand(life[0], life[1]);
      this._add({
        x: x + rand(-spread, spread),
        y: y + rand(-spread, spread),
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        gravity,
        life: l,
        maxLife: l,
        size: rand(size[0], size[1]),
        color: pick(colors),
        shape: Array.isArray(shape) ? pick(shape) : shape,
        rot: rand(0, TAU),
        vr: rand(-8, 8),
        drag,
      });
    }
  }

  confetti(x, y, count = 36, colors = ['#FF8FB8', '#FFE27A', '#9CE8D0', '#B9C8FF', '#CDBBFF', '#FFFFFF']) {
    this.burst(x, y, {
      count,
      colors,
      speed: [140, 420],
      angle: [-Math.PI * 0.92, -Math.PI * 0.08],
      gravity: 520,
      life: [0.9, 1.7],
      size: [5, 10],
      shape: 'rect',
      drag: 0.985,
      spread: 30,
    });
  }

  rain(x, y, count = 24, colors = ['#FF8FB8', '#FFE27A', '#9CE8D0', '#B9C8FF', '#FFFFFF']) {
    for (let i = 0; i < count; i++) {
      const l = rand(1.4, 2.4);
      this._add({
        x: x + rand(-160, 160),
        y: y + rand(-90, 20),
        vx: rand(-45, 45),
        vy: rand(-120, 20),
        gravity: 150,
        life: l,
        maxLife: l,
        size: rand(5, 10),
        color: pick(colors),
        shape: 'rect',
        rot: rand(0, TAU),
        vr: rand(-6, 6),
        drag: 0.992,
      });
    }
  }

  dust(x, y, count = 5, color = '#FFFFFF') {
    this.burst(x, y, {
      count,
      colors: [color, rgba(color, 0.7), '#FFE6F3'],
      speed: [25, 85],
      angle: [Math.PI * 1.08, Math.PI * 1.92],
      gravity: 30,
      life: [0.25, 0.55],
      size: [4, 8],
      shape: 'circle',
      drag: 0.94,
    });
  }

  poof(x, y, count = 10, color = '#FFFFFF') {
    this.burst(x, y, {
      count,
      colors: [color, rgba(color, 0.7), '#FFE6F3'],
      speed: [30, 130],
      angle: [0, TAU],
      gravity: -40,
      life: [0.35, 0.7],
      size: [6, 12],
      shape: 'circle',
      drag: 0.93,
    });
  }

  sparkle(x, y, count = 7, colors = ['#FFE27A', '#FFFFFF', '#FFB7D5']) {
    this.burst(x, y, {
      count,
      colors,
      speed: [50, 190],
      angle: [0, TAU],
      gravity: 90,
      life: [0.3, 0.7],
      size: [5, 10],
      shape: 'sparkle',
      drag: 0.95,
    });
  }

  stars(x, y, count = 8, colors = ['#FFE27A', '#FFF1B8', '#FFFFFF']) {
    this.burst(x, y, {
      count,
      colors,
      speed: [80, 250],
      angle: [0, TAU],
      gravity: 160,
      life: [0.5, 0.95],
      size: [5, 11],
      shape: 'star',
      drag: 0.96,
    });
  }

  hearts(x, y, count = 5) {
    this.burst(x, y, {
      count,
      colors: ['#FF7FA8', '#FF9EC7', '#FFB7D5'],
      speed: [40, 130],
      angle: [-Math.PI, 0],
      gravity: 80,
      life: [0.6, 1.1],
      size: [6, 10],
      shape: 'heart',
      drag: 0.96,
    });
  }

  ring(x, y, color = '#FFE27A', maxRadius = 70, life = 0.35, lineWidth = 5) {
    this.rings.push({ x, y, color, maxRadius, life, maxLife: life, lineWidth });
  }

  text(x, y, str, opts = {}) {
    const { color = '#FFFFFF', stroke = '#51365F', size = 24, life = 0.9, vy = -58, weight = 900 } = opts;
    if (this.texts.length > 24) this.texts.shift();
    // Si hay otro texto flotante muy cerca, lo apilamos hacia arriba para que se lea bien.
    let oy = 0;
    for (let guard = 0; guard < 5; guard++) {
      const clash = this.texts.some((t) => t.life > 0.22 && Math.abs(t.x - x) < 120 && Math.abs(t.y - (y + oy)) < 34);
      if (!clash) break;
      oy -= 31;
    }
    this.texts.push({ x, y: y + oy, str, color, stroke, size, life, maxLife: life, vy, weight });
  }

  /** Desplaza todos los efectos en vertical (para que acompañen a la cámara). */
  shift(dy) {
    if (!dy) return;
    for (const p of this.particles) p.y += dy;
    for (const t of this.texts) t.y += dy;
    for (const r of this.rings) r.y += dy;
  }

  update(dt) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += p.gravity * dt;
      p.vx *= Math.pow(p.drag, dt * 60);
      p.vy *= Math.pow(p.drag, dt * 60);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
    }
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life -= dt;
      if (r.life <= 0) this.rings.splice(i, 1);
    }
    for (let i = this.texts.length - 1; i >= 0; i--) {
      const t = this.texts[i];
      t.life -= dt;
      if (t.life <= 0) {
        this.texts.splice(i, 1);
        continue;
      }
      t.y += t.vy * dt;
      t.vy *= Math.pow(0.92, dt * 60);
      t.x = t.x; // el texto se queda en su columna
    }
  }

  draw(ctx) {
    // Ondas
    for (const r of this.rings) {
      const k = 1 - r.life / r.maxLife;
      const alpha = (1 - k) * 0.85;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = r.lineWidth * (1 - k * 0.6);
      ctx.beginPath();
      ctx.arc(r.x, r.y, Math.max(1, r.maxRadius * (0.25 + k * 0.75)), 0, TAU);
      ctx.stroke();
      ctx.restore();
    }

    // Partículas
    for (const p of this.particles) {
      const k = Math.max(0, p.life / p.maxLife);
      const alpha = Math.min(1, k * 1.7);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      if (p.shape === 'circle') {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(0, 0, p.size * (0.55 + k * 0.45), 0, TAU);
        ctx.fill();
      } else if (p.shape === 'rect') {
        const w = p.size * 1.5;
        const h = p.size * 0.8;
        ctx.fillStyle = p.color;
        ctx.fillRect(-w / 2, -h / 2, w, h * (0.45 + k * 0.55));
      } else if (p.shape === 'star') {
        starPath(ctx, 0, 0, p.size, p.size * 0.46, 5, -Math.PI / 2);
        ctx.fillStyle = p.color;
        ctx.fill();
        ctx.strokeStyle = 'rgba(81,54,95,.45)';
        ctx.lineWidth = 1.4;
        ctx.stroke();
      } else if (p.shape === 'sparkle') {
        starPath(ctx, 0, 0, p.size, p.size * 0.26, 4, 0);
        ctx.fillStyle = p.color;
        ctx.fill();
      } else if (p.shape === 'heart') {
        drawHeart(ctx, 0, 0, p.size * 1.9, p.color, 'rgba(81,54,95,.5)', 1.4);
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.5, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }

    // Textos flotantes
    for (const t of this.texts) {
      const k = t.life / t.maxLife;
      const appear = Math.min(1, (1 - k) * 8 + 0.35);
      const alpha = Math.min(1, k * 2.2);
      const scale = 0.75 + appear * 0.25 + (1 - k) * 0.08;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(t.x, t.y);
      ctx.scale(scale, scale);
      ctx.font = `${t.weight} ${t.size}px "Baloo 2", "Nunito", "Arial Rounded MT Bold", "Segoe UI", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineJoin = 'round';
      ctx.lineWidth = Math.max(4, t.size * 0.24);
      ctx.strokeStyle = t.stroke;
      ctx.strokeText(t.str, 0, 0);
      ctx.fillStyle = t.color;
      ctx.fillText(t.str, 0, 0);
      ctx.restore();
    }
  }
}
