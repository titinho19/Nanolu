// Avatar kawaii 100% vectorial (SVG procedural). Se usa en la interfaz y,
// rasterizado localmente, como sprite del jugador en Canvas.

import { shade, mixHex, isLightColor, starPathD, escapeHtml } from '../core/utils.js';

const OUT = '#51365F';
const PINK = '#FFB4CC';
const GOLD = '#FFD65C';

function star(cx, cy, outer, fill, stroke = OUT, sw = 2.4, rot = -Math.PI / 2, inner = outer * 0.46) {
  return `<path d="${starPathD(cx, cy, outer, inner, 5, rot)}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`;
}

function cloudHat(y) {
  return `
    <g transform="translate(0 ${y})">
      <path d="M62 66 C48 66 43 50 55 44 C55 30 74 22 87 32 C95 16 120 17 125 34 C142 31 153 47 142 58 C136 68 72 72 62 66 Z" fill="#FFFFFF" stroke="${OUT}" stroke-width="4.8" stroke-linejoin="round"/>
      <path d="M64 63 C74 67 122 65 138 59 C132 66 74 71 64 63Z" fill="#DDEFFF"/>
      <path d="M83 50 Q88 44 93 50" fill="none" stroke="${OUT}" stroke-width="3" stroke-linecap="round"/>
      <path d="M107 50 Q112 44 117 50" fill="none" stroke="${OUT}" stroke-width="3" stroke-linecap="round"/>
      <ellipse cx="75" cy="56" rx="5.5" ry="3.2" fill="#FFB4CC" opacity=".75"/>
      <ellipse cx="125" cy="56" rx="5.5" ry="3.2" fill="#FFB4CC" opacity=".75"/>
      <path d="M97 55 Q100 58 103 55" fill="none" stroke="${OUT}" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M139 61 Q147 72 141 83" fill="none" stroke="${OUT}" stroke-width="3" stroke-linecap="round"/>
      ${star(141, 94, 8, GOLD, OUT, 2.6)}
    </g>`;
}

function crownHat(y) {
  return `
    <g transform="translate(0 ${y})">
      <path d="M72 66 L67 30 Q68 25 72 29 L86 45 L98 22 Q100 17 102 22 L114 45 L128 29 Q132 25 133 30 L128 66 Q100 75 72 66 Z" fill="${GOLD}" stroke="${OUT}" stroke-width="4.8" stroke-linejoin="round"/>
      <path d="M74 61 Q100 69 126 61" fill="none" stroke="#F2A93B" stroke-width="3.2" stroke-linecap="round"/>
      <circle cx="100" cy="44" r="5" fill="#FF7FA8" stroke="${OUT}" stroke-width="2.6"/>
      <circle cx="84" cy="57" r="4" fill="#8FD9FF" stroke="${OUT}" stroke-width="2.4"/>
      <circle cx="116" cy="57" r="4" fill="#8FD9FF" stroke="${OUT}" stroke-width="2.4"/>
      <circle cx="99" cy="30" r="2.6" fill="#FFF7CE"/>
      <circle cx="78" cy="34" r="2.2" fill="#FFF7CE"/>
      <circle cx="123" cy="34" r="2.2" fill="#FFF7CE"/>
    </g>`;
}

function starHeadband(y) {
  return `
    <g transform="translate(0 ${y})">
      <path d="M43 81 Q100 31 157 81" fill="none" stroke="${OUT}" stroke-width="12.5" stroke-linecap="round"/>
      <path d="M43 81 Q100 31 157 81" fill="none" stroke="${GOLD}" stroke-width="7" stroke-linecap="round"/>
      ${star(61, 67, 9, '#FFF1A8', OUT, 2.6)}
      ${star(100, 54, 11, GOLD, OUT, 2.8)}
      ${star(139, 67, 9, '#FFF1A8', OUT, 2.6)}
      <path d="M100 39 l1.4 3 3.2.4-2.4 2.2.7 3.2-2.9-1.6-2.9 1.6.7-3.2-2.4-2.2 3.2-.4Z" fill="#FFFFFF" opacity=".7"/>
    </g>`;
}

