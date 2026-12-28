// Punto de entrada de Nanolu · SPA en Vanilla JS.

import './styles/base.css';
import './styles/screens.css';
import './styles/game.css';

import { store } from './core/store.js';
import { audio } from './core/audio.js';
import { formatNumber, escapeHtml } from './core/utils.js';
import { icon } from './ui/art-scenes.js';
import { renderAppScreen } from './ui/screens.js';
import { Game } from './game/game.js';

const screenEl = document.getElementById('screen');
const coinCountEl = document.getElementById('coinCount');
const muteBtn = document.getElementById('muteBtn');
const muteIcon = document.getElementById('muteIcon');
const bottomNav = document.getElementById('bottomNav');
const toastRoot = document.getElementById('toastRoot');
const modalRoot = document.getElementById('modalRoot');

const VALID_SCREENS = ['home', 'mountains', 'shop', 'collection', 'profile'];
let currentScreen = 'home';
let modalEscHandler = null;

audio.init(store.state.muted);

// ---------------------------------------------------------------------------
// Contexto de aplicación que consumen las pantallas
// ---------------------------------------------------------------------------
const ctx = {
  store,
  audio,
  ui: {
    collectionTab: 'friends',
    profileDraft: null,
  },

  navigate(name) {
    const target = VALID_SCREENS.includes(name) ? name : 'home';
    closeModal();
    if (target === 'profile') {
      const s = store.state;
      ctx.ui.profileDraft = { name: s.playerName, avatar: { ...s.avatar } };
    }
    currentScreen = target;
    bottomNav.querySelectorAll('.nav-btn').forEach((b) => {
      const active = b.dataset.nav === target;
      b.classList.toggle('is-active', active);
      if (active) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    });
    renderCurrent();
    window.scrollTo({ top: 0, behavior: 'auto' });
    screenEl.scrollTop = 0;
    updateDocumentTitle(target);
    // pequeño enfoque accesible sin robar protagonismo al ratón
    screenEl.focus({ preventScroll: true });
  },

  rerender() {
    renderCurrent();
  },

  startGame(biomeId) {
    const id = biomeId || store.state.selectedBiome;
    if (!store.isBiomeUnlocked(id)) {
      ctx.toast('Completa la montaña anterior para desbloquear esta cima.', 'error');
      return;
    }
    if (store.state.selectedBiome !== id) store.selectBiome(id);
    audio.unlock();
    if (game) game.start(id);
  },

  toast(message, type = 'info') {
    const icons = { success: 'sparkles', error: 'heart', info: 'sparkles', gold: 'coin' };
    const el = document.createElement('div');
    el.className = `toast toast-${type}`;
    el.setAttribute('role', 'status');
    el.innerHTML = `<span class="toast-ico">${icon(icons[type] || 'sparkles')}</span><span>${escapeHtml(message)}</span>`;
    toastRoot.appendChild(el);
    while (toastRoot.children.length > 3) toastRoot.firstElementChild.remove();
    setTimeout(() => {
      el.classList.add('is-leaving');
      setTimeout(() => el.remove(), 320);
    }, 3200);
  },

  confirm(options) {
    const {
      title = '¿Seguro?',
      message = '',
      confirmText = 'Sí',
      cancelText = 'Cancelar',
      danger = false,
      onConfirm = null,
    } = options || {};
    const prevFocus = document.activeElement;
    modalRoot.innerHTML = `
      <div class="modal-backdrop" data-modal="backdrop">
        <div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="modalTitle" aria-describedby="modalDesc">
          <div class="modal-ico ${danger ? 'is-danger' : ''}">${icon(danger ? 'trash' : 'sparkles')}</div>
          <h2 id="modalTitle">${escapeHtml(title)}</h2>
          <p id="modalDesc">${escapeHtml(message)}</p>
          <div class="modal-actions">
            <button type="button" class="btn btn-ghost" data-modal="cancel">${escapeHtml(cancelText)}</button>
            <button type="button" class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-modal="confirm">${escapeHtml(confirmText)}</button>
          </div>
        </div>
      </div>`;
    modalRoot.classList.add('is-open');
    modalRoot.setAttribute('aria-hidden', 'false');

    const cleanup = () => {
      closeModal();
      if (prevFocus && typeof prevFocus.focus === 'function') {
        try {
          prevFocus.focus({ preventScroll: true });
        } catch {
          /* ignorar */
        }
      }
    };

    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        cleanup();
      }
    };
    modalEscHandler = onKey;
    window.addEventListener('keydown', onKey);

    modalRoot.querySelector('[data-modal="cancel"]').addEventListener('click', cleanup);
    modalRoot.querySelector('[data-modal="confirm"]').addEventListener('click', () => {
      cleanup();
      if (typeof onConfirm === 'function') onConfirm();
    });
    modalRoot.querySelector('[data-modal="backdrop"]').addEventListener('click', (e) => {
      if (e.target === e.currentTarget) cleanup();
    });
    setTimeout(() => {
      const btn = modalRoot.querySelector('[data-modal="cancel"]');
      if (btn) btn.focus({ preventScroll: true });
    }, 30);
  },
};

