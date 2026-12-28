// Escenas vectoriales de los biomas e iconos de interfaz.

import { starPathD } from '../core/utils.js';

export function icon(name, cls = '') {
  return `<svg class="icon${cls ? ` ${cls}` : ''}" aria-hidden="true" focusable="false"><use href="#i-${name}"/></svg>`;
}

function s(cx, cy, outer, fill, opacity = 1, rot = -Math.PI / 2, inner = outer * 0.46) {
  return `<path d="${starPathD(cx, cy, outer, inner, 5, rot)}" fill="${fill}" opacity="${opacity}"/>`;
}

function flourish(cx, cy, r, fill, opacity = 1) {
  return `<path d="${starPathD(cx, cy, r, r * 0.25, 4, 0)}" fill="${fill}" opacity="${opacity}"/>`;
}

function cloudPuff(x, y, scale = 1, fill = '#FFFFFF', opacity = 0.95) {
  return `<g transform="translate(${x} ${y}) scale(${scale})" fill="${fill}" opacity="${opacity}">
    <ellipse cx="0" cy="0" rx="34" ry="16"/>
    <circle cx="-16" cy="-6" r="13"/>
    <circle cx="4" cy="-11" r="17"/>
    <circle cx="21" cy="-3" r="12"/>
  </g>`;
}

