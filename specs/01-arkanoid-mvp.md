# SPEC 01 — MVP jugable de Arkanoid

> **Estado:** Borrador
> **Depende de:** —
> **Fecha:** 2026-12-07
> **Objetivo:** Un Arkanoid jugable de un solo nivel con paleta, pelota, bloques que explotan al romperse, vidas, puntuación y pantallas de victoria y game over.

## Alcance

**Dentro:**

- `index.html`, `style.css` y `game.js` en la raíz, cargados como scripts clásicos (no módulos ES) para que funcione bajo `file://`.
- Canvas con resolución lógica fija de 480×640, centrado y escalado por CSS manteniendo la proporción, con `image-rendering: pixelated`.
- Arranque del juego dentro del callback de `loadSpritesheet`.
- Paleta controlada con teclado (←/→ y A/D) y con ratón (sigue la X del cursor), limitada a los bordes del canvas.
- Pelota pegada a la paleta al empezar y tras perder una vida; Espacio o clic la lanza.
- Rebote en las paredes laterales y superior.
- Rebote en la paleta con ángulo según el punto de impacto (máx. 60° respecto a la vertical), a velocidad constante.
- Nivel único: rejilla de 6 filas × 13 columnas, una fila por color en este orden: `red`, `yellow`, `cyan`, `magenta`, `hotpink`, `green`. Cada bloque se rompe de un golpe.
- Animación de explosión con `EXPLOSION_FRAMES[color]` (4 frames en `EXPLOSION_DURATION` = 150 ms) en la posición del bloque roto.
- 3 vidas; perder la pelota por abajo resta una vida.
- +10 puntos por bloque roto.
- HUD dibujado en el canvas (franja superior) con puntos y vidas.
- Mensajes superpuestos en el canvas: "Pulsa Espacio", "Pausa", "¡Victoria!" y "Game Over".
- Tecla P para pausar y reanudar.
- Reinicio de partida desde las pantallas de victoria o game over con Espacio o clic.

**Fuera de alcance (para futuras specs):**

- Sonido (`ball-bounce.mp3`, `break-sound.mp3`).
- Varios niveles o progresión.
- Bloques `gray` (irrompibles o resistentes).
- Aumento de velocidad de la pelota.
- Power-ups.
- Persistencia (récords, `localStorage`).
- Controles táctiles o versión móvil.

## Modelo de datos

```js
// Constantes de layout (px lógicos)
const WIDTH = 480;
const HEIGHT = 640;
const HUD_HEIGHT = 40;

const PADDLE = { w: 80, h: 12, y: 600, speed: 420 };   // speed en px/s
const BALL   = { size: 12, speed: 300 };               // speed en px/s
const MAX_BOUNCE_ANGLE = Math.PI / 3;                  // 60°

const BRICK_ROWS = ['red', 'yellow', 'cyan', 'magenta', 'hotpink', 'green'];
const BRICK_COLS = 13;
const BRICK = { w: 32, h: 16, gap: 2, offsetX: 20, offsetY: 80 };

const POINTS_PER_BRICK = 10;
const START_LIVES = 3;

// Estado del juego
const state = {
  status: 'ready',      // 'ready' | 'playing' | 'paused' | 'won' | 'gameover'
  score: 0,
  lives: START_LIVES,
  paddle: { x: 200 },   // y fija en PADDLE.y
  ball: { x: 0, y: 0, vx: 0, vy: 0, stuck: true },
  bricks: [ /* { x, y, color, alive } */ ],
  explosions: [ /* { x, y, color, elapsed } */ ], // elapsed en ms
  input: { left: false, right: false, mouseX: null },
};
```

Convenciones:

- Origen de coordenadas arriba a la izquierda.
- Velocidades en píxeles por segundo; el bucle usa `requestAnimationFrame` con delta time.
- `x`/`y` de paleta, bloques y explosiones son la esquina superior izquierda; la pelota también (caja de `BALL.size`).
- Un bloque con `alive: false` deja de colisionar y de dibujarse en el mismo frame en que se rompe.
- Una explosión se elimina cuando `elapsed >= EXPLOSION_DURATION`; el frame que se dibuja es `floor(elapsed / (EXPLOSION_DURATION / 4))`.
- Ancho de la rejilla: 13 × 32 + 12 × 2 = 440 px, con 20 px de margen a cada lado.

## Plan de implementación

1. Crear `index.html` (canvas + `<script src="assets/spritesheet.js">` + `<script src="game.js">`), `style.css` (fondo oscuro, canvas centrado y escalado con proporción fija, `pixelated`) y `game.js` con `loadSpritesheet` que arranca un bucle `requestAnimationFrame` con delta time y limpia el canvas. Prueba manual: abrir `index.html` y ver el canvas vacío sin errores en consola.
2. Añadir la paleta: dibujo con `drawSprite(ctx, 'paddle', ...)`, entrada de teclado (←/→, A/D) y ratón (posición convertida a coordenadas lógicas teniendo en cuenta el escalado CSS), con límites en los bordes. Prueba manual: la paleta se mueve con ambos controles y no sale del canvas.
3. Añadir la pelota: pegada al centro de la paleta mientras `stuck`, lanzamiento con Espacio o clic, rebote en paredes laterales y superior (bajo `HUD_HEIGHT`). Si sale por abajo, vuelve a quedar pegada (sin vidas todavía). Prueba manual: lanzar y verla rebotar en las paredes.
4. Añadir el rebote en la paleta con ángulo según el punto de impacto (`MAX_BOUNCE_ANGLE`) y velocidad constante `BALL.speed`. Prueba manual: golpear con el borde desvía más que con el centro.
5. Generar la rejilla de bloques desde `BRICK_ROWS` y `BRICK`, dibujarla con `drawSprite(ctx, 'block_<color>', ...)` y añadir colisión pelota–bloque (rebote invirtiendo el eje del lado impactado, un bloque por frame). Prueba manual: los bloques desaparecen al tocarlos.
6. Añadir las explosiones: al romper un bloque se crea una entrada en `state.explosions` que se dibuja con `drawFrame` y `EXPLOSION_FRAMES[color]` y se elimina a los 150 ms. Prueba manual: cada bloque roto muestra su animación del color correcto.
7. Añadir puntuación y vidas: +10 por bloque, −1 vida al perder la pelota, y HUD en la franja superior con puntos y vidas. Prueba manual: los números cambian al romper bloques y al perder la pelota.
8. Añadir la máquina de estados (`ready`, `playing`, `paused`, `won`, `gameover`) con sus mensajes superpuestos, la pausa con P, la victoria al no quedar bloques vivos, el game over al llegar a 0 vidas y el reinicio con Espacio o clic. Prueba manual: recorrer todos los estados.

