// Pantallas de la SPA de Nanolu (renderizado con plantillas + SVG procedural).

import {
  BIOMES,
  OBJECTS,
  CHARACTERS,
  RARITIES,
  STAT_LABELS,
  AVATAR_SPECIES,
  AVATAR_COLORS,
  AVATAR_ACCESSORIES,
  AVATAR_EXPRESSIONS,
  DEFAULT_NAME,
  getObject,
  getBiome,
  getActiveHero,
  getCharacter,
  DIFFICULTY_DOTS,
} from '../core/config.js';
import { formatNumber, formatDate, escapeHtml, rgbWithAlpha } from './screen-helpers.js';
import { icon, biomeArt } from './art-scenes.js';
import { avatarSvg } from './art-avatar.js';
import { objectSvg } from './art-objects.js';

const BIOME_ACCENTS = { cloud: '#6EC4FF', strawberry: '#FF86AE', star: '#8F73F2' };

// ---------------------------------------------------------------------------
// Piezas reutilizables
// ---------------------------------------------------------------------------
function pageHead({ kicker, kickerIcon = 'sparkles', title, subtitle, extra = '' }) {
  return `
    <header class="page-head">
      <span class="kicker">${icon(kickerIcon)} ${kicker}</span>
      <h1>${title}</h1>
      <p>${subtitle}</p>
      ${extra}
    </header>`;
}

function pips(value, label) {
  let html = '';
  for (let i = 1; i <= 5; i++) html += `<i class="${i <= value ? 'on' : ''}"></i>`;
  return `<span class="pips" role="img" aria-label="${label}: ${value} de 5">${html}</span>`;
}

function statRows(obj) {
  return `<div class="object-stats">
    ${Object.entries(STAT_LABELS)
      .map(([key, label]) => {
        const v = obj.stats[key] || 1;
        return `<div class="stat-line" style="--v:${v * 20}%">
          <span class="stat-name">${label}</span>
          <span class="stat-track"><span class="stat-fill"></span></span>
          <span class="stat-num">${v}</span>
        </div>`;
      })
      .join('')}
  </div>`;
}

function rarityPill(rarityId) {
  const r = RARITIES[rarityId] || RARITIES.comun;
  return `<span class="rarity-pill rarity-${r.id}">${icon('sparkles')} ${r.name}</span>`;
}

function activeHeroBar(ctx) {
  const state = ctx.store.state;
  const hero = getActiveHero(state);
  const btnLabel = hero.kind === 'avatar' ? 'Editar avatar' : 'Cambiar personaje';
  return `
    <div class="active-hero-bar glass-card">
      <div class="active-hero-avatar">${avatarSvg(hero.avatar)}</div>
      <div class="active-hero-text">
        <span class="mini-label">Juegas como</span>
        <strong>${escapeHtml(hero.name)}</strong>
        <span class="active-hero-skill">${icon('sparkles')} ${escapeHtml(hero.skillShort)}${hero.kind === 'avatar' ? ' · sin habilidad extra' : ''}</span>
      </div>
      <button class="btn btn-soft btn-sm" data-nav="${hero.kind === 'avatar' ? 'profile' : 'collection'}">${icon('edit')} ${btnLabel}</button>
    </div>`;
}

