// Persistencia y economía de Nanolu (localStorage con fusión segura de valores).

import {
  STORAGE_KEY,
  DEFAULT_AVATAR,
  DEFAULT_NAME,
  AVATAR_SPECIES,
  AVATAR_ACCESSORIES,
  AVATAR_EXPRESSIONS,
  CHARACTERS,
  OBJECTS,
  BIOMES,
  getBiome,
  getNextBiome,
  getCharacter,
  getObject,
} from './config.js';

function freshBiomeStats() {
  const out = {};
  for (const b of BIOMES) {
    out[b.id] = { bestScore: 0, bestDistance: 0, bestCoins: 0, summits: 0 };
  }
  return out;
}

export function defaultState() {
  return {
    version: 1,
    playerName: DEFAULT_NAME,
    avatar: { ...DEFAULT_AVATAR },
    coins: 0,
    unlockedCharacters: ['michi'],
    activeCharacter: 'avatar',
    unlockedBiomes: ['cloud'],
    selectedBiome: 'cloud',
    biomeStats: freshBiomeStats(),
    discoveredObjects: [],
    objectCounts: {},
    ranking: [],
    lastRunId: null,
    totalRuns: 0,
    totalTricks: 0,
    totalCoinsEarned: 0,
    createdAt: Date.now(),
    muted: false,
  };
}

function safeNumber(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? n : fallback;
}

function normalize(raw) {
  const base = defaultState();
  if (!raw || typeof raw !== 'object') return base;

  const state = { ...base, ...raw };
  state.version = 1;
  state.playerName = typeof raw.playerName === 'string' && raw.playerName.trim()
    ? raw.playerName.trim().slice(0, 16)
    : DEFAULT_NAME;

  // Avatar
  const a = raw.avatar && typeof raw.avatar === 'object' ? raw.avatar : {};
  const speciesIds = AVATAR_SPECIES.map((s) => s.id);
  state.avatar = {
    species: speciesIds.includes(a.species) ? a.species : DEFAULT_AVATAR.species,
    color: typeof a.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(a.color) ? a.color : DEFAULT_AVATAR.color,
    accessory: AVATAR_ACCESSORIES.some((x) => x.id === a.accessory) ? a.accessory : DEFAULT_AVATAR.accessory,
    expression: AVATAR_EXPRESSIONS.some((x) => x.id === a.expression) ? a.expression : DEFAULT_AVATAR.expression,
  };

  // Personajes
  const charIds = CHARACTERS.map((c) => c.id);
  let unlocked = Array.isArray(raw.unlockedCharacters)
    ? raw.unlockedCharacters.filter((id) => charIds.includes(id))
    : [];
  if (!unlocked.includes('michi')) unlocked.unshift('michi');
  state.unlockedCharacters = [...new Set(unlocked)];
  state.activeCharacter =
    raw.activeCharacter === 'avatar' || state.unlockedCharacters.includes(raw.activeCharacter)
      ? raw.activeCharacter
      : 'avatar';

  // Biomas
  const biomeIds = BIOMES.map((b) => b.id);
  let unlockedBiomes = Array.isArray(raw.unlockedBiomes)
    ? raw.unlockedBiomes.filter((id) => biomeIds.includes(id))
    : [];
  if (!unlockedBiomes.includes('cloud')) unlockedBiomes.unshift('cloud');
  state.unlockedBiomes = [...new Set(unlockedBiomes)];
  state.selectedBiome = state.unlockedBiomes.includes(raw.selectedBiome) ? raw.selectedBiome : 'cloud';

  // Estadísticas por bioma
  const stats = freshBiomeStats();
  if (raw.biomeStats && typeof raw.biomeStats === 'object') {
    for (const id of biomeIds) {
      const s = raw.biomeStats[id];
      if (s && typeof s === 'object') {
        stats[id] = {
          bestScore: safeNumber(s.bestScore),
          bestDistance: safeNumber(s.bestDistance),
          bestCoins: safeNumber(s.bestCoins),
          summits: safeNumber(s.summits),
        };
      }
    }
  }
  state.biomeStats = stats;

  // Colección de objetos
  const validObjects = OBJECTS.map((o) => o.id);
  const discovered = Array.isArray(raw.discoveredObjects)
    ? raw.discoveredObjects.filter((id) => validObjects.includes(id))
    : [];
  state.discoveredObjects = [...new Set(discovered)];
  const counts = {};
  if (raw.objectCounts && typeof raw.objectCounts === 'object') {
    for (const id of state.discoveredObjects) {
      counts[id] = Math.max(1, Math.floor(safeNumber(raw.objectCounts[id], 1)));
    }
  }
  state.objectCounts = counts;

  // Ranking local
  const ranking = Array.isArray(raw.ranking) ? raw.ranking : [];
  state.ranking = ranking
    .filter((r) => r && typeof r === 'object' && biomeIds.includes(r.biomeId))
    .map((r) => ({
      id: String(r.id || Math.random().toString(36).slice(2)),
      name: String(r.name || DEFAULT_NAME).slice(0, 16),
      score: safeNumber(r.score),
      coins: safeNumber(r.coins),
      distance: safeNumber(r.distance),
      tricks: safeNumber(r.tricks),
      biomeId: r.biomeId,
      characterId: String(r.characterId || 'avatar'),
      characterName: String(r.characterName || DEFAULT_NAME).slice(0, 24),
      objectId: validObjects.includes(r.objectId) ? r.objectId : OBJECTS[0].id,
      date: safeNumber(r.date, Date.now()),
    }))
    .sort((x, y) => y.score - x.score)
    .slice(0, 10);

  state.coins = Math.floor(safeNumber(raw.coins));
  state.totalRuns = Math.floor(safeNumber(raw.totalRuns));
  state.totalTricks = Math.floor(safeNumber(raw.totalTricks));
  state.totalCoinsEarned = Math.floor(safeNumber(raw.totalCoinsEarned));
  state.createdAt = safeNumber(raw.createdAt, Date.now());
  state.muted = Boolean(raw.muted);
  state.lastRunId = typeof raw.lastRunId === 'string' ? raw.lastRunId : null;
  return state;
}

