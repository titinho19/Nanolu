// FASE 3 · DESCENSO
// Runner pseudo-3D (2.5D) por carriles: saltar, deslizarse, cambiar de carril,
// rampas con piruetas, turbos de estrella, imán de monedas e imán de obstáculos.

import { DESCENT_PHYSICS, RARITIES, getBiome, getObject } from '../core/config.js';
import {
  TAU,
  clamp,
  lerp,
  rand,
  randInt,
  pick,
  shuffle,
  pickWeighted,
  damp,
  fillRoundRect,
  rgba,
  mixHex,
  drawStar,
  drawHeart,
  starPath,
} from '../core/utils.js';

const D = DESCENT_PHYSICS;
const OUT = '#51365F';
const GOLD = '#FFD65C';
const RH = 1.72; // medio ancho de la pista en unidades de carril
const K_PROJ = 0.0027;
const VIEW_DIST = 1380;
const OB_SCALE = 1.22; // tamaño de obstáculos, rampas y meta cerca de cámara

export class DescentPhase {
  constructor(game, biomeId, objectId) {
    this.game = game;
    this.biome = getBiome(biomeId);
    this.cfg = this.biome.descent;
    this.pal = this.biome.palette;
    this.object = getObject(objectId) || getObject('cloud_cushion');
    this.rarity = RARITIES[this.object.rarity] || RARITIES.comun;
    this.W = game.W;
    this.H = game.H;
    this.effects = game.effects;
    this.audio = game.audio;
    this.time = 0;

    // --- Estadísticas reales del objeto + pasivas del personaje ------------
    const s = this.object.stats;
    const passive = game.hero.passive || {};
    this.stats = {
      speed: s.speed,
      jump: s.jump,
      magnet: s.magnet,
      resistance: Math.min(6, s.resistance + (passive.resistance || 0)),
    };
    this.baseSpeed = D.speedBase + s.speed * D.speedPerStat;
    this.maxSpeed = this.baseSpeed + D.speedMaxBonus;
    this.speed = this.baseSpeed;
    this.jumpMult = passive.jump || 1;
    this.jumpV = (D.normalJumpBase + s.jump * D.normalJumpPerStat) * this.jumpMult;
    this.rampV = (D.rampJumpBase + s.jump * D.rampJumpPerStat) * this.jumpMult;
    this.magnetRadius = (D.magnetBase + s.magnet * D.magnetPerStat) * (passive.magnet || 1);
    this.baseTricks = 1 + (s.jump >= 4 ? 1 : 0);
    this.heroCoinMult = passive.coins || 1;
    this.rarityMult = this.rarity.mult;

    // --- Geometría / proyección --------------------------------------------
    this.finishDist = this.cfg.distance * 10;
    this.distance = 0;
    this._layout();
    this._initScenery();
    this._generateTrack();

    // --- Estado del jugador -------------------------------------------------
    this.lane = 0;
    this.visualLane = 0;
    this.laneVel = 0;
    this.jumpH = 0;
    this.vy = 0;
    this.onGround = true;
    this.slideTimer = 0;
    this.trickActive = false;
    this.extraSpinUsed = false;
    this.angle = 0;
    this.angularVel = 0;
    this.trickFlips = 0;

    this.turboTimer = 0;
    this.stunTimer = 0;
    // Buffer de acciones: si se pulsa un pelín antes de poder actuar
    // (aterrizar, salir del aturdimiento), la orden no se pierde.
    this.buffered = { left: 0, right: 0, jump: 0, slide: 0 };
    this.invulnTimer = 0;
    this.finishGrace = 0;

    this.runCoins = 0;
    this.pickups = 0;
    this.tricks = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.comboTier = 1;
    this.lastComboTier = 1;
    this.maxComboTier = 1;
    this.maxCombo = 0;

    this.finished = false;
    this.done = false;
    this.finishTimer = 0;
    this.finishConfettiTimer = 0;
    this.flash = 0;
    this.goldFlash = 0;
    this.shake = 0;
    this.trailTimer = 0;
    this.result = null;
  }

  // -------------------------------------------------------------------------
  // Preparación
  // -------------------------------------------------------------------------
  _layout() {
    const { W, H } = this;
    this.laneSpacing = Math.min(W * 0.225, 186);
    this.roadHalfPx = this.laneSpacing * RH;
    // En pantallas verticales (móvil/tablet en retrato) subimos un poco el
    // punto de juego para que el joystick nunca tape al personaje ni a las monedas.
    const tall = H / W > 1.15;
    this.horizonY = H * (tall ? 0.295 : 0.315);
    this.groundNearY = H * (tall ? 0.74 : 0.86);
    this.playerSize = Math.min(this.laneSpacing * 1.16, Math.min(H * 0.19, 112));
    this.unit = this.playerSize / 100;
  }

  _initScenery() {
    const { W, H, biome } = this;
    const hy = this.horizonY;

    this.farPeaks = [];
    let x = -W * 0.12;
    while (x < W * 1.1) {
      const w = rand(W * 0.16, W * 0.3);
      const h = rand(H * 0.11, H * 0.22);
      this.farPeaks.push({ x, w, h, snow: Math.random() < 0.62, lean: rand(-0.08, 0.08) });
      x += w * rand(0.55, 0.78);
    }
    this.midPeaks = [];
    x = -W * 0.18;
    while (x < W * 1.15) {
      const w = rand(W * 0.22, W * 0.36);
      const h = rand(H * 0.055, H * 0.13);
      this.midPeaks.push({ x, w, h, snow: Math.random() < 0.35 });
      x += w * rand(0.6, 0.82);
    }

    this.skyClouds = Array.from({ length: 6 }, () => ({
      x: rand(-0.1, 1.0) * W,
      y: rand(hy * 0.18, hy * 0.78),
      scale: rand(0.55, 1.05),
      speed: rand(6, 17),
      phase: rand(0, TAU),
    }));

    this.skyStars = Array.from({ length: 46 }, () => ({
      x: rand(0, W),
      y: rand(0, hy * 0.94),
      size: rand(1.1, 2.8),
      phase: rand(0, TAU),
      speed: rand(0.7, 1.8),
    }));

    this.speedLines = Array.from({ length: 26 }, () => ({
      angle: rand(0, TAU),
      d: rand(80, 700),
      speed: rand(750, 1350),
      len: rand(30, 90),
      width: rand(2, 4.5),
    }));

    this.cloudPuffs = [
      { x: 0.06, y: 0.9, s: 1.15 },
      { x: 0.94, y: 0.86, s: 1.0 },
      { x: 0.16, y: 0.72, s: 0.65 },
      { x: 0.86, y: 0.7, s: 0.62 },
    ];
    this.biomeId = biome.id;
  }

  _generateTrack() {
    const finish = this.finishDist;
    const cfg = this.cfg;
    const lanes = [-1, 0, 1];
    const ents = [];
    const clearUntil = { '-1': 0, '0': 0, '1': 0 };
    const lowKinds = ['snowman', 'log'];

    const addCoin = (lane, z, h = 15) => {
      ents.push({ type: 'coin', lane, z, h, collected: false, pulled: false, phase: rand(0, TAU) });
    };
    const addCoinLine = (lane, z0, count, spacing = 64, h = 15) => {
      for (let i = 0; i < count; i++) addCoin(lane, z0 + i * spacing, h);
    };
    const addLowArc = (lane, z) => {
      const offs = [-78, -24, 32, 88];
      const hs = [42, 92, 108, 62];
      for (let i = 0; i < offs.length; i++) addCoin(lane, z + offs[i], hs[i]);
    };
    const addRampArc = (lane, z, speedEst) => {
      const count = 5;
      for (let i = 0; i < count; i++) {
        const dz = 45 + i * 68;
        const t = dz / Math.max(240, speedEst);
        const h = clamp(this.rampV * t - 0.5 * D.gravity * t * t, 26, 240);
        addCoin(lane, z + dz, h);
      }
    };

    // Caramelo de bienvenida: primera línea de monedas en el carril central.
    addCoinLine(0, 330, 4, 64, 15);

    let z = 650;
    let guard = 0;
    let lastOverheadLane = 2;
    while (z < finish - 560 && guard++ < 240) {
      const prog = clamp(z / finish, 0, 1);
      const gap = lerp(cfg.gapStart, cfg.gapEnd, prog) * (this.W < 380 ? 1.05 : 1);
      const pattern = pickWeighted(cfg.weights);
      const avail = lanes.filter((l) => z >= clearUntil[l]);
      if (!avail.length) {
        z += 170;
        continue;
      }
      let advance = gap;

      if (pattern === 'coins') {
        const lane = pick(lanes);
        addCoinLine(lane, z, randInt(3, 5), 64, 15);
        advance = gap * 0.72;
      } else if (pattern === 'low') {
        const lane = pick(avail);
        ents.push({ type: 'low', kind: pick(lowKinds), lane, z, hit: false });
        if (Math.random() < 0.58) addLowArc(lane, z);
        advance = gap;
      } else if (pattern === 'jelly') {
        const lane = pick(avail);
        ents.push({ type: 'jelly', kind: 'jelly', lane, z, hit: false });
        advance = gap * 0.9;
      } else if (pattern === 'overhead') {
        let choices = avail.filter((l) => l !== lastOverheadLane);
        if (!choices.length) choices = avail;
        const lane = pick(choices);
        lastOverheadLane = lane;
        ents.push({ type: 'overhead', kind: 'overhead', lane, z, hit: false });
        addCoinLine(lane, z - 96, 4, 58, 8);
        advance = gap * 0.98;
      } else if (pattern === 'double') {
        if (avail.length >= 2) {
          const two = shuffle(avail).slice(0, 2);
          for (const lane of two) {
            ents.push({ type: 'low', kind: pick(lowKinds), lane, z, hit: false });
          }
          const free = lanes.find((l) => !two.includes(l));
          if (free !== undefined) {
            addCoin(free, z - 62, 15);
            addCoin(free, z, 15);
            addCoin(free, z + 62, 15);
          }
          advance = gap * 1.05;
        } else {
          const lane = pick(avail);
          ents.push({ type: 'low', kind: pick(lowKinds), lane, z, hit: false });
          advance = gap;
        }
      } else if (pattern === 'ramp') {
        const lane = pick(avail);
        ents.push({ type: 'ramp', lane, z, hit: false });
        const speedEst = this.baseSpeed + (this.maxSpeed - this.baseSpeed) * prog;
        addRampArc(lane, z, speedEst);
        clearUntil[lane] = z + 560;
        advance = gap;
      } else if (pattern === 'turbo') {
        const lane = pick(avail);
        ents.push({ type: 'turbo', lane, z, hit: false });
        advance = gap * 0.9;
      }

      z += Math.max(185, advance);
    }

    // Recta final de monedas y arco de meta
    const finalStart = Math.max(z + 10, finish - 470);
    if (finalStart + 4 * 62 < finish - 30) addCoinLine(0, finalStart, 5, 62, 15);
    ents.push({ type: 'finish', z: finish, lane: 0 });

    ents.sort((a, b) => a.z - b.z);
    this.entities = ents;
  }