// ---------------------------------------------------------------------------
// INICIO
// ---------------------------------------------------------------------------
function homeScreen(ctx) {
  const state = ctx.store.state;
  const hero = getActiveHero(state);
  const selected = getBiome(state.selectedBiome);
  const bestScore = Math.max(0, ...BIOMES.map((b) => state.biomeStats[b.id]?.bestScore || 0));
  const html = `
    <section class="page home-page">
      <div class="home-hero">
        <div class="hero-copy">
          <div class="signature-pill">${icon('sparkles')} Idea original y diseño: <strong>Natalia</strong></div>
          <h1 class="logo" aria-label="Nanolu">
            <span class="l1">Na</span><span class="l2">no</span><span class="l3">lu</span>
            <svg class="logo-spark" viewBox="0 0 40 40" aria-hidden="true"><path d="M20 2c1.8 9.5 4.5 12.2 14 14-9.5 1.8-12.2 4.5-14 14-1.8-9.5-4.5-12.2-14-14C15.5 14.2 18.2 11.5 20 2Z" fill="#FFE27A" stroke="#51365F" stroke-width="2.6" stroke-linejoin="round"/></svg>
          </h1>
          <p class="hero-tagline">Escala la montaña, abre tu caja misteriosa y <strong>desciende a toda velocidad</strong>.</p>
          <div class="hero-actions">
            <button class="btn btn-primary btn-xl" data-action="quick-play">
              ${icon('play')}
              <span class="btn-stack"><span>¡Jugar ahora!</span><small>${escapeHtml(selected.shortName)} · ${selected.difficulty}</small></span>
            </button>
            <button class="btn btn-ghost btn-xl" data-nav="profile">${icon('user')} Crear mi avatar</button>
          </div>
          <div class="hero-chips">
            <span class="chip">${icon('mountain')} 3 montañas</span>
            <span class="chip">${icon('box')} ${OBJECTS.length} objetos</span>
            <span class="chip">${icon('sparkles')} 100% kawaii</span>
          </div>
        </div>

        <div class="hero-stage" aria-label="Vista previa de tu personaje">
          <div class="stage-sun"></div>
          <div class="stage-cloud c1"></div>
          <div class="stage-cloud c2"></div>
          <div class="stage-cloud c3"></div>
          <div class="stage-cloud c4"></div>
          <div class="stage-arch"></div>
          <div class="stage-spark s1">✦</div>
          <div class="stage-spark s2">✧</div>
          <div class="stage-spark s3">✦</div>
          <div class="stage-spark s4">✧</div>
          <div class="stage-character">${avatarSvg(hero.avatar, { className: 'hero-avatar' })}</div>
          <div class="stage-namecard">
            <span class="mini-label">${hero.kind === 'friend' ? 'Tu amiga' : 'Tu avatar'}</span>
            <strong>${escapeHtml(hero.name)}</strong>
            <em>${escapeHtml(hero.skillShort)}</em>
          </div>
        </div>
      </div>

      <div class="home-lower">
        <div class="how-card glass-card">
          <div class="section-head">
            <h2>${icon('sparkles')} Una aventura en 3 fases</h2>
            <span>Una partida dura poquito… ¡y engancha muchísimo!</span>
          </div>
          <div class="how-steps">
            <div class="how-step">
              <span class="how-num n1">1</span>
              <div><strong>Escala</strong><p>Salta entre nubes, rocas y estrellas. Recoge fresas y corazones para que no se agote tu energía.</p></div>
            </div>
            <div class="how-step">
              <span class="how-num n2">2</span>
              <div><strong>Abre tu caja</strong><p>En la cima te esperan 3 cajas misteriosas. ¡Elige una y descubre tu vehículo de descenso!</p></div>
            </div>
            <div class="how-step">
              <span class="how-num n3">3</span>
              <div><strong>Desciende</strong><p>Esquiva obstáculos, salta rampas, haz piruetas y recoge todas las monedas doradas que puedas.</p></div>
            </div>
          </div>
          <div class="controls-strip" aria-label="Controles del juego">
            <span class="control-chip">${icon('move')}<span><strong>En el móvil:</strong> joystick ← → moverte · ↑ saltar · ↓ deslizarte</span></span>
            <span class="control-chip">${icon('play')}<span><strong>En el ordenador:</strong> flechas ← → · ESPACIO saltar · ↓ deslizarte · ESC pausa</span></span>
          </div>
        </div>

        <div class="quick-stats glass-card">
          <div class="section-head"><h2>${icon('trophy')} Tu aventura</h2></div>
          <div class="stat-tiles">
            <div class="stat-tile"><strong>${formatNumber(state.totalRuns)}</strong><span>Aventuras</span></div>
            <div class="stat-tile"><strong>${state.discoveredObjects.length}<small>/${OBJECTS.length}</small></strong><span>Objetos</span></div>
            <div class="stat-tile"><strong>${formatNumber(bestScore)}</strong><span>Mejor puntuación</span></div>
          </div>
          <button class="btn btn-soft btn-block" data-nav="mountains">${icon('mountain')} Ver montañas y récords</button>
        </div>
      </div>

      <footer class="home-footer">
        <p class="footer-love">Hecho con mucho amor y purpurina para <strong>Natalia</strong>.</p>
        <p class="credit">Idea original y diseño: Natalia · Canvas 2D, SVG y Web Audio · Sin imágenes externas</p>
      </footer>
    </section>`;

  return {
    html,
    mount(root) {
      root.querySelector('[data-action="quick-play"]')?.addEventListener('click', () => {
        ctx.startGame(ctx.store.state.selectedBiome);
      });
    },
  };
}

// ---------------------------------------------------------------------------
// MONTAÑAS
// ---------------------------------------------------------------------------
function rankingBlock(ctx) {
  const { ranking, playerName, lastRunId } = ctx.store.state;
  if (!ranking.length) {
    return `<div class="empty-state">
      <div class="empty-art">${icon('trophy')}</div>
      <strong>Aún no hay récords…</strong>
      <p>¡Sé la primera persona en conquistar Nanolu! Tu nombre aparecerá aquí.</p>
    </div>`;
  }
  const rows = ranking
    .map((r, i) => {
      const biome = getBiome(r.biomeId);
      const obj = getObject(r.objectId);
      const rank = i + 1;
      const medal = rank === 1 ? 'gold' : rank === 2 ? 'silver' : rank === 3 ? 'bronze' : '';
      const isMe = r.name === playerName;
      const charLabel = r.characterId === 'avatar' ? 'Tu avatar' : r.characterName;
      return `<li class="rank-row ${medal ? `is-${medal}` : ''} ${isMe ? 'is-me' : ''} ${r.id === lastRunId ? 'is-last' : ''}">
        <span class="rank-num">${rank <= 3 ? icon('crown') : rank}</span>
        <span class="rank-who">
          <strong>${escapeHtml(r.name)}${isMe ? ' <em>tú</em>' : ''}</strong>
          <small>${escapeHtml(charLabel)} · ${escapeHtml(biome.shortName)} · ${escapeHtml(obj ? obj.name : 'Objeto')}</small>
        </span>
        <span class="rank-score"><strong>${formatNumber(r.score)}</strong><small>${formatNumber(r.coins)} ${icon('coin')} · ${formatDate(r.date)}</small></span>
      </li>`;
    })
    .join('');
  return `<ol class="ranking-list">${rows}</ol>`;
}