function bow(cx, cy, rot = 10) {
  return `
    <g transform="translate(${cx} ${cy}) rotate(${rot})">
      <path d="M0 0 C-17 -23 -37 -9 -29 6 C-23 19 -8 13 0 0Z" fill="#FF4F72" stroke="${OUT}" stroke-width="4.6" stroke-linejoin="round"/>
      <path d="M0 0 C17 -23 37 -9 29 6 C23 19 8 13 0 0Z" fill="#FF4F72" stroke="${OUT}" stroke-width="4.6" stroke-linejoin="round"/>
      <path d="M-22 -4 C-25 0 -25 4 -23 8" fill="none" stroke="#FFB7C9" stroke-width="3.4" stroke-linecap="round"/>
      <path d="M22 -4 C25 0 25 4 23 8" fill="none" stroke="#FFB7C9" stroke-width="3.4" stroke-linecap="round"/>
      <circle cx="0" cy="0" r="8.4" fill="#FF7C9C" stroke="${OUT}" stroke-width="4.6"/>
      <circle cx="-2.6" cy="-2.6" r="2" fill="#FFFFFF" opacity=".85"/>
    </g>`;
}

function eyeOpen(x, y, r, sparkle = false) {
  return `
    <circle cx="${x}" cy="${y}" r="${r}" fill="${OUT}"/>
    <circle cx="${x + r * 0.34}" cy="${y - r * 0.36}" r="${r * 0.36}" fill="#FFFFFF"/>
    <circle cx="${x - r * 0.34}" cy="${y + r * 0.34}" r="${r * 0.17}" fill="#FFFFFF" opacity=".9"/>
    ${sparkle ? star(x - r * 1.35, y - r * 1.15, r * 0.52, '#FFE27A', OUT, 1.4) : ''}`;
}

function eyeWink(x, y, w = 24) {
  return `<path d="M${x - w / 2} ${y + 3} Q${x} ${y - 11} ${x + w / 2} ${y + 3}" fill="none" stroke="${OUT}" stroke-width="5.6" stroke-linecap="round"/>`;
}

function openMouth(cx, cy, w, h) {
  return `
    <path d="M${cx - w / 2} ${cy} Q${cx} ${cy + h * 0.16} ${cx + w / 2} ${cy} Q${cx + w * 0.42} ${cy + h} ${cx} ${cy + h} Q${cx - w * 0.42} ${cy + h} ${cx - w / 2} ${cy}Z" fill="#7A3E58" stroke="${OUT}" stroke-width="4.4" stroke-linejoin="round"/>
    <ellipse cx="${cx}" cy="${cy + h * 0.72}" rx="${w * 0.25}" ry="${h * 0.19}" fill="#FF8FA8"/>`;
}

export function avatarLabel(cfg) {
  const names = {
    gatita: 'gatita',
    conejita: 'conejita',
    perrito: 'perrito',
    osito: 'osito',
    ranita: 'ranita',
    pinguino: 'pingüino',
  };
  return `Avatar kawaii de ${names[cfg.species] || 'animalito'}`;
}

