# 🌸 Nanolu

**Nanolu** es un juego arcade web *kawaii* en 2D / 2.5D: escala una montaña de nubes, abre una caja misteriosa en la cima y lánzate montaña abajo con el vehículo que te toque.

> **Idea original y diseño: Natalia** 💕  
> Un juego pensado para ella: alegre, color pastel, fácil de entender y con un guiño a su nombre en cada rincón.

`HTML5` · `Canvas 2D` · `CSS3` · `JavaScript Vanilla (ES2020)` · `Vite 6` · `Web Audio API` · `SVG procedural` · sin dependencias de ejecución.

---

## ✨ Qué incluye

- **Bucle de juego en 3 fases**
  1. **Escalada:** plataformas verticales, saltos de precisión, barra de energía, fresas y corazones, nubes que se deshacen, placas de hielo, plataformas móviles y viento.
  2. **Cima:** 3 cajas misteriosas con animación, confeti y sonido; objeto de descenso con rareza (Común, Raro, Épico o Legendario) y 4 estadísticas reales.
  3. **Descenso:** runner pseudo-3D por carriles con saltos, deslizamientos, rampas con piruetas, turbos de estrella, imán de monedas y obstáculos graciosos.
- **Creador de avatar y perfil:** nombre (placeholder «Ej: Natalia»), 5 especies, 8 colores pastel, 4 accesorios, 3 expresiones y botón «Sorpréndeme». La vista previa es un SVG procedural.
- **3 montañas desbloqueables**
  - Colina de Nubes de Algodón (Fácil · día pastel)
  - Pico de Fresas Nevadas (Medio · atardecer rosa/naranja e hielo)
  - Cumbre Estelar (Difícil · noche mágica con auroras)
- **Tienda Kawaii Friends:** 6 personajes con habilidad pasiva (+monedas, +energía al escalar, +salto, +resistencia, +imán…). Se desbloquean con monedas.
- **Álbum / colección:** personajes, avatar personalizado y los 10 objetos misteriosos descubiertos (con contador de apariciones y estadísticas).
- **Ranking local:** top 10 de récords guardado en el dispositivo, con el nombre del jugador.
- **Persistencia:** todo se guarda en `localStorage` (`nanolu_save_v1`).
- **Gráficos:** 100 % procedurales. Canvas 2D para el juego y SVG generados por código para avatares, personajes, objetos, escenas de biomas e iconos. **Cero URLs externas de imágenes.**
- **Audio:** efectos sintetizados con Web Audio API (salto, monedas, combo, pirueta, choque, turbo, caja misteriosa, fanfarria, récord…) y botón de silenciar persistente.
- **Responsive:** teclado en escritorio y **joystick virtual** táctil/ratón; layout adaptado a móvil, tablet y escritorio, con `safe-area` para iOS y el joystick elevado por encima de la barra del sistema.
- **Game feel:** partículas, confeti, sacudida de pantalla, textos flotantes, aros de energía, estelas y transiciones suaves.
- **Ayudas para jugar sin frustrarse:** controles explicados en el inicio y al empezar cada fase, aviso «¡Busca una fresa!» cuando la energía está baja, sombra proyectada sobre la plataforma de abajo para intuir la caída, buffer de acciones en el descenso (si pulsas un pelín antes de aterrizar, la orden no se pierde) y pausa con recordatorio de controles y botón de sonido.

---

## 🚀 Cómo ejecutarlo

Requisitos: **Node.js 18 o superior** (probado con Node 22).

```bash
npm install
npm run dev
```

Abre la URL que indique Vite (por defecto `http://localhost:5173`).

Otros comandos:

```bash
npm run build      # genera dist/ y además Nanolu.html (versión de un solo archivo)
npm run preview    # sirve la build de producción
```

### Abrir sin servidor

Tras `npm run build` se generan:

- `Nanolu.html` en la raíz del proyecto.
- `dist/Nanolu.html`.

Ambos son el juego completo en **un único archivo HTML** (CSS y JS incrustados, favicon embebido): se pueden abrir con doble clic o arrastrar al navegador, sin conexión ni servidor.

---

## 🎮 Controles