function mountainsScreen(ctx) {
  const state = ctx.store.state;
  const cards = BIOMES.map((b) => {
    const unlocked = state.unlockedBiomes.includes(b.id);
    const selected = state.selectedBiome === b.id;
    const stats = state.biomeStats[b.id] || { bestScore: 0, summits: 0, bestCoins: 0 };
    const accent = BIOME_ACCENTS[b.id] || '#FF9EC7';
    const dots = DIFFICULTY_DOTS[b.diffLevel] || '●○○';
    return `
      <article class="biome-card ${unlocked ? '' : 'is-locked'} ${selected ? 'is-selected' : ''}" style="--biome-accent:${accent}" data-biome-card="${b.id}">
        <div class="biome-art">
          ${biomeArt(b.id)}
          <span class="diff-badge">${icon('mountain')} ${b.difficulty} <em>${dots}</em></span>
          ${selected ? `<span class="chosen-badge">${icon('check')} Elegida</span>` : ''}
          ${unlocked ? `<span class="biome-order">Montaña ${b.order} de 3</span>` : `<span class="lock-round">${icon('lock')}</span>`}
        </div>
        <div class="biome-body">
          <h2>${b.name}</h2>
          <p class="biome-tagline">${b.tagline}</p>
          <p class="biome-desc">${b.description}</p>
          <div class="biome-stats">
            <div><span>Récord</span><strong>${formatNumber(stats.bestScore)}</strong></div>
            <div><span>Cimas</span><strong>${formatNumber(stats.summits)}</strong></div>
            <div><span>Altura</span><strong>${Math.round(b.climb.height / 10)} m</strong></div>
            <div><span>Bajada</span><strong>${b.descent.distance} m</strong></div>
          </div>
          ${
            unlocked
              ? `<button class="btn ${selected ? 'btn-primary' : 'btn-soft'} btn-block" data-action="play-biome" data-biome="${b.id}">${icon('play')} ${selected ? '¡Jugar ahora!' : 'Elegir y jugar'}</button>`
              : `<div class="lock-box">${icon('lock')}<div><strong>Montaña bloqueada</strong><span>${b.unlockText}</span></div></div>`
          }
        </div>
      </article>`;
  }).join('');

  const html = `
    <section class="page mountains-page">
      ${pageHead({
        kicker: 'Explora y elige',
        kickerIcon: 'mountain',
        title: 'Montañas de Nanolu',
        subtitle: 'Tres cimas, tres ambientes y un mismo objetivo: ¡llegar arriba y bajar con estilo!',
      })}
      ${activeHeroBar(ctx)}
      <div class="biome-grid">${cards}</div>
      <section class="ranking-card glass-card">
        <div class="section-head">
          <h2>${icon('trophy')} Salón de la fama local</h2>
          <span>Los mejores récords guardados en este dispositivo</span>
        </div>
        ${rankingBlock(ctx)}
      </section>
      <p class="page-footnote">${icon('sparkles')} Completa una bajada para desbloquear la siguiente montaña. Las monedas se ganan descendiendo.</p>
    </section>`;

  return {
    html,
    mount(root) {
      root.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-action="play-biome"]');
        if (!btn) return;
        ctx.startGame(btn.dataset.biome);
      });
    },
  };
}

// ---------------------------------------------------------------------------
// TIENDA
// ---------------------------------------------------------------------------
function friendCard(ctx, c) {
  const state = ctx.store.state;
  const owned = state.unlockedCharacters.includes(c.id);
  const active = state.activeCharacter === c.id;
  const canAfford = state.coins >= c.price;
  const missing = Math.max(0, c.price - state.coins);

  let action = '';
  if (owned && active) {
    action = `<button class="btn btn-done btn-block" type="button" disabled>${icon('check')} En uso</button>`;
  } else if (owned) {
    action = `<button class="btn btn-primary btn-block" type="button" data-action="use-character" data-id="${c.id}">${icon('sparkles')} Usar a ${escapeHtml(c.name.split(' ')[0])}</button>`;
  } else {
    action = `
      <button class="btn btn-gold btn-block" type="button" data-action="unlock-character" data-id="${c.id}" ${canAfford ? '' : 'disabled'}>
        ${icon('coin')} ${formatNumber(c.price)} monedas · Desbloquear
      </button>
      ${canAfford ? '' : `<span class="price-hint">Te faltan ${formatNumber(missing)} monedas. ¡A bajar la montaña!</span>`}`;
  }

  return `
    <article class="friend-card ${active ? 'is-active' : ''} ${owned ? 'is-owned' : 'is-locked-card'}" style="--accent:${c.accent}">
      <div class="friend-art">
        <div class="friend-blob"></div>
        ${avatarSvg(c.avatar, { className: `friend-avatar ${owned ? '' : 'is-silhouette'}` })}
        ${active ? `<span class="in-use">${icon('check')} En uso</span>` : ''}
        ${owned ? '' : `<span class="friend-lock">${icon('lock')}</span>`}
      </div>
      <div class="friend-info">
        <h2>${c.name}</h2>
        <p class="friend-tagline">${c.tagline}</p>
        <div class="skill-pill">${icon('sparkles')} ${c.skillShort}</div>
        <p class="skill-desc">${c.skill}</p>
        <div class="friend-action">${action}</div>
      </div>
    </article>`;
}