## Criterios de aceptación

- [ ] Abrir `index.html` directamente con `file://` carga el juego sin errores en la consola.
- [ ] Al cargar, la pelota está sobre la paleta y se ve el mensaje "Pulsa Espacio".
- [ ] ←/→ y A/D mueven la paleta, y mover el ratón sobre el canvas también.
- [ ] La paleta nunca sale de los bordes del canvas.
- [ ] Espacio o clic lanza la pelota desde el estado `ready`.
- [ ] La pelota rebota en las paredes laterales y superior, y nunca entra en la franja del HUD.
- [ ] Golpear la pelota con un extremo de la paleta la desvía más que golpearla con el centro, y el ángulo nunca supera 60° respecto a la vertical.
- [ ] La velocidad de la pelota es la misma antes y después de cada rebote.
- [ ] Hay 78 bloques (6 filas × 13 columnas), una fila por color en el orden `red`, `yellow`, `cyan`, `magenta`, `hotpink`, `green`.
- [ ] Un golpe rompe un bloque, este deja de colisionar en ese mismo frame y se reproduce su explosión del mismo color durante unos 150 ms.
- [ ] Cada bloque roto suma exactamente 10 puntos al marcador del HUD.
- [ ] La partida empieza con 3 vidas, y perder la pelota resta 1 y la vuelve a pegar a la paleta.
- [ ] Al perder la tercera vida se muestra "Game Over" y la pelota no se mueve.
- [ ] Al romper los 78 bloques se muestra "¡Victoria!" con la puntuación final de 780.
- [ ] P pausa el juego (todo queda congelado y se ve "Pausa"), y P de nuevo lo reanuda.
- [ ] Desde "Game Over" o "¡Victoria!", Espacio o clic reinicia con 3 vidas, 0 puntos y todos los bloques.
- [ ] El canvas se ve centrado y escalado sin deformarse al cambiar el tamaño de la ventana.
- [ ] El juego no reproduce ningún sonido.

## Decisiones

- **Sí:** tres archivos (`index.html`, `style.css`, `game.js`) con scripts clásicos. Es simple y compatible con `file://` y con `spritesheet.js`, que define globales.
- **No:** varios scripts en `src/` o módulos ES. Los módulos se bloquean bajo `file://`, y para un MVP sobran archivos.
- **No:** todo inline en `index.html`. Mezcla responsabilidades sin necesidad.
- **Sí:** controles de teclado y ratón a la vez. Cubre los dos estilos con poco código.
- **Sí:** la pelota se queda pegada a la paleta y se lanza con Espacio o clic. Así el jugador controla cuándo empieza cada vida.
- **No:** arranque automático con cuenta atrás.
- **Sí:** el ángulo de rebote depende del punto de impacto, con velocidad constante. Da control al jugador sin complicar la física.
- **No:** rebote especular simple. El jugador no podría dirigir la pelota.
- **No:** aceleración progresiva de la pelota. Queda fuera del MVP.
- **Sí:** canvas lógico de 480×640 escalado por CSS. Las coordenadas son estables y se ve bien en cualquier ventana.
- **No:** canvas a pantalla completa con redimensionado. Complica la rejilla y la física.
- **Sí:** HUD y mensajes dibujados en el canvas. Todo el render vive en un solo sitio (`game.js`).
- **No:** HUD en elementos HTML.
- **Sí:** las explosiones usan los assets existentes. Ya están en `spritesheet.js` y cuestan poco.
- **No:** sonido en el MVP. Se deja para otra spec aunque los `.mp3` ya existen.
- **No:** bloques `gray`. Su comportamiento (irrompible o resistente) se decidirá en la spec de niveles.
- **Sí:** velocidades en px/s con delta time. El juego va a la misma velocidad en monitores de 60 Hz y de 144 Hz.

## Riesgos

| Riesgo | Mitigación |
| ------ | ---------- |
| La pelota atraviesa un bloque o la paleta con un delta time grande (pestaña en segundo plano) | Limitar el delta time por frame (p. ej. a 1/30 s). |
| La pelota se queda atrapada dentro de la paleta o rebota varias veces seguidas | Solo rebotar si `vy > 0` y recolocar la pelota justo encima de la paleta. |
| El ratón da coordenadas erróneas por el escalado CSS | Convertir con `getBoundingClientRect()` y la relación entre el tamaño lógico y el visible. |
| La pelota queda en un bucle casi horizontal | El ángulo máximo de 60° garantiza siempre una componente vertical apreciable. |

## Qué **no** entra en esta spec

- Sonido.
- Varios niveles.
- Bloques `gray`.
- Aumento de velocidad.
- Power-ups.
- Récords o cualquier persistencia.
- Controles táctiles o móvil.

Cada uno de estos, si llega, irá en su propia spec.
