// ---------------------------------------------------------------------------
// Nanolu · Configuración central del juego
// Todo el contenido (personajes, objetos, biomas y habilidades) vive aquí.
// ---------------------------------------------------------------------------

export const STORAGE_KEY = 'nanolu_save_v1';

export const AVATAR_SPECIES = [
  { id: 'gatita', name: 'Gatita', emoji: '🐱' },
  { id: 'conejita', name: 'Conejita', emoji: '🐰' },
  { id: 'perrito', name: 'Perrito', emoji: '🐶' },
  { id: 'osito', name: 'Osito', emoji: '🐻' },
  { id: 'ranita', name: 'Ranita', emoji: '🐸' },
];

export const AVATAR_COLORS = [
  { id: 'rosa', name: 'Rosa algodón', value: '#FFB7D5' },
  { id: 'menta', name: 'Menta suave', value: '#A8EFD5' },
  { id: 'cereza', name: 'Cereza', value: '#FF9F9F' },
  { id: 'melocoton', name: 'Melocotón', value: '#FFD0A8' },
  { id: 'limon', name: 'Limón', value: '#FFEE9C' },
  { id: 'lavanda', name: 'Lavanda', value: '#CDBBFF' },
  { id: 'cielo', name: 'Cielo', value: '#A9D9FF' },
  { id: 'nube', name: 'Nube blanca', value: '#FFFFFF' },
];

export const AVATAR_ACCESSORIES = [
  { id: 'lazo', name: 'Lazo rojo' },
  { id: 'corona', name: 'Corona' },
  { id: 'nube', name: 'Gorrito de nube' },
  { id: 'estrellas', name: 'Diadema de estrellas' },
];

export const AVATAR_EXPRESSIONS = [
  { id: 'feliz', name: 'Feliz' },
  { id: 'guino', name: 'Guiño' },
  { id: 'emocionado', name: 'Emocionado' },
];

export const DEFAULT_AVATAR = {
  species: 'gatita',
  color: '#FFB7D5',
  accessory: 'lazo',
  expression: 'feliz',
};

export const DEFAULT_NAME = 'Natalia';

// ---------------------------------------------------------------------------
// Rarezas y objetos de descenso
// ---------------------------------------------------------------------------
export const RARITIES = {
  comun: { id: 'comun', name: 'Común', mult: 1, weight: 56, color: '#3E9BC9', bg: '#E2F5FF', border: '#8FD2F2', glow: '#8FD2F2' },
  raro: { id: 'raro', name: 'Raro', mult: 1.25, weight: 28, color: '#3F7FE0', bg: '#E4EEFF', border: '#8FB6FF', glow: '#78A8FF' },
  epico: { id: 'epico', name: 'Épico', mult: 1.55, weight: 12, color: '#8B4FD8', bg: '#F1E6FF', border: '#C5A2FF', glow: '#B58CFF' },
  legendario: { id: 'legendario', name: 'Legendario', mult: 2, weight: 4, color: '#C16A00', bg: '#FFF2CF', border: '#FFD15C', glow: '#FFC83D' },
};

export const RARITY_ORDER = ['comun', 'raro', 'epico', 'legendario'];

export const STAT_LABELS = {
  speed: 'Velocidad',
  jump: 'Salto',
  magnet: 'Imán de monedas',
  resistance: 'Resistencia',
};