function shopScreen(ctx) {
  const state = ctx.store.state;
  const html = `
    <section class="page shop-page">
      ${pageHead({
        kicker: 'Tienda Kawaii Friends',
        kickerIcon: 'bag',
        title: 'Amigos con poderes',
        subtitle: 'Úsalos en tu próxima aventura. Cada amigo tiene una habilidad pasiva que te ayuda a escalar o a bajar más lejos.',
      })}
      <div class="shop-banner glass-card">
        <div class="shop-banner-text">
          <span class="mini-label">Tu cartera</span>
          <strong>${formatNumber(state.coins)} monedas</strong>
          <span>Gana monedas recogiendo durante la bajada, haciendo piruetas y llegando a la meta.</span>
        </div>
        <div class="shop-banner-actions">
          <span class="shop-coin-big">${icon('coin')}</span>
          <button class="btn btn-soft btn-sm" data-nav="collection">${icon('book')} Ver mi álbum</button>
        </div>
      </div>
      <div class="friends-grid">
        ${CHARACTERS.map((c) => friendCard(ctx, c)).join('')}
      </div>
      <div class="avatar-cta glass-card">
        <div class="avatar-cta-art">${avatarSvg(state.avatar)}</div>
        <div class="avatar-cta-text">
          <h2>¿Prefieres ser tú?</h2>
          <p>Tu avatar personalizado es gratis y siempre está disponible. Cámbiale el color, el accesorio y la carita cuando quieras.</p>
        </div>
        <button class="btn btn-primary" data-nav="profile">${icon('edit')} Crear mi avatar</button>
      </div>
    </section>`;

  return {
    html,
    mount(root) {
      root.addEventListener('click', (e) => {
        const unlockBtn = e.target.closest('[data-action="unlock-character"]');
        if (unlockBtn) {
          const id = unlockBtn.dataset.id;
          const hero = getCharacter(id);
          const res = ctx.store.unlockCharacter(id);
          if (res.ok) {
            ctx.store.setActiveCharacter(id);
            ctx.audio.play('unlock');
            ctx.toast(`¡${hero.name} se ha unido a tu equipo! Ya es tu personaje.`, 'success');
            ctx.rerender();
          } else if (res.reason === 'coins') {
            ctx.toast(`Te faltan ${formatNumber(res.missing)} monedas para ${hero.name}.`, 'error');
          } else if (res.reason === 'owned') {
            ctx.rerender();
          }
          return;
        }
        const useBtn = e.target.closest('[data-action="use-character"]');
        if (useBtn) {
          const id = useBtn.dataset.id;
          const hero = getCharacter(id);
          if (ctx.store.setActiveCharacter(id)) {
            ctx.toast(`${hero.name} está lista para la aventura.`, 'success');
            ctx.rerender();
          }
        }
      });
    },
  };
}

// ---------------------------------------------------------------------------
// ÁLBUM / COLECCIÓN
// ---------------------------------------------------------------------------
function collectionFriendsTab(ctx) {
  const state = ctx.store.state;
  const hero = getActiveHero(state);
  const avatarActive = state.activeCharacter === 'avatar';
  const cards = CHARACTERS.map((c) => {
    const owned = state.unlockedCharacters.includes(c.id);
    const active = state.activeCharacter === c.id;
    let action = '';
    if (owned && active) {
      action = `<span class="owned-badge in-use-badge">${icon('check')} En uso</span>`;
    } else if (owned) {
      action = `<button class="btn btn-primary btn-sm btn-block" data-action="use-character" data-id="${c.id}">Usar</button>`;
    } else {
      action = `<button class="btn btn-soft btn-sm btn-block" data-nav="shop">${icon('lock')} Conseguir en la tienda</button>`;
    }
    return `
      <article class="album-card ${owned ? '' : 'is-missing'} ${active ? 'is-active' : ''}" style="--accent:${c.accent}">
        <div class="album-art" style="background:${rgbWithAlpha(c.accent, 0.28)}">
          ${avatarSvg(c.avatar, { className: `album-avatar ${owned ? '' : 'is-silhouette'}` })}
          ${owned ? `<span class="owned-badge">${icon('check')} En tu álbum</span>` : `<span class="friend-lock">${icon('lock')}</span>`}
        </div>
        <div class="album-info">
          <h3>${c.name}</h3>
          <p class="album-sub">${owned ? c.tagline : 'Todavía no está en tu colección.'}</p>
          <div class="skill-pill">${icon('sparkles')} ${c.skillShort}</div>
          <div class="album-action">${action}</div>
        </div>
      </article>`;
  }).join('');

  return `
    <div class="album-grid">
      <article class="album-card is-custom ${avatarActive ? 'is-active' : ''}" style="--accent:#FFB7D5">
        <div class="album-art" style="background:rgba(255,183,213,.3)">
          ${avatarSvg(state.avatar, { className: 'album-avatar' })}
          <span class="owned-badge">${icon('sparkles')} Hecho por ti</span>
        </div>
        <div class="album-info">
          <h3>${escapeHtml(state.playerName)} <small>· Tu avatar</small></h3>
          <p class="album-sub">${AVATAR_SPECIES.find((s) => s.id === state.avatar.species)?.name || 'Animalito'} · ${AVATAR_ACCESSORIES.find((a) => a.id === state.avatar.accessory)?.name || ''}</p>
          <div class="skill-pill">${icon('sparkles')} Personaje personalizado</div>
          <div class="album-action">
            ${
              avatarActive
                ? `<span class="owned-badge in-use-badge">${icon('check')} En uso</span><button class="btn btn-soft btn-sm" data-nav="profile">${icon('edit')} Editar</button>`
                : `<button class="btn btn-primary btn-sm btn-block" data-action="use-avatar">${icon('sparkles')} Usar mi avatar</button>`
            }
          </div>
        </div>
      </article>
      ${cards}
    </div>`;
}

