# SPEC 03 — Niveles

> **Estado:** Implementado
> **Depende de:** SPEC 01, SPEC 02
> **Fecha:** 2026-12-07
> **Objetivo:** Cinco niveles definidos en `levels.js`, con bloques `gray` de dos golpes, que se juegan en orden y, al superar el último, vuelven a empezar desde el nivel 1 con la pelota más rápida.

## Alcance

**Dentro:**

- Nuevo archivo `levels.js` en la raíz, script clásico (no módulo ES), cargado en `index.html` entre `sound.js` y `game.js`.
- 5 niveles definidos como arrays de strings: una string por fila, 13 caracteres por fila, máximo 8 filas, un carácter por bloque.
- El nivel 1 es la rejilla actual de SPEC 01 (6 × 13, una fila por color).
- Bloques `gray` resistentes: necesitan 2 golpes. Tras el primero se dibujan semitransparentes (`globalAlpha = 0.5`). Al romperse suman 20 puntos y explotan con `EXPLOSION_FRAMES.gray`.
- El resto de colores se siguen rompiendo de un golpe y sumando 10 puntos.
- Al romper todos los bloques de un nivel que no es el último: se carga el siguiente nivel, se conservan puntos y vidas, la pelota vuelve a la paleta y el estado pasa a `ready`.
- La velocidad de la pelota no cambia entre niveles de una misma vuelta.
- Al romper todos los bloques del nivel 5: estado `won` con el mensaje "¡Victoria!".
- Desde `won`, Espacio o clic empieza una nueva vuelta: nivel 1, se conservan puntos y vidas, y la velocidad de la pelota se multiplica por 1.15, con un tope de 600 px/s.
- Desde `gameover`, Espacio o clic reinicia por completo: vuelta 1, nivel 1, 0 puntos, 3 vidas y velocidad base de 300 px/s.
- "Nivel N" en el HUD y como título del mensaje del estado `ready`.
- Subdivisión del movimiento de la pelota en subpasos para que no atraviese bloques a velocidades altas.

**Fuera de alcance (para futuras specs):**

- Bloques irrompibles.
- Más de 2 golpes o resistencia configurable por bloque.
- Sprite propio de bloque dañado (no existe en el spritesheet).
- Mostrar el número de vuelta en el HUD.
- Selector de nivel, menú o contraseñas de nivel.
- Editor de niveles o carga de niveles desde JSON externo.
- Guardar el progreso o récords (`localStorage`).
- Sonidos nuevos para pasar de nivel o para el primer golpe a un `gray`.
- Power-ups.

## Modelo de datos

```js
// levels.js
const BRICK_CHARS = {
  R: 'red', Y: 'yellow', C: 'cyan', M: 'magenta',
  P: 'hotpink', G: 'green', X: 'gray',
  // '.' = hueco sin bloque
};

const LEVELS = [
  // Nivel 1 — rejilla clásica (78 bloques)
  [
    'RRRRRRRRRRRRR',
    'YYYYYYYYYYYYY',
    'CCCCCCCCCCCCC',
    'MMMMMMMMMMMMM',
    'PPPPPPPPPPPPP',
    'GGGGGGGGGGGGG',
  ],
  // Nivel 2 — pirámide con base gray (36 de color + 13 gray)
  [
    '......R......',
    '.....YYY.....',
    '....CCCCC....',
    '...MMMMMMM...',
    '..PPPPPPPPP..',
    '.GGGGGGGGGGG.',
    'XXXXXXXXXXXXX',
  ],
  // Nivel 3 — ajedrez (21 de color + 18 gray)
  [
    'R.Y.C.M.P.G.R',
    '.X.X.X.X.X.X.',
    'Y.C.M.P.G.R.Y',
    '.X.X.X.X.X.X.',
    'C.M.P.G.R.Y.C',
    '.X.X.X.X.X.X.',
  ],
  // Nivel 4 — marco gray (36 de color + 38 gray)
  [
    'XXXXXXXXXXXXX',
    'X...........X',
    'X.RRRRRRRRR.X',
    'X.YYYYYYYYY.X',
    'X.CCCCCCCCC.X',
    'X.PPPPPPPPP.X',
    'X...........X',
    'XXXXXXXXXXXXX',
  ],
  // Nivel 5 — rombo (25 de color + 15 gray)
  [
    '......X......',
    '.....XRX.....',
    '....XRYRX....',
    '...XRYCYRX...',
    '..XRYCMCYRX..',
    '...XRYCYRX...',
    '....XRYRX....',
    '.....XRX.....',
  ],
];
```