function closeModal() {
  if (!modalRoot.classList.contains('is-open') && !modalRoot.innerHTML) return;
  modalRoot.classList.remove('is-open');
  modalRoot.setAttribute('aria-hidden', 'true');
  modalRoot.innerHTML = '';
  if (modalEscHandler) {
    window.removeEventListener('keydown', modalEscHandler);
    modalEscHandler = null;
  }
}

function renderCurrent() {
  renderAppScreen(ctx, currentScreen);
  updateChrome();
}

function updateDocumentTitle(name) {
  const titles = {
    home: 'Nanolu · Aventura kawaii de montaña',
    mountains: 'Montañas · Nanolu',
    shop: 'Tienda Kawaii Friends · Nanolu',
    collection: 'Tu colección · Nanolu',
    profile: 'Crea tu avatar · Nanolu',
  };
  document.title = titles[name] || titles.home;
}

function updateChrome() {
  const s = store.state;
  if (coinCountEl) coinCountEl.textContent = formatNumber(s.coins);
  if (muteBtn && muteIcon) {
    muteIcon.setAttribute('href', s.muted ? '#i-mute' : '#i-sound');
    muteBtn.setAttribute('aria-label', s.muted ? 'Activar sonido' : 'Silenciar sonido');
    muteBtn.setAttribute('title', s.muted ? 'Activar sonido' : 'Silenciar sonido');
    muteBtn.setAttribute('aria-pressed', String(s.muted));
    muteBtn.classList.toggle('is-muted', s.muted);
  }
}

// ---------------------------------------------------------------------------
// Juego
// ---------------------------------------------------------------------------
const game = new Game({
  store,
  audio,
  onExit(target) {
    ctx.navigate(target || 'mountains');
  },
});

// ---------------------------------------------------------------------------
// Eventos globales
// ---------------------------------------------------------------------------
document.addEventListener('click', (e) => {
  const nav = e.target.closest('[data-nav]');
  if (nav) {
    e.preventDefault();
    ctx.navigate(nav.dataset.nav);
  }
});

// Sonido de clic de interfaz + desbloqueo de Web Audio en el primer gesto
document.addEventListener(
  'pointerdown',
  (e) => {
    audio.unlock();
    const btn = e.target.closest('#app button');
    if (btn && !btn.disabled && !btn.dataset.noClick) audio.play('click');
  },
  { passive: true }
);

document.addEventListener('keydown', () => {
  audio.unlock();
});

if (muteBtn) {
  muteBtn.addEventListener('click', () => {
    const next = !store.state.muted;
    audio.unlock();
    store.setMuted(next);
    audio.setMuted(next);
    if (!next) audio.play('berry');
    updateChrome();
  });
}

store.subscribe(() => {
  updateChrome();
});

// Arranque
ctx.navigate('home');