// stats: 1..5. Cada estadística tiene un efecto real en la fase de descenso.
export const OBJECTS = [
  {
    id: 'cloud_cushion',
    name: 'Cojín de Nube',
    rarity: 'comun',
    desc: 'Blandito, esponjoso y más resistente de lo que parece. ¡Un aterrizaje de algodón!',
    stats: { speed: 2, jump: 3, magnet: 2, resistance: 4 },
  },
  {
    id: 'star_scooter',
    name: 'Patinete de Estrellas',
    rarity: 'comun',
    desc: 'Ruedas de estrella y un timbre que brilla. Rápido, ligero y muy presumido.',
    stats: { speed: 4, jump: 2, magnet: 2, resistance: 3 },
  },
  {
    id: 'donut_float',
    name: 'Donut Gigante Inflable',
    rarity: 'comun',
    desc: 'Con chispitas de colores y un agujero perfecto para sentarse. ¡Cuidado con las migas!',
    stats: { speed: 2, jump: 3, magnet: 3, resistance: 3 },
  },
  {
    id: 'magic_umbrella',
    name: 'Paraguas Mágico',
    rarity: 'raro',
    desc: 'Un salto de paraguas diminuto te eleva por los aires. Ideal para rampas y piruetas.',
    stats: { speed: 3, jump: 5, magnet: 3, resistance: 2 },
  },
  {
    id: 'rainbow_sled',
    name: 'Trineo Arcoíris',
    rarity: 'raro',
    desc: 'Deja una estela de siete colores allá por donde pasa. ¡Velocidad de cuento!',
    stats: { speed: 5, jump: 3, magnet: 3, resistance: 3 },
  },
  {
    id: 'melon_roller',
    name: 'Sandía Rodante',
    rarity: 'raro',
    desc: 'Fresquita, redondita y con un equilibrio sorprendente. Aguanta bien los golpes.',
    stats: { speed: 4, jump: 2, magnet: 3, resistance: 4 },
  },
  {
    id: 'winged_skate',
    name: 'Tabla de Skate con Alas',
    rarity: 'epico',
    desc: 'Alas de nube y ruedas de caramelo. Salta altísimo y convierte cada rampa en un espectáculo.',
    stats: { speed: 5, jump: 5, magnet: 2, resistance: 3 },
  },
  {
    id: 'bubble_unicorn',
    name: 'Unicornio Inflable',
    rarity: 'epico',
    desc: 'Un flotador mágico con cuerno dorado. Su magia atrae monedas y perdona los choques.',
    stats: { speed: 4, jump: 5, magnet: 2, resistance: 5 },
  },
  {
    id: 'cloud_dragon',
    name: 'Dragón de Algodón',
    rarity: 'legendario',
    desc: 'Un dragón bebé hecho de nubes y estrellas. Equilibrado, valiente y heredero del cielo.',
    stats: { speed: 5, jump: 4, magnet: 4, resistance: 5 },
  },
  {
    id: 'comet_phoenix',
    name: 'Cometa Fénix',
    rarity: 'legendario',
    desc: 'El ave de fuego pastel más veloz de Nanolu. ¡Vuela, salta y brilla sin parar!',
    stats: { speed: 5, jump: 5, magnet: 4, resistance: 5 },
  },
];

export function getObject(id) {
  return OBJECTS.find((o) => o.id === id) || null;
}

// ---------------------------------------------------------------------------
// Personajes kawaii (Kawaii Friends) y habilidades pasivas
// ---------------------------------------------------------------------------
export const CHARACTERS = [
  {
    id: 'michi',
    name: 'Michi Lazo',
    tagline: 'La gatita más dulce del valle',
    skillShort: '+5% monedas',
    skill: '+5% de monedas en cada bajada.',
    price: 0,
    accent: '#FFB7D5',
    avatar: { species: 'gatita', color: '#FFFFFF', accessory: 'lazo', expression: 'feliz' },
    passive: { coins: 1.05 },
  },
  {
    id: 'coco',
    name: 'Coco Nubecita',
    tagline: 'Un perrito con orejas largas y gorrito de nube',
    skillShort: '+12% monedas',
    skill: '+12% de monedas en cada bajada.',
    price: 650,
    accent: '#A9D9FF',
    avatar: { species: 'perrito', color: '#FFFFFF', accessory: 'nube', expression: 'feliz' },
    passive: { coins: 1.12 },
  },
  {
    id: 'lulu',
    name: 'Lulú Capucha',
    tagline: 'Conejita de capucha rosa y corazón saltarín',
    skillShort: '+20 energía al escalar',
    skill: 'Empiezas cada escalada con +20 de energía.',
    price: 950,
    accent: '#FF9EC7',
    avatar: { species: 'conejita', color: '#FFB7D5', accessory: 'lazo', expression: 'feliz', hood: true },
    passive: { climbEnergy: 20 },
  },
  {
    id: 'tita',
    name: 'Rana Tita',
    tagline: 'Saltarina, alegre y reina de las rampas',
    skillShort: '+12% salto',
    skill: 'Tu salto es un 12% más potente en la bajada.',
    price: 1300,
    accent: '#9CE8C4',
    avatar: { species: 'ranita', color: '#A8EFD5', accessory: 'corona', expression: 'emocionado' },
    passive: { jump: 1.12 },
  },
  {
    id: 'pingu',
    name: 'Pingu Tornado',
    tagline: 'Pingüino travieso que adora deslizarse',
    skillShort: '+1 resistencia',
    skill: 'Resiste mejor los choques: +1 punto de resistencia.',
    price: 1750,
    accent: '#A9C8FF',
    avatar: { species: 'pinguino', color: '#B9D7FF', accessory: 'ninguno', expression: 'guino', scarf: true },
    passive: { resistance: 1 },
  },
  {
    id: 'miel',
    name: 'Osito Miel',
    tagline: 'Un osito dormilón que sueña con estrellas',
    skillShort: '+20% imán',
    skill: 'El imán de monedas atrae desde un 20% más lejos.',
    price: 2400,
    accent: '#FFD0A8',
    avatar: { species: 'osito', color: '#FFD0A8', accessory: 'estrellas', expression: 'feliz' },
    passive: { magnet: 1.2 },
  },
];