| Acción | Teclado | Joystick virtual (táctil / ratón) |
| --- | --- | --- |
| Moverse / cambiar de carril | `←` `→` o `A` `D` | Inclina el joystick a izquierda o derecha |
| Saltar | `Espacio`, `↑` o `W` | Empuja el joystick hacia arriba (`↑`) |
| Deslizarse / caída rápida en el aire | `↓` o `S` | Empuja el joystick hacia abajo (`↓`) |
| Pausa / reanudar | `Esc` o `P` | Botón de pausa del HUD |
| Abrir caja misteriosa | Clic / toque / `Tab` + `Enter` | Toque |

### 🕹️ Joystick virtual (un solo pulgar)

El control principal en móvil y tablet es **un único joystick** situado abajo a la izquierda, elevado respecto al borde inferior para no tocar la barra de gestos ni los botones del sistema:

- **Escalada:** el eje horizontal es analógico (cuanto más inclinas, más rápido te mueves). Empujar hacia arriba —incluso en diagonal arriba-derecha o arriba-izquierda— **salta sin soltar la dirección**. Para volver a saltar hay que acercar el joystick al centro.
- **Descenso:** gestos direccionales por eje dominante: izquierda/derecha cambian de carril, arriba salta y abajo desliza (o cae rápido en el aire). Cada gesto se rearma al volver cerca del centro.
- Las etiquetas **Saltar** (arriba) y **Deslizar** (abajo, solo en descenso) indican las direcciones; las flechas `‹ ›` marcan los lados.
- El teclado sigue funcionando en PC y el joystick también se puede arrastrar con el ratón.

### Fase 1 · Escalada

- Muévete sobre cada plataforma y salta. Si te sales por el borde, caes (con un poco de margen y *coyote time*). El personaje salta **siempre a altura completa** (sin pulsación variable), con *coyote time* y *buffer de salto* para que sea cómodo.
- La energía baja poco a poco. **Fresas: +18**, **corazones: +28**. Caer fuera de pantalla cuesta **−9** y te devuelve a la última plataforma segura.
- **Nubes blancas (crumble):** se rompen 0,5 s después de pisarlas y reaparecen a los 2,8 s.
- **Hielo:** menos aceleración/frenada; puedes patinar.
- **Plataformas móviles:** te arrastran con ellas.
- **Viento:** empuja hacia la derecha mientras estás en el aire (más fuerte en montañas altas).

### Fase 2 · Cima

- Elige una de las 3 cajas. La rareza se sortea con pesos: **Común 56 % · Raro 28 % · Épico 12 % · Legendario 4 %** (las montañas difíciles mejoran ligeramente las probabilidades altas).
- Los objetos ya descubiertos se registran en el álbum en el momento de abrir la caja.

### Fase 3 · Descenso

- **Obstáculos bajos** (muñeco de nieve, troncos, gelatina): salta por encima.
- **Obstáculos altos** (nube baja, rama nevada, arco estelar): deslízate por debajo.
- **Rampas:** te lanzan por los aires y hacen piruetas automáticamente (1 o 2 según el salto del objeto). Pulsa **Saltar** en el aire una vez para añadir una **pirueta extra**; pulsa **Deslizar** en el aire para caer rápido.
- **Turbo de estrella:** 3,2 s de velocidad extra; durante el turbo los obstáculos se rompen con «¡Zas! +20».
- **Monedas:** cadena de combo que sube el multiplicador hasta **x2** (cada 8 monedas, hasta 5 niveles). Un choque o 2,8 s sin recoger reinician el combo.
- **Estado de cada estadística del objeto**
  - **Velocidad:** velocidad base = 320 + 24 × stat (344–440 px/s) y punta = base + 85.
  - **Salto:** impulso de salto = 520 + 28 × stat; en rampa = 830 + 28 × stat. Con Salto ≥ 4 la pirueta automática es doble.
  - **Imán de monedas:** radio = 70 + 29 × stat px (hasta 215 px, más bonus de Osito Miel).
  - **Resistencia:** reduce la pérdida de velocidad y el aturdimiento tras un choque (fórmula: factor = 0,62 + 0,058 × (resistencia − 1), con tope 0,93).
- **Habilidades de los Kawaii Friends**
  - Michi Lazo: +5 % monedas · Coco Nubecita: +12 % monedas · Lulú Capucha: +20 energía inicial al escalar.
  - Rana Tita: +12 % impulso de salto · Pingu Tornado: +1 resistencia · Osito Miel: +20 % radio de imán.