function collectionObjectsTab(ctx) {
  const state = ctx.store.state;
  const total = OBJECTS.length;
  const found = state.discoveredObjects.length;
  const cards = OBJECTS.map((o) => {
    const owned = state.discoveredObjects.includes(o.id);
    const r = RARITIES[o.rarity];
    const count = state.objectCounts[o.id] || 0;
    if (!owned) {
      return `
        <article class="object-card is-missing rarity-${r.id}">
          <div class="object-art">
            ${objectSvg(o.id)}
            <span class="object-veil">?</span>
          </div>
          <div class="object-info">
            <span class="rarity-pill rarity-mystery">${icon('lock')} Objeto misterioso</span>
            <h3>¿???</h3>
            <p class="object-desc">Abre cajas misteriosas en la cima para descubrirlo.</p>
          </div>
        </article>`;
    }
    return `
      <article class="object-card rarity-${r.id}" style="--rarity:${r.color};--rarity-bg:${r.bg};--rarity-border:${r.border}">
        <div class="object-art">
          ${rarityPill(o.rarity)}
          ${objectSvg(o.id)}
          <span class="object-count">x${formatNumber(count)}</span>
        </div>
        <div class="object-info">
          <h3>${o.name}</h3>
          <p class="object-desc">${o.desc}</p>
          ${statRows(o)}
          <span class="object-mult">${icon('coin')} Monedas x${Number(r.mult.toFixed(2))} al bajar</span>
        </div>
      </article>`;
  }).join('');

  return `
    <div class="album-progress glass-card">
      <div class="album-progress-text">
        <strong>${found} de ${total} objetos descubiertos</strong>
        <span>Cada caja de la cima guarda un objeto sorpresa. ¡Los legendarios son súper raros!</span>
      </div>
      <div class="progress-track"><span style="width:${Math.round((found / total) * 100)}%"></span></div>
    </div>
    <div class="objects-grid">${cards}</div>`;
}

function collectionAvatarTab(ctx) {
  const state = ctx.store.state;
  const a = state.avatar;
  const active = state.activeCharacter === 'avatar';
  const rows = [
    ['Especie', AVATAR_SPECIES.find((s) => s.id === a.species)?.name || '—'],
    ['Color', AVATAR_COLORS.find((c) => c.value === a.color)?.name || 'Personalizado'],
    ['Accesorio', AVATAR_ACCESSORIES.find((x) => x.id === a.accessory)?.name || '—'],
    ['Expresión', AVATAR_EXPRESSIONS.find((x) => x.id === a.expression)?.name || '—'],
  ];
  return `
    <div class="avatar-sheet glass-card">
      <div class="avatar-sheet-art">
        <div class="avatar-sheet-blob"></div>
        ${avatarSvg(a, { className: 'sheet-avatar' })}
      </div>
      <div class="avatar-sheet-info">
        <span class="mini-label">Tu personaje personalizado</span>
        <h2>${escapeHtml(state.playerName)}</h2>
        <p>Este avatar aparece en la montaña, en las celebraciones de la cima y en tu ranking local.</p>
        <dl class="avatar-facts">
          ${rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}
        </dl>
        <div class="avatar-sheet-actions">
          <button class="btn btn-ghost" data-nav="profile">${icon('edit')} Editar mi avatar</button>
          ${
            active
              ? `<span class="owned-badge in-use-badge">${icon('check')} En uso</span>`
              : `<button class="btn btn-primary" data-action="use-avatar">${icon('sparkles')} Usar mi avatar</button>`
          }
        </div>
      </div>
    </div>`;
}

