# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Proyecto

Juego de Arkanoid en HTML, CSS y JavaScript puro, **cero dependencias** (sin npm, sin bundler, sin frameworks). El juego aún no está implementado: por ahora solo existen los assets.

## Ejecutar

No hay build, lint ni tests. Abrir `index.html` (en la raíz) directamente en el navegador, o servir la carpeta con cualquier servidor estático si el navegador bloquea recursos bajo `file://`.

## Assets existentes

- `assets/spritesheet.js` — script clásico (no módulo ES) que define globales; debe cargarse con `<script src="assets/spritesheet.js">` antes del código del juego:
  - `SPRITES`: coordenadas de recorte en el spritesheet para `paddle`, `ball` y `blocks.{gray,red,yellow,cyan,magenta,hotpink,green}`.
  - `EXPLOSION_FRAMES[color]`: 4 frames de animación de rotura por color de bloque; `EXPLOSION_DURATION` = 150 ms.
  - `loadSpritesheet(cb)`: carga la imagen una sola vez, la copia a un canvas offscreen y ejecuta los callbacks al terminar. El juego debe arrancar dentro de este callback.
  - `drawSprite(ctx, name, x, y, w, h)`: dibuja por nombre (`'paddle'`, `'ball'` o `'block_<color>'`).
  - `drawFrame(ctx, frame, x, y, w, h)`: dibuja un frame arbitrario (p. ej. de `EXPLOSION_FRAMES`).
- `assets/spritesheet-breakout.png` — se carga con la ruta relativa `assets/spritesheet-breakout.png`, por lo que el HTML que use `spritesheet.js` debe estar en la raíz del proyecto.
- `assets/sounds/ball-bounce.mp3` y `assets/sounds/break-sound.mp3` — efectos de rebote y rotura de bloque.

Nota: `EXPLOSION_FRAMES.gray` reutiliza las coordenadas de `red` (no hay frames de explosión grises propios en el spritesheet).
