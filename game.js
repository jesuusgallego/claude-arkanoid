// Constantes de layout (px lógicos)
const WIDTH = 480;
const HEIGHT = 640;
const HUD_HEIGHT = 40;

const PADDLE = { w: 80, h: 12, y: 600, speed: 420 };   // speed en px/s
const BALL   = { size: 12, speed: 300 };               // speed en px/s
const MAX_BOUNCE_ANGLE = Math.PI / 3;                  // 60°
const LAP_SPEED_FACTOR = 1.15;                         // multiplicador de velocidad por vuelta
const BALL_MAX_SPEED = 600;                            // px/s
const BALL_MAX_STEP = BALL.size / 2;                   // px máximos por subpaso de movimiento

// El layout de los bloques sale de LEVELS (levels.js).
const BRICK = { w: 32, h: 16, gap: 2, offsetX: 20, offsetY: 80 };

const BRICK_HITS = { gray: 2 };            // el resto de colores: 1
const BRICK_POINTS = { gray: 20 };         // el resto de colores: POINTS_PER_BRICK

const POINTS_PER_BRICK = 10;
const START_LIVES = 3;

// Delta time máximo por frame (evita que la pelota atraviese objetos tras una pausa larga)
const MAX_DT = 1 / 30;

// Estado del juego
const state = {
  status: 'ready',      // 'ready' | 'playing' | 'paused' | 'won' | 'gameover'
  score: 0,
  lives: START_LIVES,
  level: 1,             // 1..LEVELS.length
  lap: 1,               // vuelta actual, empieza en 1
  ballSpeed: BALL.speed, // px/s; crece en cada vuelta hasta BALL_MAX_SPEED
  paddle: { x: 200 },   // y fija en PADDLE.y
  ball: { x: 0, y: 0, vx: 0, vy: 0, stuck: true },
  bricks: [],           // { x, y, color, hits, alive } — hits = golpes restantes
  explosions: [],       // { x, y, color, elapsed } — elapsed en ms
  input: { left: false, right: false, mouseX: null },
};

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;

let lastTime = null;

// --- Entrada ---

const LEFT_KEYS = ['ArrowLeft', 'a', 'A'];
const RIGHT_KEYS = ['ArrowRight', 'd', 'D'];

window.addEventListener('keydown', (e) => {
  if (LEFT_KEYS.includes(e.key)) {
    state.input.left = true;
    e.preventDefault();
  } else if (RIGHT_KEYS.includes(e.key)) {
    state.input.right = true;
    e.preventDefault();
  }
});

window.addEventListener('keydown', (e) => {
  if (e.code === 'Space') {
    e.preventDefault();
    if (!e.repeat) handleAction();
  } else if (e.code === 'KeyP') {
    if (!e.repeat) togglePause();
  } else if (e.code === 'KeyM') {
    if (!e.repeat) toggleMute(); // funciona en cualquier estado
  }
});

canvas.addEventListener('mousedown', () => {
  handleAction();
});

window.addEventListener('keyup', (e) => {
  if (LEFT_KEYS.includes(e.key)) state.input.left = false;
  else if (RIGHT_KEYS.includes(e.key)) state.input.right = false;
});

// Convierte la X del ratón (px de pantalla) a coordenadas lógicas del canvas,
// teniendo en cuenta el escalado CSS.
canvas.addEventListener('mousemove', (e) => {
  const rect = canvas.getBoundingClientRect();
  state.input.mouseX = (e.clientX - rect.left) * (WIDTH / rect.width);
});

// --- Lógica ---

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function updatePaddle(dt) {
  const paddle = state.paddle;

  // El ratón centra la paleta en el cursor; se consume para que el teclado
  // pueda seguir moviéndola después.
  if (state.input.mouseX !== null) {
    paddle.x = state.input.mouseX - PADDLE.w / 2;
    state.input.mouseX = null;
  }

  const dir = (state.input.right ? 1 : 0) - (state.input.left ? 1 : 0);
  paddle.x += dir * PADDLE.speed * dt;

  paddle.x = clamp(paddle.x, 0, WIDTH - PADDLE.w);
}

// Ángulo de lanzamiento respecto a la vertical (hacia la derecha).
const LAUNCH_ANGLE = Math.PI / 6; // 30°

