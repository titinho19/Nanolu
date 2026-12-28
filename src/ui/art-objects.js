// Objetos misteriosos de descenso, dibujados a mano en SVG procedural.
// Cada objeto tiene un aspecto único y reconocible en la caja, el álbum y el juego.

import { starPathD, escapeHtml } from '../core/utils.js';
import { getObject } from '../core/config.js';

const OUT = '#51365F';
const GOLD = '#FFD65C';
let uid = 0;

function starS(cx, cy, outer, fill = GOLD, sw = 2.4, rot = -Math.PI / 2, inner = outer * 0.46) {
  return `<path d="${starPathD(cx, cy, outer, inner, 5, rot)}" fill="${fill}" stroke="${OUT}" stroke-width="${sw}" stroke-linejoin="round"/>`;
}

function sparkle(cx, cy, r, fill = '#FFFFFF') {
  return `<path d="${starPathD(cx, cy, r, r * 0.26, 4, 0)}" fill="${fill}"/>`;
}

const DRAWERS = {
  cloud_cushion() {
    return `
      <g stroke="${OUT}" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round">
        <path d="M32 22 Q42 14 52 20" fill="none" stroke-width="2.6" opacity=".55"/>
        ${sparkle(158, 20, 7, '#FFE27A')}${sparkle(20, 46, 5, '#FFFFFF')}
        <path d="M38 92 C18 92 13 68 31 60 C27 38 54 26 74 40 C85 18 120 20 128 43 C152 38 168 62 150 78 C156 94 132 104 112 96 C96 106 58 104 38 92 Z" fill="#ECF8FF"/>
        <path d="M42 90 C62 99 120 100 147 83 C149 93 128 103 107 95 C88 105 56 102 42 90 Z" fill="#BEDDF6" stroke="none" opacity=".8"/>
        <path d="M52 48 C58 41 68 40 75 45" fill="none" stroke="#FFFFFF" stroke-width="5"/>
        <path d="M70 70 Q78 78 86 70" fill="none" stroke-width="4.2"/>
        <path d="M104 70 Q112 78 120 70" fill="none" stroke-width="4.2"/>
        <ellipse cx="63" cy="81" rx="8.5" ry="4.8" fill="#FFA9C6" opacity=".78" stroke="none"/>
        <ellipse cx="124" cy="81" rx="8.5" ry="4.8" fill="#FFA9C6" opacity=".78" stroke="none"/>
        <path d="M93 80 Q100 88 107 80" fill="none" stroke-width="3.8"/>
        <path d="M146 60 q5 5 1 10 M154 63 q4 4 1 8" fill="none" stroke-width="3" opacity=".55"/>
        <path d="M153 36 Q160 30 164 34" fill="none" stroke-width="3"/>
        ${starS(162, 44, 8, GOLD, 2.6)}
      </g>`;
  },

  star_scooter() {
    return `
      <g stroke="${OUT}" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round">
        <path d="M10 56h16 M6 68h12 M16 82h12" fill="none" stroke-width="3.4" opacity=".5"/>
        ${sparkle(164, 30, 7, '#FFE27A')}${sparkle(26, 24, 5, '#FFFFFF')}
        <path d="M45 78v12 M133 78v12" stroke-width="6"/>
        ${starS(45, 93, 21, GOLD, 4, -Math.PI / 2, 10)}
        ${starS(133, 93, 21, GOLD, 4, -Math.PI / 2, 10)}
        <circle cx="45" cy="93" r="5.5" fill="#FF9FC4" stroke-width="3"/>
        <circle cx="133" cy="93" r="5.5" fill="#FF9FC4" stroke-width="3"/>
        <rect x="30" y="61" width="106" height="16" rx="8" fill="#FF9FC4"/>
        <rect x="42" y="60" width="58" height="6.5" rx="3.2" fill="#FFD5E5" stroke="none"/>
        <path d="M128 66 L141 26" stroke-width="11"/>
        <path d="M128 66 L141 26" stroke="#9CE8D0" stroke-width="5.2"/>
        <rect x="115" y="18" width="50" height="11" rx="5.5" fill="#9CE8D0"/>
        <path d="M121 18v11 M159 18v11" stroke-width="3" opacity=".55"/>
        ${starS(142, 15, 9, GOLD, 2.8)}
        ${starS(110, 69, 5.5, '#FFF4B8', OUT, 2)}
      </g>`;
  },

  donut_float() {
    const clip = `donut-clip-${++uid}`;
    return `
      <defs><clipPath id="${clip}"><circle cx="90" cy="58" r="46"/></clipPath></defs>
      <g stroke="${OUT}" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round">
        ${sparkle(24, 22, 7, '#FFE27A')}${sparkle(160, 88, 6, '#FFFFFF')}${sparkle(158, 22, 5, '#FFFFFF')}
        <circle cx="90" cy="59" r="47" fill="#FFD2A6"/>
        <circle cx="90" cy="59" r="35" fill="#F3B983" opacity=".5" stroke="none"/>
        <g clip-path="url(#${clip})">
          <path d="M36 58 C36 26 62 8 90 8 C118 8 144 26 144 58 C140 68 130 60 122 68 C115 75 105 65 98 70 C92 75 84 65 77 69 C70 73 62 64 55 67 C48 70 42 64 36 58 Z" fill="#FF9FC4" stroke="none"/>
          <path d="M44 48 C52 30 68 20 83 16" fill="none" stroke="#FFD5E5" stroke-width="6"/>
          <g stroke="none">
            <rect x="55" y="28" width="10" height="4" rx="2" fill="#FFF1A8" transform="rotate(-28 60 30)"/>
            <rect x="80" y="20" width="10" height="4" rx="2" fill="#A8EFD5" transform="rotate(18 85 22)"/>
            <rect x="106" y="25" width="10" height="4" rx="2" fill="#CDBBFF" transform="rotate(35 111 27)"/>
            <rect x="126" y="40" width="10" height="4" rx="2" fill="#A9D9FF" transform="rotate(58 131 42)"/>
            <rect x="46" y="45" width="10" height="4" rx="2" fill="#FFFFFF" transform="rotate(52 51 47)"/>
            <rect x="70" y="41" width="9" height="3.8" rx="1.9" fill="#FFEE9C" transform="rotate(-12 74 43)"/>
            <rect x="108" y="44" width="9" height="3.8" rx="1.9" fill="#FFFFFF" transform="rotate(-24 112 46)"/>
            <rect x="132" y="58" width="9" height="3.8" rx="1.9" fill="#FFEE9C" transform="rotate(82 136 60)"/>
          </g>
        </g>
        <circle cx="90" cy="59" r="47" fill="none"/>
        <circle cx="90" cy="62" r="14" fill="#FFF6FB"/>
        <circle cx="90" cy="62" r="14" fill="none"/>
        <circle cx="132" cy="79" r="4.2" fill="#FFD2A6" stroke-width="2.6"/>
        ${sparkle(58, 14, 5, '#FFFFFF')}
      </g>`;
  },

  magic_umbrella() {
    const clip = `umb-clip-${++uid}`;
    const canopy = 'M20 64 C24 24 66 9 90 9 C114 9 156 24 160 64 C150 54 137 54 127 64 C118 54 107 54 99 64 C91 54 82 54 73 64 C64 54 52 54 43 64 C35 56 27 58 20 64 Z';
    return `
      <defs><clipPath id="${clip}"><path d="${canopy}"/></clipPath></defs>
      <g stroke="${OUT}" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round">
        ${sparkle(24, 92, 6, '#FFFFFF')}${sparkle(160, 86, 7, '#FFE27A')}${sparkle(40, 26, 5, '#FFFFFF')}
        <g clip-path="url(#${clip})">
          <rect x="12" y="4" width="156" height="70" fill="#FFB3D1" stroke="none"/>
          <path d="M34 70 C36 36 58 16 82 6 L88 70 Z" fill="#CDBBFF" stroke="none"/>
          <path d="M60 72 C62 40 74 18 88 4 L98 4 C90 24 88 46 90 72 Z" fill="#FFF1A8" stroke="none"/>
          <path d="M102 72 C104 44 112 20 124 8 C142 20 152 42 156 72 Z" fill="#A8EFD5" stroke="none"/>
          <path d="M20 64 C24 24 66 9 90 9 C114 9 156 24 160 64" fill="none" stroke="none"/>
        </g>
        <path d="${canopy}" fill="none"/>
        <path d="M90 60 V97" stroke-width="10"/>
        <path d="M90 60 V97" stroke="#CDBBFF" stroke-width="4.6"/>
        <path d="M90 97 Q90 111 101 111 Q111 111 111 100" fill="none" stroke-width="10"/>
        <path d="M90 97 Q90 111 101 111 Q111 111 111 100" fill="none" stroke="#CDBBFF" stroke-width="4.6"/>
        <path d="M122 64 Q132 68 132 78" fill="none" stroke-width="2.8"/>
        ${starS(132, 88, 9, GOLD, 2.8)}
        ${starS(90, 7, 9.5, GOLD, 2.8)}
      </g>`;
  },

  rainbow_sled() {
    const clip = `sled-clip-${++uid}`;
    const body = 'M34 50 C58 38 102 38 124 52 L148 64 C158 70 156 85 142 88 L40 88 C27 88 24 74 28 62 Z';
    return `
      <defs><clipPath id="${clip}"><path d="${body}"/></clipPath></defs>
      <g stroke="${OUT}" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round">
        <path d="M8 54h17 M4 68h14 M12 82h12" fill="none" stroke-width="3.4" opacity=".5"/>
        ${sparkle(154, 30, 7, '#FFFFFF')}${sparkle(168, 52, 5, '#FFE27A')}${sparkle(28, 26, 5, '#FFFFFF')}
        <path d="M22 99 C58 110 116 110 154 97 C167 93 167 79 153 78" fill="none" stroke-width="11"/>
        <path d="M22 99 C58 110 116 110 154 97 C167 93 167 79 153 78" fill="none" stroke="#CDBBFF" stroke-width="5.4"/>
        <path d="M48 86 V99 M128 86 V99" fill="none" stroke-width="6"/>
        <path d="M36 56 C28 36 48 28 59 42" fill="none" stroke-width="10"/>
        <path d="M36 56 C28 36 48 28 59 42" fill="none" stroke="#FF9FC4" stroke-width="4.6"/>
        <g clip-path="url(#${clip})">
          <rect x="20" y="34" width="144" height="60" fill="#FF9FC4" stroke="none"/>
          <path d="M48 34 L72 34 L52 92 L28 92 Z" fill="#FFF1A8" stroke="none"/>
          <path d="M84 34 L106 34 L86 92 L64 92 Z" fill="#A8EFD5" stroke="none"/>
          <path d="M118 34 L140 34 L120 92 L98 92 Z" fill="#CDBBFF" stroke="none"/>
        </g>
        <path d="${body}" fill="none"/>
        <path d="M40 52 C62 43 98 43 119 53" fill="none" stroke="#FFFFFF" stroke-width="4" opacity=".75"/>
        ${starS(136, 72, 9, GOLD, 2.8)}
      </g>`;
  },

  melon_roller() {
    return `
      <g stroke="${OUT}" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round">
        ${sparkle(22, 28, 6, '#FFFFFF')}${sparkle(158, 20, 7, '#FFE27A')}${sparkle(162, 62, 5, '#FFFFFF')}
        <circle cx="90" cy="57" r="57" fill="none" stroke="none"/>
        <ellipse cx="90" cy="58" rx="57" ry="44" fill="#FF8FAE"/>
        <path d="M35 62 C41 92 68 102 90 102 C112 102 139 92 145 62 C127 80 53 80 35 62 Z" fill="#8EDFAE"/>
        <path d="M43 73 C60 86 120 86 137 73" fill="none" stroke="#D8F8E4" stroke-width="4" opacity=".8"/>
        <path d="M96 17 Q98 7 108 9" fill="none" stroke-width="7"/>
        <path d="M96 17 Q98 7 108 9" fill="none" stroke="#7FD9AE" stroke-width="3.4"/>
        <ellipse cx="121" cy="14" rx="13" ry="7" transform="rotate(-22 121 14)" fill="#8EDFAE"/>
        <g fill="${OUT}" stroke="none">
          <ellipse cx="58" cy="42" rx="2.8" ry="4.6" transform="rotate(-28 58 42)"/>
          <ellipse cx="120" cy="42" rx="2.8" ry="4.6" transform="rotate(28 120 42)"/>
          <ellipse cx="72" cy="31" rx="2.6" ry="4.2" transform="rotate(-12 72 31)"/>
          <ellipse cx="108" cy="30" rx="2.6" ry="4.2" transform="rotate(12 108 30)"/>
          <ellipse cx="90" cy="70" rx="2.6" ry="4.2"/>
        </g>
        <circle cx="74" cy="55" r="7.5" fill="${OUT}" stroke="none"/>
        <circle cx="106" cy="55" r="7.5" fill="${OUT}" stroke="none"/>
        <circle cx="76.5" cy="52.5" r="2.7" fill="#FFFFFF" stroke="none"/>
        <circle cx="108.5" cy="52.5" r="2.7" fill="#FFFFFF" stroke="none"/>
        <path d="M84 63 Q90 69 96 63" fill="none" stroke-width="3.8"/>
        <ellipse cx="59" cy="64" rx="7" ry="4" fill="#FFC0D2" opacity=".85" stroke="none"/>
        <ellipse cx="121" cy="64" rx="7" ry="4" fill="#FFC0D2" opacity=".85" stroke="none"/>
        <circle cx="49" cy="99" r="14" fill="#FFE27A"/>
        <circle cx="131" cy="99" r="14" fill="#FFE27A"/>
        <circle cx="49" cy="99" r="5" fill="#FF9FC4" stroke-width="2.8"/>
        <circle cx="131" cy="99" r="5" fill="#FF9FC4" stroke-width="2.8"/>
      </g>`;
  },

  winged_skate() {
    const wing = 'M84 70 C60 64 32 44 14 14 C34 20 46 28 52 33 C42 24 32 16 24 8 C48 12 70 26 80 43 C76 29 70 17 64 8 C84 20 94 42 96 64 Z';
    return `
      <g stroke="${OUT}" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round">
        <g transform="translate(180 0) scale(-1 1)"><path d="${wing}" fill="#FFFFFF"/><path d="M74 58 C58 48 42 34 30 20 M82 54 C72 40 62 28 52 18" fill="none" stroke="#B9D9FF" stroke-width="3.4"/></g>
        <path d="${wing}" fill="#FFFFFF"/>
        <path d="M74 58 C58 48 42 34 30 20 M82 54 C72 40 62 28 52 18" fill="none" stroke="#B9D9FF" stroke-width="3.4"/>
        ${sparkle(18, 44, 6, '#FFE27A')}${sparkle(162, 44, 6, '#FFE27A')}${sparkle(150, 16, 5, '#FFFFFF')}
        <path d="M50 84 V96 M130 84 V96" fill="none" stroke-width="6"/>
        <rect x="27" y="67" width="126" height="18" rx="9" fill="#9CE8D0"/>
        <rect x="58" y="66" width="62" height="7" rx="3.5" fill="#FFE27A"/>
        <path d="M36 76h16" fill="none" stroke="#FFFFFF" stroke-width="3.4" opacity=".8"/>
        ${starS(128, 76, 6, GOLD, 2.2)}
        <circle cx="50" cy="97" r="13" fill="#FF9FC4"/>
        <circle cx="130" cy="97" r="13" fill="#FF9FC4"/>
        <circle cx="50" cy="97" r="4.8" fill="#FFE27A" stroke-width="2.6"/>
        <circle cx="130" cy="97" r="4.8" fill="#FFE27A" stroke-width="2.6"/>
      </g>`;
  },

  bubble_unicorn() {
    const ring = 'M31 77 a61 27 0 1 0 122 0 a61 27 0 1 0 -122 0 Z M66 78 a26 10.5 0 1 0 52 0 a26 10.5 0 1 0 -52 0 Z';
    const mane = ['#FFB7D5', '#A9D9FF', '#CDBBFF', '#FFE27A'];
    return `
      <g stroke="${OUT}" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round">
        ${sparkle(24, 30, 6, '#FFFFFF')}${sparkle(154, 22, 7, '#FFE27A')}${sparkle(166, 58, 5, '#FFFFFF')}${sparkle(22, 70, 5, '#FFE27A')}
        <path d="${ring}" fill="#FFF9FD" fill-rule="evenodd"/>
        <path d="M43 69 C50 60 60 55 72 53" fill="none" stroke="#FFB7D5" stroke-width="9"/>
        <path d="M92 50 C100 50 106 51 112 52" fill="none" stroke="#A9D9FF" stroke-width="9"/>
        <path d="M129 58 C138 62 145 68 149 75" fill="none" stroke="#CDBBFF" stroke-width="9"/>
        <path d="M124 95 C114 100 104 103 95 104" fill="none" stroke="#FFB7D5" stroke-width="9"/>
        <path d="M36 80 C40 88 48 94 58 98" fill="none" stroke="#A9D9FF" stroke-width="8"/>
        <g>
          <circle cx="91" cy="31" r="11" fill="${mane[0]}"/>
          <circle cx="99" cy="46" r="11" fill="${mane[1]}"/>
          <circle cx="94" cy="61" r="10" fill="${mane[2]}"/>
          <circle cx="86" cy="72" r="9" fill="${mane[3]}"/>
        </g>
        <path d="M56 19 L69 1 L77 21 Z" fill="${GOLD}"/>
        <path d="M61 14 L68 5 M65 17 L72 10" fill="none" stroke="#FFF4B8" stroke-width="2.6"/>
        <path d="M82 17 Q94 7 99 25 Q89 30 82 17 Z" fill="#FFF9FD"/>
        <circle cx="65" cy="44" r="27" fill="#FFF9FD"/>
        <path d="M53 42 Q58 47 63 42" fill="none" stroke-width="3.8"/>
        <path d="M68 42 Q73 47 78 42" fill="none" stroke-width="3.8"/>
        <ellipse cx="47" cy="51" rx="6.5" ry="3.8" fill="#FFB7D5" opacity=".8" stroke="none"/>
        <path d="M60 52 Q65 57 70 52" fill="none" stroke-width="3.4"/>
      </g>`;
  },

  cloud_dragon() {
    const wing = 'M60 72 C48 65 38 67 28 75 C25 62 35 53 48 56 C42 45 50 35 63 38 C66 48 68 58 72 66 Z';
    return `
      <g stroke="${OUT}" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round">
        ${sparkle(18, 28, 6, '#FFE27A')}${sparkle(164, 30, 6, '#FFFFFF')}${sparkle(156, 62, 5, '#FFE27A')}
        <g transform="translate(180 0) scale(-1 1)"><path d="${wing}" fill="#FFFFFF"/><path d="M44 62 q-5 4 -7 8 M52 46 q-4 5 -4 10" fill="none" stroke="#C9C0FF" stroke-width="3" stroke-linecap="round"/></g>
        <path d="${wing}" fill="#FFFFFF"/>
        <path d="M44 62 q-5 4 -7 8 M52 46 q-4 5 -4 10" fill="none" stroke="#C9C0FF" stroke-width="3"/>
        <path d="M120 94 C140 102 156 94 152 78" fill="none" stroke-width="7"/>
        <path d="M120 94 C140 102 156 94 152 78" fill="none" stroke="#B9B4FF" stroke-width="3.2"/>
        ${starS(153, 72, 8, GOLD, 2.6)}
        <ellipse cx="72" cy="110" rx="13" ry="7" fill="#B9B4FF"/>
        <ellipse cx="108" cy="110" rx="13" ry="7" fill="#B9B4FF"/>
        <ellipse cx="90" cy="83" rx="35" ry="32" fill="#B9B4FF"/>
        <ellipse cx="90" cy="89" rx="21" ry="21" fill="#FFF1D6" stroke="none"/>
        <ellipse cx="58" cy="50" rx="12" ry="8" transform="rotate(-28 58 50)" fill="#8FE0C4"/>
        <ellipse cx="122" cy="50" rx="12" ry="8" transform="rotate(28 122 50)" fill="#8FE0C4"/>
        <path d="M67 27 Q57 10 67 5 Q75 14 77 25 Z" fill="${GOLD}"/>
        <path d="M113 27 Q123 10 113 5 Q105 14 103 25 Z" fill="${GOLD}"/>
        <ellipse cx="90" cy="47" rx="36" ry="30" fill="#C7C1FF"/>
        <ellipse cx="90" cy="58" rx="21" ry="13" fill="#EBE7FF"/>
        <circle cx="81" cy="57" r="2.3" fill="${OUT}" stroke="none"/>
        <circle cx="99" cy="57" r="2.3" fill="${OUT}" stroke="none"/>
        <path d="M84 64 Q90 69 96 64" fill="none" stroke-width="3.6"/>
        <circle cx="70" cy="44" r="8" fill="${OUT}" stroke="none"/>
        <circle cx="110" cy="44" r="8" fill="${OUT}" stroke="none"/>
        <circle cx="73" cy="41" r="2.8" fill="#FFFFFF" stroke="none"/>
        <circle cx="113" cy="41" r="2.8" fill="#FFFFFF" stroke="none"/>
        <ellipse cx="59" cy="54" rx="7" ry="4" fill="#FFB7D5" opacity=".82" stroke="none"/>
        <ellipse cx="121" cy="54" rx="7" ry="4" fill="#FFB7D5" opacity=".82" stroke="none"/>
      </g>`;
  },

  comet_phoenix() {
    return `
      <g stroke="${OUT}" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round">
        ${sparkle(22, 56, 7, '#FFE27A')}${sparkle(44, 24, 5, '#FFFFFF')}${sparkle(168, 84, 6, '#FFE27A')}${sparkle(14, 96, 4.5, '#FFFFFF')}${sparkle(62, 100, 4.5, '#FFFFFF')}
        <path d="M94 68 C68 90 38 98 8 84 C32 86 54 76 72 58 Z" fill="#FFB36B"/>
        <path d="M92 62 C64 67 38 63 14 44 C38 51 63 47 82 50 Z" fill="#FF8FAE"/>
        <path d="M92 73 C72 92 50 106 22 108 C46 99 62 86 76 70 Z" fill="#FFE27A"/>
        <path d="M78 66 C58 70 42 72 28 68 M82 76 C66 86 54 92 40 96" fill="none" stroke="#FFE7C4" stroke-width="3" opacity=".8"/>
        <path d="M100 60 C82 48 62 46 45 52 C60 56 70 62 78 70 C66 68 56 70 48 77 C66 83 88 77 100 66 Z" fill="#FF8FAE"/>
        <path d="M88 58 C76 54 66 54 58 56" fill="none" stroke="#FFE27A" stroke-width="3.4" opacity=".85"/>
        <ellipse cx="108" cy="67" rx="24" ry="19" fill="#FF9EC7"/>
        <ellipse cx="112" cy="70" rx="14" ry="11" fill="#FFE1D6" stroke="none"/>
        <path d="M103 57 C101 36 117 15 150 6 C141 20 137 28 135 34 C147 24 160 20 172 20 C160 34 148 44 137 50 C147 46 158 46 166 50 C150 62 126 65 103 57 Z" fill="#FFB36B"/>
        <path d="M111 51 C114 38 125 26 140 18 C132 28 128 38 127 46 C138 37 147 34 156 34 C143 45 127 52 111 51 Z" fill="#FFE27A" stroke="none"/>
        <path d="M114 36 C108 22 122 14 127 24 C130 14 143 17 139 31" fill="#FFE27A"/>
        <circle cx="125" cy="50" r="17" fill="#FFB36B"/>
        <path d="M140 46 L158 53 L140 60 Z" fill="${GOLD}"/>
        <path d="M122 48 Q127 42 132 48" fill="none" stroke-width="3.8"/>
        <ellipse cx="121" cy="56" rx="5.5" ry="3.2" fill="#FF8FAE" opacity=".82" stroke="none"/>
      </g>`;
  },
};

export function objectSvg(id, opts = {}) {
  const drawer = DRAWERS[id] || DRAWERS.cloud_cushion;
  const obj = getObject(id);
  const label = opts.label || (obj ? `${obj.name} (${obj.rarity})` : 'Objeto misterioso');
  const cls = opts.className ? ` ${escapeHtml(opts.className)}` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 120" class="object-svg${cls}" role="img" aria-label="${escapeHtml(label)}">${drawer()}</svg>`;
}

export const OBJECT_IDS = Object.keys(DRAWERS);
