# Juego de Arkanoid

Un Arkanoid jugable en el navegador hecho con HTML, CSS y JavaScript puro, **cero dependencias** (sin npm, sin bundler, sin frameworks).

## Cómo jugar

No hay build ni instalación. Abre `index.html` directamente en el navegador. Si el navegador bloquea recursos bajo `file://`, sirve la carpeta con cualquier servidor estático, por ejemplo:

```bash
python -m http.server
```

y entra en `http://localhost:8000`.

### Controles

| Acción | Teclas / ratón |
| --- | --- |
| Mover la paleta | ← / → o A / D, o mover el ratón |
| Lanzar la pelota | Espacio o clic |
| Pausar / reanudar | P |
| Activar / silenciar el sonido | M (en cualquier momento) |
| Nueva vuelta tras la victoria / reiniciar tras game over | Espacio o clic |

### Reglas

- Empiezas con **3 vidas**. Pierdes una cada vez que la pelota cae por debajo de la paleta; con 0 vidas, *game over*.
- El ángulo de rebote depende del punto de impacto en la paleta (máximo 60° respecto a la vertical).
- Los bloques de color se rompen de un golpe y dan **10 puntos**.
- Los bloques **grises** necesitan **2 golpes** (tras el primero se ven semitransparentes) y dan **20 puntos**.
- Hay **5 niveles** que se juegan en orden, conservando puntos y vidas.
- Al superar el nivel 5 aparece "¡Victoria!". Desde ahí puedes empezar una **nueva vuelta** desde el nivel 1, con la pelota un 15 % más rápida (tope de 600 px/s).

## Funcionalidades

- Canvas con resolución lógica de 480×640, escalado por CSS manteniendo la proporción y con estilo pixel art.
- Sprites y animaciones de explosión por color de bloque.
- HUD con puntos, indicador de sonido y vidas.
- Efectos de sonido de rebote y de rotura de bloque.
- Máquina de estados: `ready`, `playing`, `paused`, `won` y `gameover`.

## Estructura del proyecto

```
index.html          Página del juego; carga los scripts en orden
style.css           Estilos (centrado y escalado del canvas)
assets/
  spritesheet.js    Sprites, frames de explosión y utilidades de dibujo
  spritesheet-breakout.png
  sounds/           ball-bounce.mp3 y break-sound.mp3
sound.js            Efectos de sonido y silencio con la tecla M
levels.js           Definición de los 5 niveles
game.js             Bucle, estado, física, colisiones, HUD y estados del juego
specs/              Especificaciones de cada funcionalidad
```

Todos los archivos JS son scripts clásicos (no módulos ES) que comparten globales, por lo que el orden de carga en `index.html` importa: `spritesheet.js` → `sound.js` → `levels.js` → `game.js`.

### Crear niveles

Los niveles están en `levels.js` como arrays de strings: una string por fila, 13 caracteres por fila y un máximo de 8 filas.

| Carácter | Bloque |
| --- | --- |
| `R` | rojo |
| `Y` | amarillo |
| `C` | cian |
| `M` | magenta |
| `P` | rosa (hotpink) |
| `G` | verde |
| `X` | gris (2 golpes) |
| `.` | hueco |

## Desarrollo guiado por specs

Ninguna funcionalidad se implementa sin una spec aprobada en `specs/`:

1. **Diseñar** la spec con `/spec <descripción>` (se crea `specs/NN-slug.md`).
2. **Aprobar**: cambiar la cabecera a `> **Estado:** Aprobado` y hacer commit de la spec.
3. **Implementar** con `/spec-impl NN-slug`, paso a paso.
4. **Cerrar**: cambiar la cabecera a `> **Estado:** Implementado` y hacer commit del código.

| Spec | Descripción |
| --- | --- |
| [01 — MVP jugable](specs/01-arkanoid-mvp.md) | Paleta, pelota, bloques, explosiones, vidas, puntuación, pausa y pantallas de victoria y game over |
| [02 — Efectos de sonido](specs/02-efectos-de-sonido.md) | Sonidos de rebote y rotura, silencio con la tecla M |
| [03 — Niveles](specs/03-niveles.md) | 5 niveles, bloques grises de 2 golpes y vueltas con pelota más rápida |