// Coloca la pelota pegada al centro de la paleta, justo encima.
function stickBallToPaddle() {
  const ball = state.ball;
  ball.stuck = true;
  ball.vx = 0;
  ball.vy = 0;
  ball.x = state.paddle.x + PADDLE.w / 2 - BALL.size / 2;
  ball.y = PADDLE.y - BALL.size;
}

function launchBall() {
  const ball = state.ball;
  ball.stuck = false;
  ball.vx = state.ballSpeed * Math.sin(LAUNCH_ANGLE);
  ball.vy = -state.ballSpeed * Math.cos(LAUNCH_ANGLE);
}

// Detiene la pelota donde esté (victoria o game over).
function stopBall() {
  state.ball.vx = 0;
  state.ball.vy = 0;
}

// Deja la partida como al principio: vuelta 1, nivel 1, 3 vidas, 0 puntos y
// velocidad base.
function resetGame() {
  state.status = 'ready';
  state.score = 0;
  state.lives = START_LIVES;
  state.lap = 1;
  state.ballSpeed = BALL.speed;
  state.explosions = [];
  loadLevel(1);
}

// Nueva vuelta tras la victoria: nivel 1 conservando puntos y vidas, con la
// pelota más rápida (hasta BALL_MAX_SPEED).
function startNextLap() {
  state.lap += 1;
  state.ballSpeed = Math.min(state.ballSpeed * LAP_SPEED_FACTOR, BALL_MAX_SPEED);
  loadLevel(1);
}

// Carga un nivel: bloques nuevos, estado 'ready' y pelota pegada a la paleta.
// Las explosiones en curso se conservan hasta terminar.
function loadLevel(levelNumber) {
  state.level = levelNumber;
  state.bricks = createBricks(levelNumber);
  state.status = 'ready';
  stickBallToPaddle();
}

// --- Máquina de estados ---

// Espacio o clic: lanza desde 'ready', empieza una nueva vuelta desde 'won' y
// reinicia desde 'gameover'.
function handleAction() {
  if (state.status === 'ready') {
    launchBall();
    state.status = 'playing';
  } else if (state.status === 'won') {
    startNextLap();
  } else if (state.status === 'gameover') {
    resetGame();
  }
}

function togglePause() {
  if (state.status === 'playing') state.status = 'paused';
  else if (state.status === 'paused') state.status = 'playing';
}

function loseLife() {
  state.lives -= 1;
  if (state.lives <= 0) {
    state.status = 'gameover';
    stopBall();
  } else {
    state.status = 'ready';
    stickBallToPaddle();
  }
}

// Construye los bloques de LEVELS[levelNumber - 1]. '.' es un hueco; un carácter
// desconocido también se trata como hueco, con un aviso en consola.
function createBricks(levelNumber) {
  const bricks = [];
  LEVELS[levelNumber - 1].forEach((rowText, row) => {
    for (let col = 0; col < rowText.length; col++) {
      const char = rowText[col];
      if (char === '.') continue;
      const color = BRICK_CHARS[char];
      if (!color) {
        console.warn(`Carácter desconocido '${char}' en nivel ${levelNumber}, fila ${row}, columna ${col}`);
        continue;
      }
      bricks.push({
        x: BRICK.offsetX + col * (BRICK.w + BRICK.gap),
        y: BRICK.offsetY + row * (BRICK.h + BRICK.gap),
        color,
        hits: BRICK_HITS[color] ?? 1,
        alive: true,
      });
    }
  });
  return bricks;
}

// Golpea como máximo un bloque por frame. Rebota invirtiendo el eje del lado
// impactado: el de menor solapamiento entre la pelota y el bloque.
// Devuelve null si no hay golpe, 'bounce' si el bloque resiste (le quedan
// golpes) o 'break' si se rompe.
function collideBallWithBricks() {
  const ball = state.ball;

  for (const brick of state.bricks) {
    if (!brick.alive) continue;

    const overlapX =
      Math.min(ball.x + BALL.size, brick.x + BRICK.w) - Math.max(ball.x, brick.x);
    const overlapY =
      Math.min(ball.y + BALL.size, brick.y + BRICK.h) - Math.max(ball.y, brick.y);
    if (overlapX <= 0 || overlapY <= 0) continue;

    let result;
    if (brick.hits > 1) {
      // Resiste: pierde un golpe, sin puntos ni explosión.
      brick.hits -= 1;
      result = 'bounce';
    } else {
      brick.alive = false;
      state.score += BRICK_POINTS[brick.color] ?? POINTS_PER_BRICK;
      state.explosions.push({ x: brick.x, y: brick.y, color: brick.color, elapsed: 0 });
      result = 'break';
    }

    const ballCenterX = ball.x + BALL.size / 2;
    const ballCenterY = ball.y + BALL.size / 2;
    if (overlapX < overlapY) {
      // Impacto lateral
      ball.vx = ballCenterX < brick.x + BRICK.w / 2 ? -Math.abs(ball.vx) : Math.abs(ball.vx);
    } else {
      // Impacto por arriba o por abajo
      ball.vy = ballCenterY < brick.y + BRICK.h / 2 ? -Math.abs(ball.vy) : Math.abs(ball.vy);
    }
    return result;
  }
  return null;
}