function collectionScreen(ctx) {
  const tab = ctx.ui.collectionTab || 'friends';
  const state = ctx.store.state;
  const tabs = [
    { id: 'friends', label: 'Personajes', icon: 'user', count: state.unlockedCharacters.length + 1 },
    { id: 'objects', label: 'Objetos misteriosos', icon: 'box', count: OBJECTS.length },
    { id: 'avatar', label: 'Mi avatar', icon: 'sparkles', count: null },
  ];
  const content =
    tab === 'objects' ? collectionObjectsTab(ctx) : tab === 'avatar' ? collectionAvatarTab(ctx) : collectionFriendsTab(ctx);

  const html = `
    <section class="page collection-page">
      ${pageHead({
        kicker: 'Álbum de recuerdos',
        kickerIcon: 'book',
        title: 'Tu colección',
        subtitle: 'Tus amigos, tu avatar y todos los objetos misteriosos que han pasado por tus manos.',
      })}
      <div class="collection-tabs" role="tablist" aria-label="Secciones de la colección">
        ${tabs
          .map(
            (t) => `<button type="button" role="tab" aria-selected="${tab === t.id}" class="collection-tab ${tab === t.id ? 'is-active' : ''}" data-action="collection-tab" data-tab="${t.id}">
              ${icon(t.icon)} <span>${t.label}</span>${t.count !== null ? `<em>${state.discoveredObjects.length && t.id === 'objects' ? `${state.discoveredObjects.length}/` : ''}${t.count}</em>` : ''}
            </button>`
          )
          .join('')}
      </div>
      <div class="collection-content tab-${tab}">
        ${content}
      </div>
    </section>`;

  return {
    html,
    mount(root) {
      root.addEventListener('click', (e) => {
        const tabBtn = e.target.closest('[data-action="collection-tab"]');
        if (tabBtn) {
          ctx.ui.collectionTab = tabBtn.dataset.tab;
          ctx.rerender();
          return;
        }
        const useBtn = e.target.closest('[data-action="use-character"]');
        if (useBtn) {
          const hero = getCharacter(useBtn.dataset.id);
          if (ctx.store.setActiveCharacter(useBtn.dataset.id)) {
            ctx.toast(`${hero.name} será tu personaje en la próxima aventura.`, 'success');
            ctx.rerender();
          }
          return;
        }
        if (e.target.closest('[data-action="use-avatar"]')) {
          ctx.store.setActiveCharacter('avatar');
          ctx.toast(`¡${ctx.store.state.playerName} vuelve a la acción!`, 'success');
          ctx.rerender();
        }
      });
    },
  };
}

// ---------------------------------------------------------------------------
// PERFIL / CREADOR DE AVATAR
// ---------------------------------------------------------------------------
function profileOptionsHtml(draft) {
  const a = draft.avatar;
  const species = AVATAR_SPECIES.map(
    (sp) => `
      <button type="button" class="opt-card ${a.species === sp.id ? 'is-picked' : ''}" data-species="${sp.id}" aria-pressed="${a.species === sp.id}" title="${sp.name}">
        <span class="opt-avatar">${avatarSvg({ ...a, species: sp.id }, { className: 'opt-svg' })}</span>
        <span class="opt-name">${sp.emoji} ${sp.name}</span>
      </button>`
  ).join('');

  const colors = AVATAR_COLORS.map(
    (c) => `
      <button type="button" class="swatch ${a.color.toLowerCase() === c.value.toLowerCase() ? 'is-picked' : ''}" data-color="${c.value}" style="--sw:${c.value}" aria-label="Color ${c.name}" aria-pressed="${a.color.toLowerCase() === c.value.toLowerCase()}" title="${c.name}">
        <span class="swatch-dot"></span>
        <span class="swatch-check">${icon('check')}</span>
      </button>`
  ).join('');

  const accessories = AVATAR_ACCESSORIES.map(
    (ac) => `
      <button type="button" class="opt-card ${a.accessory === ac.id ? 'is-picked' : ''}" data-accessory="${ac.id}" aria-pressed="${a.accessory === ac.id}">
        <span class="opt-avatar">${avatarSvg({ ...a, accessory: ac.id }, { className: 'opt-svg' })}</span>
        <span class="opt-name">${ac.name}</span>
      </button>`
  ).join('');

  const expressions = AVATAR_EXPRESSIONS.map(
    (ex) => `
      <button type="button" class="opt-card ${a.expression === ex.id ? 'is-picked' : ''}" data-expression="${ex.id}" aria-pressed="${a.expression === ex.id}">
        <span class="opt-avatar">${avatarSvg({ ...a, expression: ex.id }, { className: 'opt-svg' })}</span>
        <span class="opt-name">${ex.name}</span>
      </button>`
  ).join('');

  return { species, colors, accessories, expressions };
}