class Store {
  constructor() {
    this.listeners = new Set();
    this.state = this.load();
  }

  load() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      return normalize(JSON.parse(raw));
    } catch (err) {
      console.warn('[Nanolu] No se pudo leer el guardado; se usará uno nuevo.', err);
      return defaultState();
    }
  }

  save() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch (err) {
      console.warn('[Nanolu] No se pudo guardar la partida (almacenamiento no disponible).', err);
    }
    for (const fn of this.listeners) {
      try {
        fn(this.state);
      } catch (err) {
        console.error(err);
      }
    }
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  update(mutator) {
    mutator(this.state);
    this.save();
  }

  // --- Ajustes -------------------------------------------------------------
  setMuted(muted) {
    this.update((s) => {
      s.muted = Boolean(muted);
    });
  }

  // --- Perfil / avatar ------------------------------------------------------
  saveProfile(name, avatar) {
    const cleanName = String(name || '').trim().slice(0, 16) || DEFAULT_NAME;
    const speciesIds = AVATAR_SPECIES.map((s) => s.id);
    this.update((s) => {
      s.playerName = cleanName;
      s.avatar = {
        species: speciesIds.includes(avatar.species) ? avatar.species : DEFAULT_AVATAR.species,
        color: /^#[0-9a-fA-F]{6}$/.test(avatar.color) ? avatar.color : DEFAULT_AVATAR.color,
        accessory: AVATAR_ACCESSORIES.some((x) => x.id === avatar.accessory) ? avatar.accessory : DEFAULT_AVATAR.accessory,
        expression: AVATAR_EXPRESSIONS.some((x) => x.id === avatar.expression) ? avatar.expression : DEFAULT_AVATAR.expression,
      };
      s.activeCharacter = 'avatar';
    });
  }

  // --- Personajes -----------------------------------------------------------
  setActiveCharacter(id) {
    if (id !== 'avatar' && !this.state.unlockedCharacters.includes(id)) return false;
    this.update((s) => {
      s.activeCharacter = id;
    });
    return true;
  }

  unlockCharacter(id) {
    const hero = getCharacter(id);
    if (!hero) return { ok: false, reason: 'missing' };
    if (this.state.unlockedCharacters.includes(id)) return { ok: false, reason: 'owned' };
    if (this.state.coins < hero.price) {
      return { ok: false, reason: 'coins', missing: hero.price - this.state.coins };
    }
    this.update((s) => {
      s.coins -= hero.price;
      s.unlockedCharacters.push(id);
    });
    return { ok: true, hero };
  }

  // --- Biomas ---------------------------------------------------------------
  isBiomeUnlocked(id) {
    return this.state.unlockedBiomes.includes(id);
  }

  selectBiome(id) {
    if (!this.isBiomeUnlocked(id)) return false;
    this.update((s) => {
      s.selectedBiome = id;
    });
    return true;
  }

  // --- Objetos --------------------------------------------------------------
  /** Registra un objeto como descubierto. Devuelve true si era nuevo. */
  discoverObject(id) {
    const obj = getObject(id);
    if (!obj) return false;
    let isNew = false;
    this.update((s) => {
      if (!s.discoveredObjects.includes(id)) {
        s.discoveredObjects.push(id);
        isNew = true;
      }
      s.objectCounts[id] = (s.objectCounts[id] || 0) + 1;
    });
    return isNew;
  }

  // --- Final de partida -----------------------------------------------------
  completeRun(data) {
    const biome = getBiome(data.biomeId);
    const nextBiome = getNextBiome(biome.id);
    const runId = `run_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    let result = { isNewBest: false, newlyUnlockedBiome: null, rank: 0, objectIsNew: false };

    this.update((s) => {
      const stats = s.biomeStats[biome.id] || { bestScore: 0, bestDistance: 0, bestCoins: 0, summits: 0 };
      result.isNewBest = data.score > stats.bestScore;
      stats.bestScore = Math.max(stats.bestScore, data.score);
      stats.bestDistance = Math.max(stats.bestDistance, data.distanceMeters);
      stats.bestCoins = Math.max(stats.bestCoins, data.totalCoins);
      stats.summits += 1;
      s.biomeStats[biome.id] = stats;

      s.coins += data.totalCoins;
      s.totalCoinsEarned += data.totalCoins;
      s.totalRuns += 1;
      s.totalTricks += data.tricks;

      // El objeto ya se registró en el álbum al abrir la caja; aquí solo nos
      // aseguramos de que esté presente (sin duplicar el contador de apariciones).
      if (!s.discoveredObjects.includes(data.objectId)) {
        s.discoveredObjects.push(data.objectId);
        result.objectIsNew = true;
      }

      // Desbloqueo de la siguiente montaña
      if (nextBiome && !s.unlockedBiomes.includes(nextBiome.id)) {
        s.unlockedBiomes.push(nextBiome.id);
        s.selectedBiome = nextBiome.id;
        result.newlyUnlockedBiome = nextBiome.id;
      }

      const entry = {
        id: runId,
        name: s.playerName || DEFAULT_NAME,
        score: data.score,
        coins: data.totalCoins,
        distance: data.distanceMeters,
        tricks: data.tricks,
        biomeId: biome.id,
        characterId: data.characterId,
        characterName: data.characterName,
        objectId: data.objectId,
        date: Date.now(),
      };
      s.ranking.push(entry);
      s.ranking.sort((a, b) => b.score - a.score);
      // Puesto real aunque la partida quede fuera del top 10 guardado.
      result.rank = s.ranking.findIndex((r) => r.id === runId) + 1;
      s.ranking = s.ranking.slice(0, 10);
      s.lastRunId = runId;
    });

    return result;
  }

  // --- Reinicio -------------------------------------------------------------
  resetProgress() {
    const muted = this.state.muted;
    this.state = defaultState();
    this.state.muted = muted;
    this.save();
  }
}

export const store = new Store();