export function getCharacter(id) {
  return CHARACTERS.find((c) => c.id === id) || null;
}

/** Devuelve la configuración visual y las pasivas del personaje activo. */
export function getActiveHero(state) {
  if (state.activeCharacter !== 'avatar') {
    const hero = getCharacter(state.activeCharacter);
    if (hero && state.unlockedCharacters.includes(hero.id)) {
      return {
        kind: 'friend',
        id: hero.id,
        name: hero.name,
        avatar: hero.avatar,
        passive: hero.passive || {},
        skillShort: hero.skillShort,
        skill: hero.skill,
        accent: hero.accent,
      };
    }
  }
  return {
    kind: 'avatar',
    id: 'avatar',
    name: state.playerName || DEFAULT_NAME,
    avatar: state.avatar,
    passive: {},
    skillShort: 'Tu avatar',
    skill: 'Un personaje único, hecho por ti.',
    accent: '#FFB7D5',
  };
}

// ---------------------------------------------------------------------------
// Biomas / montañas
// ---------------------------------------------------------------------------
export const BIOMES = [
  {
    id: 'cloud',
    order: 1,
    name: 'Colina de Nubes de Algodón',
    shortName: 'Colina de Nubes',
    difficulty: 'Fácil',
    diffLevel: 1,
    tagline: 'Día soleado pastel',
    description: 'Una colina blandita entre algodones rosas. Perfecta para tu primera aventura.',
    unlockAfter: null,
    unlockText: '',
    climb: {
      height: 1800,
      avgGap: 106,
      drain: 1.75,
      wind: 0,
      chart: { normal: 0.81, crumble: 0.07, ice: 0, moving: 0.12 },
      collectEvery: 3,
      heartEvery: 4,
      hint: 'Muévete con ← → y salta con ESPACIO. ¡Recoge fresas para recargar energía!',
      hintTouch: 'Pulgar izquierdo: muévete con el joystick. Pulgar derecho: botón rosa para saltar. ¡Recoge fresas para recargar energía!',
    },
    descent: {
      distance: 750,
      gapStart: 360,
      gapEnd: 305,
      weights: { coins: 0.25, low: 0.21, overhead: 0.1, double: 0.05, jelly: 0.11, ramp: 0.18, turbo: 0.1 },
      hint: 'Cambia de carril con ← →, salta con ESPACIO y deslízate con ↓. ¡Las rampas lanzan piruetas!',
      hintTouch: 'Joystick ← → cambia de carril. Botón rosa: saltar. Botón morado: deslizarte. ¡Las rampas lanzan piruetas!',
    },
    palette: {
      skyTop: '#86CFFF',
      skyMid: '#C4EAFF',
      skyBottom: '#FFE4F2',
      far: '#CFC3F8',
      mid: '#B6E8E0',
      near: '#FFD6E9',
      sun: '#FFE58A',
      wallTop: '#FFE6F1',
      wallMid: '#FFCDE4',
      wallBottom: '#EFB9DC',
      wallLine: '#E5A2CD',
      wallDot: '#FFFFFF',
      platform: '#F97FB2',
      platformEdge: '#C94F8A',
      platformTop: '#FFE4F0',
      platformShade: '#DE73A8',
      crumble: '#FFFFFF',
      crumbleEdge: '#9FCBEA',
      ice: '#C9F2FF',
      iceEdge: '#7FC5E8',
      accent: '#FFE27A',
      leaf: '#8FE0B8',
      particle: 'petal',
      // descenso
      dSkyTop: '#7FCBFF',
      dSkyMid: '#C6ECFF',
      dHorizon: '#FFE8F4',
      dFar: '#CFC3F8',
      dMid: '#B9E9DD',
      dRoad: '#FFF2FA',
      dRoadAlt: '#FFD9EB',
      dRoadEdge: '#FF8FBF',
      dBank: '#BCE5FF',
      dLane: '#FFFFFF',
      dAccent: '#FF9EC7',
      dMountainCap: '#FFFFFF',
    },
  },
  {
    id: 'strawberry',
    order: 2,
    name: 'Pico de Fresas Nevadas',
    shortName: 'Pico de Fresas',
    difficulty: 'Medio',
    diffLevel: 2,
    tagline: 'Atardecer rosa y naranja y hielo brillante',
    description: 'Un pico helado con olor a fresa, viento juguetón y rocas resbaladizas.',
    unlockAfter: 'cloud',
    unlockText: 'Completa una bajada en la Colina de Nubes',
    climb: {
      height: 2450,
      avgGap: 111,
      drain: 2.0,
      wind: 55,
      chart: { normal: 0.56, crumble: 0.16, ice: 0.12, moving: 0.16 },
      collectEvery: 3,
      heartEvery: 4,
      hint: '¡Cuidado con el viento y el hielo resbaladizo! Las nubes blancas se deshacen al pisarlas.',
    },
    descent: {
      distance: 900,
      gapStart: 330,
      gapEnd: 265,
      weights: { coins: 0.2, low: 0.22, overhead: 0.15, double: 0.12, jelly: 0.12, ramp: 0.13, turbo: 0.06 },
      hint: 'Esquiva o salta los obstáculos, deslízate bajo las ramas y busca las rampas con estrellas.',
    },
    palette: {
      skyTop: '#6F5BD8',
      skyMid: '#F191BC',
      skyBottom: '#FFC58A',
      far: '#B978BD',
      mid: '#F3A6BC',
      near: '#FFD2C4',
      sun: '#FFD27A',
      wallTop: '#FFE4DE',
      wallMid: '#F3B8C9',
      wallBottom: '#D892B7',
      wallLine: '#C97AA2',
      wallDot: '#FFE8F1',
      platform: '#FF8FAE',
      platformEdge: '#BE5277',
      platformTop: '#FFD5DF',
      platformShade: '#E57293',
      crumble: '#FFE9F2',
      crumbleEdge: '#B98AC9',
      ice: '#CFF7FF',
      iceEdge: '#6EBBE0',
      accent: '#9CE8C4',
      leaf: '#7FD9AE',
      particle: 'snow',
      dSkyTop: '#6150D0',
      dSkyMid: '#EA86B6',
      dHorizon: '#FFC17F',
      dFar: '#BC6FA8',
      dMid: '#F2A4B8',
      dRoad: '#FFF1EC',
      dRoadAlt: '#FFD2E0',
      dRoadEdge: '#FF7FA6',
      dBank: '#FFC1D7',
      dLane: '#FFFFFF',
      dAccent: '#FF8FAE',
      dMountainCap: '#FFF1F3',
    },
  },
  {
    id: 'star',
    order: 3,
    name: 'Cumbre Estelar',
    shortName: 'Cumbre Estelar',
    difficulty: 'Difícil',
    diffLevel: 3,
    tagline: 'Noche mágica con auroras y estrellas',
    description: 'La cima secreta de Nanolu: auroras de colores, viento fuerte y plataformas de luna.',
    unlockAfter: 'strawberry',
    unlockText: 'Completa una bajada en el Pico de Fresas Nevadas',
    climb: {
      height: 3100,
      avgGap: 113,
      drain: 2.05,
      wind: 115,
      chart: { normal: 0.44, crumble: 0.2, ice: 0.14, moving: 0.22 },
      collectEvery: 3,
      heartEvery: 4,
      hint: 'La cima más alta: el viento empuja fuerte. ¡Planifica tus saltos y no sueltes las estrellas!',
    },
    descent: {
      distance: 1050,
      gapStart: 305,
      gapEnd: 235,
      weights: { coins: 0.16, low: 0.2, overhead: 0.19, double: 0.16, jelly: 0.14, ramp: 0.1, turbo: 0.05 },
      hint: '¡Cumbre Estelar! Más rápido, más obstáculos… y el doble de brillo. ¡Tú puedes!',
    },
    palette: {
      skyTop: '#1E1858',
      skyMid: '#49349C',
      skyBottom: '#9B72DE',
      far: '#3A2E82',
      mid: '#5B49B2',
      near: '#7E67CC',
      sun: '#FFF1B8',
      wallTop: '#57449C',
      wallMid: '#423487',
      wallBottom: '#2B2263',
      wallLine: '#7F6CCB',
      wallDot: '#C8B6FF',
      platform: '#C7B3FF',
      platformEdge: '#725CC8',
      platformTop: '#F4ECFF',
      platformShade: '#9A86E0',
      crumble: '#7E6BDC',
      crumbleEdge: '#C8B8FF',
      ice: '#9BE9FF',
      iceEdge: '#54B6E0',
      accent: '#FFE27A',
      leaf: '#9BE8D0',
      particle: 'star',
      dSkyTop: '#100D3F',
      dSkyMid: '#2C227C',
      dHorizon: '#7A54D6',
      dFar: '#302673',
      dMid: '#5644AC',
      dRoad: '#463993',
      dRoadAlt: '#392E80',
      dRoadEdge: '#B8A2FF',
      dBank: '#2A2266',
      dLane: '#D9CCFF',
      dAccent: '#FFE27A',
      dMountainCap: '#D7CCFF',
    },
  },
];