- **Recompensa final**
  - `monedasBase` = monedas recogidas + piruetas (40 cada una) + «Zas» de turbo.
  - `bonusDistancia` = distancia en metros × 0,3 (redondeado).
  - `total` = (monedasBase + bonusDistancia) × multiplicador de rareza (1 / 1,25 / 1,55 / 2) × bonus de personaje, redondeado.
  - `puntuación` = distancia × 2 + (monedasBase + bonusDistancia) × rareza + 80 × piruetas.

---

## 🧠 Física y arquitectura (resumen técnico)

### Escalada (unidades del mundo, `H = 600` lógicos)

- Gravedad `1900 px/s²`, salto `v₀ = −760 px/s`, altura máxima ≈ **152 px**. Los huecos generados miden entre 82 y 131 px, siempre alcanzables.
- Integración vertical con dt limitado a 34 ms; colisión *one-way*: solo se aterriza al cruzar el borde superior de una plataforma descendiendo.
- Aceleración en suelo `3400 px/s²`, en hielo `1300 px/s²`, en el aire `1900 px/s²`; velocidad máxima `285 px/s` (aire ×0,92).
- Cámara: sigue como ancla la **plataforma segura más alta pisada** (no los saltos en el aire). Así el último sitio seguro nunca se pierde de vista; la cámara solo sube suavemente (`1 − e^(−9·dt)`).
- Generación procedural: el número de saltos se calcula con `altura / huecoMedio`; los huecos se generan aleatoriamente y se normalizan para sumar exactamente la altura. Los 2 saltos previos a la cima se sesgan hacia el centro para garantizar que la meta siempre sea alcanzable.

### Descenso (proyección pseudo-3D)

- Proyección en perspectiva: `s = 1 / (1 + z · 0,0027)`; `x = W/2 + carril · separaciónCarriles · s`; `y = horizonte + (sueloCerca − horizonte) · s − altura · s`.
- El jugador está fijo en `z = 0`; el mundo avanza con `distancia += velocidad · dt`. Los carriles son `−1, 0, 1` y el cambio de carril se interpola suavemente con `damp`.
- Salto: gravedad `1850 px/s²`, impulso normal `520 + 28 × salto`; en rampa `830 + 28 × salto`. Altura sobre el suelo `h`; aterrizar implica `h ≤ 0`.
- Piruetas: en una rampa se calcula el tiempo de vuelo `2v/g` y la velocidad angular necesaria para completar 1 o 2 vueltas. Pulsar Saltar en el aire suma `2π / tiempoRestante` a la velocidad angular para completar una vuelta extra antes de aterrizar.
- Colisiones por carril y ventana de profundidad `[−48, 48]`; los obstáculos bajos se superan con `h ≥ 60`; los altos exigen `slideTimer > 0` en el suelo.
- Pista generada por patrones (monedas, obstáculo bajo, gelatina, arco alto, doble obstáculo, rampa, turbo) con separación decreciente según el progreso. Tras una rampa, su carril queda libre de obstáculos durante 560 px para garantizar un aterrizaje justo.

### Flujo de estados del juego

`idle → loading → climb → summit → descent → results`  
Con estados intermedios `paused` y `climbFail`. El bucle usa `requestAnimationFrame` con `dt` limitado; el canvas se redimensiona con `ResizeObserver` y `devicePixelRatio` (máx. 2x).

---

## 📁 Estructura del proyecto