```js
// game.js — constantes nuevas o cambiadas
const BRICK_HITS = { gray: 2 };            // el resto de colores: 1
const BRICK_POINTS = { gray: 20 };         // el resto de colores: POINTS_PER_BRICK (10)
const LAP_SPEED_FACTOR = 1.15;
const BALL_MAX_SPEED = 600;                // px/s
const BALL_MAX_STEP = BALL.size / 2;       // px máximos por subpaso de movimiento
// Se elimina BRICK_ROWS: el layout sale de LEVELS.

// Estado: campos nuevos
const state = {
  // ...campos de SPEC 01 y 02
  level: 1,              // 1..LEVELS.length
  lap: 1,                // vuelta actual, empieza en 1
  ballSpeed: BALL.speed, // px/s; sustituye a BALL.speed en lanzamiento y rebote con paleta
  bricks: [ /* { x, y, color, hits, alive } */ ],  // hits = golpes restantes
};

// Funciones nuevas
// createBricks(levelNumber) → construye state.bricks a partir de LEVELS[levelNumber - 1]
// loadLevel(levelNumber)    → state.level, bricks nuevos, estado 'ready', pelota pegada
// startNextLap()            → lap + 1, ballSpeed = min(ballSpeed × 1.15, 600), loadLevel(1)
```

Convenciones:

- La posición de cada bloque se calcula igual que en SPEC 01: `x = BRICK.offsetX + col × (BRICK.w + BRICK.gap)`, `y = BRICK.offsetY + row × (BRICK.h + BRICK.gap)`. Con 8 filas la rejilla acaba en y = 224.
- Los huecos (`'.'`) no generan bloque.
- Un carácter desconocido se trata como hueco y se avisa una vez con `console.warn` indicando nivel, fila y columna.
- Un golpe a un bloque con `hits > 1` resta 1 a `hits`, hace rebotar la pelota igual que una rotura, no suma puntos, no crea explosión y suena `'bounce'`.
- Un golpe con `hits === 1` rompe el bloque como en SPEC 01 (`alive = false`, explosión, sonido `'break'`) y suma `BRICK_POINTS[color] ?? POINTS_PER_BRICK`.
- Un bloque vivo se dibuja con `globalAlpha = 0.5` si `hits < BRICK_HITS[color]`; si no, opaco.
- Un nivel está completado cuando no queda ningún bloque con `alive === true`.
- Al cargar un nivel, las explosiones en curso se conservan hasta terminar.
- Velocidad por vuelta: 300 → 345 → 396.75 → 456.26 → 524.70 → 600 (tope).
- Puntuación máxima por vuelta: 780 + 620 + 570 + 1120 + 550 = 3640.

## Plan de implementación