export function avatarSvg(cfg, opts = {}) {
  const {
    species = 'gatita',
    color = '#FFB7D5',
    accessory = 'lazo',
    expression = 'feliz',
    hood = false,
    scarf = false,
  } = cfg || {};

  const c = /^#[0-9a-fA-F]{6}$/.test(color) ? color : '#FFB7D5';
  const light = isLightColor(c) ? '#FFEFF7' : shade(c, 0.42);
  const deep = isLightColor(c) ? mixHex(c, '#D9B8E0', 0.36) : shade(c, -0.13);
  const faceLight = isLightColor(c) ? '#FFF4FA' : shade(c, 0.3);

  const isFrog = species === 'ranita';
  const isPingu = species === 'pinguino';
  const isBunny = species === 'conejita';
  const isDog = species === 'perrito';
  const isBear = species === 'osito';
  const isCat = species === 'gatita';

  const eyeY = isFrog ? 73 : isPingu ? 95 : 98;
  const eyeLX = isFrog ? 72 : isPingu ? 78 : 74;
  const eyeRX = isFrog ? 128 : isPingu ? 122 : 126;
  const blushY = isFrog ? 103 : isPingu ? 113 : 114;
  const blushLX = isFrog ? 47 : isPingu ? 63 : 55;
  const blushRX = 200 - blushLX;
  const mouthY = isBunny ? 114 : 118;

  // --- Orejas / partes traseras -------------------------------------------
  let back = '';
  if (isCat) {
    back += `
      <path d="M44 78 Q41 42 51 31 Q56 26 63 32 L86 55 Z" fill="${c}" stroke="${OUT}" stroke-width="5.4" stroke-linejoin="round"/>
      <path d="M156 78 Q159 42 149 31 Q144 26 137 32 L114 55 Z" fill="${c}" stroke="${OUT}" stroke-width="5.4" stroke-linejoin="round"/>
      <path d="M55 65 L58 42 L76 56 Z" fill="${PINK}" stroke="none"/>
      <path d="M145 65 L142 42 L124 56 Z" fill="${PINK}" stroke="none"/>`;
  } else if (isBunny) {
    back += `
      <ellipse cx="71" cy="42" rx="17" ry="47" transform="rotate(-9 71 42)" fill="${c}" stroke="${OUT}" stroke-width="5.4"/>
      <ellipse cx="129" cy="42" rx="17" ry="47" transform="rotate(9 129 42)" fill="${c}" stroke="${OUT}" stroke-width="5.4"/>
      <ellipse cx="72" cy="45" rx="7.5" ry="31" transform="rotate(-9 72 45)" fill="${PINK}" stroke="none"/>
      <ellipse cx="128" cy="45" rx="7.5" ry="31" transform="rotate(9 128 45)" fill="${PINK}" stroke="none"/>`;
  } else if (isBear) {
    back += `
      <circle cx="55" cy="58" r="22" fill="${c}" stroke="${OUT}" stroke-width="5.4"/>
      <circle cx="145" cy="58" r="22" fill="${c}" stroke="${OUT}" stroke-width="5.4"/>
      <circle cx="56" cy="59" r="10" fill="${PINK}" stroke="none"/>
      <circle cx="144" cy="59" r="10" fill="${PINK}" stroke="none"/>`;
  } else if (isFrog) {
    back += `
      <circle cx="70" cy="64" r="22" fill="${c}" stroke="${OUT}" stroke-width="5.4"/>
      <circle cx="130" cy="64" r="22" fill="${c}" stroke="${OUT}" stroke-width="5.4"/>`;
  }

  // --- Cuerpo, brazos y pies ------------------------------------------------
  let body = '';
  if (isPingu) {
    body += `
      <ellipse cx="47" cy="171" rx="13" ry="28" transform="rotate(30 47 171)" fill="${deep}" stroke="${OUT}" stroke-width="5.2"/>
      <ellipse cx="153" cy="171" rx="13" ry="28" transform="rotate(-30 153 171)" fill="${deep}" stroke="${OUT}" stroke-width="5.2"/>
      <path d="M100 132 C66 132 51 164 55 194 C58 216 78 222 100 222 C122 222 142 216 145 194 C149 164 134 132 100 132Z" fill="${c}" stroke="${OUT}" stroke-width="5.4" stroke-linejoin="round"/>
      <ellipse cx="100" cy="184" rx="30" ry="28" fill="#FFF8FC" stroke="none"/>
      <ellipse cx="76" cy="213" rx="19" ry="10" fill="#FFC65C" stroke="${OUT}" stroke-width="5"/>
      <ellipse cx="124" cy="213" rx="19" ry="10" fill="#FFC65C" stroke="${OUT}" stroke-width="5"/>`;
  } else {
    body += `
      <path d="M100 132 C66 132 51 164 55 194 C58 216 78 222 100 222 C122 222 142 216 145 194 C149 164 134 132 100 132Z" fill="${c}" stroke="${OUT}" stroke-width="5.4" stroke-linejoin="round"/>
      <ellipse cx="45" cy="170" rx="14" ry="23" transform="rotate(24 45 170)" fill="${c}" stroke="${OUT}" stroke-width="5.2"/>
      <ellipse cx="155" cy="170" rx="14" ry="23" transform="rotate(-24 155 170)" fill="${c}" stroke="${OUT}" stroke-width="5.2"/>
      <ellipse cx="100" cy="186" rx="29" ry="25" fill="${light}" opacity=".9" stroke="none"/>
      <ellipse cx="77" cy="213" rx="18" ry="10" fill="${c}" stroke="${OUT}" stroke-width="5"/>
      <ellipse cx="123" cy="213" rx="18" ry="10" fill="${c}" stroke="${OUT}" stroke-width="5"/>`;
  }
  if (hood) {
    body += `
      <path d="M70 138 Q100 160 130 138" fill="none" stroke="${shade(c, -0.16)}" stroke-width="8" stroke-linecap="round" opacity=".75"/>
      <circle cx="89" cy="152" r="4" fill="#FFFFFF" stroke="${OUT}" stroke-width="2.4"/>
      <circle cx="111" cy="152" r="4" fill="#FFFFFF" stroke="${OUT}" stroke-width="2.4"/>`;
  }

  // --- Cabeza ---------------------------------------------------------------
  let head = '';
  if (isFrog) {
    head += `<ellipse cx="100" cy="105" rx="67" ry="50" fill="${c}" stroke="${OUT}" stroke-width="5.4"/>`;
  } else if (isBunny) {
    head += `<ellipse cx="100" cy="102" rx="64" ry="52" fill="${c}" stroke="${OUT}" stroke-width="5.4"/>`;
  } else if (isPingu) {
    head += `
      <ellipse cx="100" cy="102" rx="63" ry="54" fill="${c}" stroke="${OUT}" stroke-width="5.4"/>
      <ellipse cx="100" cy="104" rx="46" ry="40" fill="#FFF9FD" stroke="none"/>`;
  } else {
    head += `<ellipse cx="100" cy="100" rx="66" ry="55" fill="${c}" stroke="${OUT}" stroke-width="5.4"/>`;
  }

  // Orejas caídas del perrito (por delante de la cabeza)
  if (isDog) {
    head += `
      <ellipse cx="44" cy="108" rx="21" ry="49" transform="rotate(15 44 108)" fill="${deep}" stroke="${OUT}" stroke-width="5.4"/>
      <ellipse cx="156" cy="108" rx="21" ry="49" transform="rotate(-15 156 108)" fill="${deep}" stroke="${OUT}" stroke-width="5.4"/>
      <ellipse cx="48" cy="113" rx="7.5" ry="30" transform="rotate(15 48 113)" fill="${PINK}" opacity=".55" stroke="none"/>
      <ellipse cx="152" cy="113" rx="7.5" ry="30" transform="rotate(-15 152 113)" fill="${PINK}" opacity=".55" stroke="none"/>`;
  }

  // Hocico
  let muzzle = '';
  if (isDog || isBear) {
    muzzle += `<ellipse cx="100" cy="113" rx="26" ry="18" fill="${faceLight}" opacity=".92" stroke="none"/>`;
  }

  // Pico del pingüino
  let beak = '';
  if (isPingu) {
    beak += `<path d="M87 111 Q100 104 113 111 Q108 124 100 125 Q92 124 87 111Z" fill="#FFC65C" stroke="${OUT}" stroke-width="4.4" stroke-linejoin="round"/>`;
  }

  // Bigotes de la gatita
  let whiskers = '';
  if (isCat) {
    whiskers += `
      <g fill="none" stroke="${OUT}" stroke-width="3" stroke-linecap="round" opacity=".85">
        <path d="M40 103 Q28 98 15 97"/>
        <path d="M39 113 Q26 113 13 117"/>
        <path d="M41 123 Q29 127 19 135"/>
        <path d="M160 103 Q172 98 185 97"/>
        <path d="M161 113 Q174 113 187 117"/>
        <path d="M159 123 Q171 127 181 135"/>
      </g>`;
  }

  // Naricita
  let nose = '';
  if (isCat) {
    nose = `<path d="M94 105 Q100 102 106 105 Q103 112 100 112 Q97 112 94 105Z" fill="#FF7FA3" stroke="${OUT}" stroke-width="2.8" stroke-linejoin="round"/>`;
  } else if (isBunny) {
    nose = `<path d="M95 104 Q100 101 105 104 Q103 110 100 110 Q97 110 95 104Z" fill="#FF8FAE" stroke="${OUT}" stroke-width="2.8" stroke-linejoin="round"/>`;
  } else if (isDog || isBear) {
    nose = `<path d="M93 103 Q100 99 107 103 Q106 111 100 112 Q94 111 93 103Z" fill="#5A3B63" stroke="none"/>`;
  } else if (isFrog) {
    nose = `
      <circle cx="91" cy="101" r="2.4" fill="${OUT}" opacity=".6"/>
      <circle cx="109" cy="101" r="2.4" fill="${OUT}" opacity=".6"/>`;
  }

  // --- Expresión facial -----------------------------------------------------
  let eyes = '';
  let mouth = '';
  if (expression === 'guino') {
    eyes = `${eyeOpen(eyeLX, eyeY, 10.5)}${eyeWink(eyeRX, eyeY)}`;
  } else if (expression === 'emocionado') {
    eyes = `${eyeOpen(eyeLX, eyeY, 13, true)}${eyeOpen(eyeRX, eyeY, 13, true)}`;
  } else {
    eyes = `${eyeOpen(eyeLX, eyeY, 10.5)}${eyeOpen(eyeRX, eyeY, 10.5)}`;
  }

  if (isPingu) {
    mouth = '';
  } else if (isFrog) {
    if (expression === 'feliz') {
      mouth = `<path d="M77 120 Q100 141 123 120" fill="none" stroke="${OUT}" stroke-width="5" stroke-linecap="round"/>`;
    } else if (expression === 'guino') {
      mouth = openMouth(100, 115, 28, 24);
    } else {
      mouth = openMouth(100, 114, 34, 28);
    }
  } else if (expression === 'feliz') {
    mouth = `<path d="M88 ${mouthY} Q94 ${mouthY + 9} 100 ${mouthY + 1} Q106 ${mouthY + 9} 112 ${mouthY}" fill="none" stroke="${OUT}" stroke-width="4.6" stroke-linecap="round"/>`;
    if (isBunny) {
      mouth += `
        <rect x="94.2" y="${mouthY + 6.5}" width="5.6" height="9" rx="2.4" fill="#FFFFFF" stroke="${OUT}" stroke-width="2.6"/>
        <rect x="100.4" y="${mouthY + 6.5}" width="5.6" height="9" rx="2.4" fill="#FFFFFF" stroke="${OUT}" stroke-width="2.6"/>`;
    }
  } else if (expression === 'guino') {
    mouth = openMouth(100, mouthY - 3, 28, 23);
  } else {
    mouth = openMouth(100, 114, 34, 28);
  }

  if (isPingu) {
    // El pico ya ocupa el centro de la cara; pequeña sonrisa a los lados.
    mouth = `<path d="M86 122 Q90 126 94 122 M106 122 Q110 126 114 122" fill="none" stroke="${OUT}" stroke-width="3.2" stroke-linecap="round"/>`;
  }

  // --- Accesorio ------------------------------------------------------------
  let acc = '';
  const off = {
    corona: { gatita: -2, conejita: -4, perrito: -4, osito: -6, ranita: -16, pinguino: 0 },
    nube: { gatita: -4, conejita: -6, perrito: -2, osito: -8, ranita: -10, pinguino: 0 },
    estrellas: { gatita: -2, conejita: -6, perrito: -2, osito: -6, ranita: -20, pinguino: 0 },
  };
  if (accessory === 'lazo') {
    acc = bow(146, isFrog ? 48 : 51, 11);
  } else if (accessory === 'corona') {
    acc = crownHat(off.corona[species] ?? 0);
  } else if (accessory === 'nube') {
    acc = cloudHat(off.nube[species] ?? 0);
  } else if (accessory === 'estrellas') {
    acc = starHeadband(off.estrellas[species] ?? 0);
  }

  // Bufanda del pingüino
  let scarfMarkup = '';
  if (scarf) {
    scarfMarkup = `
      <g>
        <rect x="113" y="145" width="20" height="39" rx="8" fill="#FF8FB3" stroke="${OUT}" stroke-width="4.4" transform="rotate(-7 123 150)"/>
        <path d="M117 165 L134 163" stroke="#FFFFFF" stroke-width="4.5" stroke-linecap="round" opacity=".85"/>
        <rect x="64" y="136" width="72" height="18" rx="9" fill="#FF8FB3" stroke="${OUT}" stroke-width="4.5"/>
        <path d="M82 139 L80 151 M118 139 L120 151" stroke="#FFFFFF" stroke-width="4.5" stroke-linecap="round" opacity=".85"/>
      </g>`;
  }

  const cls = opts.className ? ` ${escapeHtml(opts.className)}` : '';
  const label = opts.label || avatarLabel({ species });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 230" class="avatar-svg${cls}" role="img" aria-label="${escapeHtml(label)}">
    <ellipse cx="100" cy="222" rx="58" ry="8.5" fill="#51365F" opacity=".13"/>
    <g stroke-linecap="round" stroke-linejoin="round">
      ${back}
      ${body}
      ${head}
      ${muzzle}
      ${beak}
      ${whiskers}
      ${nose}
      <ellipse cx="${blushLX}" cy="${blushY}" rx="11" ry="6.2" fill="#FF8FAE" opacity="${expression === 'emocionado' ? 0.72 : 0.55}"/>
      <ellipse cx="${blushRX}" cy="${blushY}" rx="11" ry="6.2" fill="#FF8FAE" opacity="${expression === 'emocionado' ? 0.72 : 0.55}"/>
      ${eyes}
      ${mouth}
      ${acc}
      ${scarfMarkup}
    </g>
  </svg>`;
}