const ART = {
  cloud() {
    return `
      <defs>
        <linearGradient id="ba-cloud-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#78C8FF"/><stop offset=".55" stop-color="#C4EAFF"/><stop offset="1" stop-color="#FFE4F3"/>
        </linearGradient>
        <linearGradient id="ba-cloud-hill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#C4F2E3"/><stop offset="1" stop-color="#93DFCB"/>
        </linearGradient>
      </defs>
      <rect width="320" height="180" fill="url(#ba-cloud-sky)"/>
      <circle cx="256" cy="46" r="38" fill="#FFF4B8" opacity=".4"/>
      <circle cx="256" cy="46" r="23" fill="#FFE78B"/>
      <circle cx="248" cy="40" r="7" fill="#FFF6C8" opacity=".8"/>
      ${cloudPuff(58, 46, 0.95)}
      ${cloudPuff(165, 30, 0.6, '#FFFFFF', 0.8)}
      ${cloudPuff(286, 96, 0.72, '#FFFFFF', 0.75)}
      <path d="M0 154 42 103 Q54 89 67 104 L98 134 126 96 Q140 80 154 97 L196 146V180H0Z" fill="#C7BEF7" opacity=".8"/>
      <path d="M42 103 Q54 89 67 104 L76 115 Q62 103 52 108 L48 118 Z" fill="#FFFFFF" opacity=".65"/>
      <path d="M62 180 C102 138 130 98 170 76 C192 64 210 60 224 56 C250 74 282 108 320 150 V180Z" fill="url(#ba-cloud-hill)"/>
      <path d="M170 76 C190 64 210 59 224 56 C240 69 255 86 268 105 C249 90 232 85 216 90 C200 87 184 82 170 76Z" fill="#FFFFFF" opacity=".95"/>
      <path d="M224 58 V27" stroke="#51365F" stroke-width="3" stroke-linecap="round"/>
      <path d="M225 28 L250 35 L225 44Z" fill="#FF9EC7" stroke="#51365F" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="M0 180 C26 150 70 144 104 158 C132 166 154 150 178 148 C216 142 268 150 320 180Z" fill="#FFD0E8"/>
      <path d="M0 180 C18 162 46 160 66 170 C82 178 92 180 92 180Z" fill="#FFE5F3"/>
      <path d="M150 180 C186 156 224 150 252 162 C272 170 288 180 288 180Z" fill="#FFE5F3" opacity=".85"/>
      <g fill="#FFFFFF" opacity=".9">
        <circle cx="122" cy="138" r="2.2"/><circle cx="96" cy="122" r="1.6"/><circle cx="142" cy="112" r="1.8"/>
      </g>
      ${s(208, 38, 6, '#FFF1A8')}${flourish(280, 24, 5, '#FFFFFF', 0.9)}${s(30, 84, 5, '#FFFFFF', 0.8)}
      <g fill="#FF8FBD"><circle cx="72" cy="164" r="3.4"/><circle cx="86" cy="158" r="2.6"/><circle cx="252" cy="166" r="3.2"/><circle cx="268" cy="158" r="2.4"/></g>
      <g fill="#FFF4B8"><circle cx="72" cy="164" r="1.3"/><circle cx="252" cy="166" r="1.3"/></g>`;
  },

  strawberry() {
    return `
      <defs>
        <linearGradient id="ba-str-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#5E4DD2"/><stop offset=".42" stop-color="#DE86BA"/><stop offset=".78" stop-color="#FFB38C"/><stop offset="1" stop-color="#FFD3A8"/>
        </linearGradient>
        <linearGradient id="ba-str-peak" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#FFF1F0"/><stop offset=".45" stop-color="#FFC5D4"/><stop offset="1" stop-color="#F595B4"/>
        </linearGradient>
        <linearGradient id="ba-str-front" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#FFF2F5"/><stop offset="1" stop-color="#FFD4E8"/>
        </linearGradient>
      </defs>
      <rect width="320" height="180" fill="url(#ba-str-sky)"/>
      <circle cx="242" cy="106" r="62" fill="#FFE2A6" opacity=".3"/>
      <circle cx="242" cy="106" r="38" fill="#FFE2A0"/>
      <circle cx="242" cy="106" r="26" fill="#FFF0C4" opacity=".75"/>
      ${cloudPuff(54, 48, 0.85, '#FFD9E6', 0.72)}
      ${cloudPuff(140, 70, 0.55, '#FFE7D6', 0.65)}
      ${cloudPuff(290, 56, 0.6, '#F6B6D4', 0.65)}
      <g fill="#FFFFFF" opacity=".8">
        <circle cx="34" cy="26" r="1.6"/><circle cx="108" cy="20" r="1.2"/><circle cx="188" cy="34" r="1.5"/><circle cx="304" cy="28" r="1.3"/><circle cx="142" cy="44" r="1"/>
      </g>
      <path d="M0 154 44 104 Q56 92 68 106 L104 140 132 102 Q144 88 158 104 L214 154V180H0Z" fill="#B16BA9" opacity=".85"/>
      <path d="M184 180 240 118 Q250 106 262 120 L296 150 320 134V180Z" fill="#C879B3" opacity=".8"/>
      <path d="M40 180 C72 152 104 122 136 84 C148 68 158 50 163 42 C172 52 186 70 200 92 C232 128 266 158 294 180Z" fill="url(#ba-str-peak)"/>
      <path d="M128 94 C140 76 152 56 163 42 C174 56 186 74 198 94 C182 86 174 98 160 88 C150 98 138 86 128 94Z" fill="#FFFFFF" opacity=".94"/>
      <g fill="#E86E92" opacity=".8">
        <ellipse cx="138" cy="124" rx="2.4" ry="3.8" transform="rotate(-18 138 124)"/>
        <ellipse cx="164" cy="136" rx="2.4" ry="3.8" transform="rotate(8 164 136)"/>
        <ellipse cx="190" cy="150" rx="2.4" ry="3.8" transform="rotate(20 190 150)"/>
        <ellipse cx="118" cy="152" rx="2.4" ry="3.8" transform="rotate(-26 118 152)"/>
        <ellipse cx="220" cy="164" rx="2.4" ry="3.8" transform="rotate(30 220 164)"/>
      </g>
      <g transform="translate(163 42)">
        <ellipse cx="-13" cy="-3" rx="12" ry="6" transform="rotate(-30 -13 -3)" fill="#7FD9AE" stroke="#51365F" stroke-width="2.4"/>
        <ellipse cx="2" cy="-8" rx="12" ry="6" transform="rotate(72 2 -8)" fill="#9BE8C4" stroke="#51365F" stroke-width="2.4"/>
        <ellipse cx="14" cy="-2" rx="12" ry="6" transform="rotate(32 14 -2)" fill="#7FD9AE" stroke="#51365F" stroke-width="2.4"/>
        <path d="M0 -12 Q2 -24 10 -25" fill="none" stroke="#51365F" stroke-width="3" stroke-linecap="round"/>
      </g>
      <path d="M0 180 C26 154 66 146 104 160 C146 174 188 154 226 150 C266 146 298 158 320 176V180Z" fill="url(#ba-str-front)"/>
      <path d="M0 180 C18 166 44 164 64 174 C76 180 80 180 80 180Z" fill="#FFFFFF" opacity=".85"/>
      <path d="M216 180 C242 164 276 164 300 178V180Z" fill="#FFFFFF" opacity=".7"/>
      <g fill="#FFFFFF" opacity=".9">
        <circle cx="92" cy="52" r="2.2"/><circle cx="212" cy="66" r="2"/><circle cx="122" cy="98" r="1.6"/><circle cx="284" cy="102" r="2"/><circle cx="58" cy="94" r="1.5"/>
      </g>
      ${s(230, 64, 6, '#FFF1A8')}${flourish(44, 72, 5, '#FFFFFF', 0.9)}${flourish(296, 40, 4.5, '#FFE27A', 0.9)}`;
  },

  star() {
    return `
      <defs>
        <linearGradient id="ba-star-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#120E45"/><stop offset=".5" stop-color="#352785"/><stop offset="1" stop-color="#8A61D4"/>
        </linearGradient>
        <linearGradient id="ba-star-aur1" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#8FF0DA" stop-opacity="0"/><stop offset=".35" stop-color="#9CF2DE" stop-opacity=".9"/><stop offset=".7" stop-color="#FFA9DA" stop-opacity=".75"/><stop offset="1" stop-color="#FFA9DA" stop-opacity="0"/>
        </linearGradient>
        <linearGradient id="ba-star-aur2" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stop-color="#C7B3FF" stop-opacity="0"/><stop offset=".45" stop-color="#C7B3FF" stop-opacity=".8"/><stop offset="1" stop-color="#8FD9FF" stop-opacity="0"/>
        </linearGradient>
        <linearGradient id="ba-star-peak" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#8D78DC"/><stop offset="1" stop-color="#3E3188"/>
        </linearGradient>
      </defs>
      <rect width="320" height="180" fill="url(#ba-star-sky)"/>
      <path d="M-20 68 C40 26 94 90 158 50 C212 18 264 34 344 58" fill="none" stroke="url(#ba-star-aur1)" stroke-width="24" stroke-linecap="round" opacity=".62"/>
      <path d="M-10 92 C56 60 104 104 176 72 C234 46 282 58 338 84" fill="none" stroke="url(#ba-star-aur2)" stroke-width="14" stroke-linecap="round" opacity=".6"/>
      <path d="M20 36 C74 8 130 42 196 20 C240 6 282 14 316 28" fill="none" stroke="url(#ba-star-aur1)" stroke-width="7" stroke-linecap="round" opacity=".5"/>
      <circle cx="256" cy="48" r="24" fill="#FFF1B8"/>
      <circle cx="266" cy="41" r="21" fill="#2B2076"/>
      <circle cx="256" cy="48" r="36" fill="#FFF1B8" opacity=".12"/>
      <g fill="#FFFFFF">
        <circle cx="36" cy="42" r="1.8"/><circle cx="84" cy="30" r="1.3"/><circle cx="130" cy="52" r="2"/><circle cx="174" cy="24" r="1.4"/>
        <circle cx="212" cy="38" r="1.6"/><circle cx="302" cy="60" r="1.8"/><circle cx="28" cy="76" r="1.4"/><circle cx="288" cy="98" r="1.4"/>
        <circle cx="106" cy="88" r="1.2"/><circle cx="46" cy="112" r="1.5"/><circle cx="228" cy="76" r="1.2"/>
      </g>
      ${s(74, 58, 6, '#FFF1A8')}${flourish(154, 42, 5, '#FFE27A', 0.9)}${flourish(300, 82, 4.5, '#FFFFFF', 0.9)}${s(188, 84, 4.5, '#FFFFFF', 0.9)}
      <path d="M0 156 38 120 Q48 110 58 120 L86 144 118 108 Q127 99 137 110 L174 144 204 116 Q214 106 224 118 L258 144 286 122 Q295 114 304 124 L320 138V180H0Z" fill="#312676" opacity=".9"/>
      <path d="M48 180 C84 148 118 118 150 92 C160 82 168 72 174 66 C184 76 198 92 212 108 C250 136 282 158 306 180Z" fill="url(#ba-star-peak)"/>
      <path d="M152 90 C162 80 168 72 174 66 C184 76 196 90 208 105 C194 98 184 108 172 98 C164 106 156 98 152 90Z" fill="#D7CCFF"/>
      <path d="M0 180 C30 160 66 156 100 168 C138 180 178 164 214 160 C254 156 292 166 320 180Z" fill="#4C3CA0"/>
      <path d="M0 180 C20 170 44 170 62 180Z" fill="#7A66CF" opacity=".8"/>
      <path d="M238 180 C258 170 284 170 304 180Z" fill="#7A66CF" opacity=".8"/>
      ${s(174, 64, 5.5, '#FFE27A')}${flourish(110, 130, 4, '#FFE27A', 0.85)}`;
  },
};

export function biomeArt(id) {
  const draw = ART[id] || ART.cloud;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" class="biome-art-svg" role="img" aria-hidden="true">${draw()}</svg>`;
}