1. Crear `levels.js` con `BRICK_CHARS` y `LEVELS` tal como figuran en el modelo de datos, y cargarlo en `index.html` entre `sound.js` y `game.js`. En `game.js`, eliminar `BRICK_ROWS`, cambiar `createBricks` para que reciba `levelNumber` y lea `LEVELS`, añadir `state.level`, `hits` en cada bloque y la función `loadLevel(levelNumber)`. `resetGame` llama a `loadLevel(1)`. Prueba manual: el juego arranca igual que antes (78 bloques, mismos colores); en la consola, `loadLevel(4)` muestra el marco gray.
2. Implementar los bloques `gray` de dos golpes en `collideBallWithBricks` con `BRICK_HITS` y `BRICK_POINTS`, y el dibujo semitransparente en `render`. Prueba manual: con `loadLevel(2)`, un bloque gray rebota y se vuelve semitransparente al primer golpe con sonido de rebote, y al segundo explota, suena la rotura y suma 20.
3. Añadir la progresión: al completar un nivel que no es el último, `loadLevel(state.level + 1)`; al completar el nivel 5, estado `won`. Cambiar el overlay de `ready` a título "Nivel N" y subtítulo "Pulsa Espacio o haz clic para lanzar". Cambiar el HUD a fuente `bold 16px monospace` con el texto central "Nivel N · Sonido: ON/OFF". Prueba manual: con `loadLevel(5)` y rompiendo todo se llega a "¡Victoria!"; desde el nivel 1, al vaciarlo aparece "Nivel 2" con puntos y vidas intactos.
4. Añadir las vueltas y la velocidad: `state.lap` y `state.ballSpeed`, sustitución de `BALL.speed` por `state.ballSpeed` en `launchBall` y `bounceOffPaddle`, `startNextLap()` llamado desde `handleAction` en el estado `won`, y `resetGame` que restaura `lap = 1` y `ballSpeed = BALL.speed`. El subtítulo de "¡Victoria!" pasa a "Puntos: N · Espacio o clic para continuar". Prueba manual: tras la victoria se vuelve al nivel 1 con las mismas vidas y puntos y la pelota visiblemente más rápida; tras un game over todo vuelve a los valores iniciales.
5. Subdividir el movimiento de `updateBall` en subpasos de como máximo `BALL_MAX_STEP` px, comprobando paredes, bloques y paleta en cada subpaso, con un solo sonido por frame (prioridad de `'break'` como en SPEC 02). Prueba manual: con `state.ballSpeed = 600` en la consola, la pelota no atraviesa bloques ni la paleta.

## Criterios de aceptación

- [ ] Abrir `index.html` directamente con `file://` carga el juego sin errores en la consola.
- [ ] Al cargar, el HUD muestra "Nivel 1" y el mensaje central dice "Nivel 1" con el subtítulo "Pulsa Espacio o haz clic para lanzar".
- [ ] El nivel 1 tiene 78 bloques en 6 filas, en el orden `red`, `yellow`, `cyan`, `magenta`, `hotpink`, `green`.
- [ ] Los niveles 2 a 5 se dibujan exactamente con los patrones de `LEVELS` (huecos incluidos).
- [ ] Un bloque `gray` no se rompe al primer golpe: la pelota rebota, el bloque queda semitransparente, suena `ball-bounce.mp3` y la puntuación no cambia.
- [ ] Al segundo golpe el bloque `gray` explota, suena `break-sound.mp3` y suma exactamente 20 puntos.
- [ ] Los bloques de color se rompen de un golpe y suman exactamente 10 puntos.
- [ ] Al vaciar un nivel del 1 al 4 aparece el siguiente nivel, con la pelota pegada a la paleta, en estado `ready` y con puntos y vidas sin cambios.
- [ ] La velocidad de la pelota es la misma en los 5 niveles de una misma vuelta.
- [ ] Al vaciar el nivel 5 se muestra "¡Victoria!" con la puntuación y el subtítulo "Espacio o clic para continuar".
- [ ] Desde "¡Victoria!", Espacio o clic carga el nivel 1 conservando puntos y vidas, con la pelota a 345 px/s en la vuelta 2.
- [ ] Tras sucesivas vueltas la velocidad nunca supera 600 px/s.
- [ ] Desde "Game Over", Espacio o clic vuelve al nivel 1 con 0 puntos, 3 vidas y la pelota a 300 px/s.
- [ ] Perder una vida en el nivel N mantiene el nivel N y sus bloques rotos.
- [ ] Con la pelota a 600 px/s no atraviesa bloques ni la paleta.
- [ ] El texto central del HUD "Nivel 5 · Sonido: OFF" no se solapa con "Puntos: 9999" ni con "Vidas: 3".
- [ ] La tecla M y la pausa con P siguen funcionando igual que en SPEC 01 y SPEC 02.

## Decisiones

