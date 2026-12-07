# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Proyecto

Juego de Arkanoid en HTML, CSS y JavaScript puro, **cero dependencias** (sin npm, sin bundler, sin frameworks).

## Ejecutar

No hay build, lint ni tests. Abrir `index.html` (en la raíz) directamente en el navegador, o servir la carpeta con cualquier servidor estático si el navegador bloquea recursos bajo `file://`. La verificación es manual, siguiendo las pruebas de cada paso del plan y los criterios de aceptación de la spec.

## Estructura

Todos los archivos son scripts clásicos (no módulos ES) que comparten globales. `index.html` los carga en este orden, y el orden importa:

1. `assets/spritesheet.js` — sprites y explosiones.
2. `sound.js` — efectos de sonido y silencio con la tecla M (SPEC 02).
3. `levels.js` — definición de los 5 niveles (SPEC 03).
4. `game.js` — bucle, estado, física, colisiones, HUD y máquina de estados (`ready`, `playing`, `paused`, `won`, `gameover`).

## Metodología: desarrollo guiado por specs

Ninguna funcionalidad se implementa sin una spec aprobada en `specs/`. El ciclo de cada funcionalidad es:

1. **Diseñar la spec** con `/spec <descripción>`. Se crea `specs/NN-slug.md` (numeración correlativa: `01-arkanoid-mvp`, `02-efectos-de-sonido`, `03-niveles`…). En esta fase no se escribe código: se hacen preguntas hasta que no quede nada ambiguo.
2. **Aprobar la spec**: el usuario la revisa y cambia la cabecera a `> **Estado:** Aprobado`. Se hace commit solo de la spec (p. ej. "Spec 03 aprobada").
3. **Implementar** con `/spec-impl NN-slug`. Solo se puede implementar una spec cuyo estado sea "Aprobado". Se sigue el plan de implementación paso a paso, pausando para revisar el diff tras cada paso.
4. **Cerrar la spec**: al terminar, se cambia la cabecera a `> **Estado:** Implementado` y se hace commit del código junto con ese cambio (p. ej. "Spec 03 implementado").

Estructura de cada spec (respetarla en specs nuevas):

- Cabecera con `Estado`, `Depende de`, `Fecha` y `Objetivo`.
- `## Alcance` (dentro / fuera de alcance), `## Modelo de datos`, `## Plan de implementación` (pasos numerados, cada uno con su prueba manual), `## Criterios de aceptación` (checklist), `## Decisiones`, `## Riesgos` y `## Qué **no** entra en esta spec`.

Reglas:

- La spec es el contrato: implementar exactamente su alcance, sin añadir lo que está "fuera de alcance". Si algo no está definido o hay que desviarse, preguntar en lugar de improvisar.
- No modificar specs ya implementadas para añadir funcionalidad nueva: crear una spec nueva que dependa de las anteriores.
- `specs/.spec-config.yml` configura `/spec-impl`: `AutoCreateBranch` (crear rama `spec-NN-slug` automáticamente) y `AutoCommitSteps` (hacer commit de cada paso; actualmente `false`, los commits los decide el usuario).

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
