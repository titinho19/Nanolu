// Orquestador del juego: canvas, bucle, HUD, cima misteriosa, pausa y resultados.

import { Input } from './input.js';
import { Effects } from './particles.js';
import { ClimbPhase } from './climb.js';
import { DescentPhase } from './descent.js';
import {
  RARITIES,
  RARITY_ORDER,
  OBJECTS,
  STAT_LABELS,
  DEFAULT_NAME,
  DESCENT_PHYSICS,
  getBiome,
  getObject,
  getActiveHero,
} from '../core/config.js';
import { clamp, rand, pick, pickWeighted, formatNumber, escapeHtml, svgToImage } from '../core/utils.js';
import { avatarSvg } from '../ui/art-avatar.js';
import { objectSvg } from '../ui/art-objects.js';
import { icon } from '../ui/art-scenes.js';

const D = DESCENT_PHYSICS;

function tierToMult(tier) {
  return 1 + (tier - 1) * 0.25;
}

export class Game {
  constructor({ store, audio, onExit }) {
    this.store = store;
    this.audio = audio;
    this.onExit = onExit;

    this.view = document.getElementById('gameView');
    this.canvas = document.getElementById('gameCanvas');
    this.ctx = this.canvas.getContext('2d');
    this.hudEl = document.getElementById('gameHud');
    this.hintEl = document.getElementById('gameHint');
    this.controlsEl = document.getElementById('gameControls');
    this.overlayEl = document.getElementById('gameOverlay');
    this.confettiEl = document.getElementById('gameConfetti');

    this.input = new Input();
    this.input.bindJoystick(document.getElementById('joystick'), document.getElementById('joyKnob'));
    this.input.bindActionButton(document.getElementById('btnJump'), 'jump');
    this.input.bindActionButton(document.getElementById('btnSlide'), 'slide');
    this.input.onPause = () => {
      if (this.state === 'paused') this._resume();
      else this.togglePause();
    };

    this.effects = new Effects();
    this.open = false;
    this.state = 'idle';
    this.phase = null;
    this.sprites = { avatar: null, object: null };
    this.W = 960;
    this.H = 600;
    this.desiredW = 960;
    this.desiredH = 600;
    this.token = 0;
    this.spriteToken = 0;
    this.raf = null;
    this.lastTime = 0;
    this.hintTimer = null;
    this.pausedFrom = null;
    this.summit = null;
    this.lastResult = null;
    this.hero = null;
    this.biome = null;
    this.biomeId = 'cloud';
    this.object = null;
    this.hudRefs = {};
    this.coarsePointer =
      typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;

    this._loop = this._loop.bind(this);

    // Delegación de acciones de overlay y HUD
    this.overlayEl.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-g-action]');
      if (!btn || btn.disabled) return;
      this._handleOverlayAction(btn.dataset.gAction, btn);
    });
    this.hudEl.addEventListener('click', (e) => {
      if (e.target.closest('[data-hud-action="pause"]')) this.togglePause();
    });

    window.addEventListener('resize', () => this._resize());
    window.addEventListener('orientationchange', () => setTimeout(() => this._resize(), 120));
    document.addEventListener('visibilitychange', () => {
      if (document.hidden && (this.state === 'climb' || this.state === 'descent')) {
        this.togglePause();
      }
    });
    if (typeof ResizeObserver !== 'undefined') {
      this._ro = new ResizeObserver(() => this._resize());
      this._ro.observe(this.view);
    }
  }

  // -------------------------------------------------------------------------
  // Arranque / cierre
  // -------------------------------------------------------------------------
  async start(biomeId) {
    const state = this.store.state;
    if (!state.unlockedBiomes.includes(biomeId)) return;
    this.audio.unlock();
    const token = ++this.token;
    this.biomeId = biomeId;
    this.biome = getBiome(biomeId);
    this.hero = getActiveHero(state);
    this.object = null;
    this.sprites = { avatar: null, object: null };
    this.summit = null;
    this.lastResult = null;
    this.pausedFrom = null;

    this.open = true;
    this.view.classList.add('is-open');
    this.view.setAttribute('aria-hidden', 'false');
    document.body.classList.add('game-open');
    this.input.setActive(false);
    this._hideHint();
    this._clearDomConfetti();
    this._setControlsMode('hidden');
    this._resize();
    this.W = this.desiredW;
    this.H = this.desiredH;
    this.state = 'loading';
    this._setOverlay(
      `<div class="loading-card"><span class="loading-spinner">${icon('mountain')}</span><strong>Preparando la montaña…</strong><small>${escapeHtml(this.biome.shortName)}</small></div>`,
      'loading-overlay'
    );
    this.lastTime = performance.now();
    this._ensureLoop();

    try {
      const img = await svgToImage(avatarSvg(this.hero.avatar), 400, 460);
      if (token !== this.token || !this.open) return;
      this.sprites.avatar = img;
    } catch {
      if (token !== this.token || !this.open) return;
      this.sprites.avatar = null;
    }
    if (token !== this.token || !this.open) return;
    this._startClimb();
  }

  _startClimb() {
    this.token++;
    this._resize();
    this.W = this.desiredW;
    this.H = this.desiredH;
    this.effects.clear();
    this.object = null;
    this.sprites.object = null;
    this.summit = null;
    this.lastResult = null;
    this.pausedFrom = null;
    this.phase = new ClimbPhase(this, this.biomeId);
    this.state = 'climb';
    this._clearOverlay();
    this._clearDomConfetti();
    this._setControlsMode('climb');
    this._buildClimbHud();
    this._showHint(this.biome.climb.hint, 6.5, this.biome.climb.hintTouch);
    this.input.releaseAll();
    this._syncInput();
    this.lastTime = performance.now();
    this._ensureLoop();
  }

  _restartRun() {
    this.audio.play('click');
    this._startClimb();
  }

  _exit(target = 'mountains') {
    this.token++;
    this.spriteToken++;
    this.open = false;
    this.state = 'idle';
    if (this.raf !== null) {
      cancelAnimationFrame(this.raf);
      this.raf = null;
    }
    if (this.hintTimer) {
      clearTimeout(this.hintTimer);
      this.hintTimer = null;
    }
    this.input.setActive(false);
    this._clearOverlay();
    this._clearDomConfetti();
    this._hideHint();
    this._setControlsMode('hidden');
    this.phase = null;
    this.view.classList.remove('is-open');
    this.view.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('game-open');
    const cb = this.onExit;
    if (typeof cb === 'function') cb(target);
  }

  // -------------------------------------------------------------------------
  // Bucle principal
  // -------------------------------------------------------------------------
  _ensureLoop() {
    if (this.raf === null && this.open) {
      this.lastTime = performance.now();
      this.raf = requestAnimationFrame(this._loop);
    }
  }

  _loop(now) {
    if (!this.open) {
      this.raf = null;
      return;
    }
    this.raf = requestAnimationFrame(this._loop);
    let dt = (now - this.lastTime) / 1000;
    this.lastTime = now;
    if (!Number.isFinite(dt) || dt <= 0) dt = 1 / 60;
    dt = Math.min(dt, 0.034);

    switch (this.state) {
      case 'climb':
      case 'descent':
        if (this.phase) {
          this.phase.update(dt, this.input);
          this.effects.update(dt);
          this._updateHud();
        }
        this.input.endFrame();
        break;
      case 'summit':
      case 'results':
      case 'loading':
        this.effects.update(dt);
        this.input.endFrame();
        break;
      case 'climbFail':
      case 'paused':
      default:
        this.input.endFrame();
        break;
    }

    if (this.phase) this._render();
  }

  _resize() {
    if (!this.open) return;
    const rect = this.view.getBoundingClientRect();
    const cssW = Math.max(1, rect.width);
    const cssH = Math.max(1, rect.height);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = Math.round(cssW * dpr);
    const ch = Math.round(cssH * dpr);
    this.cssW = cssW;
    this.cssH = cssH;
    this.dpr = dpr;
    if (this.canvas.width !== cw || this.canvas.height !== ch) {
      this.canvas.width = cw;
      this.canvas.height = ch;
    }
    const aspect = cssW / cssH;
    const H = 600;
    const W = clamp(H * aspect, 250, 1400);
    this.desiredW = W;
    this.desiredH = H;
  }

  _render() {
    const phase = this.phase;
    if (!phase) return;
    const ctx = this.ctx;
    const cw = this.canvas.width;
    const ch = this.canvas.height;
    if (cw < 2 || ch < 2) return;

    const base = phase.pal?.skyTop || '#BFE7FF';
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, cw, ch);

    const sc = Math.min(cw / phase.W, ch / phase.H);
    const ox = (cw - phase.W * sc) / 2;
    const oy = (ch - phase.H * sc) / 2;
    ctx.setTransform(sc, 0, 0, sc, ox, oy);
    ctx.imageSmoothingEnabled = true;
    if ('imageSmoothingQuality' in ctx) ctx.imageSmoothingQuality = 'high';
    ctx.save();
    phase.draw(ctx);
    ctx.restore();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  _syncInput() {
    this.input.menu = this.state === 'paused';
    this.input.setActive(this.state === 'climb' || this.state === 'descent' || this.state === 'paused');
  }

  // -------------------------------------------------------------------------
  // HUD
  // -------------------------------------------------------------------------
  _buildClimbHud() {
    const biome = this.biome;
    this.hudEl.innerHTML = `
      <div class="hud hud-climb">
        <div class="hud-card hud-top">
          <div class="hud-chip phase-chip">${icon('mountain')}<span>Escalada</span><em>${escapeHtml(biome.shortName)}</em></div>
          <div class="hud-progress">
            <div class="hud-bar-label"><span>Altura de la cima</span><strong id="hudProgressText">0%</strong></div>
            <div class="hud-bar"><span id="hudProgressFill" class="hud-bar-fill"></span></div>
          </div>
          <button class="hud-pause" type="button" data-hud-action="pause" aria-label="Pausar juego" title="Pausa (Esc)">${icon('pause')}<span>Pausa</span></button>
        </div>
        <div class="hud-card hud-energy" id="hudEnergy">
          <div class="energy-head">
            <span class="energy-ico">${icon('bolt')}</span>
            <span class="energy-label">Energía</span><span class="energy-warn">¡Busca una fresa! 🍓</span>
            <strong id="hudEnergyText">100</strong>
          </div>
          <div class="energy-track"><span id="hudEnergyFill" class="energy-fill"></span><span class="energy-glint"></span></div>
        </div>
      </div>`;
    this.hudRefs = {
      progressText: this.hudEl.querySelector('#hudProgressText'),
      progressFill: this.hudEl.querySelector('#hudProgressFill'),
      energyText: this.hudEl.querySelector('#hudEnergyText'),
      energyFill: this.hudEl.querySelector('#hudEnergyFill'),
      energyBox: this.hudEl.querySelector('#hudEnergy'),
    };
  }

  _buildDescentHud() {
    const biome = this.biome;
    const totalM = this.cfgDistanceMeters();
    this.hudEl.innerHTML = `
      <div class="hud hud-descent">
        <div class="hud-card hud-top">
          <div class="hud-chip phase-chip">${icon('flag')}<span>Descenso</span><em>${escapeHtml(biome.shortName)}</em></div>
          <div class="hud-progress">
            <div class="hud-bar-label"><span id="hudDistText">0 / ${totalM} m</span><strong id="hudProgressText">0%</strong></div>
            <div class="hud-bar hud-bar-flag"><span id="hudProgressFill" class="hud-bar-fill"></span><i class="hud-flag-dot">${icon('flag')}</i></div>
          </div>
          <button class="hud-pause" type="button" data-hud-action="pause" aria-label="Pausar juego" title="Pausa (Esc)">${icon('pause')}<span>Pausa</span></button>
        </div>
        <div class="hud-card hud-descent-stats">
          <div class="hud-mini hud-coins-big">${icon('coin')}<strong id="hudRunCoins">0</strong><span>monedas</span></div>
          <div class="hud-mini hud-tricks">${icon('star')}<strong id="hudTricks">0</strong><span>piruetas</span></div>
          <div class="hud-mini hud-combo" id="hudCombo">${icon('sparkles')}<strong id="hudComboText">x1</strong><span>combo</span></div>
          <div class="hud-mini hud-turbo" id="hudTurbo">${icon('bolt')}<span>¡Turbo!</span><i><b id="hudTurboFill"></b></i></div>
        </div>
      </div>`;
    this.hudRefs = {
      progressText: this.hudEl.querySelector('#hudProgressText'),
      progressFill: this.hudEl.querySelector('#hudProgressFill'),
      distText: this.hudEl.querySelector('#hudDistText'),
      runCoins: this.hudEl.querySelector('#hudRunCoins'),
      tricks: this.hudEl.querySelector('#hudTricks'),
      combo: this.hudEl.querySelector('#hudCombo'),
      comboText: this.hudEl.querySelector('#hudComboText'),
      turbo: this.hudEl.querySelector('#hudTurbo'),
      turboFill: this.hudEl.querySelector('#hudTurboFill'),
      totalM,
    };
  }

  cfgDistanceMeters() {
    return getBiome(this.biomeId).descent.distance;
  }

  _updateHud() {
    const p = this.phase;
    if (!p || !this.hudRefs) return;
    const r = this.hudRefs;
    if (this.state === 'climb') {
      const progress = clamp(-p.player.y / p.height, 0, 1);
      const pct = Math.round(progress * 100);
      if (r.progressFill) r.progressFill.style.width = `${(progress * 100).toFixed(1)}%`;
      if (r.progressText) r.progressText.textContent = `${pct}%`;
      const ratio = clamp(p.energy / p.maxEnergy, 0, 1);
      if (r.energyFill) r.energyFill.style.width = `${(ratio * 100).toFixed(1)}%`;
      if (r.energyText) r.energyText.textContent = `${Math.max(0, Math.ceil(p.energy))}`;
      if (r.energyBox) {
        r.energyBox.classList.toggle('is-low', ratio < 0.26);
        r.energyBox.classList.toggle('is-mid', ratio >= 0.26 && ratio < 0.52);
      }
    } else if (this.state === 'descent') {
      const frac = clamp(p.distance / p.finishDist, 0, 1);
      const pct = Math.round(frac * 100);
      const meters = Math.min(r.totalM, Math.floor(p.distance / 10));
      if (r.progressFill) r.progressFill.style.width = `${(frac * 100).toFixed(1)}%`;
      if (r.progressText) r.progressText.textContent = `${pct}%`;
      if (r.distText) r.distText.textContent = `${meters} / ${r.totalM} m`;
      if (r.runCoins) r.runCoins.textContent = formatNumber(p.runCoins);
      if (r.tricks) r.tricks.textContent = `${p.tricks}`;
      const mult = tierToMult(p.comboTier);
      if (r.combo) {
        r.combo.classList.toggle('is-hot', p.comboTier > 1);
        if (p.comboTier !== r.lastTier) {
          r.combo.classList.remove('pulse');
          if (p.comboTier > (r.lastTier || 1)) {
            void r.combo.offsetWidth;
            r.combo.classList.add('pulse');
          }
          r.lastTier = p.comboTier;
        }
      }
      if (r.comboText) r.comboText.textContent = `x${Number(mult.toFixed(2))}`;
      const turboOn = p.turboTimer > 0;
      if (r.turbo) r.turbo.classList.toggle('is-on', turboOn);
      if (r.turboFill) r.turboFill.style.width = `${turboOn ? clamp((p.turboTimer / D.turboDuration) * 100, 0, 100).toFixed(1) : 0}%`;
    }
  }

  // -------------------------------------------------------------------------
  // Pistas, controles y overlays
  // -------------------------------------------------------------------------
  _setControlsMode(mode) {
    this.controlsEl.dataset.mode = mode;
    this.input.setMode(mode);
  }

  _showHint(text, seconds = 6, touchText = null) {
    this.lastHint = { text, touchText };
    if (this.hintTimer) clearTimeout(this.hintTimer);
    const msg = this.coarsePointer && touchText ? touchText : text;
    this.hintEl.innerHTML = `<span class="hint-ico">${icon('sparkles')}</span><span>${escapeHtml(msg)}</span>`;
    this.hintEl.classList.add('is-visible');
    this.hintTimer = setTimeout(() => {
      this.hintEl.classList.remove('is-visible');
      this.hintTimer = null;
    }, seconds * 1000);
  }

  _hideHint() {
    if (this.hintTimer) {
      clearTimeout(this.hintTimer);
      this.hintTimer = null;
    }
    this.hintEl.classList.remove('is-visible');
    this.hintEl.innerHTML = '';
  }

  _setOverlay(html, cls = '') {
    if (!html) {
      this._clearOverlay();
      return;
    }
    this.overlayEl.className = `game-overlay is-open ${cls}`.trim();
    this.overlayEl.innerHTML = html;
    // Foco al botón principal para poder jugar con teclado sin cazar el ratón.
    const primary = this.overlayEl.querySelector('.btn-primary:not([disabled]), .mystery-box:not([disabled])');
    if (primary) {
      setTimeout(() => {
        if (primary.isConnected) primary.focus({ preventScroll: true });
      }, 380);
    }
  }

  _clearOverlay() {
    this.overlayEl.className = 'game-overlay';
    this.overlayEl.innerHTML = '';
  }

  _clearDomConfetti() {
    this.confettiEl.innerHTML = '';
  }

  _domConfetti(count = 60, colors = null) {
    const palette = colors || ['#FF8FB8', '#FFE27A', '#9CE8D0', '#B9C8FF', '#CDBBFF', '#FFFFFF'];
    const frag = document.createDocumentFragment();
    for (let i = 0; i < count; i++) {
      const span = document.createElement('span');
      span.className = 'dom-confetti';
      const size = rand(7, 13);
      span.style.cssText = `--x:${rand(0, 100).toFixed(2)}vw;--delay:${rand(0, 0.45).toFixed(2)}s;--dur:${rand(2.3, 4).toFixed(2)}s;--drift:${rand(-130, 130).toFixed(0)}px;--rot:${rand(360, 1100).toFixed(0)}deg;--size:${size.toFixed(1)}px;--c:${pick(palette)};--rad:${i % 3 === 0 ? '50%' : '3px'};`;
      frag.appendChild(span);
    }
    const own = Array.from(frag.children);
    this.confettiEl.appendChild(frag);
    setTimeout(() => {
      own.forEach((el) => el.remove());
    }, 4600);
  }

  // -------------------------------------------------------------------------
  // Fase 2 · Cima
  // -------------------------------------------------------------------------
  onClimbComplete() {
    if (this.state !== 'climb') return;
    this.state = 'summit';
    this.summit = { opening: false, chosen: -1, revealed: false, object: null, starting: false };
    this.input.setActive(false);
    this.input.releaseAll();
    this._setControlsMode('hidden');
    this._hideHint();
    const name = this.store.state.playerName || DEFAULT_NAME;
    const biome = this.biome;
    this._setOverlay(
      `<div class="summit-panel">
        <div class="summit-head">
          <span class="kicker">${icon('mountain')} ${escapeHtml(biome.shortName)} · ¡Cima alcanzada!</span>
          <h2>¡Bravo, <span class="accent-name">${escapeHtml(name)}</span>!</h2>
          <p>Has llegado a lo más alto. Elige una de las 3 cajas misteriosas…</p>
        </div>
        <div class="boxes" id="summitBoxes">
          ${[0, 1, 2]
            .map(
              (i) => `<button type="button" class="mystery-box box-${['rosa', 'menta', 'lavanda'][i]}" data-g-action="open-box" data-index="${i}" aria-label="Abrir caja misteriosa ${i + 1}">
                <span class="box-aura"></span>
                <span class="box-lid"><i class="box-bow bow-l"></i><i class="box-bow bow-r"></i><i class="box-bow bow-c"></i></span>
                <span class="box-body"><span class="box-q">?</span><span class="box-heart">♥</span><span class="box-spark bs1">✦</span><span class="box-spark bs2">✧</span></span>
                <span class="box-shadow"></span>
                <span class="box-label">Caja ${i + 1}</span>
              </button>`
            )
            .join('')}
        </div>
        <p class="summit-foot">${icon('sparkles')} Cada caja guarda un vehículo de descenso con su rareza y estadísticas propias.</p>
        <button type="button" class="btn btn-ghost btn-sm summit-exit" data-g-action="exit-map">${icon('mountain')} Salir a las montañas</button>
        <div id="summitReveal" class="summit-reveal"></div>
      </div>`,
      'summit-overlay'
    );
    this.audio.play('click');
  }

  _rollObject() {
    const weights = {};
    for (const id of RARITY_ORDER) weights[id] = RARITIES[id].weight;
    if (this.biomeId === 'strawberry') {
      weights.comun -= 3;
      weights.raro += 2;
      weights.epico += 0.7;
      weights.legendario += 0.3;
    } else if (this.biomeId === 'star') {
      weights.comun -= 6;
      weights.raro += 3;
      weights.epico += 1.8;
      weights.legendario += 1.2;
    }
    const rarity = pickWeighted(weights);
    const pool = OBJECTS.filter((o) => o.rarity === rarity);
    return pick(pool.length ? pool : OBJECTS);
  }

  _chooseBox(index) {
    if (this.state !== 'summit' || !this.summit || this.summit.opening || this.summit.revealed) return;
    this.summit.opening = true;
    this.summit.chosen = index;
    const boxEls = Array.from(this.overlayEl.querySelectorAll('.mystery-box'));
    boxEls.forEach((b, i) => {
      b.disabled = true;
      b.classList.add(i === index ? 'is-opening' : 'is-faded');
    });
    this.overlayEl.querySelector('.summit-panel')?.classList.add('is-choosing');
    this.audio.play('boxShake');
    const token = this.token;
    setTimeout(() => {
      if (token === this.token && this.state === 'summit') this.audio.play('boxShake');
    }, 130);
    setTimeout(() => {
      if (token === this.token && this.state === 'summit') this.audio.play('boxShake');
    }, 260);
    setTimeout(() => {
      if (token !== this.token || this.state !== 'summit') return;
      this._revealBox(index, boxEls[index]);
    }, 430);
  }

  _revealBox(index, boxEl) {
    if (this.state !== 'summit' || !this.summit) return;
    const obj = this._rollObject();
    const rarity = RARITIES[obj.rarity];
    const isNew = !this.store.state.discoveredObjects.includes(obj.id);
    this.store.discoverObject(obj.id);

    this.summit.opening = false;
    this.summit.revealed = true;
    this.summit.object = obj;

    // Cargar sprite del objeto para el descenso
    const stoken = ++this.spriteToken;
    svgToImage(objectSvg(obj.id), 360, 240)
      .then((img) => {
        if (stoken === this.spriteToken) this.sprites.object = img;
      })
      .catch(() => {});

    this.audio.play('boxOpen', { rarity: obj.rarity });

    if (boxEl) {
      boxEl.classList.add('is-open', 'is-revealed');
      this._burstFromBox(boxEl, obj.rarity);
    }

    const palette =
      obj.rarity === 'legendario'
        ? ['#FFE27A', '#FFF1B8', '#FFFFFF', '#FFB7D5', '#FFD65C', '#FFB36B']
        : obj.rarity === 'epico'
        ? ['#CDBBFF', '#FFE27A', '#FFB7D5', '#FFFFFF', '#B9C8FF']
        : obj.rarity === 'raro'
        ? ['#A9D9FF', '#FFFFFF', '#FFE27A', '#CDBBFF']
        : ['#FFB7D5', '#FFFFFF', '#FFE27A', '#A8EFD5'];
    this._domConfetti(obj.rarity === 'legendario' ? 96 : obj.rarity === 'epico' ? 72 : obj.rarity === 'raro' ? 56 : 44, palette);

    const panel = this.overlayEl.querySelector('.summit-panel');
    if (panel) panel.classList.add('is-revealed', `rarity-${obj.rarity}`, 'is-celebrating');

    const revealEl = this.overlayEl.querySelector('#summitReveal');
    if (!revealEl) return;
    revealEl.innerHTML = this._revealCardHtml(obj, isNew, rarity, obj.rarity === 'legendario');
    const cta = revealEl.querySelector('[data-g-action="start-descent"]');
    if (cta) cta.dataset.ready = '1';
  }

  _revealCardHtml(obj, isNew, rarity, isLegendary) {
    const statsHtml = Object.entries(STAT_LABELS)
      .map(([key, label]) => {
        const v = obj.stats[key] || 1;
        const shortLabel = key === 'magnet' ? 'Imán' : label;
        return `<div class="stat-line" style="--v:${v * 20}%">
          <span class="stat-name">${shortLabel}</span>
          <span class="stat-track"><span class="stat-fill"></span></span>
          <span class="stat-num">${v}</span>
        </div>`;
      })
      .join('');
    const hero = this.hero;
    const abilityLine =
      hero && hero.kind === 'friend' && hero.skillShort
        ? `<span class="reveal-ability">${icon('sparkles')} ${escapeHtml(hero.name)}: ${escapeHtml(hero.skill)}</span>`
        : '';
    return `
      <div class="reveal-card rarity-${rarity.id} ${isLegendary ? 'is-legendary' : ''}">
        <div class="reveal-art">
          ${isLegendary ? '<span class="legend-rays" aria-hidden="true"></span>' : ''}
          <span class="rarity-pill rarity-${rarity.id}">${icon('sparkles')} ${rarity.name}</span>
          ${objectSvg(obj.id, { className: 'reveal-object' })}
          ${isNew ? '<span class="new-tag">¡Nuevo en tu álbum!</span>' : '<span class="new-tag is-again">¡Otra vez contigo!</span>'}
        </div>
        <div class="reveal-info">
          <h3>${obj.name}</h3>
          <p class="reveal-desc">${obj.desc}</p>
          <div class="object-stats reveal-stats">${statsHtml}</div>
          <div class="reveal-meta">
            <span class="reveal-mult">${icon('coin')} Monedas x${rarity.mult}</span>
            ${abilityLine}
          </div>
          <button type="button" class="btn btn-primary btn-xl btn-block" data-g-action="start-descent">
            ${icon('play')} ¡A bajar en ${obj.name}!
          </button>
        </div>
      </div>`;
  }

  _burstFromBox(boxEl, rarity) {
    const colors =
      rarity === 'legendario'
        ? ['#FFE27A', '#FFF1B8', '#FFB7D5', '#FFFFFF']
        : rarity === 'epico'
        ? ['#CDBBFF', '#FFE27A', '#FFB7D5', '#FFFFFF']
        : rarity === 'raro'
        ? ['#A9D9FF', '#FFFFFF', '#FFE27A']
        : ['#FFB7D5', '#FFFFFF', '#9CE8D0', '#FFE27A'];
    for (let i = 0; i < 22; i++) {
      const bit = document.createElement('span');
      bit.className = 'burst-bit';
      const angle = rand(-Math.PI * 0.9, -Math.PI * 0.1);
      const dist = rand(55, 150);
      bit.style.cssText = `--dx:${(Math.cos(angle) * dist).toFixed(0)}px;--dy:${(Math.sin(angle) * dist).toFixed(0)}px;--c:${pick(colors)};--r:${rand(-220, 220).toFixed(0)}deg;--size:${rand(6, 11).toFixed(1)}px;`;
      boxEl.appendChild(bit);
    }
  }

  async _startDescent() {
    if (this.state !== 'summit' || !this.summit || !this.summit.revealed || this.summit.starting) return;
    this.summit.starting = true;
    this.input.setActive(false);
    const token = this.token;
    const obj = this.summit.object;
    const btn = this.overlayEl.querySelector('[data-g-action="start-descent"]');
    if (btn) {
      btn.disabled = true;
      btn.classList.add('is-loading');
    }
    this.audio.play('click');

    if (!this.sprites.object) {
      try {
        const img = await svgToImage(objectSvg(obj.id), 360, 240);
        if (token !== this.token || this.state !== 'summit') return;
        this.sprites.object = img;
      } catch {
        /* sin sprite: se dibuja un vehículo de respaldo */
      }
    }
    if (token !== this.token || this.state !== 'summit') return;

    this._resize();
    this.W = this.desiredW;
    this.H = this.desiredH;
    this.object = obj;
    this.effects.clear();
    this.phase = new DescentPhase(this, this.biomeId, obj.id);
    this.state = 'descent';
    this._clearOverlay();
    this._clearDomConfetti();
    this.summit = null;
    this._setControlsMode('descent');
    this._buildDescentHud();
    this._showHint(this.biome.descent.hint, 7.5, this.biome.descent.hintTouch);
    this.input.releaseAll();
    this._syncInput();
    this.lastTime = performance.now();
  }

  // -------------------------------------------------------------------------
  // Fallo de escalada, pausa y resultados
  // -------------------------------------------------------------------------
  onClimbFailed() {
    if (this.state !== 'climb') return;
    this.state = 'climbFail';
    this.input.setActive(false);
    this.input.releaseAll();
    this._setControlsMode('hidden');
    this._hideHint();
    const name = this.store.state.playerName || DEFAULT_NAME;
    const hero = this.hero;
    const pct = Math.round(clamp(-this.phase.player.y / this.phase.height, 0, 1) * 100);
    this._setOverlay(
      `<div class="fail-card">
        <div class="fail-art">${avatarSvg(hero.avatar, { className: 'fail-avatar' })}</div>
        <span class="kicker">${icon('heart')} Casi lo tienes</span>
        <h2>¡Se acabó la energía!</h2>
        <p><strong>${escapeHtml(name)}</strong>, has llegado al <strong>${pct}%</strong> de la cima. Recuerda que las <strong>fresas</strong> y los <strong>corazones</strong> recargan tu energía, y que las <strong>nubes blancas</strong> se deshacen al pisarlas. ¡Salta rápido de ellas!</p>
        <div class="overlay-actions">
          <button type="button" class="btn btn-primary btn-xl" data-g-action="retry-climb">${icon('refresh')} Reintentar escalada</button>
          <button type="button" class="btn btn-ghost" data-g-action="exit-map">${icon('mountain')} Cambiar de montaña</button>
          <button type="button" class="btn btn-ghost" data-g-action="exit-home">${icon('home')} Inicio</button>
        </div>
      </div>`,
      'center-overlay fail-overlay'
    );
    this._syncInput();
  }

  togglePause() {
    if (this.state === 'climb' || this.state === 'descent') {
      this.pausedFrom = this.state;
      this.state = 'paused';
      this.input.releaseAll();
      this._hideHint();
      this._setControlsMode('hidden');
      this.audio.play('pause');
      const biome = this.biome;
      const phaseName = this.pausedFrom === 'climb' ? 'Escalada' : 'Descenso';
      const controlsLine =
        this.pausedFrom === 'climb'
          ? this.coarsePointer
            ? 'Joystick ← → para moverte · empújalo ↑ para saltar'
            : '← → para moverte · ESPACIO para saltar'
          : this.coarsePointer
            ? 'Joystick ← → cambia de carril · ↑ salta · ↓ se desliza'
            : '← → cambia de carril · ESPACIO salta · ↓ se desliza';
      const muted = this.store.state.muted;
      this._setOverlay(
        `<div class="pause-card">
          <span class="kicker">${icon('pause')} Un descansito</span>
          <h2>Juego en pausa</h2>
          <p>${escapeHtml(biome.shortName)} · ${phaseName}. Tu aventura te está esperando.</p>
          <p class="pause-controls">${icon('move')} ${controlsLine}</p>
          <div class="overlay-actions">
            <button type="button" class="btn btn-primary btn-xl" data-g-action="resume">${icon('play')} Reanudar</button>
            <button type="button" class="btn btn-soft" data-g-action="toggle-sound" aria-pressed="${muted}">${icon(muted ? 'mute' : 'sound')} <span>${muted ? 'Activar sonido' : 'Silenciar sonido'}</span></button>
            <button type="button" class="btn btn-soft" data-g-action="restart-run">${icon('refresh')} Reiniciar aventura</button>
            <button type="button" class="btn btn-ghost" data-g-action="exit-map">${icon('mountain')} Salir a las montañas</button>
            <button type="button" class="btn btn-ghost" data-g-action="exit-home">${icon('home')} Inicio</button>
          </div>
          <p class="pause-foot">${icon('sparkles')} Si sales ahora no perderás monedas ni objetos, pero tampoco ganarás los de esta bajada.</p>
        </div>`,
        'center-overlay pause-overlay'
      );
      this._syncInput();
      this.input.setActive(true);
      return;
    }
    if (this.state === 'paused') {
      this._resume();
    }
  }

  _resume() {
    if (this.state !== 'paused' || !this.pausedFrom) return;
    const from = this.pausedFrom;
    this.pausedFrom = null;
    this.state = from;
    this._clearOverlay();
    this._setControlsMode(from);
    this.input.releaseAll();
    this._syncInput();
    this.audio.play('resume');
    // Recordatorio breve del objetivo al volver de la pausa.
    if (this.lastHint) this._showHint(this.lastHint.text, 4, this.lastHint.touchText);
    this.lastTime = performance.now();
  }

  onDescentComplete(result) {
    if (this.state !== 'descent') return;
    this.state = 'results';
    this.input.setActive(false);
    this.input.releaseAll();
    this._setControlsMode('hidden');
    this._hideHint();

    const record = this.store.completeRun(result);
    const full = { ...result, ...record };
    this.lastResult = full;
    const biome = this.biome;
    const obj = getObject(result.objectId) || this.object;
    const rarity = RARITIES[obj.rarity] || RARITIES.comun;
    const nextBiome = record.newlyUnlockedBiome ? getBiome(record.newlyUnlockedBiome) : null;
    const name = this.store.state.playerName || DEFAULT_NAME;
    const hero = this.hero;
    const comboMult = tierToMult(result.maxComboTier);
    const fullHearts = rarity.mult >= 2 ? 3 : rarity.mult >= 1.5 ? 2 : 1;

    this._domConfetti(record.isNewBest ? 85 : 60);
    this.audio.play('fanfare');
    if (record.isNewBest) {
      setTimeout(() => {
        if (this.state === 'results') this.audio.play('record');
      }, 520);
    }

    const breakdown = `
      <div><span>Monedas recogidas + piruetas + turbo</span><b>${formatNumber(result.rawCoins)}</b></div>
      <div><span>Bonus por distancia (${result.distanceMeters} m)</span><b>+${formatNumber(result.distanceBonus)}</b></div>
      <div><span>Rareza ${rarity.name}</span><b>x${rarity.mult}</b></div>
      ${
        result.heroCoinMult !== 1 && hero
          ? `<div><span>Habilidad de ${escapeHtml(hero.name)}</span><b>x${Number(result.heroCoinMult.toFixed(2))}</b></div>`
          : ''
      }
    `;

    this._setOverlay(
      `<div class="results-card ${record.isNewBest ? 'is-record' : ''}">
        <div class="results-head">
          <div class="results-badge">
            <span class="results-trophy">${icon('trophy')}</span>
            <span class="results-avatar">${avatarSvg(hero.avatar)}</span>
          </div>
          <span class="kicker">${icon('flag')} ${escapeHtml(biome.shortName)} · ¡Bajada completada!</span>
          <h2>¡Increíble, <span class="accent-name">${escapeHtml(name)}</span>!</h2>
          <div class="results-badges">
            ${
              record.isNewBest
                ? `<span class="record-pill">${icon('crown')} ¡Nuevo récord en esta montaña!</span>`
                : record.rank > 0 && record.rank <= 10
                  ? `<span class="record-pill is-soft">${icon('trophy')} Puesto #${record.rank} en el ranking local</span>`
                  : `<span class="record-pill is-soft">${icon('heart')} ¡Buena bajada! Sigue así</span>`
            }
            <span class="stars-pill" aria-label="Rareza del objeto">${Array.from({ length: 3 }, (_, i) => `<i class="${i < fullHearts ? 'on' : ''}">★</i>`).join('')}</span>
          </div>
        </div>

        <div class="results-object rarity-${rarity.id}">
          <div class="results-object-art">${objectSvg(obj.id)}</div>
          <div class="results-object-info">
            <span class="rarity-pill rarity-${rarity.id}">${icon('sparkles')} ${rarity.name}</span>
            <strong>${obj.name}</strong>
            <small>${result.pickups} monedas recogidas · ${result.tricks} piruetas · combo máximo x${Number(comboMult.toFixed(2))}</small>
          </div>
          <div class="results-score"><span>Puntuación</span><strong>${formatNumber(result.score)}</strong></div>
        </div>

        <div class="results-grid">
          <div class="result-stat"><span>${icon('flag')} Distancia</span><strong>${result.distanceMeters} m</strong></div>
          <div class="result-stat"><span>${icon('star')} Piruetas</span><strong>${result.tricks}</strong></div>
          <div class="result-stat"><span>${icon('sparkles')} Combo máximo</span><strong>x${Number(comboMult.toFixed(2))}</strong></div>
          <div class="result-stat"><span>${icon('coin')} Monedas</span><strong>${formatNumber(result.pickups)}</strong></div>
        </div>

        <div class="results-coins">
          <div class="coin-breakdown">${breakdown}</div>
          <div class="coin-total">
            <span>Monedas ganadas</span>
            <strong>+${formatNumber(result.totalCoins)} ${icon('coin')}</strong>
          </div>
        </div>

        ${
          nextBiome
            ? `<div class="unlock-banner">${icon('sparkles')}<div><strong>¡Nueva montaña desbloqueada!</strong><span>${nextBiome.name} · ${nextBiome.tagline}</span></div></div>`
            : ''
        }

        <div class="overlay-actions results-actions">
          <button type="button" class="btn btn-primary btn-xl" data-g-action="play-again">${icon('refresh')} Jugar otra vez</button>
          ${
            nextBiome
              ? `<button type="button" class="btn btn-gold btn-xl" data-g-action="go-next-biome" data-biome="${nextBiome.id}">${icon('mountain')} Ir a ${escapeHtml(nextBiome.shortName)}</button>`
              : `<button type="button" class="btn btn-ghost btn-xl" data-g-action="exit-map">${icon('mountain')} Otra montaña</button>`
          }
          <button type="button" class="btn btn-ghost" data-g-action="exit-home">${icon('home')} Inicio</button>
        </div>
        <p class="results-foot">${icon('heart')} Tu récord y tus monedas ya están guardados en este dispositivo.</p>
      </div>`,
      `results-overlay rarity-${rarity.id}`
    );
  }

  _handleOverlayAction(action, btn) {
    switch (action) {
      case 'open-box':
        this._chooseBox(Number(btn.dataset.index));
        break;
      case 'start-descent':
        this._startDescent();
        break;
      case 'resume':
        this._resume();
        break;
      case 'toggle-sound': {
        const next = !this.store.state.muted;
        this.store.setMuted(next);
        this.audio.setMuted(next);
        btn.setAttribute('aria-pressed', String(next));
        btn.innerHTML = `${icon(next ? 'mute' : 'sound')} <span>${next ? 'Activar sonido' : 'Silenciar sonido'}</span>`;
        if (!next) this.audio.play('berry');
        break;
      }
      case 'retry-climb':
      case 'restart-run':
        this._restartRun();
        break;
      case 'play-again':
        this._restartRun();
        break;
      case 'go-next-biome':
        if (btn.dataset.biome) this.start(btn.dataset.biome);
        break;
      case 'exit-map':
        this._exit('mountains');
        break;
      case 'exit-home':
        this._exit('home');
        break;
      default:
        break;
    }
  }
}