- **Sí:** 5 niveles en `levels.js` como arrays de strings. Se leen y se editan a simple vista, y `game.js` no crece con datos.
- **No:** niveles dentro de `game.js`. Mezcla datos y lógica.
- **No:** niveles en JSON cargado con `fetch`. Falla bajo `file://`.
- **Sí:** el nivel 1 es la rejilla de SPEC 01. Mantiene la experiencia inicial ya probada.
- **Sí:** bloques `gray` resistentes de 2 golpes. Cierra lo aplazado en SPEC 01 sin riesgo de niveles imposibles de completar.
- **No:** bloques `gray` irrompibles. Pueden atrapar la pelota en bucles y obligan a excluirlos del cálculo de nivel completado.
- **Sí:** semitransparencia (`globalAlpha = 0.5`) tras el primer golpe. No hay sprite de bloque dañado y así el jugador ve qué bloques ya golpeó.
- **Sí:** 20 puntos solo al romper el `gray`. Premia el esfuerzo extra sin puntuar golpes intermedios.
- **Sí:** el primer golpe a un `gray` suena como rebote. Reutiliza los assets existentes sin añadir sonidos.
- **Sí:** misma velocidad entre niveles de una vuelta. La dificultad del nivel la marca su diseño.
- **Sí:** tras el nivel 5, "¡Victoria!" y nueva vuelta desde el nivel 1 conservando vidas y puntos, con la pelota un 15 % más rápida. Lo pidió el usuario: la partida continúa y se endurece.
- **Sí:** tope de 600 px/s (2× la base). Evita que la física y la jugabilidad se rompan en vueltas altas.
- **No:** velocidad sin tope. A partir de cierto punto la pelota es injugable y atraviesa bloques.
- **Sí:** game over reinicia desde cero (vuelta 1, nivel 1, 0 puntos, 3 vidas, 300 px/s). Lo pidió el usuario.
- **No:** reintentar el nivel actual tras game over.
- **Sí:** "Nivel N" en el HUD y como título del mensaje `ready`. El jugador siempre sabe en qué nivel está.
- **Sí:** HUD a 16 px con "Nivel N · Sonido: ON/OFF" en el centro. A 18 px los cuatro textos no caben sin solaparse en 480 px.
- **No:** mostrar la vuelta en el HUD. Se deja para otra spec si hace falta.
- **Sí:** subpasos de movimiento de como máximo `BALL.size / 2`. A 600 px/s con frames lentos la pelota recorrería 20 px por frame, más que su tamaño y que la altura de un bloque.
- **Sí:** el diseño de los 5 niveles lo propone la spec. El usuario los revisa al leerla.

## Riesgos

| Riesgo | Mitigación |
| ------ | ---------- |
| La pelota atraviesa bloques o la paleta a velocidades altas | Subpasos de movimiento de como máximo `BALL_MAX_STEP` px por comprobación. |
| Un nivel mal escrito en `levels.js` (fila de otra longitud o carácter desconocido) | Caracteres desconocidos se tratan como hueco con `console.warn`; las filas se recorren por su longitud real. |
| La pelota queda en un bucle rebotando entre bloques `gray` del marco (nivel 4) | Los `gray` se rompen al segundo golpe, así que el bucle siempre termina. |
| Doble cambio de nivel si el último bloque se rompe en un subpaso y la comprobación se repite | Comprobar el nivel completado una sola vez por frame, tras todos los subpasos, y salir de `updateBall` al cambiar de nivel. |
| El texto del HUD se solapa con puntuaciones altas | Fuente de 16 px; "Puntos: 99999" ocupa unos 125 px y el bloque central unos 192 px, dentro de los 480 px. |

## Qué **no** entra en esta spec

- Bloques irrompibles o con más de 2 golpes.
- Sprite de bloque dañado.
- Número de vuelta en el HUD.
- Selector de nivel o menú.
- Editor de niveles o niveles en JSON externo.
- Persistencia de progreso o récords.
- Sonidos nuevos.
- Power-ups.

Cada uno de estos, si llega, irá en su propia spec.
