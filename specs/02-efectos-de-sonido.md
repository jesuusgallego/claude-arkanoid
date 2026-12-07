# SPEC 02 — Efectos de sonido

> **Estado:** Implementado
> **Depende de:** SPEC 01
> **Fecha:** 2026-12-07
> **Objetivo:** Reproducir `ball-bounce.mp3` en los rebotes contra paredes y paleta y `break-sound.mp3` al romper un bloque, con la tecla M para silenciar.

## Alcance

**Dentro:**

- Nuevo archivo `sound.js` en la raíz, script clásico (no módulo ES), cargado en `index.html` antes de `game.js`.
- Reproducción con `HTMLAudioElement` (`new Audio()`), compatible con `file://`.
- Pool de 4 instancias precargadas por sonido para que varios sonidos iguales puedan solaparse.
- `ball-bounce.mp3` en cada rebote contra la pared izquierda, la derecha, el techo (borde inferior del HUD) y la paleta.
- `break-sound.mp3` en cada bloque roto.
- Como máximo un sonido por frame: si en el mismo frame se rompe un bloque y hay un rebote, solo suena `break-sound.mp3`.
- Volumen fijo de 0.5 para ambos sonidos.
- Tecla M para alternar el sonido entre activado y silenciado, en cualquier estado del juego (`ready`, `playing`, `paused`, `won`, `gameover`).
- Indicador "Sonido: ON" / "Sonido: OFF" centrado en la franja del HUD, entre los puntos y las vidas.
- El sonido empieza activado en cada carga de la página.

**Fuera de alcance (para futuras specs):**

- Sonidos para perder una vida, victoria o game over (no hay assets).
- Sonidos sintetizados con Web Audio API.
- Música de fondo.
- Control de volumen en la interfaz o volúmenes distintos por sonido.
- Guardar la preferencia de mute entre sesiones (`localStorage`).
- Sonido al lanzar la pelota o al pausar.

## Modelo de datos

```js
// sound.js
const SOUND_FILES = {
  bounce: 'assets/sounds/ball-bounce.mp3',
  break: 'assets/sounds/break-sound.mp3',
};
const SOUND_VOLUME = 0.5;
const SOUND_POOL_SIZE = 4;

const sound = {
  muted: false,
  pools: { /* bounce: [Audio x4], break: [Audio x4] */ },
  next:  { /* bounce: 0, break: 0 */ },   // índice rotatorio dentro de cada pool
};

// API global que usa game.js
// playSound(name)   → name: 'bounce' | 'break'; no hace nada si sound.muted
// toggleMute()      → alterna sound.muted
// isMuted()         → devuelve sound.muted (para el HUD)
```

```js
// game.js — dentro de updateBall, variable local por frame
let soundThisFrame = null;   // null | 'bounce' | 'break'; 'break' tiene prioridad
```

Convenciones:

- `playSound` toma la siguiente instancia del pool de forma rotatoria, pone `currentTime = 0` y llama a `play()`.
- La promesa de `play()` se captura con `.catch(() => {})` para que un bloqueo de autoplay o un archivo ausente no rompa el juego ni ensucie la consola.
- `game.js` nunca crea ni toca objetos `Audio` directamente; solo llama a la API de `sound.js`.

## Plan de implementación

1. Crear `sound.js` con `SOUND_FILES`, `SOUND_VOLUME`, `SOUND_POOL_SIZE`, la creación de los pools al cargar el script y las funciones `playSound`, `toggleMute` e `isMuted`. Añadir `<script src="sound.js">` en `index.html` entre `spritesheet.js` y `game.js`. Prueba manual: abrir `index.html` y, en la consola, `playSound('bounce')` y `playSound('break')` suenan sin errores.
2. En `updateBall` de `game.js`, registrar `'bounce'` en `soundThisFrame` al rebotar contra las paredes laterales, el techo y la paleta, y reproducirlo al final del frame. Prueba manual: cada rebote en paredes y paleta suena.
3. En `collideBallWithBricks`, marcar `'break'` al romper un bloque, con prioridad sobre `'bounce'` en el mismo frame. Prueba manual: cada bloque roto suena con `break-sound.mp3` y nunca a la vez con el rebote.
4. Añadir la tecla M (`e.code === 'KeyM'`, ignorando `e.repeat`) que llama a `toggleMute()`, y el texto "Sonido: ON" / "Sonido: OFF" centrado en `renderHud`. Prueba manual: M alterna el indicador y silencia o reactiva los sonidos en cualquier estado.