function ballHitsPaddle() {
  const ball = state.ball;
  return (
    ball.x + BALL.size > state.paddle.x &&
    ball.x < state.paddle.x + PADDLE.w &&
    ball.y + BALL.size > PADDLE.y &&
    ball.y < PADDLE.y + PADDLE.h
  );
}

// El ángulo de salida depende del punto de impacto: centro → vertical,
// extremos → hasta MAX_BOUNCE_ANGLE. La velocidad se mantiene en state.ballSpeed.
function bounceOffPaddle() {
  const ball = state.ball;
  const ballCenter = ball.x + BALL.size / 2;
  const paddleCenter = state.paddle.x + PADDLE.w / 2;
  const halfReach = PADDLE.w / 2 + BALL.size / 2;
  const offset = clamp((ballCenter - paddleCenter) / halfReach, -1, 1);
  const angle = offset * MAX_BOUNCE_ANGLE;

  ball.vx = state.ballSpeed * Math.sin(angle);
  ball.vy = -state.ballSpeed * Math.cos(angle);
  ball.y = PADDLE.y - BALL.size; // recolocar justo encima de la paleta
}

// Prioridad de sonido dentro de un frame: 'break' > 'bounce' > null.
function mergeSound(current, next) {
  if (current === 'break' || next === 'break') return 'break';
  return current || next;
}

// Mueve la pelota un subpaso y resuelve paredes, bloques y paleta.
// Devuelve el sonido del subpaso (null | 'bounce' | 'break').
function stepBall(dt) {
  const ball = state.ball;
  let sound = null;

  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;

  // Paredes laterales
  if (ball.x < 0) {
    ball.x = 0;
    ball.vx = Math.abs(ball.vx);
    sound = 'bounce';
  } else if (ball.x + BALL.size > WIDTH) {
    ball.x = WIDTH - BALL.size;
    ball.vx = -Math.abs(ball.vx);
    sound = 'bounce';
  }

  // Pared superior (borde inferior del HUD)
  if (ball.y < HUD_HEIGHT) {
    ball.y = HUD_HEIGHT;
    ball.vy = Math.abs(ball.vy);
    sound = 'bounce';
  }

  // Romper un bloque tiene prioridad sobre cualquier rebote.
  // Golpear un bloque resistente cuenta como rebote.
  sound = mergeSound(sound, collideBallWithBricks());

  // Paleta: solo si la pelota baja, para no rebotar varias veces seguidas
  if (ball.vy > 0 && ballHitsPaddle()) {
    bounceOffPaddle();
    sound = mergeSound(sound, 'bounce');
  }

  return sound;
}

function updateBall(dt) {
  const ball = state.ball;

  if (ball.stuck) {
    stickBallToPaddle();
    return;
  }

  // Como máximo un sonido por frame; se reproduce al final de updateBall.
  let soundThisFrame = null; // null | 'bounce' | 'break'

  // Subpasos de como máximo BALL_MAX_STEP px para no atravesar bloques ni la
  // paleta a velocidades altas.
  const distance = Math.hypot(ball.vx, ball.vy) * dt;
  const steps = Math.max(1, Math.ceil(distance / BALL_MAX_STEP));
  const stepDt = dt / steps;

  for (let i = 0; i < steps; i++) {
    soundThisFrame = mergeSound(soundThisFrame, stepBall(stepDt));

    // Sale por abajo: pierde una vida
    if (ball.y > HEIGHT) {
      loseLife();
      if (soundThisFrame) playSound(soundThisFrame);
      return;
    }
  }

  // Nivel completado (se comprueba una sola vez por frame, tras los subpasos):
  // si no es el último nivel se carga el siguiente conservando puntos y vidas;
  // si lo es, victoria.
  if (!state.bricks.some((brick) => brick.alive)) {
    if (state.level < LEVELS.length) {
      loadLevel(state.level + 1);
    } else {
      state.status = 'won';
      stopBall();
    }
  }

  if (soundThisFrame) playSound(soundThisFrame);
}