  // -------------------------------------------------------------------------
  // Proyección
  // -------------------------------------------------------------------------
  project(lane, z, h = 0) {
    const s = 1 / (1 + Math.max(0, z) * K_PROJ);
    return {
      x: this.W / 2 + lane * this.laneSpacing * s,
      y: this.horizonY + (this.groundNearY - this.horizonY) * s - h * s,
      s,
    };
  }

  _playerScreen() {
    return {
      x: this.W / 2 + this.visualLane * this.laneSpacing,
      y: this.groundNearY - this.jumpH - this.playerSize * 0.78,
    };
  }

  _timeToLand() {
    const disc = Math.max(0, this.vy * this.vy + 2 * D.gravity * this.jumpH);
    return Math.max(0.05, (this.vy + Math.sqrt(disc)) / D.gravity);
  }

  // -------------------------------------------------------------------------
  // Bucle
  // -------------------------------------------------------------------------
  update(dt, input) {
    if (this.done) return;
    this.time += dt;
    this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    this.flash = Math.max(0, this.flash - dt * 2.4);
    this.goldFlash = Math.max(0, this.goldFlash - dt * 2.6);
    this.shake = Math.max(0, this.shake - dt * 26);

    if (this.finished) {
      this._updateFinish(dt);
      return;
    }

    // Entrada (con buffer de 0,24 s para que ninguna orden se pierda)
    for (const a of ['left', 'right', 'jump', 'slide']) {
      if (input.wasPressed(a)) this.buffered[a] = 0.24;
      else this.buffered[a] = Math.max(0, this.buffered[a] - dt);
    }
    const blocked = this.stunTimer > 0.14;
    if (!blocked) {
      if (this.buffered.left > 0) {
        this.buffered.left = 0;
        this._changeLane(-1);
      }
      if (this.buffered.right > 0) {
        this.buffered.right = 0;
        this._changeLane(1);
      }
      if (this.buffered.jump > 0 && (this.onGround || this.trickActive)) {
        this.buffered.jump = 0;
        this._onJump();
      }
      if (this.buffered.slide > 0) {
        this.buffered.slide = 0;
        this._onSlide();
      }
    }

    // Movimiento lateral suave
    const prevVL = this.visualLane;
    this.visualLane = damp(this.visualLane, this.lane, 15, dt);
    if (Math.abs(this.visualLane - this.lane) < 0.003) this.visualLane = this.lane;
    this.laneVel = (this.visualLane - prevVL) / Math.max(dt, 0.0001);

    // Temporizadores
    if (this.stunTimer > 0) this.stunTimer = Math.max(0, this.stunTimer - dt);
    if (this.turboTimer > 0) {
      this.turboTimer -= dt;
      if (this.turboTimer <= 0) {
        this.turboTimer = 0;
        const ps = this._playerScreen();
        this.effects.text(clamp(ps.x, 80, this.W - 80), ps.y - 70, '¡Qué viaje!', { color: '#FFE27A', size: 22, life: 0.8 });
      }
    }
    if (this.slideTimer > 0) this.slideTimer = Math.max(0, this.slideTimer - dt);
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.combo = 0;
        this.comboTier = 1;
        this.lastComboTier = 1;
      }
    }

    // Física de salto / piruetas
    if (!this.onGround) {
      this.vy -= D.gravity * dt;
      this.jumpH += this.vy * dt;
      if (this.trickActive) {
        this.angle += this.angularVel * dt;
        const target = Math.floor((this.angle + 0.1) / TAU);
        while (this.trickFlips < target) {
          this.trickFlips++;
          this._awardTrick();
        }
      }
      if (this.jumpH <= 0) {
        this.jumpH = 0;
        this.vy = 0;
        this.onGround = true;
        this._land();
      }
    } else {
      this.jumpH = 0;
    }

    // Velocidad
    const normalTarget = this.stunTimer > 0 ? this.baseSpeed * 0.8 : this.maxSpeed;
    const target = this.turboTimer > 0 ? this.maxSpeed + D.turboSpeedBonus : normalTarget;
    const lambda = this.turboTimer > 0 ? 3.4 : this.stunTimer > 0 ? 5.5 : 1.25;
    this.speed = damp(this.speed, target, lambda, dt);

    this.distance += this.speed * dt;

    // Entidades
    this._checkEntities(dt);

    // Meta
    if (!this.finished && this.distance >= this.finishDist) {
      this._finish();
      return;
    }

    // Estela / chispas
    this.trailTimer -= dt;
    if (this.trailTimer <= 0) {
      this.trailTimer = this.turboTimer > 0 ? 0.035 : 0.11;
      const ps = this._playerScreen();
      if (this.turboTimer > 0) {
        this.effects.burst(ps.x + rand(-24, 24), ps.y + rand(10, 60), {
          count: 2,
          colors: ['#FFE27A', '#FFF1B8', '#FFB36B'],
          speed: [40, 140],
          angle: [Math.PI * 0.25, Math.PI * 0.75],
          gravity: 160,
          life: [0.3, 0.6],
          size: [4, 8],
          shape: 'star',
          drag: 0.97,
        });
      } else if (this.onGround && Math.abs(this.visualLane - this.lane) > 0.05) {
        this.effects.dust(this.W / 2 + this.visualLane * this.laneSpacing, this.groundNearY, 1, '#FFFFFF');
      } else if (this.onGround && Math.random() < 0.5) {
        this.effects.burst(this.W / 2 + this.visualLane * this.laneSpacing + rand(-18, 18), this.groundNearY, {
          count: 1,
          colors: [this.biomeId === 'star' ? '#D9CCFF' : '#FFFFFF', this.biomeId === 'strawberry' ? '#FFD7E4' : '#EAF6FF'],
          speed: [20, 60],
          angle: [Math.PI * 1.2, Math.PI * 1.8],
          gravity: -10,
          life: [0.25, 0.5],
          size: [3, 6],
          drag: 0.95,
        });
      }
    }
  }

  _changeLane(dir) {
    const nl = clamp(this.lane + dir, -1, 1);
    if (nl === this.lane) return;
    this.lane = nl;
  }

  _onJump() {
    if (this.onGround) {
      this.slideTimer = 0;
      this.onGround = false;
      this.trickActive = false;
      this.extraSpinUsed = false;
      this.trickFlips = 0;
      this.angle = 0;
      this.angularVel = 0;
      this.vy = this.jumpV;
      this.jumpH = 0.5;
      this.audio.play('jump');
      const x = this.W / 2 + this.visualLane * this.laneSpacing;
      this.effects.dust(x, this.groundNearY - 2, 6, '#FFFFFF');
      this.effects.ring(x, this.groundNearY - 2, 'rgba(255,255,255,.9)', 30, 0.25, 3);
    } else if (this.trickActive && !this.extraSpinUsed) {
      const remaining = this._timeToLand();
      if (remaining > 0.14) {
        this.angularVel += TAU / remaining;
        this.extraSpinUsed = true;
        this.audio.play('trick');
        const ps = this._playerScreen();
        this.effects.sparkle(ps.x, ps.y, 10);
        this.effects.ring(ps.x, ps.y, GOLD, 56, 0.32, 4);
        this.effects.text(clamp(ps.x, 86, this.W - 86), Math.max(120, ps.y - 56), '¡Pirueta extra!', { color: '#FFE27A', size: 23, life: 0.95 });
      }
    }
  }

  _onSlide() {
    if (this.onGround) {
      if (this.slideTimer <= 0) {
        this.slideTimer = D.slideDuration;
        this.audio.play('slide');
        const x = this.W / 2 + this.visualLane * this.laneSpacing;
        this.effects.dust(x, this.groundNearY, 7, '#FFFFFF');
      } else {
        this.slideTimer = Math.max(this.slideTimer, D.slideDuration * 0.75);
      }
    } else {
      // Caída rápida: cancela la pirueta y aterriza antes.
      this.vy = Math.min(this.vy, -920);
      if (this.trickActive) {
        this.trickActive = false;
        this.trickFlips = 0;
        this.angle = 0;
        this.angularVel = 0;
      }
      this.slideTimer = D.slideDuration;
      const ps = this._playerScreen();
      this.effects.dust(ps.x, ps.y + 40, 4, '#FFFFFF');
    }
  }

  _land() {
    const x = this.W / 2 + this.visualLane * this.laneSpacing;
    this.audio.play('land');
    this.effects.dust(x, this.groundNearY, 7, '#FFFFFF');

    if (this.trickActive) {
      const flips = Math.floor((this.angle + 0.3) / TAU);
      while (this.trickFlips < flips) {
        this.trickFlips++;
        this._awardTrick();
      }
      this.trickActive = false;
      this.trickFlips = 0;
      this.angle = 0;
      this.angularVel = 0;
      this.extraSpinUsed = false;
      const ps = this._playerScreen();
      this.effects.ring(x, this.groundNearY - 4, GOLD, 66, 0.36, 5);
      this.effects.stars(x, this.groundNearY - 46, 7);
      this.effects.text(clamp(x, 90, this.W - 90), this.groundNearY - 120, '¡Aterrizaje suave!', { color: '#FFF1B8', size: 21, life: 0.9 });
      this.shake = Math.max(this.shake, 3.5);
    } else {
      this.angle = 0;
      this.shake = Math.max(this.shake, 1.2);
    }
  }

  _awardTrick() {
    this.tricks++;
    this.runCoins += D.trickRawCoins;
    const ps = this._playerScreen();
    this.audio.play('trick');
    this.effects.stars(ps.x, ps.y, 9);
    this.effects.ring(ps.x, ps.y, GOLD, 72, 0.36, 5);
    this.effects.text(clamp(ps.x + rand(-16, 16), 96, this.W - 96), Math.max(120, ps.y - 34), `¡Pirueta! +${D.trickRawCoins}`, { color: '#FFE27A', size: 25, life: 1.1, vy: -50 });
  }

  _launchFromRamp() {
    this.onGround = false;
    this.jumpH = 0.5;
    this.vy = this.rampV;
    this.slideTimer = 0;
    this.trickActive = true;
    this.extraSpinUsed = false;
    this.trickFlips = 0;
    this.angle = 0;
    const airTime = (2 * this.vy) / D.gravity;
    this.angularVel = (this.baseTricks * TAU) / airTime;
    this.audio.play('ramp');
    this.shake = Math.max(this.shake, 4);
    const ps = this._playerScreen();
    this.effects.sparkle(ps.x, ps.y, 12, ['#FFE27A', '#FFFFFF', '#9CE8D0']);
    this.effects.ring(ps.x, this.groundNearY - 6, GOLD, 70, 0.36, 5);
    this.effects.text(clamp(ps.x, 90, this.W - 90), this.groundNearY - 125, this.baseTricks > 1 ? '¡Doble pirueta!' : '¡A volar!', { color: '#FFE27A', size: 25, life: 1.0 });
  }

  _activateTurbo() {
    this.turboTimer = D.turboDuration;
    this.shake = Math.max(this.shake, 7);
    this.goldFlash = 1;
    this.audio.play('turbo');
    const ps = this._playerScreen();
    this.effects.ring(ps.x, ps.y, GOLD, 130, 0.55, 8);
    this.effects.ring(ps.x, ps.y, '#FFFFFF', 84, 0.4, 4);
    this.effects.stars(ps.x, ps.y, 18);
    this.effects.text(clamp(ps.x, 90, this.W - 90), Math.max(130, ps.y - 76), '¡TURBO!', { color: '#FFE27A', size: 34, life: 1.15, vy: -44 });
  }

  _obstacleLabel(e) {
    if (e.type === 'jelly') return '¡Gelatina!';
    if (e.type === 'overhead') return this.biomeId === 'cloud' ? '¡Nube baja!' : this.biomeId === 'strawberry' ? '¡Rama nevada!' : '¡Arco estelar!';
    if (e.kind === 'snowman') return '¡Muñeco!';
    return '¡Tronco!';
  }

  _hitObstacle(e) {
    if (e.hit) return;
    const rel = e.z - this.distance;
    if (this.turboTimer > 0) {
      e.hit = true;
      this.runCoins += D.turboZapCoins;
      this.audio.play('zap');
      const p = this.project(e.lane, rel, 26);
      const sx = clamp(p.x, 56, this.W - 56);
      const sy = clamp(p.y, 110, this.H - 150);
      this.effects.sparkle(sx, sy, 12, ['#FFE27A', '#FFFFFF', '#FFB7D5']);
      this.effects.ring(sx, sy, GOLD, 46, 0.3, 4);
      this.effects.text(sx, sy - 46, `¡Zas! +${D.turboZapCoins}`, { color: '#FFE27A', size: 22, life: 0.85 });
      this.shake = Math.max(this.shake, 3);
      return;
    }
    if (this.invulnTimer > 0) return;

    e.hit = true;
    const res = this.stats.resistance;
    const speedFactor = clamp(0.62 + (res - 1) * 0.058, 0.62, 0.93);
    this.speed *= speedFactor;
    this.stunTimer = 0.6 * (1 - Math.min(0.44, (res - 1) * 0.065));
    this.invulnTimer = 1.25;
    this.flash = 1;
    this.shake = 9;
    this.combo = 0;
    this.comboTimer = 0;
    this.comboTier = 1;
    this.lastComboTier = 1;
    this.slideTimer = 0;
    if (this.trickActive) {
      this.trickActive = false;
      this.trickFlips = 0;
      this.angle = 0;
      this.angularVel = 0;
    }
    this.audio.play('crash');

    const p = this.project(e.lane, rel, 28);
    const sx = clamp(p.x, 64, this.W - 64);
    const sy = clamp(p.y - 34, 120, this.H - 155);
    this.effects.stars(sx, sy, 10, ['#FFE27A', '#FFB7D5', '#FFFFFF', '#9CE8D0']);
    this.effects.ring(sx, sy, '#FF8FAE', 52, 0.34, 5);
    this.effects.text(sx, sy - 42, this._obstacleLabel(e), { color: '#FFD0E0', size: 25, life: 0.95, vy: -46 });
  }

  _collectCoin(e) {
    e.collected = true;
    this.pickups++;
    this.combo++;
    this.comboTimer = D.comboTimeout;
    this.maxCombo = Math.max(this.maxCombo, this.combo);
    const tier = Math.min(D.maxComboTier, 1 + Math.floor((this.combo - 1) / D.comboStep));
    const mult = 1 + (tier - 1) * 0.25;
    this.comboTier = tier;
    this.maxComboTier = Math.max(this.maxComboTier, tier);
    const value = Math.round(D.coinRawValue * mult);
    this.runCoins += value;

    const rel = e.z - this.distance;
    const p = this.project(e.lane, rel, e.h + 24);
    const sx = clamp(p.x, 46, this.W - 46);
    const sy = clamp(p.y - 12, 96, this.H - 140);
    this.effects.text(sx, sy, `+${value}`, { color: '#FFE27A', size: 22, life: 0.8, vy: -66 });
    this.effects.sparkle(sx, p.y, 5, ['#FFE27A', '#FFF4B8', '#FFFFFF']);
    this.audio.play('coin', { pitch: 1 + Math.min(0.55, (this.combo % 12) * 0.045) });

    if (tier > this.lastComboTier) {
      this.lastComboTier = tier;
      this.audio.play('combo');
      const label = `x${Number(mult.toFixed(2))}`;
      this.effects.text(clamp(sx, 84, this.W - 84), Math.max(96, sy - 44), `¡Combo ${label}!`, { color: '#FFD0E6', size: 25, life: 1.1, vy: -40 });
      this.effects.ring(sx, p.y, '#FF9EC7', 54, 0.35, 4);
      this.effects.sparkle(sx, p.y, 8, ['#FFE27A', '#FFB7D5', '#FFFFFF']);
    }
  }

  _checkEntities(dt) {
    const ents = this.entities;
    const laneSpacing = this.laneSpacing;
    const magnetR = this.magnetRadius;
    for (let i = 0; i < ents.length; i++) {
      const e = ents[i];
      const rel = e.z - this.distance;
      if (rel < -95) continue;
      if (rel > VIEW_DIST) continue;

      if (e.type === 'coin') {
        if (e.collected) continue;
        // Imán de monedas
        const dxp = (e.lane - this.visualLane) * laneSpacing;
        const dhp = e.h - this.jumpH;
        const dist = Math.sqrt(dxp * dxp + rel * rel + dhp * dhp);
        if (!e.pulled && rel > -24 && dist < magnetR) e.pulled = true;
        if (e.pulled) {
          const k = 1 - Math.exp(-13 * dt);
          e.z -= rel * k;
          e.lane += (this.visualLane - e.lane) * k;
          e.h += (this.jumpH - e.h) * k;
        }
        const rel2 = e.z - this.distance;
        const laneDiff = Math.abs(e.lane - this.visualLane);
        const hDiff = Math.abs(e.h - this.jumpH);
        if (Math.abs(rel2) < 38 && laneDiff < 0.48 && hDiff < 58) {
          this._collectCoin(e);
        }
        continue;
      }

      if (e.hit || e.type === 'finish') continue;
      if (rel > 48 || rel < -48) continue;
      const laneClose = Math.abs(e.lane - this.visualLane) < 0.46;
      if (!laneClose) continue;

      if (e.type === 'low' || e.type === 'jelly') {
        if (this.jumpH >= D.lowObstacleHeight) continue;
        this._hitObstacle(e);
      } else if (e.type === 'overhead') {
        const sliding = this.slideTimer > 0 && this.onGround;
        if (sliding) continue;
        this._hitObstacle(e);
      } else if (e.type === 'ramp') {
        if (this.onGround) {
          e.hit = true;
          this._launchFromRamp();
        }
      } else if (e.type === 'turbo') {
        e.hit = true;
        this._activateTurbo();
      }
    }
  }

  _finish() {
    if (this.finished) return;
    this.finished = true;
    this.finishTimer = 1.2;
    this.finishConfettiTimer = 0.05;
    this.turboTimer = 0;
    this.stunTimer = 0;
    this.trickActive = false;
    this.angle = 0;
    this.angularVel = 0;
    this.trickFlips = 0;
    this.vy = 0;
    this.jumpH = 0;
    this.onGround = true;
    this.slideTimer = 0;
    this.audio.play('finish');
    this.shake = 5;
    this.goldFlash = 0.8;
    const ps = this._playerScreen();
    this.effects.confetti(ps.x, ps.y - 40, 64);
    this.effects.rain(this.W / 2, 0, 42);
    this.effects.ring(ps.x, ps.y, GOLD, 150, 0.65, 8);
    this.effects.ring(ps.x, ps.y, '#FF9EC7', 100, 0.5, 5);
    this.effects.stars(ps.x, ps.y, 18);
    this.effects.text(clamp(ps.x, 96, this.W - 96), Math.max(140, ps.y - 86), '¡Meta conseguida!', { color: '#FFE27A', size: 29, life: 1.3, vy: -32 });
    this.result = this._buildResult();
  }

  _updateFinish(dt) {
    this.finishTimer -= dt;
    this.speed = damp(this.speed, 120, 2.2, dt);
    this.distance += this.speed * dt;
    this.visualLane = damp(this.visualLane, 0, 4, dt);
    this.finishConfettiTimer -= dt;
    if (this.finishConfettiTimer <= 0 && this.finishTimer > 0.22) {
      this.finishConfettiTimer = 0.24;
      this.effects.confetti(rand(this.W * 0.2, this.W * 0.8), rand(this.H * 0.16, this.H * 0.4), 18);
    }
    if (this.finishTimer <= 0 && !this.done) {
      this.done = true;
      this.game.onDescentComplete(this.result || this._buildResult());
    }
  }

  _buildResult() {
    const distanceMeters = this.cfg.distance;
    const baseCoins = this.runCoins;
    const distanceBonus = Math.round(distanceMeters * D.distanceCoinFactor);
    const subtotal = baseCoins + distanceBonus;
    const afterRarity = Math.round(subtotal * this.rarityMult);
    const totalCoins = Math.round(afterRarity * this.heroCoinMult);
    const score = Math.round(distanceMeters * 2 + afterRarity + this.tricks * 80);
    return {
      biomeId: this.biome.id,
      objectId: this.object.id,
      characterId: this.game.hero.id,
      characterName: this.game.hero.name,
      distanceMeters,
      tricks: this.tricks,
      pickups: this.pickups,
      maxComboTier: this.maxComboTier,
      maxCombo: this.maxCombo,
      rawCoins: baseCoins,
      distanceBonus,
      subtotal,
      rarityMult: this.rarityMult,
      heroCoinMult: this.heroCoinMult,
      afterRarity,
      totalCoins,
      score,
    };
  }

  // -------------------------------------------------------------------------
  // Dibujo
  // -------------------------------------------------------------------------
  draw(ctx) {
    this._drawSky(ctx);
    const sh = this.shake;
    const ox = sh > 0.05 ? rand(-sh, sh) : 0;
    const oy = sh > 0.05 ? rand(-sh, sh) * 0.7 : 0;

    ctx.save();
    ctx.translate(ox, oy);
    this._drawRoad(ctx);
    this._drawPosts(ctx);
    this._drawSpeedLines(ctx);
    this._drawEntities(ctx);
    ctx.restore();

    this.effects.draw(ctx);
    this._drawOverlays(ctx);
  }

  _drawSky(ctx) {
    const { W, H, pal, biomeId, time, horizonY } = this;
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, pal.dSkyTop);
    g.addColorStop(0.46, pal.dSkyMid);
    g.addColorStop(0.8, pal.dHorizon);
    g.addColorStop(1, mixHex(pal.dHorizon, '#FFFFFF', 0.18));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    if (biomeId === 'star') {
      // Estrellas
      ctx.save();
      for (const s of this.skyStars) {
        const tw = 0.4 + 0.6 * Math.abs(Math.sin(time * s.speed + s.phase));
        ctx.globalAlpha = tw;
        if (s.size > 2.2) {
          starPath(ctx, s.x, s.y, s.size * 1.9, s.size * 0.55, 4, 0);
          ctx.fillStyle = '#FFF1B8';
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.size * 0.72, 0, TAU);
          ctx.fillStyle = '#FFFFFF';
          ctx.fill();
        }
      }
      ctx.restore();

      // Auroras
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let k = 0; k < 3; k++) {
        const baseY = horizonY * (0.24 + k * 0.16);
        const amp = horizonY * (0.16 - k * 0.025);
        const gg = ctx.createLinearGradient(0, 0, W, 0);
        gg.addColorStop(0, 'rgba(156,242,222,0)');
        gg.addColorStop(0.28, k === 1 ? 'rgba(255,160,215,.75)' : 'rgba(156,242,222,.7)');
        gg.addColorStop(0.66, k === 2 ? 'rgba(180,200,255,.7)' : 'rgba(255,160,215,.55)');
        gg.addColorStop(1, 'rgba(180,200,255,0)');
        ctx.strokeStyle = gg;
        ctx.lineWidth = (k === 0 ? 24 : k === 1 ? 15 : 9) * (W < 420 ? 0.7 : 1);
        ctx.lineCap = 'round';
        ctx.beginPath();
        for (let x = -20; x <= W + 20; x += 14) {
          const y = baseY + Math.sin(x * 0.012 + time * 0.32 + k * 1.8) * amp + Math.sin(x * 0.026 - time * 0.2 + k) * amp * 0.35;
          if (x === -20) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.restore();

      // Luna
      const mx = W * 0.8;
      const my = horizonY * 0.38;
      const mr = clamp(W * 0.05, 22, 34);
      const halo = ctx.createRadialGradient(mx, my, mr * 0.3, mx, my, mr * 3.2);
      halo.addColorStop(0, 'rgba(255,241,184,.34)');
      halo.addColorStop(1, 'rgba(255,241,184,0)');
      ctx.fillStyle = halo;
      ctx.fillRect(mx - mr * 3.2, my - mr * 3.2, mr * 6.4, mr * 6.4);
      ctx.fillStyle = '#FFF1B8';
      ctx.beginPath();
      ctx.arc(mx, my, mr, 0, TAU);
      ctx.fill();
      ctx.fillStyle = pal.dSkyTop;
      ctx.beginPath();
      ctx.arc(mx + mr * 0.42, my - mr * 0.26, mr * 0.88, 0, TAU);
      ctx.fill();
    } else if (biomeId === 'strawberry') {
      const sx = W * 0.68;
      const sy = horizonY - 4;
      const sr = clamp(W * 0.08, 34, 62);
      const halo = ctx.createRadialGradient(sx, sy, sr * 0.5, sx, sy, sr * 3.4);
      halo.addColorStop(0, 'rgba(255,225,160,.62)');
      halo.addColorStop(0.5, 'rgba(255,200,150,.25)');
      halo.addColorStop(1, 'rgba(255,200,150,0)');
      ctx.fillStyle = halo;
      ctx.fillRect(sx - sr * 3.4, sy - sr * 3.4, sr * 6.8, sr * 3.8);
      ctx.fillStyle = '#FFE09A';
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,246,204,.75)';
      ctx.beginPath();
      ctx.arc(sx - sr * 0.25, sy - sr * 0.22, sr * 0.55, 0, TAU);
      ctx.fill();
      // Nubes cálidas
      for (const c of this.skyClouds) {
        const xx = ((c.x + time * c.speed) % (W + 180)) - 90;
        this._cloud(ctx, xx, c.y, c.scale * (W < 420 ? 0.75 : 1), c.phase > 3.5 ? '#FFE3D2' : '#FFD7E4', 0.62);
      }
    } else {
      const sx = W * 0.79;
      const sy = horizonY * 0.42;
      const sr = clamp(W * 0.055, 24, 38);
      const halo = ctx.createRadialGradient(sx, sy, sr * 0.5, sx, sy, sr * 3.6);
      halo.addColorStop(0, 'rgba(255,240,170,.55)');
      halo.addColorStop(1, 'rgba(255,240,170,0)');
      ctx.fillStyle = halo;
      ctx.fillRect(sx - sr * 3.6, sy - sr * 3.6, sr * 7.2, sr * 7.2);
      ctx.fillStyle = '#FFE88D';
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, TAU);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.5)';
      ctx.beginPath();
      ctx.arc(sx - sr * 0.28, sy - sr * 0.28, sr * 0.3, 0, TAU);
      ctx.fill();
      for (const c of this.skyClouds) {
        const xx = ((c.x + time * c.speed) % (W + 180)) - 90;
        this._cloud(ctx, xx, c.y, c.scale * (W < 420 ? 0.75 : 1), '#FFFFFF', 0.82);
      }
    }

    // Montañas lejanas
    const drift = Math.sin(this.distance * 0.0012) * 6;
    ctx.save();
    ctx.translate(drift, 0);
    this._drawRange(ctx, this.farPeaks, pal.dFar, horizonY + 8, pal.dMountainCap, biomeId === 'star' ? 0.78 : 0.9);
    ctx.restore();
    // Niebla de horizonte
    const fog = ctx.createLinearGradient(0, horizonY - 26, 0, horizonY + 30);
    fog.addColorStop(0, rgba(pal.dHorizon, 0));
    fog.addColorStop(0.55, rgba(pal.dHorizon, 0.55));
    fog.addColorStop(1, rgba(pal.dHorizon, 0.1));
    ctx.fillStyle = fog;
    ctx.fillRect(0, horizonY - 26, W, 60);

    ctx.save();
    ctx.translate(-drift * 0.6, 0);
    this._drawRange(ctx, this.midPeaks, pal.dMid, horizonY + 14, pal.dMountainCap, biomeId === 'star' ? 0.5 : 0.72);
    ctx.restore();

    // Nubes / copos de nube en los laterales inferiores
    for (const cp of this.cloudPuffs) {
      const xx = cp.x * W + Math.sin(time * 0.4 + cp.x * 9) * 8;
      const yy = horizonY + (H - horizonY) * (cp.y - 0.3);
      const col = biomeId === 'star' ? '#7E6BD0' : biomeId === 'strawberry' ? '#FFE3E8' : '#FFFFFF';
      this._cloud(ctx, xx, yy, cp.s * (W < 420 ? 0.8 : 1.2), col, biomeId === 'star' ? 0.22 : 0.7);
    }
  }

  _drawRange(ctx, peaks, color, baseY, snowColor, snowAlpha) {
    for (const pk of peaks) {
      const peakX = pk.x + pk.w * 0.5;
      const peakY = baseY - pk.h;
      ctx.beginPath();
      ctx.moveTo(pk.x, baseY);
      ctx.lineTo(peakX, peakY);
      ctx.lineTo(pk.x + pk.w, baseY);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();

      if (pk.snow) {
        const capW = pk.w * 0.22;
        const capH = pk.h * 0.32;
        ctx.beginPath();
        ctx.moveTo(peakX, peakY);
        ctx.lineTo(peakX + capW, peakY + capH);
        ctx.lineTo(peakX + capW * 0.48, peakY + capH * 0.68);
        ctx.lineTo(peakX + capW * 0.16, peakY + capH * 1.08);
        ctx.lineTo(peakX - capW * 0.12, peakY + capH * 0.74);
        ctx.lineTo(peakX - capW * 0.5, peakY + capH * 1.04);
        ctx.lineTo(peakX - capW, peakY + capH);
        ctx.closePath();
        ctx.globalAlpha = snowAlpha;
        ctx.fillStyle = snowColor;
        ctx.fill();
        ctx.globalAlpha = 1;
      }
    }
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

  _quad(ctx, l1, l2, zA, zB) {
    const a = this.project(l1, zA);
    const b = this.project(l2, zA);
    const c = this.project(l2, zB);
    const d = this.project(l1, zB);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.lineTo(c.x, c.y);
    ctx.lineTo(d.x, d.y);
    ctx.closePath();
  }

  _drawRoad(ctx) {
    const { W, H, pal, horizonY, time, biomeId } = this;
    const zN = -190;
    const zFar = 30000;
    const bank = 0.42;

    // Bancos de nieve / nubes a los lados
    ctx.fillStyle = pal.dBank;
    this._quad(ctx, -RH - bank, -RH, zN, zFar);
    ctx.fill();
    this._quad(ctx, RH, RH + bank, zN, zFar);
    ctx.fill();

    // Pista principal
    const roadGrad = ctx.createLinearGradient(0, horizonY, 0, H);
    roadGrad.addColorStop(0, mixHex(pal.dRoad, pal.dHorizon, 0.38));
    roadGrad.addColorStop(0.38, pal.dRoad);
    roadGrad.addColorStop(1, pal.dRoad);
    this._quad(ctx, -RH, RH, zN, zFar);
    ctx.fillStyle = roadGrad;
    ctx.fill();

    // Bandas alternas que se deslizan con la distancia
    const stripeLen = 190;
    const offset = this.distance % stripeLen;
    for (let n = -1; n < 12; n++) {
      let zA = n * stripeLen - offset;
      let zB = zA + stripeLen * 0.5;
      if (zB < zN || zA > VIEW_DIST + 60) continue;
      zA = Math.max(zA, zN);
      zB = Math.min(zB, VIEW_DIST + 60);
      if (zB <= zA) continue;
      this._quad(ctx, -RH, RH, zA, zB);
      ctx.fillStyle = rgba(pal.dRoadAlt, 0.85);
      ctx.fill();
    }

    // Líneas discontinuas de los carriles
    const period = 154;
    const dash = 76;
    const doff = this.distance % period;
    ctx.save();
    ctx.lineCap = 'round';
    for (const lv of [-0.5, 0.5]) {
      for (let n = -1; n < 13; n++) {
        let zA = n * period - doff;
        let zB = zA + dash;
        if (zB < zN || zA > VIEW_DIST + 60) continue;
        zA = Math.max(zA, zN);
        zB = Math.min(zB, VIEW_DIST + 60);
        const a = this.project(lv, zA);
        const b = this.project(lv, zB);
        const sMid = (a.s + b.s) * 0.5;
        ctx.strokeStyle = rgba(pal.dLane, 0.9);
        ctx.lineWidth = Math.max(1.8, 7 * sMid * this.unit);
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    }
    ctx.restore();

    // Bordes de la pista
    ctx.fillStyle = pal.dRoadEdge;
    this._quad(ctx, -RH - 0.055, -RH + 0.008, zN, zFar);
    ctx.fill();
    this._quad(ctx, RH - 0.008, RH + 0.055, zN, zFar);
    ctx.fill();

    // Brillo interior del borde
    ctx.fillStyle = 'rgba(255,255,255,.35)';
    this._quad(ctx, -RH + 0.08, -RH + 0.12, zN, zFar);
    ctx.fill();
    this._quad(ctx, RH - 0.12, RH - 0.08, zN, zFar);
    ctx.fill();

    // Niebla que funde la pista con el horizonte
    const fog = ctx.createLinearGradient(0, horizonY, 0, horizonY + 78);
    fog.addColorStop(0, rgba(pal.dHorizon, 0.92));
    fog.addColorStop(0.35, rgba(pal.dHorizon, 0.45));
    fog.addColorStop(1, rgba(pal.dHorizon, 0));
    ctx.fillStyle = fog;
    ctx.fillRect(0, horizonY - 2, W, 88);

    // Luces / destellos de velocidad en la pista al turbo
    if (this.turboTimer > 0) {
      ctx.save();
      ctx.globalAlpha = 0.25 + 0.1 * Math.sin(time * 20);
      ctx.fillStyle = '#FFE27A';
      this._quad(ctx, -RH, -RH + 0.1, -190, 500);
      ctx.fill();
      this._quad(ctx, RH - 0.1, RH, -190, 500);
      ctx.fill();
      ctx.restore();
    }
  }

  _drawPosts(ctx) {
    const { W, biomeId, time, pal } = this;
    const spacing = 250;
    const off = this.distance % spacing;
    const items = [];
    for (let n = -1; n < 9; n++) {
      const z = n * spacing - off;
      if (z < -110 || z > VIEW_DIST) continue;
      items.push(z);
    }
    // más lejanos primero
    for (let i = items.length - 1; i >= 0; i--) {
      const z = items[i];
      for (const side of [-1, 1]) {
        const p = this.project(side * (RH + 0.13), z, 0);
        const k = p.s * this.unit * 1.08;
        const fade = clamp((VIEW_DIST - z) / 220, 0, 1);
        const isEven = Math.round((this.distance + z) / spacing) % 2 === 0;

        // Montoncito de nieve / nube en la base
        ctx.save();
        ctx.globalAlpha = fade * (biomeId === 'star' ? 0.5 : 0.9);
        ctx.fillStyle = biomeId === 'star' ? '#8B78DD' : biomeId === 'strawberry' ? '#FFE1E9' : '#FFFFFF';
        ctx.beginPath();
        ctx.ellipse(p.x, p.y + 2 * k, 26 * k, 12 * k, 0, 0, TAU);
        ctx.ellipse(p.x - side * 10 * k, p.y - 3 * k, 14 * k, 10 * k, 0, 0, TAU);
        ctx.fill();
        ctx.restore();

        ctx.save();
        ctx.globalAlpha = fade;
        ctx.translate(p.x, p.y);
        ctx.scale(k, k);
        if (biomeId === 'cloud') {
          // Piruleta
          ctx.strokeStyle = OUT;
          ctx.lineWidth = 10;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(0, -36);
          ctx.stroke();
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 4.6;
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(0, -46, 13, 0, TAU);
          ctx.fillStyle = isEven ? '#FF9EC7' : '#9CE8D0';
          ctx.fill();
          ctx.strokeStyle = OUT;
          ctx.lineWidth = 4;
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(0, -46, 6.5, 0.4, 4.6);
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 3;
          ctx.stroke();
        } else if (biomeId === 'strawberry') {
          // Bastón de caramelo
          ctx.lineCap = 'round';
          ctx.strokeStyle = OUT;
          ctx.lineWidth = 11;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(0, -46);
          ctx.quadraticCurveTo(0, -62, 12, -58);
          ctx.stroke();
          ctx.strokeStyle = '#FFFFFF';
          ctx.lineWidth = 5.6;
          ctx.stroke();
          ctx.strokeStyle = '#FF6B8E';
          ctx.lineWidth = 5.6;
          ctx.setLineDash([5, 8]);
          ctx.stroke();
          ctx.setLineDash([]);
        } else {
          // Farolito estrella
          ctx.strokeStyle = '#8E7BE0';
          ctx.lineWidth = 6;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(0, -42);
          ctx.stroke();
          const glow = ctx.createRadialGradient(0, -54, 2, 0, -54, 26);
          glow.addColorStop(0, 'rgba(255,226,122,.55)');
          glow.addColorStop(1, 'rgba(255,226,122,0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(0, -54, 26, 0, TAU);
          ctx.fill();
          drawStar(ctx, 0, -54, 11, 5, isEven ? '#FFE27A' : '#FFF1B8', OUT, 3.2);
        }
        ctx.restore();
      }
    }
  }

  _drawSpeedLines(ctx) {
    if (this.turboTimer <= 0) return;
    const { W, H, time } = this;
    const cx = W / 2;
    const cy = this.horizonY + (H - this.horizonY) * 0.45;
    const maxR = Math.hypot(W, H) * 0.62;
    const strength = clamp(this.turboTimer / 0.5, 0.25, 1);
    ctx.save();
    ctx.lineCap = 'round';
    for (const l of this.speedLines) {
      const d = ((l.d + time * l.speed) % maxR) + 40;
      const k = d / maxR;
      const alpha = Math.sin(Math.min(1, k) * Math.PI) * 0.55 * strength;
      const ca = Math.cos(l.angle);
      const sa = Math.sin(l.angle);
      const x1 = cx + ca * d;
      const y1 = cy + sa * d * 0.8;
      const x2 = cx + ca * (d + l.len * (0.5 + k));
      const y2 = cy + sa * (d + l.len * (0.5 + k)) * 0.8;
      ctx.strokeStyle = `rgba(255,244,200,${alpha})`;
      ctx.lineWidth = l.width * (0.6 + k);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
    ctx.restore();
  }

  _drawEntities(ctx) {
    const ents = this.entities;
    const dist = this.distance;
    // Lejanos (detrás del jugador)
    for (let i = ents.length - 1; i >= 0; i--) {
      const e = ents[i];
      const rel = e.z - dist;
      if (rel < 22 || rel > VIEW_DIST) continue;
      this._drawEntity(ctx, e, rel);
    }
    this._drawPlayer(ctx);
    this._drawCue(ctx);
    // Cercanos (delante del jugador)
    for (let i = ents.length - 1; i >= 0; i--) {
      const e = ents[i];
      const rel = e.z - dist;
      if (rel >= 22 || rel < -100) continue;
      this._drawEntity(ctx, e, rel);
    }
  }

  /** Aviso «Salta» o «Desliza» para el próximo obstáculo de tu carril. */
  _drawCue(ctx) {
    let best = null;
    for (const e of this.entities) {
      const rel = e.z - this.distance;
      if (e.hit || e.lane !== this.lane || rel < 40 || rel > this.speed * 0.9) continue;
      if (e.type !== 'low' && e.type !== 'jelly' && e.type !== 'overhead') continue;
      if (!best || rel < best.rel) best = { e, rel };
    }
    if (!best) return;
    const label = best.e.type === 'overhead' ? '↓ Desliza' : '↑ Salta';
    const x = this.W / 2;
    const y = this.H * 0.34;
    ctx.save();
    ctx.font = '800 30px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 8;
    ctx.strokeStyle = '#FFFFFF';
    ctx.strokeText(label, x, y);
    ctx.fillStyle = '#D9437C';
    ctx.fillText(label, x, y);
    ctx.restore();
  }

  _drawEntity(ctx, e, rel) {
    const fade = clamp((VIEW_DIST - rel) / 200, 0, 1) * clamp((rel + 100) / 60, 0, 1);
    if (fade <= 0.01) return;
    if (e.type === 'coin') {
      if (!e.collected) this._drawCoin(ctx, e, rel, fade);
    } else if (e.type === 'finish') {
      this._drawFinishGate(ctx, rel, fade);
    } else if (e.hit && (e.type === 'low' || e.type === 'jelly' || e.type === 'overhead')) {
      return;
    } else {
      this._drawObstacle(ctx, e, rel, fade);
    }
  }

  _drawCoin(ctx, e, rel, fade) {
    const p = this.project(e.lane, rel, e.h + 24);
    const k = p.s * this.unit;
    const spin = this.time * 5.5 + e.phase;
    const pulse = 0.78 + 0.22 * Math.sin(this.time * 4 + e.phase);
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.translate(p.x, p.y);
    ctx.scale(k, k);

    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 34 * pulse);
    glow.addColorStop(0, 'rgba(255,226,122,.65)');
    glow.addColorStop(1, 'rgba(255,226,122,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, 34 * pulse, 0, TAU);
    ctx.fill();

    const rx = Math.max(3, Math.abs(Math.cos(spin)) * 15);
    ctx.beginPath();
    ctx.ellipse(0, 0, rx, 15, 0, 0, TAU);
    ctx.fillStyle = GOLD;
    ctx.fill();
    ctx.strokeStyle = OUT;
    ctx.lineWidth = 3.8;
    ctx.stroke();
    if (rx > 6) {
      ctx.save();
      ctx.scale(rx / 15, 1);
      starPath(ctx, 0, 0, 8.5, 3.8, 5, -Math.PI / 2);
      ctx.fillStyle = '#FFF4B8';
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = 'rgba(255,255,255,.75)';
    ctx.beginPath();
    ctx.ellipse(-rx * 0.32, -7, Math.max(1.5, rx * 0.22), 3, -0.4, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  _drawObstacle(ctx, e, rel, fade) {
    const p = this.project(e.lane, rel, 0);
    const k = p.s * this.unit * OB_SCALE;
    const b = this.biomeId;
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.translate(p.x, p.y);
    ctx.scale(k, k);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // Sombra en el suelo
    ctx.fillStyle = 'rgba(81,54,95,.2)';
    ctx.beginPath();
    ctx.ellipse(0, 2, 44, 11, 0, 0, TAU);
    ctx.fill();

    if (e.type === 'low' && e.kind === 'snowman') {
      // Muñeco de nieve
      ctx.strokeStyle = OUT;
      ctx.lineWidth = 4;
      // palitos
      ctx.beginPath();
      ctx.moveTo(-13, -34);
      ctx.lineTo(-32, -47);
      ctx.moveTo(-25, -42);
      ctx.lineTo(-29, -53);
      ctx.moveTo(13, -34);
      ctx.lineTo(32, -47);
      ctx.moveTo(25, -42);
      ctx.lineTo(29, -53);
      ctx.stroke();
      // cuerpo
      ctx.fillStyle = '#FFF9FD';
      ctx.beginPath();
      ctx.arc(0, -15, 15, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -36, 11.5, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -52, 8.8, 0, TAU);
      ctx.fill();
      ctx.stroke();
      // bufanda
      ctx.fillStyle = b === 'star' ? '#B9A8FF' : '#FF7FA8';
      ctx.beginPath();
      ctx.ellipse(0, -28, 12, 4.5, 0, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.fillRect(6, -27, 6, 15);
      ctx.strokeRect(6, -27, 6, 15);
      // cara
      ctx.fillStyle = OUT;
      ctx.beginPath();
      ctx.arc(-3.5, -54, 1.5, 0, TAU);
      ctx.arc(3.5, -54, 1.5, 0, TAU);
      ctx.fill();
      ctx.fillStyle = '#FFB36B';
      ctx.beginPath();
      ctx.moveTo(0, -51);
      ctx.lineTo(10, -49);
      ctx.lineTo(0, -46.5);
      ctx.closePath();
      ctx.fill();
      // sombrero
      ctx.fillStyle = b === 'star' ? '#7E6BDC' : '#5A3B63';
      ctx.fillRect(-8, -64, 16, 6);
      ctx.fillRect(-5.5, -72, 11, 9);
      ctx.strokeRect(-5.5, -72, 11, 9);
      // botones
      ctx.fillStyle = OUT;
      ctx.beginPath();
      ctx.arc(0, -38, 1.5, 0, TAU);
      ctx.arc(0, -17, 1.8, 0, TAU);
      ctx.fill();
    } else if (e.type === 'low' && e.kind === 'log') {
      // Pila de troncos
      const log = (cx, cy, w, h, col) => {
        ctx.fillStyle = col;
        ctx.strokeStyle = OUT;
        ctx.lineWidth = 3.8;
        fillRoundRect(ctx, cx - w / 2, cy - h / 2, w, h, h / 2, col, OUT, 3.8);
        ctx.beginPath();
        ctx.arc(cx - w / 2 + h / 2, cy, h * 0.27, 0, TAU);
        ctx.fillStyle = '#FFE1BD';
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.stroke();
      };
      log(0, -13, 74, 24, '#C98B62');
      log(-8, -35, 58, 22, '#D79A70');
      // nieve
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = OUT;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(-8, -45, 22, 6.5, 0, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(20, -25, 12, 5, 0, 0, TAU);
      ctx.fill();
      ctx.stroke();
      // hojita
      ctx.fillStyle = b === 'star' ? '#B9A8FF' : '#8FE0B8';
      ctx.beginPath();
      ctx.ellipse(30, -38, 9, 4.5, -0.5, 0, TAU);
      ctx.fill();
      ctx.stroke();
      // anillos
      ctx.strokeStyle = 'rgba(81,54,95,.38)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(22, -13, 5, 0, TAU);
      ctx.stroke();
    } else if (e.type === 'jelly') {
      // Charco de gelatina
      const jig = Math.sin(this.time * 5 + rel * 0.03) * 2;
      const col = b === 'star' ? '#B48CFF' : b === 'strawberry' ? '#FF8FAE' : '#9CE8D0';
      const col2 = b === 'star' ? '#D7C4FF' : b === 'strawberry' ? '#FFC1D4' : '#D4F8EA';
      ctx.fillStyle = col;
      ctx.strokeStyle = OUT;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-40, 0);
      ctx.bezierCurveTo(-44 - jig, -14, -28, -26, -12, -22);
      ctx.bezierCurveTo(-4, -34 + jig, 16, -34 - jig, 22, -22);
      ctx.bezierCurveTo(38, -24, 46, -10, 40, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // brillo
      ctx.fillStyle = col2;
      ctx.beginPath();
      ctx.ellipse(-10, -17, 13, 5.5, -0.25, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(20, -9, 8, 3.4, 0.1, 0, TAU);
      ctx.fill();
      // carita feliz
      ctx.fillStyle = OUT;
      ctx.beginPath();
      ctx.arc(-10, -8, 2, 0, TAU);
      ctx.arc(8, -8, 2, 0, TAU);
      ctx.fill();
      ctx.strokeStyle = OUT;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.arc(-1, -6, 4.5, 0.25, Math.PI - 0.25);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.7)';
      ctx.beginPath();
      ctx.ellipse(-26, -8, 3, 5, 0.4, 0, TAU);
      ctx.fill();
    } else if (e.type === 'overhead') {
      // Arco para deslizarse por debajo
      const post = b === 'cloud' ? '#FFB7D5' : b === 'strawberry' ? '#FFFFFF' : '#8E7BE0';
      const postEdge = OUT;
      // postes
      for (const sx of [-64, 64]) {
        fillRoundRect(ctx, sx - 5, -92, 10, 92, 5, post, postEdge, 3.8);
        if (b === 'strawberry') {
          ctx.strokeStyle = '#FF6B8E';
          ctx.lineWidth = 3.2;
          for (let i = 0; i < 4; i++) {
            ctx.beginPath();
            ctx.moveTo(sx - 3.5, -14 - i * 20);
            ctx.lineTo(sx + 3.5, -22 - i * 20);
            ctx.stroke();
          }
        }
      }
      // barra superior
      if (b === 'cloud') {
        ctx.fillStyle = '#FFFFFF';
        ctx.strokeStyle = OUT;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(0, -88, 34, 13, 0, 0, TAU);
        ctx.ellipse(-30, -93, 18, 15, 0, 0, TAU);
        ctx.ellipse(0, -101, 23, 18, 0, 0, TAU);
        ctx.ellipse(30, -93, 18, 15, 0, 0, TAU);
        ctx.fill();
        ctx.stroke();
        // gotitas / estrellas colgando
        ctx.strokeStyle = OUT;
        ctx.lineWidth = 2.6;
        for (const dx of [-40, -14, 16, 40]) {
          const sw = Math.sin(this.time * 4 + dx) * 3;
          ctx.beginPath();
          ctx.moveTo(dx, -82);
          ctx.lineTo(dx + sw, -68);
          ctx.stroke();
          drawStar(ctx, dx + sw, -61, 6, 2.6, '#FFE27A', OUT, 2.2);
        }
      } else if (b === 'strawberry') {
        ctx.strokeStyle = OUT;
        ctx.lineWidth = 13;
        ctx.beginPath();
        ctx.moveTo(-76, -91);
        ctx.quadraticCurveTo(0, -103, 76, -91);
        ctx.stroke();
        ctx.strokeStyle = '#B7704B';
        ctx.lineWidth = 7;
        ctx.stroke();
        // nieve y carámbanos
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.ellipse(-24, -99, 24, 7, -0.06, 0, TAU);
        ctx.ellipse(30, -97, 20, 6.5, 0.04, 0, TAU);
        ctx.fill();
        for (const [dx, len] of [[-42, 15], [-8, 22], [28, 17], [52, 12]]) {
          ctx.beginPath();
          ctx.moveTo(dx - 6, -91);
          ctx.lineTo(dx + 6, -91);
          ctx.lineTo(dx, -91 + len);
          ctx.closePath();
          ctx.fillStyle = '#CFF6FF';
          ctx.fill();
          ctx.strokeStyle = OUT;
          ctx.lineWidth = 3;
          ctx.stroke();
        }
      } else {
        // Arco de estrellas
        ctx.strokeStyle = OUT;
        ctx.lineWidth = 11;
        ctx.beginPath();
        ctx.moveTo(-76, -90);
        ctx.quadraticCurveTo(0, -112, 76, -90);
        ctx.stroke();
        ctx.strokeStyle = '#FFE27A';
        ctx.lineWidth = 5.5;
        ctx.stroke();
        for (const [dx, dy, r] of [[-48, -96, 8], [-20, -102, 10], [10, -103, 11], [40, -98, 9], [64, -91, 7]]) {
          const tw = 0.65 + 0.35 * Math.sin(this.time * 5 + dx);
          drawStar(ctx, dx, dy + Math.sin(this.time * 3 + dx) * 1.5, r * tw, r * 0.46 * tw, '#FFF1B8', OUT, 2.8);
        }
      }
    } else if (e.type === 'ramp') {
      // Rampa con flechas y estrella
      const glow = ctx.createRadialGradient(0, -18, 4, 0, -18, 66);
      glow.addColorStop(0, 'rgba(255,226,122,.5)');
      glow.addColorStop(1, 'rgba(255,226,122,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, -18, 66, 0, TAU);
      ctx.fill();
      const rampGrad = ctx.createLinearGradient(0, -48, 0, 0);
      const c1 = b === 'star' ? '#FFE27A' : b === 'strawberry' ? '#FFB7D5' : '#FFE27A';
      const c2 = b === 'star' ? '#FFB36B' : b === 'strawberry' ? '#FF8FAE' : '#FFB36B';
      rampGrad.addColorStop(0, c1);
      rampGrad.addColorStop(1, c2);
      ctx.beginPath();
      ctx.moveTo(-50, 0);
      ctx.lineTo(50, 0);
      ctx.lineTo(34, -46);
      ctx.lineTo(-34, -46);
      ctx.closePath();
      ctx.fillStyle = rampGrad;
      ctx.fill();
      ctx.strokeStyle = OUT;
      ctx.lineWidth = 4.2;
      ctx.stroke();
      // flechas hacia arriba
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 5;
      for (const yy of [-13, -27]) {
        ctx.beginPath();
        ctx.moveTo(-15, yy + 5);
        ctx.lineTo(0, yy - 6);
        ctx.lineTo(15, yy + 5);
        ctx.stroke();
      }
      drawStar(ctx, 0, -52, 9, 4, GOLD, OUT, 3);
    } else if (e.type === 'turbo') {
      // Estrella de turbo
      const bob = Math.sin(this.time * 3.4 + rel * 0.02) * 4;
      const pulse = 0.85 + 0.15 * Math.sin(this.time * 6 + rel);
      const glow = ctx.createRadialGradient(0, -44 + bob, 4, 0, -44 + bob, 62 * pulse);
      glow.addColorStop(0, 'rgba(255,240,160,.8)');
      glow.addColorStop(0.45, 'rgba(255,210,95,.35)');
      glow.addColorStop(1, 'rgba(255,210,95,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, -44 + bob, 62 * pulse, 0, TAU);
      ctx.fill();
      // anillo
      ctx.strokeStyle = 'rgba(255,226,122,.75)';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.ellipse(0, 2, 30, 9, 0, 0, TAU);
      ctx.stroke();
      drawStar(ctx, 0, -45 + bob, 25 * pulse, 11.5 * pulse, GOLD, OUT, 4.2);
      ctx.save();
      ctx.translate(0, -45 + bob);
      ctx.rotate(this.time * 1.5);
      starPath(ctx, 0, 0, 9, 3.8, 4, 0);
      ctx.fillStyle = '#FFF7CE';
      ctx.fill();
      ctx.restore();
      // chispitas
      for (let i = 0; i < 3; i++) {
        const a = this.time * 2 + i * 2.1;
        drawStar(ctx, Math.cos(a) * 34, -45 + bob + Math.sin(a) * 16, 4.6, 2, '#FFFFFF', null, 0);
      }
    }
    ctx.restore();
  }

  _drawFinishGate(ctx, rel, fade) {
    const p = this.project(0, rel, 0);
    const k = p.s * this.unit * OB_SCALE;
    const localHalf = (RH * this.laneSpacing) / (this.unit * OB_SCALE);
    const { biomeId, time } = this;
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.translate(p.x, p.y);
    ctx.scale(k, k);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    const pillar = biomeId === 'star' ? '#C7B3FF' : biomeId === 'strawberry' ? '#FF9EC7' : '#FFB7D5';
    const banner = biomeId === 'star' ? '#FFE27A' : biomeId === 'strawberry' ? '#FF6B8E' : '#FF7FA8';
    const bannerText = biomeId === 'star' ? '#51365F' : '#FFFFFF';

    // Postes
    for (const sx of [-localHalf - 12, localHalf + 12]) {
      fillRoundRect(ctx, sx - 9, -222, 18, 224, 9, pillar, OUT, 4.5);
      // rayas
      ctx.strokeStyle = 'rgba(255,255,255,.75)';
      ctx.lineWidth = 5;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(sx - 5, -28 - i * 46);
        ctx.lineTo(sx + 5, -42 - i * 46);
        ctx.stroke();
      }
      // globo
      ctx.fillStyle = iBalloon(biomeId, sx);
      ctx.strokeStyle = OUT;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(sx, -244, 16, 20, 0, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(sx, -224);
      ctx.quadraticCurveTo(sx - 8, -214, sx, -208);
      ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,.6)';
      ctx.beginPath();
      ctx.ellipse(sx - 5, -250, 4.5, 6.5, -0.4, 0, TAU);
      ctx.fill();
    }

    // Banderín
    fillRoundRect(ctx, -localHalf - 3, -210, localHalf * 2 + 6, 60, 18, banner, OUT, 4.5);
    // cuadros festivos en los extremos
    for (const dir of [-1, 1]) {
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 2; c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? '#FFFFFF' : (biomeId === 'star' ? '#FF9EC7' : '#FFE27A');
          const bx = dir === -1 ? -localHalf + 12 + c * 17 : localHalf - 46 + c * 17;
          ctx.fillRect(bx, -200 + r * 17, 16, 16);
        }
      }
    }
    ctx.fillStyle = bannerText;
    ctx.font = `900 ${Math.max(26, Math.min(38, this.W * 0.06))}px "Baloo 2", "Nunito", "Arial Rounded MT Bold", "Segoe UI", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('¡META!', 0, -179);

    // Arcoíris / destellos
    for (let i = 0; i < 5; i++) {
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(time * 4 + i * 1.3));
      ctx.globalAlpha = fade * tw;
      drawStar(ctx, -localHalf + 20 + i * ((localHalf * 2 - 40) / 4), -224 - (i % 2) * 12, 7, 3, '#FFF1B8', OUT, 2.2);
    }
    ctx.restore();
  }

  _drawPlayer(ctx) {
    const { W, laneSpacing, playerSize, groundNearY, visualLane, jumpH, time } = this;
    const size = playerSize;
    const Aw = size * 1.46;
    const Ah = (Aw * 120) / 180;
    const Cw = size * 0.92;
    const Ch = (Cw * 230) / 200;
    const totalTop = -Ah * 0.62 - Ch;
    const pivotY = totalTop / 2;
    const baseX = W / 2 + visualLane * laneSpacing;
    const baseline = groundNearY - jumpH;

    // Sombra
    const jumpK = clamp(1 - jumpH / 520, 0.45, 1);
    ctx.save();
    ctx.fillStyle = `rgba(81,54,95,${0.2 * jumpK})`;
    ctx.beginPath();
    ctx.ellipse(baseX, groundNearY + 5, size * 0.43 * jumpK, size * 0.1 * jumpK, 0, 0, TAU);
    ctx.fill();
    ctx.restore();

    // Aura de turbo
    if (this.turboTimer > 0) {
      const pulse = 0.8 + 0.2 * Math.sin(time * 16);
      const cy = baseline + pivotY;
      const glow = ctx.createRadialGradient(baseX, cy, size * 0.2, baseX, cy, size * 1.15 * pulse);
      glow.addColorStop(0, 'rgba(255,238,150,.55)');
      glow.addColorStop(0.6, 'rgba(255,200,90,.22)');
      glow.addColorStop(1, 'rgba(255,200,90,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(baseX, cy, size * 1.15 * pulse, 0, TAU);
      ctx.fill();
    }

    const sliding = this.slideTimer > 0 && this.onGround;
    const scaleX = sliding ? 1.1 : 1;
    const scaleY = sliding ? 0.64 : 1;
    const laneTilt = clamp(this.laneVel / 7, -1, 1) * 0.2;
    let rot = this.angle + laneTilt * (this.onGround ? 1 : 0.35);
    if (sliding) rot += 0.09;
    if (this.stunTimer > 0 && this.onGround) rot += Math.sin(time * 32) * 0.14 * (this.stunTimer / 0.6);
    if (this.finished) rot += Math.sin(time * 10) * 0.04;

    ctx.save();
    ctx.globalAlpha = this.invulnTimer > 0 && !this.finished ? 0.58 + 0.42 * Math.abs(Math.sin(time * 26)) : 1;
    ctx.translate(baseX, baseline + pivotY * scaleY);
    ctx.rotate(rot);
    ctx.scale(scaleX, scaleY);

    const charImg = this.game.sprites.avatar;
    const objImg = this.game.sprites.object;
    const dy = -pivotY;

    // Vehículo
    if (objImg) {
      ctx.drawImage(objImg, -Aw / 2, -Ah + dy, Aw, Ah);
    } else {
      ctx.fillStyle = GOLD;
      ctx.strokeStyle = OUT;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(0, 0, Aw * 0.4, Ah * 0.35, 0, 0, TAU);
      ctx.fill();
      ctx.stroke();
    }
    // Personaje montado
    if (charImg) {
      ctx.drawImage(charImg, -Cw / 2, -Ah * 0.62 - Ch + dy, Cw, Ch);
    }
    ctx.restore();

    // Chispas de patinaje
    if (sliding && Math.random() < 0.6) {
      this.effects.burst(baseX + (Math.random() < 0.5 ? -1 : 1) * rand(10, 26), groundNearY, {
        count: 1,
        colors: ['#FFFFFF', '#FFE27A'],
        speed: [30, 100],
        angle: [Math.PI * 1.15, Math.PI * 1.85],
        gravity: 80,
        life: [0.2, 0.4],
        size: [2.5, 5],
        drag: 0.95,
      });
    }
  }

  _drawOverlays(ctx) {
    const { W, H, time } = this;
    // Vignette dorado en turbo
    if (this.goldFlash > 0.01 || this.turboTimer > 0) {
      const a = Math.max(this.goldFlash * 0.32, this.turboTimer > 0 ? 0.12 + 0.04 * Math.sin(time * 14) : 0);
      const g = ctx.createRadialGradient(W / 2, H * 0.52, Math.min(W, H) * 0.3, W / 2, H * 0.52, Math.max(W, H) * 0.68);
      g.addColorStop(0, 'rgba(255,226,122,0)');
      g.addColorStop(0.72, `rgba(255,210,100,${a * 0.45})`);
      g.addColorStop(1, `rgba(255,180,80,${a})`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }
    // Flash de golpe
    if (this.flash > 0.01) {
      const g = ctx.createRadialGradient(W / 2, H * 0.5, Math.min(W, H) * 0.2, W / 2, H * 0.5, Math.max(W, H) * 0.7);
      g.addColorStop(0, `rgba(255,255,255,${this.flash * 0.08})`);
      g.addColorStop(0.7, `rgba(255,120,160,${this.flash * 0.12})`);
      g.addColorStop(1, `rgba(255,90,140,${this.flash * 0.3})`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }
  }
}

function iBalloon(biomeId, sx) {
  if (biomeId === 'star') return sx < 0 ? '#FFE27A' : '#FF9EC7';
  if (biomeId === 'strawberry') return sx < 0 ? '#FFE27A' : '#A8EFD5';
  return sx < 0 ? '#9CE8D0' : '#FFE27A';
}
