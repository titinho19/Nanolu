// Entrada unificada: teclado + joystick virtual táctil/ratón.
// Un solo pulgar: izquierda/derecha para moverse, arriba para saltar,
// abajo para deslizarse (y en escalada, arriba en diagonal salta sin soltar
// la dirección).

const KEY_MAP = {
  ArrowLeft: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  Space: 'jump',
  ArrowUp: 'jump',
  KeyW: 'jump',
  ArrowDown: 'slide',
  KeyS: 'slide',
  Escape: 'pause',
  KeyP: 'pause',
};

export class Input {
  constructor() {
    this.physical = new Set();
    this.virtual = new Set();
    this.pressed = new Set();
    this.active = false;
    this.onPause = null;

    this.stickEl = null;
    this.knobEl = null;
    this.stick = { x: 0, y: 0, pointerId: null };
    this.stickMode = 'hidden';
    this.arms = { left: true, right: true, up: true, down: true };

    this._onKeyDown = this._onKeyDown.bind(this);
    this._onKeyUp = this._onKeyUp.bind(this);
    this._onBlur = this._onBlur.bind(this);
    this._onJoyDown = this._onJoyDown.bind(this);
    this._onJoyMove = this._onJoyMove.bind(this);
    this._onJoyUp = this._onJoyUp.bind(this);

    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);
  }

  // -------------------------------------------------------------------------
  // Joystick virtual
  // -------------------------------------------------------------------------
  bindJoystick(stickEl, knobEl) {
    if (!stickEl) return;
    this.stickEl = stickEl;
    this.knobEl = knobEl || null;
    stickEl.addEventListener('pointerdown', this._onJoyDown);
    stickEl.addEventListener('pointermove', this._onJoyMove);
    stickEl.addEventListener('pointerup', this._onJoyUp);
    stickEl.addEventListener('pointercancel', this._onJoyUp);
    stickEl.addEventListener('lostpointercapture', this._onJoyUp);
    stickEl.addEventListener('contextmenu', (e) => e.preventDefault());
    this.resetStick();
  }

  /**
   * Botón de acción grande para el pulgar derecho (saltar / deslizarse),
   * separado del joystick para no tener que empujar en diagonal.
   */
  bindActionButton(el, action) {
    if (!el) return;
    const down = (e) => {
      if (!this.active || this.stickMode === 'hidden') return;
      e.preventDefault();
      try {
        el.setPointerCapture(e.pointerId);
      } catch {
        /* ignorar */
      }
      el.classList.add('is-active');
      this.virtual.add(action);
      this.pressed.add(action);
    };
    const up = (e) => {
      e.preventDefault();
      el.classList.remove('is-active');
      this.virtual.delete(action);
    };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('lostpointercapture', up);
    el.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  /** 'climb' | 'descent' | 'hidden'. Al cambiar de modo se recentra el joystick. */
  setMode(mode) {
    const next = mode === 'climb' || mode === 'descent' ? mode : 'hidden';
    if (next === this.stickMode) return;
    this.stickMode = next;
    this.releaseStick();
  }

  _onJoyDown(e) {
    if (!this.active || this.stickMode === 'hidden') return;
    if (this.stick.pointerId !== null) return;
    e.preventDefault();
    try {
      this.stickEl.setPointerCapture(e.pointerId);
    } catch {
      /* ignorar */
    }
    this.stick.pointerId = e.pointerId;
    this.stickEl.classList.add('is-active');
    this._updateStick(e.clientX, e.clientY);
  }

  _onJoyMove(e) {
    if (e.pointerId !== this.stick.pointerId) return;
    e.preventDefault();
    this._updateStick(e.clientX, e.clientY);
  }

  _onJoyUp(e) {
    if (e.pointerId !== this.stick.pointerId) return;
    e.preventDefault();
    this.releaseStick();
  }

  _updateStick(clientX, clientY) {
    const el = this.stickEl;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = Math.max(24, rect.width * 0.29);
    let dx = (clientX - cx) / maxR;
    let dy = (clientY - cy) / maxR;
    const len = Math.hypot(dx, dy);
    if (len > 1) {
      dx /= len;
      dy /= len;
    }
    this.stick.x = dx;
    this.stick.y = dy;
    if (this.knobEl) {
      this.knobEl.style.transform = `translate(calc(-50% + ${(dx * maxR).toFixed(1)}px), calc(-50% + ${(dy * maxR).toFixed(1)}px))`;
    }
    this._processStick();
  }

  /**
   * Convierte la posición del joystick en acciones.
   * - Escalada: el eje X es analógico; empujar arriba (aunque sea en diagonal)
   *   dispara un salto. Hay que volver cerca del centro para volver a saltar.
   * - Descenso: gestos direccionales por eje dominante; cada gesto se rearma
   *   al volver cerca del centro.
   */
  _processStick() {
    const x = this.stick.x;
    const y = this.stick.y;

    if (x > -0.28) this.arms.left = true;
    if (x < 0.28) this.arms.right = true;
    if (y > -0.28) this.arms.up = true;
    if (y < 0.28) this.arms.down = true;

    if (this.stickMode === 'climb') {
      if (this.arms.up && y < -0.5) {
        this.arms.up = false;
        this.pressed.add('jump');
      }
      return;
    }

    if (this.stickMode === 'descent') {
      const TH = 0.52;
      const ax = Math.abs(x);
      const ay = Math.abs(y);
      const horizontal = ax >= TH && ax > ay * 0.9;
      const vertical = ay >= TH && ay > ax * 1.1;

      if (horizontal) {
        if (x < 0 && this.arms.left) {
          this.arms.left = false;
          this.pressed.add('left');
        }
        if (x > 0 && this.arms.right) {
          this.arms.right = false;
          this.pressed.add('right');
        }
      }
      if (vertical) {
        if (y < 0 && this.arms.up) {
          this.arms.up = false;
          this.pressed.add('jump');
        }
        if (y > 0 && this.arms.down) {
          this.arms.down = false;
          this.pressed.add('slide');
        }
      }
    }
  }

  resetStick() {
    this.stick.x = 0;
    this.stick.y = 0;
    this.arms = { left: true, right: true, up: true, down: true };
    if (this.stickEl) this.stickEl.classList.remove('is-active');
    if (this.knobEl) this.knobEl.style.transform = 'translate(-50%, -50%)';
  }

  releaseStick() {
    const id = this.stick.pointerId;
    this.stick.pointerId = null;
    if (id !== null && this.stickEl) {
      try {
        this.stickEl.releasePointerCapture(id);
      } catch {
        /* ignorar */
      }
    }
    this.resetStick();
  }

  // -------------------------------------------------------------------------
  // Teclado
  // -------------------------------------------------------------------------
  _onKeyDown(e) {
    const action = KEY_MAP[e.code];
    if (!action) return;
    if (this.active && !this.menu) e.preventDefault();
    if (e.repeat) return;
    if (action === 'pause') {
      if (this.active && this.onPause) this.onPause();
      return;
    }
    if (!this.active) return;
    this.physical.add(action);
    this.pressed.add(action);
  }

  _onKeyUp(e) {
    const action = KEY_MAP[e.code];
    if (!action || action === 'pause') return;
    this.physical.delete(action);
  }

  _onBlur() {
    this.releaseAll();
  }

  // -------------------------------------------------------------------------
  // Consultas para las fases
  // -------------------------------------------------------------------------
  /** Eje horizontal -1..1: teclado si está pulsado; si no, joystick analógico. */
  getAxis() {
    const kb =
      (this.physical.has('right') || this.virtual.has('right') ? 1 : 0) -
      (this.physical.has('left') || this.virtual.has('left') ? 1 : 0);
    if (kb !== 0) return kb;
    const x = this.stick.x;
    const dz = 0.16;
    if (Math.abs(x) < dz) return 0;
    return Math.sign(x) * Math.min(1, (Math.abs(x) - dz) / (1 - dz));
  }

  isDown(action) {
    return this.physical.has(action) || this.virtual.has(action);
  }

  wasPressed(action) {
    return this.pressed.has(action);
  }

  consume(action) {
    this.pressed.delete(action);
  }

  endFrame() {
    this.pressed.clear();
  }

  releaseAll() {
    this.physical.clear();
    this.virtual.clear();
    this.pressed.clear();
    this.releaseStick();
  }

  setActive(active) {
    this.active = Boolean(active);
    if (!active) this.releaseAll();
  }
}
