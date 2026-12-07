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

// Delta time máximo por frame (evita que la pelota atraviese objetos tras una pausa larga)
const MAX_DT = 1 / 30;

// Estado del juego
const state = {
  status: 'ready',      // 'ready' | 'playing' | 'paused' | 'won' | 'gameover'
  score: 0,
  lives: START_LIVES,
  paddle: { x: 200 },   // y fija en PADDLE.y
  ball: { x: 0, y: 0, vx: 0, vy: 0, stuck: true },
  bricks: [],           // { x, y, color, alive }
  explosions: [],       // { x, y, color, elapsed } — elapsed en ms
  input: { left: false, right: false, mouseX: null },
};

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;

let lastTime = null;

function update(dt) {
  // Se irá completando en los siguientes pasos.
}

function render() {
  ctx.clearRect(0, 0, WIDTH, HEIGHT);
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
  requestAnimationFrame(loop);
});