```text
App_Nanolu/
├─ index.html                  # SPA: sprite SVG de iconos, cabecera, nav, escena de juego
├─ package.json
├─ vite.config.js
├─ vercel.json                 # Configuración de despliegue en Vercel
├─ scripts/
│  └─ make-standalone.mjs      # Genera Nanolu.html de un solo archivo a partir de dist/
├─ public/
│  └─ favicon.svg
└─ src/
   ├─ main.js                  # Controlador SPA: navegación, toasts, modal, arranque del juego
   ├─ core/
   │  ├─ config.js             # Biomas, objetos, personajes, rarezas y constantes de física
   │  ├─ store.js              # Persistencia localStorage, economía, ranking y desbloqueos
   │  ├─ audio.js              # Sintetizador Web Audio (SFX)
   │  └─ utils.js              # Matemáticas, color, Canvas, SVG→Imagen
   ├─ ui/
   │  ├─ art-avatar.js         # Avatar kawaii SVG (especies, accesorios, expresiones)
   │  ├─ art-objects.js        # 10 objetos misteriosos en SVG
   │  ├─ art-scenes.js         # Ilustraciones SVG de los 3 biomas + iconos
   │  ├─ screens.js            # Pantallas: inicio, montañas, tienda, álbum y perfil
   │  └─ screen-helpers.js
   ├─ game/
   │  ├─ game.js               # Orquestador: bucle, HUD, cima, pausa, resultados
   │  ├─ input.js              # Teclado + joystick virtual (gestos y eje analógico)
   │  ├─ particles.js          # Partículas, confeti, ondas y textos flotantes
   │  ├─ climb.js              # Fase 1 · Escalada
   │  └─ descent.js            # Fase 3 · Descenso
   └─ styles/
      ├─ base.css              # Tokens, cabecera, nav, botones, toasts, modales
      ├─ screens.css           # Estilos de las pantallas de la SPA
      └─ game.css              # HUD, controles, cajas, overlays y resultados
```

---

## 💾 Persistencia

Clave de `localStorage`: **`nanolu_save_v1`**. Guarda:

- `playerName`, `avatar` (especie, color, accesorio, expresión).
- `coins`, `unlockedCharacters`, `activeCharacter`.
- `unlockedBiomes`, `selectedBiome`, `biomeStats` (récord, cima, mejor distancia, mejores monedas).
- `discoveredObjects`, `objectCounts`, `ranking` (top 10), `totalRuns`, `totalTricks`, `totalCoinsEarned`.
- `muted` y `lastRunId`.

La carga fusiona de forma segura cualquier guardado antiguo o incompleto con los valores por defecto. El perfil incluye un botón para **reiniciar todo el progreso** con confirmación.

---

## 🌐 Despliegue automático en GitHub Pages

El repositorio incluye el workflow `.github/workflows/deploy-pages.yml`: cada `git push` a `main` instala dependencias, ejecuta `npm run build`, sube `dist/` como artefacto de Pages y publica el juego en:

**https://titinho19.github.io/Nanolu/**

El workflow también activa Pages automáticamente la primera vez (`actions/configure-pages` con `enablement: true`). Si el repositorio es privado, basta con permitir GitHub Pages desde **Settings → Pages → Source: GitHub Actions**.

---

## ☁️ Despliegue alternativo en Vercel desde GitHub

1. Entra en [vercel.com](https://vercel.com) → **Add New → Project** → importa el repositorio `titinho19/Nanolu`.
2. Vercel detecta Vite automáticamente (o usa `vercel.json`): build `npm run build`, salida `dist`.
3. Pulsa **Deploy**. Cada `git push` a `main` volverá a desplegar automáticamente.

No hay variables de entorno, backend ni recursos externos: es una SPA estática.

---

## 🧪 Notas de desarrollo y calidad

- **Sin dependencias de ejecución**: solo `vite` como dependencia de desarrollo.
- **Sin imágenes externas**: todos los personajes, objetos, biomas e iconos son SVG/Canvas procedurales; el *sprite* del jugador se rasteriza localmente desde el SVG del avatar para dibujarlo en Canvas.
- **Accesibilidad**: foco visible, `aria-label` en botones e iconos, `aria-live` en avisos, navegación por teclado en menús y modales, respeto a `prefers-reduced-motion` en animaciones decorativas.
- **Modo táctil**: los textos de ayuda cambian para explicar el joystick cuando se detecta un puntero grueso; el joystick se eleva y se adapta al `safe-area` del dispositivo. En pantallas verticales el descenso sube el punto de juego para que el joystick nunca tape al personaje.
- **Pausa automática** al ocultar la pestaña.
- El bloque de depuración (`window.__nanolu`) solo existe en desarrollo (`import.meta.env.DEV`); no se incluye en la build de producción.

---

## 💕 Créditos

- **Idea original y diseño:** Natalia (8 años).
- **Desarrollo:** Nanolu es un homenaje hecho con cariño, Canvas 2D, SVG y Web Audio.
- Los personajes y objetos son diseños originales de estilo *kawaii* inspirados en el universo de animalitos y amistades entrañables.

¡Gracias por jugar, Natalia! 🌈🍓⭐