// Avanza las explosiones y elimina las que ya han terminado.
function updateExplosions(dt) {
  for (const explosion of state.explosions) {
    explosion.elapsed += dt * 1000;
  }
  state.explosions = state.explosions.filter((e) => e.elapsed < EXPLOSION_DURATION);
}

function update(dt) {
  switch (state.status) {
    case 'ready':
    case 'playing':
      updatePaddle(dt);
      updateBall(dt);
      updateExplosions(dt);
      break;
    case 'won':
    case 'gameover':
      // La pelota y la paleta quedan quietas; las últimas explosiones terminan.
      updateExplosions(dt);
      break;
    case 'paused':
      // Todo congelado.
      break;
  }
}

// --- Render ---

function renderHud() {
  ctx.fillStyle = '#16162a';
  ctx.fillRect(0, 0, WIDTH, HUD_HEIGHT);
  ctx.fillStyle = '#3a3a5a';
  ctx.fillRect(0, HUD_HEIGHT - 2, WIDTH, 2);

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 16px monospace';
  ctx.textBaseline = 'middle';

  ctx.textAlign = 'left';
  ctx.fillText('Puntos: ' + state.score, 16, HUD_HEIGHT / 2);

  ctx.textAlign = 'center';
  ctx.fillText(
    'Nivel ' + state.level + ' · Sonido: ' + (isMuted() ? 'OFF' : 'ON'),
    WIDTH / 2,
    HUD_HEIGHT / 2
  );

  ctx.textAlign = 'right';
  ctx.fillText('Vidas: ' + state.lives, WIDTH - 16, HUD_HEIGHT / 2);
}

// Mensaje superpuesto en el centro del área de juego.
function renderMessage(title, subtitle) {
  const centerY = (HUD_HEIGHT + HEIGHT) / 2;

  ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
  ctx.fillRect(0, centerY - 50, WIDTH, 100);

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.font = 'bold 36px monospace';
  ctx.fillText(title, WIDTH / 2, subtitle ? centerY - 14 : centerY);

  if (subtitle) {
    ctx.font = '16px monospace';
    ctx.fillText(subtitle, WIDTH / 2, centerY + 24);
  }
}

function renderOverlay() {
  switch (state.status) {
    case 'ready':
      renderMessage('Nivel ' + state.level, 'Pulsa Espacio o haz clic para lanzar');
      break;
    case 'paused':
      renderMessage('Pausa', 'Pulsa P para continuar');
      break;
    case 'won':
      renderMessage('¡Victoria!', 'Puntos: ' + state.score + ' · Espacio o clic para continuar');
      break;
    case 'gameover':
      renderMessage('Game Over', 'Espacio o clic para reiniciar');
      break;
  }
}

function render() {
  ctx.clearRect(0, 0, WIDTH, HEIGHT);
  for (const brick of state.bricks) {
    if (!brick.alive) continue;
    // Un bloque que ya ha recibido algún golpe se dibuja semitransparente.
    const damaged = brick.hits < (BRICK_HITS[brick.color] ?? 1);
    if (damaged) ctx.globalAlpha = 0.5;
    drawSprite(ctx, 'block_' + brick.color, brick.x, brick.y, BRICK.w, BRICK.h);
    if (damaged) ctx.globalAlpha = 1;
  }
  const frameDuration = EXPLOSION_DURATION / 4;
  for (const explosion of state.explosions) {
    const frame = EXPLOSION_FRAMES[explosion.color][Math.floor(explosion.elapsed / frameDuration)];
    drawFrame(ctx, frame, explosion.x, explosion.y, BRICK.w, BRICK.h);
  }
  drawSprite(ctx, 'paddle', state.paddle.x, PADDLE.y, PADDLE.w, PADDLE.h);
  drawSprite(ctx, 'ball', state.ball.x, state.ball.y, BALL.size, BALL.size);
  renderHud();
  renderOverlay();
}

function loop(now) {
  if (lastTime === null) lastTime = now;
  const dt = Math.min((now - lastTime) / 1000, MAX_DT);
  lastTime = now;

  update(dt);
  render();

  requestAnimationFrame(loop);
}

loadSpritesheet(() => {
  resetGame();
  requestAnimationFrame(loop);
});