function profileScreen(ctx) {
  const state = ctx.store.state;
  if (!ctx.ui.profileDraft) {
    ctx.ui.profileDraft = { name: state.playerName, avatar: { ...state.avatar } };
  }
  const draft = ctx.ui.profileDraft;
  const opt = profileOptionsHtml(draft);
  const previewName = draft.name.trim() || DEFAULT_NAME;

  const html = `
    <section class="page profile-page">
      ${pageHead({
        kicker: 'Tu perfil',
        kickerIcon: 'user',
        title: 'Crea tu avatar',
        subtitle: 'Elige cómo quieres ser en Nanolu. Tu nombre saldrá en el marcador, en la cima y en el ranking local.',
      })}
      <div class="creator-layout">
        <aside class="creator-preview glass-card">
          <div class="preview-stage">
            <div class="preview-sun"></div>
            <div class="preview-cloud pc1"></div>
            <div class="preview-cloud pc2"></div>
            <div class="preview-spark ps1">✦</div>
            <div class="preview-spark ps2">✧</div>
            <div id="avatarPreview" class="preview-avatar">${avatarSvg(draft.avatar, { className: 'creator-avatar' })}</div>
          </div>
          <div class="preview-caption">
            <span class="mini-label">Vista previa</span>
            <strong id="previewName">${escapeHtml(previewName)}</strong>
            <p>Así te verás en la montaña, en las cajas misteriosas y en el ranking.</p>
          </div>
          <button type="button" class="btn btn-soft btn-block" data-action="random-avatar">${icon('shuffle')} Sorpréndeme</button>
        </aside>

        <form class="creator-form glass-card" id="profileForm" novalidate autocomplete="off">
          <div class="form-group">
            <label class="form-label" for="playerName">Tu nombre <span>hasta 14 letras</span></label>
            <input id="playerName" class="name-input" type="text" maxlength="14" value="${escapeHtml(draft.name)}" placeholder="Ej: Natalia" autocomplete="off" spellcheck="false" aria-describedby="nameHint">
            <p class="field-hint" id="nameHint">Un guiño especial: si lo dejas vacío, te llamaremos <strong>Natalia</strong>. 💕</p>
          </div>

          <fieldset class="form-group">
            <legend>1 · Elige tu especie</legend>
            <div class="option-grid option-grid-species" id="speciesOptions">${opt.species}</div>
          </fieldset>

          <fieldset class="form-group">
            <legend>2 · Color pastel</legend>
            <div class="swatch-grid" id="colorOptions">${opt.colors}</div>
          </fieldset>

          <fieldset class="form-group">
            <legend>3 · Accesorio de cabeza</legend>
            <div class="option-grid option-grid-4" id="accessoryOptions">${opt.accessories}</div>
          </fieldset>

          <fieldset class="form-group">
            <legend>4 · Expresión facial</legend>
            <div class="option-grid option-grid-3" id="expressionOptions">${opt.expressions}</div>
          </fieldset>

          <div class="creator-actions">
            <button type="submit" class="btn btn-primary btn-xl btn-block">${icon('check')} ¡Guardar y usar mi avatar!</button>
            <p class="save-note">${icon('heart')} Se guarda automáticamente en este dispositivo.</p>
          </div>
        </form>
      </div>

      <section class="profile-extra glass-card">
        <div class="profile-extra-text">
          <h2>${icon('sparkles')} Un detalle muy especial</h2>
          <p><strong>Nanolu</strong> nació de una idea original y del diseño de <strong>Natalia</strong>, una artista de 8 años. Su firma aparece en la pantalla de inicio y en cada aventura.</p>
        </div>
        <div class="profile-danger">
          <span class="mini-label">Zona de cuidado</span>
          <button type="button" class="btn btn-danger-soft btn-sm" data-action="reset-progress">${icon('trash')} Reiniciar todo mi progreso</button>
        </div>
      </section>
    </section>`;

  return {
    html,
    mount(root, c) {
      const draft = c.ui.profileDraft;
      const input = root.querySelector('#playerName');
      const preview = root.querySelector('#avatarPreview');
      const previewName = root.querySelector('#previewName');
      const form = root.querySelector('#profileForm');

      const imageFor = (key, item) => {
        if (key === 'species') return avatarSvg({ ...draft.avatar, species: item.id }, { className: 'opt-svg' });
        if (key === 'accessory') return avatarSvg({ ...draft.avatar, accessory: item.id }, { className: 'opt-svg' });
        if (key === 'expression') return avatarSvg({ ...draft.avatar, expression: item.id }, { className: 'opt-svg' });
        return '';
      };

      const paint = ({ rebuild = true, resetInput = false } = {}) => {
        // Al reconstruir las rejillas se pierde el foco: lo restauramos en
        // el mismo botón para poder seguir con teclado.
        const active = document.activeElement;
        const focusKey = active && root.contains(active)
          ? ['species', 'color', 'accessory', 'expression'].find((k) => active.dataset && active.dataset[k])
          : null;
        const focusVal = focusKey ? active.dataset[focusKey] : null;
        if (rebuild) {
          root.querySelector('#speciesOptions').innerHTML = AVATAR_SPECIES.map(
            (sp) => `<button type="button" class="opt-card ${draft.avatar.species === sp.id ? 'is-picked' : ''}" data-species="${sp.id}" aria-pressed="${draft.avatar.species === sp.id}" title="${sp.name}">
              <span class="opt-avatar">${imageFor('species', sp)}</span><span class="opt-name">${sp.emoji} ${sp.name}</span></button>`
          ).join('');
          root.querySelector('#colorOptions').innerHTML = AVATAR_COLORS.map(
            (col) => `<button type="button" class="swatch ${draft.avatar.color.toLowerCase() === col.value.toLowerCase() ? 'is-picked' : ''}" data-color="${col.value}" style="--sw:${col.value}" aria-label="Color ${col.name}" aria-pressed="${draft.avatar.color.toLowerCase() === col.value.toLowerCase()}" title="${col.name}">
              <span class="swatch-dot"></span><span class="swatch-check">${icon('check')}</span></button>`
          ).join('');
          root.querySelector('#accessoryOptions').innerHTML = AVATAR_ACCESSORIES.map(
            (ac) => `<button type="button" class="opt-card ${draft.avatar.accessory === ac.id ? 'is-picked' : ''}" data-accessory="${ac.id}" aria-pressed="${draft.avatar.accessory === ac.id}">
              <span class="opt-avatar">${imageFor('accessory', ac)}</span><span class="opt-name">${ac.name}</span></button>`
          ).join('');
          root.querySelector('#expressionOptions').innerHTML = AVATAR_EXPRESSIONS.map(
            (ex) => `<button type="button" class="opt-card ${draft.avatar.expression === ex.id ? 'is-picked' : ''}" data-expression="${ex.id}" aria-pressed="${draft.avatar.expression === ex.id}">
              <span class="opt-avatar">${imageFor('expression', ex)}</span><span class="opt-name">${ex.name}</span></button>`
          ).join('');
        }
        if (resetInput) input.value = draft.name;
        preview.innerHTML = avatarSvg(draft.avatar, { className: 'creator-avatar' });
        previewName.textContent = draft.name.trim() || DEFAULT_NAME;
        if (focusKey) {
          const again = root.querySelector(`[data-${focusKey}="${focusVal}"]`);
          if (again) again.focus({ preventScroll: true });
        }
      };

      input.addEventListener('input', () => {
        draft.name = input.value.slice(0, 14);
        previewName.textContent = draft.name.trim() || DEFAULT_NAME;
      });

      root.addEventListener('click', (e) => {
        const sp = e.target.closest('[data-species]');
        if (sp) {
          draft.avatar.species = sp.dataset.species;
          paint();
          return;
        }
        const col = e.target.closest('[data-color]');
        if (col) {
          draft.avatar.color = col.dataset.color;
          paint();
          return;
        }
        const ac = e.target.closest('[data-accessory]');
        if (ac) {
          draft.avatar.accessory = ac.dataset.accessory;
          paint();
          return;
        }
        const ex = e.target.closest('[data-expression]');
        if (ex) {
          draft.avatar.expression = ex.dataset.expression;
          paint();
          return;
        }
        if (e.target.closest('[data-action="random-avatar"]')) {
          const randomItem = (arr) => arr[Math.floor(Math.random() * arr.length)];
          const spPick = randomItem(AVATAR_SPECIES.filter((s) => s.id !== draft.avatar.species)) || randomItem(AVATAR_SPECIES);
          const colPick = randomItem(AVATAR_COLORS.filter((x) => x.value.toLowerCase() !== draft.avatar.color.toLowerCase())) || randomItem(AVATAR_COLORS);
          draft.avatar = {
            species: spPick.id,
            color: colPick.value,
            accessory: randomItem(AVATAR_ACCESSORIES).id,
            expression: randomItem(AVATAR_EXPRESSIONS).id,
          };
          c.audio.play('berry');
          paint({ resetInput: false });
          return;
        }
        if (e.target.closest('[data-action="reset-progress"]')) {
          c.confirm({
            title: '¿Reiniciar todo el progreso?',
            message: 'Se borrarán tus monedas, amigos desbloqueados, montañas, objetos del álbum y récords. Tu avatar y tu nombre se conservarán como al principio. Esta acción no se puede deshacer.',
            confirmText: 'Sí, reiniciar todo',
            cancelText: 'Mejor no',
            danger: true,
            onConfirm: () => {
              c.store.resetProgress();
              c.ui.profileDraft = { name: c.store.state.playerName, avatar: { ...c.store.state.avatar } };
              c.ui.collectionTab = 'friends';
              c.toast('Progreso reiniciado. ¡A vivir una nueva aventura!', 'info');
              c.navigate('home');
            },
          });
        }
      });

      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const cleanName = input.value.trim().slice(0, 14) || DEFAULT_NAME;
        c.store.saveProfile(cleanName, draft.avatar);
        c.ui.profileDraft = { name: c.store.state.playerName, avatar: { ...c.store.state.avatar } };
        c.audio.play('unlock');
        c.toast(`¡Listo, ${c.store.state.playerName}! Tu avatar está preparado para la aventura.`, 'success');
        c.navigate('home');
      });
    },
  };
}

export const SCREENS = {
  home: homeScreen,
  mountains: mountainsScreen,
  shop: shopScreen,
  collection: collectionScreen,
  profile: profileScreen,
};

export function renderAppScreen(ctx, name) {
  const root = document.getElementById('screen');
  const renderer = SCREENS[name] || SCREENS.home;
  const view = renderer(ctx);
  root.innerHTML = view.html;
  if (view.mount) view.mount(root, ctx);
  return root;
}
