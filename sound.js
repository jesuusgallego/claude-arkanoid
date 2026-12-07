// Efectos de sonido (SPEC 02). Script clásico: define globales que usa game.js.

const SOUND_FILES = {
  bounce: 'assets/sounds/ball-bounce.mp3',
  break: 'assets/sounds/break-sound.mp3',
};
const SOUND_VOLUME = 0.5;
const SOUND_POOL_SIZE = 4;

const sound = {
  muted: false,
  pools: {},
  next: {},
};

// Crea y precarga SOUND_POOL_SIZE instancias por sonido para poder solaparlas.
for (const name of Object.keys(SOUND_FILES)) {
  sound.pools[name] = [];
  sound.next[name] = 0;
  for (let i = 0; i < SOUND_POOL_SIZE; i++) {
    const audio = new Audio(SOUND_FILES[name]);
    audio.preload = 'auto';
    audio.volume = SOUND_VOLUME;
    sound.pools[name].push(audio);
  }
}

// Reproduce el sonido con la siguiente instancia del pool (rotatorio).
function playSound(name) {
  if (sound.muted) return;
  const pool = sound.pools[name];
  if (!pool) return;

  const audio = pool[sound.next[name]];
  sound.next[name] = (sound.next[name] + 1) % pool.length;

  audio.currentTime = 0;
  const playing = audio.play();
  if (playing) playing.catch(() => {}); // autoplay bloqueado o archivo ausente
}

function toggleMute() {
  sound.muted = !sound.muted;
}

function isMuted() {
  return sound.muted;
}
