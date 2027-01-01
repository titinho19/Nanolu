// FASE 1 · ESCALADA
// Plataformas verticales con saltos de precisión, energía, fresas, corazones,
// nubes que se deshacen, placas de hielo, plataformas móviles y viento.

import { CLIMB_PHYSICS, getBiome } from '../core/config.js';
import {
  TAU,
  clamp,
  rand,
  pickWeighted,
  approach,
  roundRect,
  fillRoundRect,
  rgba,
  shade,
  drawHeart,
  starPath,
} from '../core/utils.js';

const P = CLIMB_PHYSICS;
const CAM_LINE = 0.66;

export class ClimbPhase {
  constructor(game, biomeId) {
    this.game = game;
    this.biome = getBiome(biomeId);
    this.cfg = this.biome.climb;
    this.pal = this.biome.palette;
    this.W = game.W;
    this.H = game.H;
    this.effects = game.effects;

    this.maxEnergy = P.maxEnergy + (game.hero.passive.climbEnergy || 0);
    this.energy = this.maxEnergy;
    this.collected = 0;
    this.slips = 0;
    this.jumps = 0;
    this.time = 0;

    this.finished = false;
    this.failed = false;
    this.done = false;
    this.finishTimer = 0;
    this.finishConfettiTimer = 0;
    this.respawnTimer = 0;

    this.wallPad = Math.min(72, Math.max(18, this.W * 0.07));
    this.wall = { x0: this.wallPad, x1: this.W - this.wallPad, w: this.W - this.wallPad * 2 };
    this.charH = clamp(Math.min(this.W * 0.19, 88), 66, 88);
    this.charW = (this.charH * 200) / 230;
    this.hitHalf = this.charW * 0.24;

    this._initBackdrop();
    this._generate();
    this._initPlayer();
    this.cameraY = -this.H * CAM_LINE;
    this.cameraAnchorY = 0;
  }

  // -------------------------------------------------------------------------
  // Generación procedural del recorrido
  // -------------------------------------------------------------------------
  _generate() {
    const { cfg, W, wall, biome } = this;
    const height = cfg.height;
    const n = Math.round(height / cfg.avgGap);
    const baseGap = height / n;

    // Huecos que suman exactamente la altura (todos alcanzables con un salto).
    const raw = [];
    for (let i = 0; i < n; i++) raw.push(clamp(baseGap * rand(0.92, 1.09), 82, 130));
    const total = raw.reduce((a, b) => a + b, 0);
    const k = height / total;
    const gaps = raw.map((g) => clamp(g * k, 82, 131));

    const wallW = wall.w;
    const margin = 8;
    const minW = Math.min(84, wallW - 56);
    const maxW = Math.min(108, wallW - 44);
    const startW = clamp(wallW * 0.36, 112, 188);
    const metaW = clamp(wallW * 0.52, 142, 232);
    const maxStep = clamp(wallW * 0.18, 46, 122);

    this.platforms = [];
    const start = {
      id: 0,
      x: W / 2 - startW / 2,
      baseX: W / 2 - startW / 2,
      y: 0,
      w: startW,
      h: 24,
      type: 'start',
      item: null,
      dx: 0,
      range: 0,
      speed: 0,
      phase: 0,
      crumble: 0,
      breaking: false,
      broken: false,
      respawnAt: 0,
    };
    this.platforms.push(start);

    let prevX = W / 2;
    let y = 0;
    let lastType = 'start';
    let collectibleCount = 0;
    const chart = { ...cfg.chart };

    for (let i = 1; i <= n; i++) {
      y -= gaps[i - 1];
      const isMeta = i === n;
      const wantsCollectible = !isMeta && i >= 2 && (i - 2) % cfg.collectEvery === 0;

      let w = isMeta ? metaW : clamp(rand(minW, maxW), 68, wallW - 30);
      let cx;

      if (isMeta) {
        cx = W / 2;
      } else if (i >= n - 2) {
        // Los últimos saltos se acercan a la cima para que siempre sea alcanzable.
        const center = W / 2;
        const delta = center - prevX;
        const dir = Math.sign(delta) || (Math.random() < 0.5 ? -1 : 1);
        cx = prevX + dir * Math.min(Math.abs(delta), rand(maxStep * 0.65, maxStep));
      } else {
        const dir = Math.random() < 0.5 ? -1 : 1;
        cx = prevX + dir * rand(maxStep * 0.38, maxStep);
      }

      const minCx = wall.x0 + margin + w / 2;
      const maxCx = wall.x1 - margin - w / 2;
      if (cx < minCx || cx > maxCx) {
        cx = clamp(prevX - (cx - prevX), minCx, maxCx);
      }
      cx = clamp(cx, minCx, maxCx);

      // Tipo de plataforma
      let type = isMeta ? 'meta' : 'normal';
      if (!isMeta && i >= 2 && i <= n - 3) {
        type = pickWeighted(chart);
        if (wantsCollectible && type === 'crumble') type = 'normal';
        if (type === 'crumble' && lastType === 'crumble') type = 'normal';
        if (type === 'ice' && lastType === 'ice') type = 'normal';
        if (type === 'moving' && lastType === 'moving') type = 'normal';
      }

      const x = clamp(cx - w / 2, wall.x0 + margin, wall.x1 - margin - w);
      const plat = {
        id: i,
        x,
        baseX: x,
        y,
        w,
        h: 24,
        type,
        item: null,
        dx: 0,
        range: 0,
        speed: 0,
        phase: rand(0, TAU),
        crumble: 0,
        breaking: false,
        broken: false,
        respawnAt: 0,
      };

      if (type === 'moving') {
        const roomL = x - (wall.x0 + margin);
        const roomR = wall.x1 - margin - (x + w);
        const range = Math.min(rand(20, 46) * (W < 420 ? 0.7 : 1), roomL, roomR);
        if (range < 7) {
          plat.type = 'normal';
        } else {
          plat.range = range;
          plat.speed = rand(1.15, 1.85);
        }
      }

      if (wantsCollectible) {
        collectibleCount++;
        const isHeart = collectibleCount % cfg.heartEvery === 0;
        plat.item = {
          type: isHeart ? 'heart' : 'berry',
          x: plat.x + plat.w / 2,
          y: plat.y - 50,
          ox: plat.w / 2,
          bob: rand(0, TAU),
          collected: false,
          platform: plat,
        };
      }

      this.platforms.push(plat);
      prevX = cx;
      y = plat.y;
      lastType = plat.type;
    }

    this.n = n;
    this.height = height;
    this.metaPlatform = this.platforms[this.platforms.length - 1];
    this.totalCollectibles = this.platforms.filter((p) => p.item).length;
  }

  _initPlayer() {
    const start = this.platforms[0];
    this.player = {
      x: start.x + start.w / 2,
      y: start.y,
      vx: 0,
      vy: 0,
      onGround: true,
      groundPlatform: start,
      facing: 1,
      squash: 0,
      coyote: 0,
      jumpBuffer: 0,
      invuln: 0,
      hidden: false,
    };
    this.lastSafe = start;
    this.respawnTarget = start;
    this.jumpBuffer = 0;
    this.cameraY = -this.H * CAM_LINE;
    this.cameraAnchorY = start.y;
  }

