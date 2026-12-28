// Entrada unificada: teclado + botones táctiles/ratón con soporte multitáctil.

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

    this._onKeyDown = this._onKeyDown.bind(this);
    this._onKeyUp = this._onKeyUp.bind(this);
    this._onBlur = this._onBlur.bind(this);
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);
  }

  bindTouch(container) {
    if (!container) return;
    const buttons = container.querySelectorAll('[data-key]');
    buttons.forEach((btn) => {
      const action = btn.dataset.key;
      const press = (e) => {
        if (!this.active) return;
        e.preventDefault();
        try {
          btn.setPointerCapture(e.pointerId);
        } catch {
          /* ignorar */
        }
        this.virtual.add(action);
        this.pressed.add(action);
        btn.classList.add('is-held');
      };
      const release = (e) => {
        e.preventDefault();
        this.virtual.delete(action);
        btn.classList.remove('is-held');
      };
      btn.addEventListener('pointerdown', press);
      btn.addEventListener('pointerup', release);
      btn.addEventListener('pointercancel', release);
      btn.addEventListener('lostpointercapture', release);
      btn.addEventListener('contextmenu', (e) => e.preventDefault());
    });
  }

  _onKeyDown(e) {
    const action = KEY_MAP[e.code];
    if (!action) return;
    if (this.active) e.preventDefault();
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

  isDown(action) {
    return this.physical.has(action) || this.virtual.has(action);
  }

  wasPressed(action) {
    return this.pressed.has(action);
  }

  /** Consume una pulsación para que solo la use una fase. */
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
    document.querySelectorAll('#gameControls .ctrl-btn.is-held').forEach((b) => b.classList.remove('is-held'));
  }

  setActive(active) {
    this.active = Boolean(active);
    if (!active) this.releaseAll();
  }
}