// Handle de depuración solo en desarrollo (no se incluye en el build de producción).
if (import.meta.env.DEV) {
  const debugAuto = (() => {
    let timer = null;
    const held = { left: false, right: false };
    let mode = 'climb';
    const CODES = { left: 'ArrowLeft', right: 'ArrowRight' };
    const setHeld = (action, down) => {
      if (held[action] === down) return;
      held[action] = down;
      window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code: CODES[action], bubbles: true }));
    };
    const tap = (code) => {
      window.dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true }));
      window.dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true }));
    };
    const stop = () => {
      if (timer) clearInterval(timer);
      timer = null;
      setHeld('left', false);
      setHeld('right', false);
    };
    const tickClimb = () => {
      const g = game;
      if (!g || g.state !== 'climb') {
        setHeld('left', false);
        setHeld('right', false);
        return;
      }
      const ph = g.phase;
      const pl = ph.player;
      if (ph.finished || ph.failed) {
        setHeld('left', false);
        setHeld('right', false);
        return;
      }
      const curId = pl.groundPlatform ? pl.groundPlatform.id : -1;
      const target = ph.platforms.find((p) => p.id === curId + 1);
      if (!target) return;
      const dx = target.x + target.w / 2 - pl.x;
      if (pl.onGround) {
        setHeld('left', dx < -9);
        setHeld('right', dx > 9);
        if (Math.abs(dx) <= 9 && Math.abs(pl.vx) < 38) {
          setHeld('left', false);
          setHeld('right', false);
          tap('Space');
        }
      } else {
        setHeld('left', false);
        setHeld('right', false);
      }
    };
    const tickDescent = () => {
      const g = game;
      if (!g || g.state !== 'descent') {
        setHeld('left', false);
        setHeld('right', false);
        return;
      }
      const ph = g.phase;
      if (ph.finished) {
        setHeld('left', false);
        setHeld('right', false);
        return;
      }
      const rel = (e) => e.z - ph.distance;
      const lanes = [-1, 0, 1];
      const danger = (lane) => {
        let worst = 9999;
        for (const e of ph.entities) {
          if (e.hit || e.type === 'coin' || e.type === 'ramp' || e.type === 'turbo') continue;
          if (Math.abs(e.lane - lane) > 0.4) continue;
          const r = rel(e);
          if (r > -45 && r < 360) worst = Math.min(worst, Math.max(0, r));
        }
        return worst;
      };
      const currentDanger = danger(ph.lane);
      if (currentDanger < 360) {
        const best = lanes.filter((l) => Math.abs(l - ph.lane) === 1).map((l) => ({ l, d: danger(l) })).sort((a, b) => b.d - a.d)[0];
        if (best && best.d > currentDanger + 40 && Math.abs(ph.visualLane - ph.lane) < 0.25) {
          tap(best.l > ph.lane ? 'ArrowRight' : 'ArrowLeft');
          return;
        }
      }
      // Acciones sobre el carril actual
      const ahead = ph.entities.filter((e) => !e.hit && Math.abs(e.lane - ph.lane) < 0.4 && rel(e) > -20 && rel(e) < 240);
      const low = ahead.find((e) => e.type === 'low' || e.type === 'jelly');
      const ramp = ahead.find((e) => e.type === 'ramp');
      const over = ahead.find((e) => e.type === 'overhead');
      const speed = ph.speed;
      if (low) {
        const r = rel(low);
        if (r < speed * 0.24 && r > 12 && ph.onGround && ph.jumpH < 60) tap('Space');
      }
      if (ramp) {
        // Las rampas se activan solas al pasar por encima; pedimos la pirueta extra en el aire.
        const r = rel(ramp);
        if (r < speed * 0.1 && ph.trickActive && !ph.extraSpinUsed) tap('Space');
      }
      if (ph.trickActive && !ph.extraSpinUsed && ph.jumpH > 70) tap('Space');
      if (over) {
        const r = rel(over);
        if (r < speed * 0.22 && r > 8 && ph.onGround && ph.slideTimer <= 0) tap('ArrowDown');
      }
    };
    return {
      start(which = 'climb') {
        stop();
        mode = which;
        timer = setInterval(which === 'descent' ? tickDescent : tickClimb, 24);
      },
      stop,
    };
  })();
  window.__nanolu = { game, ctx, store, audio, debugAuto };
}