export function getBiome(id) {
  return BIOMES.find((b) => b.id === id) || BIOMES[0];
}

export function getNextBiome(id) {
  const current = getBiome(id);
  return BIOMES.find((b) => b.order === current.order + 1) || null;
}

// ---------------------------------------------------------------------------
// Constantes de física (unidades del mundo)
// ---------------------------------------------------------------------------
export const CLIMB_PHYSICS = {
  gravity: 1900,
  jumpVelocity: 760,
  maxRunSpeed: 285,
  groundAccel: 3400,
  iceAccel: 1300,
  airAccel: 1900,
  airSpeedFactor: 0.92,
  coyoteTime: 0.11,
  jumpBuffer: 0.14,
  crumbleDelay: 0.5,
  crumbleRespawn: 2.8,
  fallPenalty: 9,
  berryEnergy: 18,
  heartEnergy: 28,
  respawnDelay: 0.5,
  maxEnergy: 100,
};

export const DESCENT_PHYSICS = {
  gravity: 1850,
  normalJumpBase: 520,
  normalJumpPerStat: 28,
  rampJumpBase: 830,
  rampJumpPerStat: 28,
  speedBase: 320,
  speedPerStat: 24,
  speedMaxBonus: 85,
  turboSpeedBonus: 205,
  turboDuration: 3.2,
  turboZapCoins: 20,
  slideDuration: 0.58,
  trickRawCoins: 40,
  coinRawValue: 10,
  distanceCoinFactor: 0.3,
  lowObstacleHeight: 46,
  overheadClearHeight: 60,
  collideHalfWindow: 38,
  magnetBase: 70,
  magnetPerStat: 29,
  maxComboTier: 5,
  comboStep: 8,
  comboTimeout: 2.8,
};

export const DIFFICULTY_DOTS = { 1: '●○○', 2: '●●○', 3: '●●●' };