  _initBackdrop() {
    const { W, H, biome, pal } = this;
    this.bgClouds = Array.from({ length: 9 }, (_, i) => ({
      x: rand(-0.08, 1.08) * W,
      y: rand(0, H + 260),
      scale: rand(0.5, 1.15),
      speed: rand(5, 13),
      phase: rand(0, TAU),
      tint: i % 3,
    }));

    this.bgStars = Array.from({ length: 52 }, () => ({
      x: rand(0, W),
      y: rand(0, H * 0.8),
      size: rand(1.2, 3.1),
      phase: rand(0, TAU),
      speed: rand(0.6, 1.6),
    }));

    this.ambient = Array.from({ length: 26 }, () => ({
      x: rand(0, W),
      y: rand(0, H),
      size: rand(2.2, 5.2),
      speed: rand(12, 34),
      drift: rand(-16, 16),
      phase: rand(0, TAU),
      rot: rand(0, TAU),
    }));

    this.windLines = Array.from({ length: 11 }, () => ({
      y: rand(0, H),
      x: rand(0, W + 160),
      len: rand(44, 110),
      speed: rand(170, 320),
      phase: rand(0, TAU),
    }));

    this.biomeId = biome.id;
    this.cloudColor = pal.far;
  }

  // -------------------------------------------------------------------------
  // Actualización
  // -------------------------------------------------------------------------
  update(dt, input) {
    if (this.done || this.failed) return;
    this.time += dt;
    this._updateAmbient(dt);
    this._updatePlatforms(dt);
    const oldCam = this.cameraY;

    if (this.finished) {
      this._updateFinish(dt);
      this._updateCamera(oldCam, dt);
      return;
    }

    if (this.respawnTimer > 0) {
      this.respawnTimer -= dt;
      if (this.respawnTimer <= 0) this._respawn();
      this._drainEnergy(dt);
      this._updateCamera(oldCam, dt);
      return;
    }

    if (!this._drainEnergy(dt)) return;

    const pl = this.player;
    pl.invuln = Math.max(0, pl.invuln - dt);
    pl.squash = approach(pl.squash, 0, dt * 6.5);

    const dir = input.getAxis();
    if (input.wasPressed('jump')) this.jumpBuffer = P.jumpBuffer;
    else this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);

    const maxSpeed = P.maxRunSpeed;
    let ground = pl.groundPlatform;

    // ¿Se rompió la plataforma bajo nuestros pies?
    if (pl.onGround && (!ground || ground.broken)) {
      pl.onGround = false;
      pl.groundPlatform = null;
      ground = null;
      pl.coyote = 0.04;
    }

    // Saltar
    if (this.jumpBuffer > 0 && (pl.onGround || pl.coyote > 0)) {
      const from = pl.onGround ? pl.groundPlatform : null;
      pl.vy = -P.jumpVelocity;
      pl.onGround = false;
      pl.groundPlatform = null;
      pl.y -= 0.5;
      pl.coyote = 0;
      this.jumpBuffer = 0;
      pl.squash = -1;
      this.jumps++;
      this.effects.dust(pl.x, pl.y - this.cameraY + 2, 5, '#FFFFFF');
      this.game.audio.play('jump');
      if (from && from.type === 'ice') this.effects.sparkle(pl.x, pl.y - this.cameraY, 3, ['#FFFFFF', '#BFEFFF']);
    }

    if (pl.onGround && pl.groundPlatform) {
      ground = pl.groundPlatform;
      pl.coyote = P.coyoteTime;
      // La plataforma móvil nos arrastra.
      if (ground.type === 'moving') pl.x += ground.dx;
      const accel = ground.type === 'ice' ? P.iceAccel : P.groundAccel;
      pl.vx = approach(pl.vx, dir * maxSpeed, accel * dt);
      if (ground.type === 'ice' && dir !== 0) {
        // pequeño chorro de chispas al patinar
        if (Math.random() < dt * 14) this.effects.burst(pl.x, pl.y - this.cameraY, { count: 1, colors: ['#FFFFFF', '#C9F2FF'], speed: [20, 60], angle: [Math.PI * 1.1, Math.PI * 1.9], gravity: 60, life: [0.25, 0.45], size: [2, 4.5] });
      }
      pl.y = ground.y;
      pl.vy = 0;
    } else {
      pl.coyote = Math.max(0, pl.coyote - dt);
      pl.vy = Math.min(pl.vy + P.gravity * dt, 1180);
      pl.vx = approach(pl.vx, dir * maxSpeed * P.airSpeedFactor, P.airAccel * dt);
      if (dir === 0) pl.vx = approach(pl.vx, 0, P.airAccel * 0.22 * dt);
      if (this.cfg.wind > 0) {
        const gust = this.cfg.wind * (0.7 + 0.3 * Math.sin(this.time * 1.35 + 0.4));
        pl.vx += gust * dt;
      }
    }

    // Integración horizontal y límites de la pared
    const oldX = pl.x;
    pl.x += pl.vx * dt;
    const minX = this.wall.x0 + this.hitHalf + 4;
    const maxX = this.wall.x1 - this.hitHalf - 4;
    if (pl.x < minX) {
      pl.x = minX;
      if (pl.vx < 0) pl.vx = 0;
    } else if (pl.x > maxX) {
      pl.x = maxX;
      if (pl.vx > 0) pl.vx = 0;
    }
    if (Math.abs(pl.vx) > 18) pl.facing = pl.vx > 0 ? 1 : -1;

    // Salirse por el borde de la plataforma: empieza la caída (con un poco
    // de margen en los pies y coyote time para que no sea injusto).
    if (pl.onGround && pl.groundPlatform) {
      const g = pl.groundPlatform;
      const feetOn = pl.x + this.hitHalf * 0.55 > g.x + 2 && pl.x - this.hitHalf * 0.55 < g.x + g.w - 2;
      if (!feetOn || g.broken) {
        pl.onGround = false;
        pl.groundPlatform = null;
        pl.vy = 0;
        pl.coyote = Math.max(pl.coyote, P.coyoteTime);
      }
    }

    // Integración vertical + aterrizaje
    if (!pl.onGround) {
      const prevY = pl.y;
      pl.y += pl.vy * dt;

      if (pl.vy > 0) {
        let landed = null;
        for (const p of this.platforms) {
          if (p.broken) continue;
          const feetOverlap = pl.x + this.hitHalf > p.x + 4 && pl.x - this.hitHalf < p.x + p.w - 4;
          if (!feetOverlap) continue;
          if (prevY <= p.y + 0.5 && pl.y >= p.y) {
            if (!landed || p.y < landed.y) landed = p;
          }
        }
        if (landed) this._land(landed);
      }

      // ¿Caída fuera de la pantalla?
      if (!pl.onGround && pl.y > this.cameraY + this.H + 46) {
        this._slip();
      }
    }

    // Recoger fresas y corazones
    this._collectItems();

    // Meta
    if (!this.finished && pl.onGround && pl.groundPlatform && pl.groundPlatform.type === 'meta') {
      this._finish();
    }