## Criterios de aceptación

- [ ] Abrir `index.html` directamente con `file://` carga el juego sin errores en la consola.
- [ ] Al rebotar la pelota contra la pared izquierda, la derecha, el techo o la paleta suena `ball-bounce.mp3`.
- [ ] Al romper un bloque suena `break-sound.mp3` y no suena `ball-bounce.mp3` en ese mismo frame.
- [ ] Varios rebotes seguidos muy rápidos suenan todos, sin cortarse unos a otros.
- [ ] Con la pelota pegada a la paleta (estado `ready`) no suena nada.
- [ ] En pausa, victoria y game over no suena ningún efecto.
- [ ] Perder una vida no reproduce ningún sonido.
- [ ] Pulsar M alterna el HUD entre "Sonido: ON" y "Sonido: OFF" en los estados `ready`, `playing`, `paused`, `won` y `gameover`.
- [ ] Con "Sonido: OFF" no suena ningún efecto; al volver a "Sonido: ON" vuelven a sonar.
- [ ] Mantener M pulsada no hace parpadear el estado (se ignora la autorrepetición).
- [ ] Al recargar la página el sonido vuelve a estar en "Sonido: ON".
- [ ] El texto "Sonido: ON/OFF" no se solapa con "Puntos: 780" ni con "Vidas: 3".
- [ ] Si se renombra temporalmente un `.mp3`, el juego sigue funcionando sin excepciones no capturadas.

## Decisiones

- **Sí:** `HTMLAudioElement` con pool de 4 instancias por sonido. Funciona bajo `file://` y permite solapar rebotes rápidos.
- **No:** Web Audio API con `fetch` + `decodeAudioData`. Falla bajo `file://` y obligaría a usar un servidor.
- **No:** una sola instancia por sonido reiniciando `currentTime`. Corta el sonido anterior en rebotes rápidos.
- **Sí:** archivo propio `sound.js`. Aísla el audio y `game.js` solo llama a una API mínima.
- **No:** meter el audio dentro de `game.js`. Hace crecer el archivo sin necesidad.
- **Sí:** `ball-bounce.mp3` en paredes, techo y paleta. Da feedback de cada rebote.
- **No:** sonar rebote y rotura a la vez al romper un bloque. Se solapan y ensucian el sonido; `break` tiene prioridad.
- **No:** sonidos para perder vida, victoria o game over. No hay assets; irá en otra spec si llegan.
- **No:** sonidos sintetizados con Web Audio. Fuera de alcance aunque no necesiten assets.
- **Sí:** volumen fijo de 0.5. Suficiente sin control de volumen en la interfaz.
- **Sí:** tecla M en cualquier estado, con indicador "Sonido: ON/OFF" en el HUD. El jugador siempre ve y controla el estado del audio.
- **No:** persistir el mute en `localStorage`. La persistencia se tratará en su propia spec.

## Riesgos

| Riesgo | Mitigación |
| ------ | ---------- |
| El navegador bloquea el audio antes de la primera interacción (política de autoplay) | El primer sonido solo ocurre tras lanzar la pelota con Espacio o clic, que ya es un gesto del usuario. Además `play()` se captura con `.catch`. |
| Un `.mp3` no carga o no existe | `.catch` en `play()`; el juego sigue sin sonido para ese efecto. |
| Muchos sonidos en pocos milisegundos saturan el pool | El pool rota y reinicia la instancia más antigua; como máximo suena un efecto por frame. |
| Latencia apreciable de `HTMLAudioElement` en algunos navegadores | Precargar las instancias al cargar `sound.js` (`preload = 'auto'`). Se acepta la latencia residual. |

## Qué **no** entra en esta spec

- Sonidos de vida perdida, victoria o game over.
- Sonidos sintetizados.
- Música de fondo.
- Control de volumen.
- Persistencia de la preferencia de mute.

Cada uno de estos, si llega, irá en su propia spec.