    // Cámara: sigue la altura del último sitio seguro alcanzado.
    this._updateCamera(oldCam, dt);
  }

  _drainEnergy(dt) {
    this.energy -= this.cfg.drain * dt;
    if (this.energy <= 0) {
      this.energy = 0;
      this._fail();
      return false;
    }
    return true;
  }

  _updateCamera(oldCam, dt = 0.016) {
    // El ancla es la plataforma segura más alta pisada: los saltos fallidos no
    // arrastran la cámara hacia arriba, así el último sitio seguro sigue visible.
    const desired = this.cameraAnchorY - this.H * CAM_LINE;
    if (desired < this.cameraY) {
      const k = 1 - Math.exp(-9 * dt);
      this.cameraY += (desired - this.cameraY) * k;
      if (this.cameraY - desired < 0.25) this.cameraY = desired;
    }
    const dy = oldCam - this.cameraY;
    if (dy > 0.001) this.effects.shift(dy);
  }

  _updatePlatforms(dt) {
    const pal = this.pal;
    for (const p of this.platforms) {
      p.dx = 0;
      if (p.type === 'moving' && !p.broken) {
        const prev = p.x;
        p.x = p.baseX + Math.sin(this.time * p.speed + p.phase) * p.range;
        p.dx = p.x - prev;
      }
      if (p.type === 'crumble') {
        if (p.broken) {
          if (this.time >= p.respawnAt) {
            p.broken = false;
            p.breaking = false;
            p.crumble = 0;
            const sy = p.y - this.cameraY;
            if (sy > -40 && sy < this.H + 40) {
              this.effects.poof(p.x + p.w / 2, sy + 8, 6, pal.crumble);
            }
          }
        } else if (p.breaking) {
          p.crumble += dt;
          if (p.crumble >= P.crumbleDelay) {
            p.broken = true;
            p.breaking = false;
            p.respawnAt = this.time + P.crumbleRespawn;
            const sy = p.y - this.cameraY;
            if (sy > -50 && sy < this.H + 50) {
              this.effects.poof(p.x + p.w / 2, sy + 12, 13, pal.crumble);
              this.effects.sparkle(p.x + p.w / 2, sy + 6, 4, ['#FFFFFF', '#FFD5E5']);
            }
            const pl = this.player;
            if (pl && pl.onGround && pl.groundPlatform === p) {
              pl.onGround = false;
              pl.groundPlatform = null;
              pl.vy = 30;
              pl.coyote = 0.05;
            }
          }
        }
      }
      if (p.item && !p.item.collected) {
        p.item.x = p.x + p.item.ox;
        p.item.y = p.y - 50 + Math.sin(this.time * 3 + p.item.bob) * 4;
      }
    }
  }

  _land(p) {
    const pl = this.player;
    pl.y = p.y;
    pl.vy = 0;
    pl.onGround = true;
    pl.groundPlatform = p;
    pl.coyote = P.coyoteTime;
    pl.squash = 1;

    this.effects.dust(pl.x, p.y - this.cameraY + 2, 5, '#FFFFFF');
    this.effects.ring(pl.x, p.y - this.cameraY + 2, 'rgba(255,255,255,.85)', 28, 0.25, 3);
    this.game.audio.play('land');

    if (p.type === 'crumble') {
      if (!p.breaking) {
        p.breaking = true;
        p.crumble = 0;
        this.effects.text(pl.x, p.y - this.cameraY - 92, '¡Nube blandita!', { color: '#FFFFFF', size: 17, life: 0.65, vy: -36 });
      }
    } else {
      this.lastSafe = p;
      if (p.y < this.cameraAnchorY) this.cameraAnchorY = p.y;
    }

    if (p.type === 'meta') {
      this._finish();
    }
  }

  _collectItems() {
    const pl = this.player;
    const px = pl.x;
    const py = pl.y - 38;
    for (const p of this.platforms) {
      const it = p.item;
      if (!it || it.collected) continue;
      const dx = it.x - px;
      const dy = it.y - py;
      if (dx * dx + dy * dy < 42 * 42) {
        it.collected = true;
        this.collected++;
        const gainBase = it.type === 'heart' ? P.heartEnergy : P.berryEnergy;
        const before = this.energy;
        this.energy = Math.min(this.maxEnergy, this.energy + gainBase);
        const gained = Math.round(this.energy - before);
        const isHeart = it.type === 'heart';
        this.game.audio.play(isHeart ? 'heart' : 'berry');
        const sx = it.x;
        const sy = it.y - this.cameraY;
        this.effects.text(sx, sy - 26, gained > 0 ? `+${gained} energía` : '¡Energía llena!', {
          color: isHeart ? '#FFD0E3' : '#C8FFD9',
          size: 21,
          life: 0.95,
          vy: -52,
        });
        this.effects.ring(sx, sy, isHeart ? '#FF9EC7' : '#9CF2B8', 42, 0.32, 4);
        if (isHeart) this.effects.hearts(sx, sy, 5);
        else this.effects.sparkle(sx, sy, 8, ['#FFE27A', '#FFFFFF', '#FF9EC7']);
      }
    }
  }

  _slip() {
    if (this.respawnTimer > 0 || this.finished || this.failed) return;
    const pl = this.player;
    this.slips++;
    this.energy -= P.fallPenalty;
    this.effects.text(clamp(pl.x, 70, this.W - 70), this.cameraY + this.H * 0.56, `-${P.fallPenalty} energía`, {
      color: '#FFB7C9',
      size: 24,
      life: 1.05,
      vy: -44,
    });
    this.game.audio.play('crash');
    if (this.energy <= 0) {
      this.energy = 0;
      this._fail();
      return;
    }
    this.respawnTimer = P.respawnDelay;
    pl.hidden = true;
    pl.onGround = false;
    pl.groundPlatform = null;
    pl.vx = 0;
    pl.vy = 0;
    this.respawnTarget = this.lastSafe;
  }

  _respawn() {
    const pl = this.player;
    const p = this.respawnTarget || this.platforms[0];
    if (p.broken) {
      pl.x = p.x + p.w / 2;
      pl.y = p.y;
      pl.onGround = false;
      pl.groundPlatform = null;
      this.lastSafe = this.platforms[0];
    } else {
      pl.x = clamp(p.x + p.w / 2, this.wall.x0 + this.hitHalf + 6, this.wall.x1 - this.hitHalf - 6);
      pl.y = p.y;
      pl.onGround = true;
      pl.groundPlatform = p;
    }
    pl.vx = 0;
    pl.vy = 0;
    pl.hidden = false;
    pl.invuln = 1.1;
    pl.squash = 0.6;
    const sx = pl.x;
    const sy = pl.y - this.cameraY;
    this.effects.poof(sx, sy - 10, 10, '#FFFFFF');
    this.effects.ring(sx, sy, '#FFFFFF', 46, 0.35, 4);
    this.effects.sparkle(sx, sy - 24, 7, ['#FFFFFF', '#FFE27A', '#FFB7D5']);
    this.game.audio.play('jump');
  }

  _finish() {
    if (this.finished) return;
    this.finished = true;
    this.finishTimer = 1.0;
    this.finishConfettiTimer = 0.12;
    const pl = this.player;
    const sx = pl.x;
    const sy = pl.y - this.cameraY - this.charH * 0.7;
    this.game.audio.play('fanfare');
    this.effects.confetti(sx, sy - 20, 46);
    this.effects.rain(sx, 0, 26);
    this.effects.ring(sx, sy, '#FFE27A', 120, 0.6, 7);
    this.effects.sparkle(sx, sy, 16, ['#FFE27A', '#FFFFFF', '#FFB7D5', '#B9C8FF']);
  }

  _updateFinish(dt) {
    this.finishTimer -= dt;
    this.finishConfettiTimer -= dt;
    if (this.finishTimer > 0.12 && this.finishConfettiTimer <= 0) {
      this.finishConfettiTimer = 0.24;
      this.effects.confetti(rand(this.W * 0.15, this.W * 0.85), rand(this.H * 0.18, this.H * 0.45), 18);
    }
    if (this.finishTimer <= 0 && !this.done) {
      this.done = true;
      this.game.onClimbComplete();
    }
  }

  _fail() {
    if (this.failed || this.finished) return;
    this.failed = true;
    this.game.audio.play('fail');
    const pl = this.player;
    const sx = pl.x;
    const sy = clamp(pl.y - this.cameraY, 80, this.H - 90);
    this.effects.poof(sx, sy, 14, '#FFFFFF');
    this.effects.text(sx, sy - 40, '¡Sin energía!', { color: '#FFB7C9', size: 26, life: 1.1, vy: -36 });
    this.game.onClimbFailed();
  }

  // -------------------------------------------------------------------------
  // Ambiente
  // -------------------------------------------------------------------------
  _updateAmbient(dt) {
    const windPush = this.cfg.wind * 0.18;
    for (const a of this.ambient) {
      a.y += a.speed * dt;
      a.x += (a.drift + windPush + Math.sin(this.time * 0.9 + a.phase) * 10) * dt;
      a.rot += dt * 0.7;
      if (a.y > this.H + 12) {
        a.y = -12;
        a.x = rand(0, this.W);
      }
      if (a.x > this.W + 12) a.x = -12;
      if (a.x < -12) a.x = this.W + 12;
    }
  }

  // -------------------------------------------------------------------------
  // Dibujo
  // -------------------------------------------------------------------------
  draw(ctx) {
    this._drawBackdrop(ctx);
    this._drawWall(ctx);

    const { H } = this;
    for (const p of this.platforms) {
      const sy = p.y - this.cameraY;
      if (sy < -150 || sy > H + 70) continue;
      this._drawPlatform(ctx, p, sy);
    }
    for (const p of this.platforms) {
      if (!p.item || p.item.collected) continue;
      const sy = p.y - this.cameraY;
      if (sy < -120 || sy > H + 80) continue;
      this._drawItem(ctx, p.item);
    }

    if (this.cfg.wind > 0) this._drawWind(ctx);
    this._drawAmbient(ctx, false);
    this._drawGuide(ctx);
    this._drawPlayer(ctx);
    this._drawAmbient(ctx, true);
    this.effects.draw(ctx);

    // Viñeta cuando queda poca energía
    const ratio = this.energy / this.maxEnergy;
    if (ratio < 0.28 && !this.finished && !this.failed) {
      const pulse = 0.55 + 0.45 * Math.sin(this.time * 6.5);
      const g = ctx.createRadialGradient(this.W / 2, H * 0.5, Math.min(this.W, H) * 0.28, this.W / 2, H * 0.5, Math.max(this.W, H) * 0.62);
      g.addColorStop(0, 'rgba(255,90,140,0)');
      g.addColorStop(1, `rgba(255,90,140,${0.12 + 0.13 * pulse * (1 - ratio / 0.28)})`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, this.W, H);
    }
  }

  /** Flecha y brillo sobre la siguiente plataforma, para saber adónde saltar. */
  _drawGuide(ctx) {
    const pl = this.player;
    if (this.finished || this.failed || pl.hidden || !pl.groundPlatform) return;
    const next = this.platforms.find((p) => p.id === pl.groundPlatform.id + 1);
    if (!next) return;
    const x = next.x + next.w / 2;
    const y = next.y - this.cameraY;
    const bob = Math.sin(this.time * 5) * 5;
    ctx.save();
    const glow = ctx.createRadialGradient(x, y, 4, x, y, next.w * 0.75);
    glow.addColorStop(0, 'rgba(255,255,255,.65)');
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - next.w, y - next.w, next.w * 2, next.w * 2);
    ctx.beginPath();
    ctx.moveTo(x - 12, y - 58 + bob);
    ctx.lineTo(x + 12, y - 58 + bob);
    ctx.lineTo(x, y - 42 + bob);
    ctx.closePath();
    ctx.fillStyle = '#FF6FA5';
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 4;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.fill();
    ctx.restore();
  }

  _drawBackdrop(ctx) {
    const { W, H, pal, biome, time } = this;
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, pal.skyTop);
    g.addColorStop(0.55, pal.skyMid);
    g.addColorStop(1, pal.skyBottom);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // Estrellas y auroras en la noche mágica
    if (biome.id === 'star') {
      ctx.save();
      for (const s of this.bgStars) {
        const tw = 0.45 + 0.55 * Math.abs(Math.sin(time * s.speed + s.phase));
        const yy = (s.y - this.cameraY * 0.025) % H;
        ctx.globalAlpha = tw;
        ctx.fillStyle = s.size > 2.4 ? '#FFF1B8' : '#FFFFFF';
        if (s.size > 2.5) {
          starPath(ctx, s.x, ((yy % H) + H) % H, s.size * 1.6, s.size * 0.5, 4, 0);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(s.x, ((yy % H) + H) % H, s.size * 0.7, 0, TAU);
          ctx.fill();
        }
      }
      ctx.restore();

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let k = 0; k < 3; k++) {
        const baseY = H * (0.16 + 0.06 * k);
        const amp = H * (0.045 + 0.012 * k);
        const gg = ctx.createLinearGradient(0, 0, W, 0);
        gg.addColorStop(0, 'rgba(150,242,222,0)');
        gg.addColorStop(0.3, k === 1 ? 'rgba(255,170,220,.75)' : 'rgba(150,242,222,.7)');
        gg.addColorStop(0.68, k === 2 ? 'rgba(180,200,255,.7)' : 'rgba(255,170,220,.55)');
        gg.addColorStop(1, 'rgba(180,200,255,0)');
        ctx.strokeStyle = gg;
        ctx.lineWidth = (k === 0 ? 24 : k === 1 ? 15 : 9) * (W < 420 ? 0.7 : 1);
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (let x = -20; x <= W + 20; x += 14) {
          const y = baseY + Math.sin(x * 0.009 + time * 0.33 + k * 1.9) * amp + Math.sin(x * 0.02 - time * 0.22 + k) * amp * 0.45;
          if (x === -20) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.restore();
    }

    // Sol / luna
    if (biome.id === 'cloud') {
      this._drawSun(ctx, W * 0.82, H * 0.13, Math.min(W, H) * 0.062, pal.sun);
    } else if (biome.id === 'strawberry') {
      this._drawSun(ctx, W * 0.74, H * 0.42, Math.min(W, H) * 0.105, pal.sun);
      // rayitas de atardecer
      ctx.save();
      ctx.globalAlpha = 0.22;
      ctx.strokeStyle = '#FFF1C8';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        const yy = H * 0.55 + i * 16;
        ctx.beginPath();
        ctx.moveTo(W * 0.08, yy);
        ctx.lineTo(W * 0.36 - i * 20, yy);
        ctx.stroke();
      }
      ctx.restore();
    } else {
      // Luna creciente
      const mx = W * 0.8;
      const my = H * 0.14;
      const mr = Math.min(W, H) * 0.062;
      ctx.save();
      const halo = ctx.createRadialGradient(mx, my, mr * 0.4, mx, my, mr * 3.2);
      halo.addColorStop(0, 'rgba(255,241,184,.35)');
      halo.addColorStop(1, 'rgba(255,241,184,0)');
      ctx.fillStyle = halo;
      ctx.fillRect(mx - mr * 3.2, my - mr * 3.2, mr * 6.4, mr * 6.4);
      ctx.fillStyle = '#FFF1B8';
      ctx.beginPath();
      ctx.arc(mx, my, mr, 0, TAU);
      ctx.fill();
      ctx.fillStyle = pal.skyTop;
      ctx.beginPath();
      ctx.arc(mx + mr * 0.42, my - mr * 0.28, mr * 0.88, 0, TAU);
      ctx.fill();
      ctx.restore();
    }

    // Nubes con paralaje
    for (const c of this.bgClouds) {
      const yy = (((c.y - this.cameraY * 0.16 + 130) % (H + 260)) + H + 260) % (H + 260) - 130;
      const xx = c.x + Math.sin(time * 0.25 + c.phase) * 14;
      let fill = '#FFFFFF';
      let alpha = 0.82;
      if (biome.id === 'strawberry') {
        fill = c.tint === 0 ? '#FFD7E4' : c.tint === 1 ? '#FFE3D2' : '#F3B5D4';
        alpha = 0.7;
      } else if (biome.id === 'star') {
        fill = c.tint === 0 ? '#B8A6FF' : '#8C7AE0';
        alpha = 0.24;
      }
      this._cloud(ctx, xx, yy, c.scale * (W < 420 ? 0.75 : 1.05), fill, alpha);
    }

    // Montañas lejanas en los laterales
    ctx.save();
    const shift = Math.sin(this.cameraY * 0.002) * 8;
    ctx.globalAlpha = biome.id === 'star' ? 0.55 : 0.75;
    ctx.fillStyle = pal.far;
    ctx.beginPath();
    ctx.moveTo(-20, H);
    ctx.lineTo(-20, H * 0.72);
    ctx.quadraticCurveTo(W * 0.08 + shift, H * 0.58, W * 0.22 + shift, H * 0.74);
    ctx.quadraticCurveTo(W * 0.36, H * 0.62, W * 0.5, H * 0.8);
    ctx.quadraticCurveTo(W * 0.72, H * 0.58, W * 0.86 - shift, H * 0.72);
    ctx.quadraticCurveTo(W + 8, H * 0.64, W + 20, H * 0.8);
    ctx.lineTo(W + 20, H);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = biome.id === 'star' ? 0.6 : 0.85;
    ctx.fillStyle = pal.mid;
    ctx.beginPath();
    ctx.moveTo(-20, H);
    ctx.lineTo(-20, H * 0.86);
    ctx.quadraticCurveTo(W * 0.1, H * 0.72, W * 0.26, H * 0.86);
    ctx.quadraticCurveTo(W * 0.5, H * 0.78, W * 0.72, H * 0.88);
    ctx.quadraticCurveTo(W * 0.9 - shift, H * 0.74, W + 20, H * 0.86);
    ctx.lineTo(W + 20, H);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  _drawSun(ctx, x, y, r, color) {
    ctx.save();
    const halo = ctx.createRadialGradient(x, y, r * 0.5, x, y, r * 3.6);
    halo.addColorStop(0, rgba(color, 0.55));
    halo.addColorStop(0.45, rgba(color, 0.2));
    halo.addColorStop(1, rgba(color, 0));
    ctx.fillStyle = halo;
    ctx.fillRect(x - r * 3.6, y - r * 3.6, r * 7.2, r * 7.2);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.5)';
    ctx.beginPath();
    ctx.arc(x - r * 0.28, y - r * 0.28, r * 0.3, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  _cloud(ctx, x, y, s, fill, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.ellipse(x, y, 36 * s, 16 * s, 0, 0, TAU);
    ctx.ellipse(x - 20 * s, y - 6 * s, 16 * s, 14 * s, 0, 0, TAU);
    ctx.ellipse(x + 4 * s, y - 13 * s, 20 * s, 17 * s, 0, 0, TAU);
    ctx.ellipse(x + 25 * s, y - 4 * s, 15 * s, 13 * s, 0, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  _drawWall(ctx) {
    const { W, H, pal, wall, cameraY, biome } = this;
    const wg = ctx.createLinearGradient(0, 0, 0, H);
    wg.addColorStop(0, pal.wallTop);
    wg.addColorStop(0.55, pal.wallMid);
    wg.addColorStop(1, pal.wallBottom);
    ctx.fillStyle = wg;
    ctx.fillRect(wall.x0, 0, wall.w, H);

    ctx.save();
    ctx.beginPath();
    ctx.rect(wall.x0, 0, wall.w, H);
    ctx.clip();

    // Bandas suaves de roca
    for (let i = 0; i < 4; i++) {
      const bx = wall.x0 + wall.w * (0.1 + i * 0.27);
      const shift = Math.sin(cameraY * 0.004 + i * 2.1) * 22;
      const bw = wall.w * (i % 2 === 0 ? 0.12 : 0.08);
      const grd = ctx.createLinearGradient(bx, 0, bx + bw, 0);
      grd.addColorStop(0, 'rgba(255,255,255,0)');
      grd.addColorStop(0.5, biome.id === 'star' ? 'rgba(210,195,255,.08)' : 'rgba(255,255,255,.2)');
      grd.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = grd;
      ctx.fillRect(bx + shift - bw / 2, 0, bw, H);
    }

    // Estratos ondulados que se desplazan con la cámara
    const spacing = 142;
    const worldStart = Math.floor((cameraY - 80) / spacing) * spacing;
    ctx.lineWidth = 4;
    ctx.strokeStyle = rgba(pal.wallLine, 0.28);
    ctx.lineCap = 'round';
    for (let wy = worldStart; wy < cameraY + H + spacing; wy += spacing) {
      const sy = wy - cameraY;
      ctx.beginPath();
      for (let x = wall.x0 + 10; x <= wall.x1 - 10; x += 22) {
        const yy = sy + Math.sin((x + wy * 0.55) * 0.026) * 7;
        if (x === wall.x0 + 10) ctx.moveTo(x, yy);
        else ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }

    // Lunares / estrellitas decorativas
    const rowH = 142;
    const dotStart = Math.floor((cameraY - 80) / rowH) * rowH;
    ctx.fillStyle = rgba(pal.wallDot, 0.38);
    for (let wy = dotStart, row = Math.floor(dotStart / rowH); wy < cameraY + H + rowH; wy += rowH, row++) {
      const sy = wy - cameraY + 62;
      const count = Math.max(3, Math.round(wall.w / 110));
      for (let j = 0; j < count; j++) {
        const t = (j + 0.5 + (row % 2 ? 0.3 : 0)) / count;
        const x = wall.x0 + wall.w * t;
        const yy = sy + Math.sin(j * 2.3 + row * 1.7) * 16;
        ctx.beginPath();
        ctx.arc(x, yy, 3.2 + ((j + row) % 3) * 1.2, 0, TAU);
        ctx.fill();
      }
    }
    ctx.restore();

    // Bordes de la pared
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.strokeStyle = pal.wallLine;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(wall.x0, -4);
    ctx.lineTo(wall.x0, H + 4);
    ctx.moveTo(wall.x1, -4);
    ctx.lineTo(wall.x1, H + 4);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.5)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(wall.x0 + 8, -4);
    ctx.lineTo(wall.x0 + 8, H + 4);
    ctx.moveTo(wall.x1 - 8, -4);
    ctx.lineTo(wall.x1 - 8, H + 4);
    ctx.stroke();
    ctx.restore();

    // Copitos / nubes decorativas en los bordes
    const edgeSpacing = 236;
    const edgeStart = Math.floor((cameraY - 100) / edgeSpacing) * edgeSpacing;
    for (let wy = edgeStart, k = Math.floor(edgeStart / edgeSpacing); wy < cameraY + H + edgeSpacing; wy += edgeSpacing, k++) {
      const sy = wy - cameraY + 60;
      const left = k % 2 === 0;
      const ex = left ? wall.x0 : wall.x1;
      const col = biome.id === 'star' ? '#A997F2' : biome.id === 'strawberry' ? '#FFD7E4' : '#FFFFFF';
      this._cloud(ctx, ex + (left ? 2 : -2) + Math.sin(this.time * 0.6 + k) * 3, sy, (left ? 0.62 : 0.54) * (W < 420 ? 0.8 : 1), col, biome.id === 'star' ? 0.38 : 0.82);
    }
  }

  _drawPlatform(ctx, p, sy) {
    const { pal, time, biome } = this;
    const broken = p.broken;
    const ghost = broken && p.respawnAt - time < 0.85;

    if (broken) {
      if (!ghost) return;
      const a = 0.3 + 0.25 * Math.sin(time * 10);
      ctx.save();
      ctx.globalAlpha = a;
      ctx.setLineDash([7, 7]);
      ctx.strokeStyle = pal.crumbleEdge;
      ctx.lineWidth = 3;
      roundRect(ctx, p.x, sy, p.w, 24, 11);
      ctx.stroke();
      ctx.restore();
      starPath(ctx, p.x + p.w / 2, sy + 2, 7, 3, 4, 0);
      ctx.fillStyle = '#FFFFFF';
      ctx.globalAlpha = a + 0.2;
      ctx.fill();
      ctx.globalAlpha = 1;
      return;
    }

    const isRumble = p.type === 'crumble';
    const jitter = p.breaking ? Math.sin(time * 78) * (2 + (p.crumble / P.crumbleDelay) * 2.6) : 0;
    const x = p.x + jitter;
    const w = p.w;
    let fill = pal.platform;
    let edge = pal.platformEdge;
    let top = pal.platformTop;
    let shadeCol = pal.platformShade;

    if (p.type === 'crumble') {
      fill = pal.crumble;
      edge = pal.crumbleEdge;
      top = '#FFFFFF';
      shadeCol = shade(pal.crumbleEdge, 0.55);
    } else if (p.type === 'ice') {
      fill = pal.ice;
      edge = pal.iceEdge;
      top = '#F1FDFF';
      shadeCol = '#A9E2FA';
    } else if (p.type === 'meta') {
      fill = pal.accent;
      edge = '#C98A1E';
      top = '#FFF8DE';
      shadeCol = '#E8B23C';
    } else if (p.type === 'start') {
      fill = pal.platform;
      edge = pal.platformEdge;
      top = pal.platformTop;
      shadeCol = pal.platformShade;
    }

    // Resplandor de la meta / plataformas de estrella
    if (p.type === 'meta') {
      const glow = ctx.createRadialGradient(x + w / 2, sy + 4, 8, x + w / 2, sy + 4, w * 0.72);
      glow.addColorStop(0, 'rgba(255,226,122,.5)');
      glow.addColorStop(1, 'rgba(255,226,122,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(x - w * 0.25, sy - 90, w * 1.5, 130);
    }

    // Sombra de contacto: separa la plataforma del fondo pastel
    ctx.fillStyle = 'rgba(81,54,95,.22)';
    ctx.beginPath();
    ctx.ellipse(x + w / 2, sy + 29, w * 0.46, 7, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(81,54,95,.13)';
    roundRect(ctx, x + 4, sy + 9, w - 8, 23, 12);
    ctx.fill();

    // Cuerpo
    fillRoundRect(ctx, x, sy, w, 24, 11, fill, edge, 4);

    // Sombra inferior y brillos
    ctx.save();
    roundRect(ctx, x, sy, w, 24, 11);
    ctx.clip();
    ctx.fillStyle = rgba(shadeCol, 0.5);
    ctx.fillRect(x, sy + 16, w, 10);
    ctx.fillStyle = 'rgba(255,255,255,.35)';
    ctx.beginPath();
    ctx.ellipse(x + w * 0.3, sy + 5, w * 0.22, 3.4, 0, 0, TAU);
    ctx.fill();
    ctx.restore();

    // Tapa superior
    fillRoundRect(ctx, x + 6, sy - 5, w - 12, 13, 6.5, top, edge, 3.5);

    // Decoración según tipo / bioma
    ctx.save();
    if (p.type === 'normal' || p.type === 'start') {
      if (biome.id === 'cloud') {
        ctx.fillStyle = 'rgba(255,255,255,.55)';
        for (let i = 0; i < 3; i++) {
          ctx.beginPath();
          ctx.arc(x + w * (0.25 + i * 0.24), sy + 7 + (i % 2) * 3, 5.5 - i * 0.6, 0, TAU);
          ctx.fill();
        }
      } else if (biome.id === 'strawberry') {
        ctx.fillStyle = 'rgba(255,238,243,.85)';
        for (let i = 0; i < 4; i++) {
          ctx.beginPath();
          ctx.ellipse(x + w * (0.18 + i * 0.21), sy + 9 + (i % 2) * 4, 2, 3.2, 0.3, 0, TAU);
          ctx.fill();
        }
      } else {
        for (let i = 0; i < 3; i++) {
          const tw = 0.5 + 0.5 * Math.sin(time * 3 + i * 1.7 + p.id);
          ctx.globalAlpha = 0.5 + tw * 0.5;
          starPath(ctx, x + w * (0.25 + i * 0.25), sy + 9 + (i % 2) * 3, 4.2, 1.8, 4, 0);
          ctx.fillStyle = '#FFE27A';
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
    } else if (p.type === 'crumble') {
      ctx.fillStyle = 'rgba(255,255,255,.7)';
      ctx.beginPath();
      ctx.arc(x + 15, sy + 11, 8, 0, TAU);
      ctx.arc(x + 27, sy + 13, 6, 0, TAU);
      ctx.arc(x + w - 16, sy + 12, 7, 0, TAU);
      ctx.fill();
      if (p.breaking) {
        const k = clamp(p.crumble / P.crumbleDelay, 0, 1);
        ctx.strokeStyle = edge;
        ctx.lineWidth = 2.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x + w * 0.35, sy + 2);
        ctx.lineTo(x + w * 0.4, sy + 10 + k * 6);
        ctx.lineTo(x + w * 0.34, sy + 16 + k * 4);
        ctx.moveTo(x + w * 0.62, sy + 1);
        ctx.lineTo(x + w * 0.58, sy + 9 + k * 5);
        ctx.lineTo(x + w * 0.64, sy + 14 + k * 5);
        ctx.stroke();
      }
    } else if (p.type === 'ice') {
      ctx.strokeStyle = 'rgba(255,255,255,.8)';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x + 18, sy + 19);
      ctx.lineTo(x + 36, sy + 5);
      ctx.moveTo(x + w * 0.55, sy + 19);
      ctx.lineTo(x + w * 0.55 + 16, sy + 6);
      ctx.stroke();
    } else if (p.type === 'moving') {
      ctx.fillStyle = edge;
      ctx.globalAlpha = 0.75;
      const midX = x + w / 2;
      ctx.beginPath();
      ctx.moveTo(midX - w * 0.22, sy + 12);
      ctx.lineTo(midX - w * 0.22 - 7, sy + 7);
      ctx.lineTo(midX - w * 0.22 - 7, sy + 17);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(midX + w * 0.22, sy + 12);
      ctx.lineTo(midX + w * 0.22 + 7, sy + 7);
      ctx.lineTo(midX + w * 0.22 + 7, sy + 17);
      ctx.closePath();
      ctx.fill();
      ctx.globalAlpha = 1;
      starPath(ctx, midX, sy + 12, 5, 2.2, 4, 0);
      ctx.fillStyle = '#FFF4B8';
      ctx.fill();
    } else if (p.type === 'meta') {
      // Purpurina en la plataforma dorada
      ctx.fillStyle = '#FFFFFF';
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(time * 4 + 1));
      ctx.globalAlpha = tw;
      starPath(ctx, x + w * 0.18, sy + 12, 5, 2.2, 4, 0);
      ctx.fill();
      starPath(ctx, x + w * 0.34, sy + 12, 4, 1.8, 4, 0);
      ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.restore();

    // Señal de la cima
    if (p.type === 'meta') {
      const cx = x + w / 2;
      const poleX = x + w - 20;
      const poleTop = sy - 100;
      const wave = Math.sin(time * 4.5) * 4;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#51365F';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(poleX, sy);
      ctx.lineTo(poleX, poleTop);
      ctx.stroke();
      ctx.fillStyle = '#FFE27A';
      ctx.beginPath();
      ctx.arc(poleX, poleTop - 2, 7, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = '#C98A1E';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Banderín ondeando
      ctx.beginPath();
      ctx.moveTo(poleX, poleTop + 2);
      ctx.quadraticCurveTo(poleX - 22, poleTop + wave, poleX - 44, poleTop + 6 - wave);
      ctx.quadraticCurveTo(poleX - 40, poleTop + 20, poleX - 40, poleTop + 26 + wave * 0.5);
      ctx.quadraticCurveTo(poleX - 20, poleTop + 26, poleX, poleTop + 28);
      ctx.closePath();
      ctx.fillStyle = '#FF8FB8';
      ctx.fill();
      ctx.strokeStyle = '#51365F';
      ctx.lineWidth = 3.5;
      ctx.stroke();
      drawHeart(ctx, poleX - 21, poleTop + 15, 11, '#FFFFFF', 'rgba(81,54,95,.45)', 1.6);

      // Cartel ¡CIMA!
      const pillW = 92;
      const pillH = 30;
      const px = cx - pillW / 2 - 8;
      const py = sy - 56;
      fillRoundRect(ctx, px, py, pillW, pillH, 15, '#FFFFFF', '#D96A9F', 3.5);
      ctx.fillStyle = '#D9437F';
      ctx.font = `900 ${Math.max(13, Math.min(16, this.W * 0.045))}px "Baloo 2", "Nunito", "Arial Rounded MT Bold", "Segoe UI", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('¡CIMA!', px + pillW / 2, py + pillH / 2 + 1);

      // Destellos
      for (let i = 0; i < 4; i++) {
        const a = time * 1.6 + i * 1.57;
        const px2 = cx + Math.cos(a) * (w * 0.36);
        const py2 = sy - 34 + Math.sin(a) * 24;
        const tw = 0.45 + 0.55 * Math.abs(Math.sin(time * 5 + i));
        ctx.globalAlpha = tw;
        starPath(ctx, px2, py2, 6, 2.4, 4, 0);
        ctx.fillStyle = '#FFF4B8';
        ctx.fill();
      }
      ctx.restore();
    }
  }

  _drawItem(ctx, item) {
    const { time } = this;
    const x = item.x;
    const y = item.y - this.cameraY + Math.sin(time * 2.6 + item.bob) * 3.5;
    if (y < -40 || y > this.H + 40) return;
    const isHeart = item.type === 'heart';
    const pulse = 0.82 + 0.18 * Math.sin(time * 4 + item.bob);

    ctx.save();
    // Halo
    const halo = ctx.createRadialGradient(x, y, 2, x, y, 32 * pulse);
    if (isHeart) {
      halo.addColorStop(0, 'rgba(255,158,199,.62)');
      halo.addColorStop(1, 'rgba(255,158,199,0)');
    } else {
      halo.addColorStop(0, 'rgba(255,226,122,.6)');
      halo.addColorStop(1, 'rgba(255,226,122,0)');
    }
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(x, y, 34, 0, TAU);
    ctx.fill();

    ctx.translate(x, y);
    ctx.rotate(Math.sin(time * 2 + item.bob) * 0.1);
    if (isHeart) {
      drawHeart(ctx, 0, 2, 22, '#FF6F9C', '#51365F', 4.2);
      ctx.fillStyle = 'rgba(255,255,255,.78)';
      ctx.beginPath();
      ctx.ellipse(-4.5, -4, 3.4, 2.2, -0.5, 0, TAU);
      ctx.fill();
      starPath(ctx, 12, -12, 4.5, 1.8, 4, 0);
      ctx.fillStyle = '#FFF4B8';
      ctx.fill();
    } else {
      // Fresita kawaii
      ctx.beginPath();
      ctx.moveTo(0, 18);
      ctx.bezierCurveTo(-15, 12, -18, -3, -11, -9);
      ctx.bezierCurveTo(-5, -14, 0, -11, 0, -8);
      ctx.bezierCurveTo(0, -11, 5, -14, 11, -9);
      ctx.bezierCurveTo(18, -3, 15, 12, 0, 18);
      ctx.closePath();
      ctx.fillStyle = '#FF5C86';
      ctx.fill();
      ctx.strokeStyle = '#51365F';
      ctx.lineWidth = 4;
      ctx.stroke();
      // Semillitas
      ctx.fillStyle = '#FFE9B0';
      const seeds = [
        [-6, 3],
        [6, 3],
        [0, 8],
        [-5, -2],
        [5, -2],
      ];
      for (const [sx, sy] of seeds) {
        ctx.beginPath();
        ctx.ellipse(sx, sy, 1.6, 2.2, 0, 0, TAU);
        ctx.fill();
      }
      // Hojas
      ctx.beginPath();
      ctx.moveTo(-12, -9);
      ctx.quadraticCurveTo(-7, -18, 0, -12);
      ctx.quadraticCurveTo(7, -18, 12, -9);
      ctx.quadraticCurveTo(6, -7, 0, -9);
      ctx.quadraticCurveTo(-6, -7, -12, -9);
      ctx.closePath();
      ctx.fillStyle = '#8FE0B8';
      ctx.fill();
      ctx.strokeStyle = '#51365F';
      ctx.lineWidth = 3.2;
      ctx.stroke();
      ctx.strokeStyle = '#51365F';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(0, -12);
      ctx.quadraticCurveTo(2, -18, 7, -19);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.8)';
      ctx.beginPath();
      ctx.ellipse(-7, 0, 3, 4.5, 0.5, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawWind(ctx) {
    const { W, time, cfg } = this;
    ctx.save();
    ctx.lineCap = 'round';
    for (const l of this.windLines) {
      const x = ((l.x + time * l.speed) % (W + 180)) - 90;
      const y = l.y + Math.sin(time * 1.4 + l.phase) * 16;
      ctx.strokeStyle = `rgba(255,255,255,${0.2 + 0.1 * Math.sin(time * 2 + l.phase)})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.bezierCurveTo(x + l.len * 0.35, y - 8, x + l.len * 0.7, y + 8, x + l.len, y);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x + l.len - 8, y - 6);
      ctx.lineTo(x + l.len, y);
      ctx.lineTo(x + l.len - 9, y + 6);
      ctx.stroke();
    }
    // Pequeñas hojas/plumas arrastradas por el viento
    ctx.fillStyle = 'rgba(255,255,255,.4)';
    for (let i = 0; i < 5; i++) {
      const x = ((time * (cfg.wind * 1.6 + 60) + i * 97) % (W + 40)) - 20;
      const y = (i * 131 + 40 + Math.sin(time * 2 + i) * 14) % this.H;
      ctx.beginPath();
      ctx.ellipse(x, y, 5, 2.4, Math.sin(time * 3 + i), 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  _drawAmbient(ctx, foreground) {
    const { biome, time } = this;
    ctx.save();
    for (let i = 0; i < this.ambient.length; i++) {
      const a = this.ambient[i];
      if ((i % 2 === 0) !== foreground) continue;
      const tw = 0.55 + 0.45 * Math.abs(Math.sin(time * 1.3 + a.phase));
      if (biome.id === 'cloud') {
        ctx.globalAlpha = 0.65 * tw;
        ctx.fillStyle = i % 3 === 0 ? '#FFE3F1' : '#FFFFFF';
        ctx.beginPath();
        ctx.ellipse(a.x, a.y, a.size * 1.25, a.size * 0.65, a.rot, 0, TAU);
        ctx.fill();
      } else if (biome.id === 'strawberry') {
        ctx.globalAlpha = 0.78 * tw;
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(a.x, a.y, a.size * 0.72, 0, TAU);
        ctx.fill();
      } else {
        ctx.globalAlpha = 0.7 * tw;
        starPath(ctx, a.x, a.y, a.size * 1.3, a.size * 0.38, 4, a.rot);
        ctx.fillStyle = i % 2 === 0 ? '#FFF1B8' : '#FFFFFF';
        ctx.fill();
      }
    }
    ctx.restore();
  }

  _drawPlayer(ctx) {
    const pl = this.player;
    const ch = this.charH;
    const cw = this.charW;

    if (pl.hidden || this.respawnTimer > 0) {
      // Nube que atrapa al jugador y lo devuelve al último sitio seguro
      const target = this.respawnTarget || this.platforms[0];
      const tx = target.x + target.w / 2;
      const ty = target.y - this.cameraY;
      const k = 1 - this.respawnTimer / P.respawnDelay;
      const bob = Math.sin(k * Math.PI) * 26;
      ctx.save();
      ctx.globalAlpha = 0.95;
      const col = this.biome.id === 'star' ? '#C7B8FF' : '#FFFFFF';
      this._cloud(ctx, tx, ty - 26 - bob, 0.7, col, 0.95);
      ctx.strokeStyle = this.pal.accent;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(tx, ty - 28 - bob, 16, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * clamp(k, 0.05, 0.98));
      ctx.stroke();
      ctx.restore();
      return;
    }

    let sx = pl.x;
    let sy = pl.y - this.cameraY;
    if (this.finished) {
      const hop = Math.abs(Math.sin((1 - this.finishTimer) * 9)) * 30 * clamp(this.finishTimer / 0.9, 0.1, 1);
      sy -= hop;
    }

    // Sombra proyectada sobre la plataforma de abajo: ayuda a intuir
    // dónde vas a caer cuando estás en el aire.
    let shadowY = pl.y;
    let shadowScale = 1;
    if (!pl.onGround) {
      let best = null;
      for (const p of this.platforms) {
        if (p.broken || p.y < pl.y - 2) continue;
        if (pl.x + this.hitHalf <= p.x || pl.x - this.hitHalf >= p.x + p.w) continue;
        if (!best || p.y < best.y) best = p;
      }
      if (best) {
        shadowY = best.y;
        shadowScale = clamp(1 - (best.y - pl.y) / 420, 0.45, 1);
      }
    }
    ctx.save();
    ctx.fillStyle = `rgba(81,54,95,${(0.2 * shadowScale).toFixed(3)})`;
    ctx.beginPath();
    ctx.ellipse(sx, shadowY - this.cameraY + 4, cw * 0.3 * shadowScale, 5.5 * shadowScale, 0, 0, TAU);
    ctx.fill();
    ctx.restore();

    ctx.save();
    ctx.globalAlpha = pl.invuln > 0 ? 0.55 + 0.45 * Math.abs(Math.sin(this.time * 26)) : 1;
    ctx.translate(sx, sy);
    ctx.rotate(clamp(pl.vx / P.maxRunSpeed, -1, 1) * 0.09);
    const sq = pl.squash;
    const stretch = Math.max(0, -sq);
    const squash = Math.max(0, sq);
    const syScale = 1 - squash * 0.15 + stretch * 0.1;
    const sxScale = pl.facing * (1 + squash * 0.12 - stretch * 0.06);
    ctx.scale(sxScale, syScale);

    const img = this.game.sprites.avatar;
    if (img) {
      ctx.drawImage(img, -cw / 2, -ch + 2, cw, ch);
    } else {
      ctx.fillStyle = '#FFB7D5';
      ctx.strokeStyle = '#51365F';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, -ch * 0.55, ch * 0.3, 0, TAU);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }
}
