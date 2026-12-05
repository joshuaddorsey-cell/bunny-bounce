import { RULES, clamp } from './game/rules.js';
import { createWorld, hop, updateWorld } from './game/world.js';
import { createRenderer } from './game/draw.js';

const element = id => document.getElementById(id);
const renderer = createRenderer(element('world'));
let world = createWorld();
let screen = 'intro';
let heldSeconds = null;
let inputPointer = null;
let best = 0;
let soundEnabled = false;
let audio;
let lastFrame = performance.now();
let animationTime = 0;
let toastUntil = 0;
let bonusUntil = 0;

try { best = Number(localStorage.getItem('bunny-bounce-best')) || 0; } catch { /* Private browsing can disallow storage. */ }
element('hudBest').textContent = best;

function showScreen(next) {
  screen = next;
  for (const name of ['intro', 'end', 'paused']) element(name).classList.toggle('hidden', name !== next);
  element('controls').classList.toggle('hidden', next !== 'playing');
  element('pause').disabled = next === 'intro' || next === 'end';
  element('pause').textContent = next === 'paused' ? '▶' : 'Ⅱ';
  element('pause').setAttribute('aria-label', next === 'paused' ? 'Resume game' : 'Pause game');
}

function startGame() {
  world = createWorld();
  heldSeconds = null;
  inputPointer = null;
  toastUntil = 0;
  bonusUntil = 0;
  element('toast').classList.remove('show');
  element('bonus').classList.remove('show');
  showScreen('playing');
  updateHud();
}

function updateHud() {
  element('score').textContent = world.score;
  element('carrots').textContent = world.collected;
  element('time').textContent = Math.floor(world.activeSeconds) + 's';
  element('hopFill').style.transform = `scaleX(${heldSeconds === null ? 0 : clamp(heldSeconds / RULES.fullChargeSeconds, 0, 1)})`;
  element('hop').classList.toggle('charging', heldSeconds !== null);
  element('hop').classList.toggle('airborne', world.bunny.onBall === null);
  element('hopText').textContent = heldSeconds !== null ? 'RELEASE TO HOP' : world.bunny.onBall === null ? 'NICE LEAP!' : 'HOLD TO HOP';
  element('hopTip').textContent = world.hops === 0 ? 'A SHORT HOLD REACHES THE FIRST BALL' : 'HOLD TO AIM · RELEASE TO HOP';
}

function finishGame() {
  const previousBest = best;
  best = Math.max(best, world.score);
  try { localStorage.setItem('bunny-bounce-best', String(best)); } catch { /* Scores still work without storage. */ }
  element('finalScore').textContent = world.score;
  element('finalCarrots').textContent = world.collected;
  element('finalHops').textContent = world.hops;
  element('finalTime').textContent = Math.floor(world.activeSeconds) + 's';
  element('best').textContent = best;
  element('hudBest').textContent = best;
  element('record').textContent = world.score > previousBest ? 'NEW PERSONAL BEST!' : 'A LITTLE PRACTICE GOES A LONG WAY';
  element('endMessage').textContent = world.hops === 0 ? 'Try a short hold. Follow the dotted jump path.' : 'Those carrots aren’t going to collect themselves.';
  heldSeconds = null;
  inputPointer = null;
  showScreen('end');
}

function beginCharge() {
  if (screen !== 'playing' || world.bunny.onBall === null || heldSeconds !== null) return;
  heldSeconds = 0;
}

function releaseCharge() {
  if (heldSeconds === null) return;
  if (screen === 'playing') hop(world, heldSeconds);
  heldSeconds = null;
}

function togglePause() {
  if (screen !== 'playing' && screen !== 'paused') return;
  heldSeconds = null;
  inputPointer = null;
  showScreen(screen === 'playing' ? 'paused' : 'playing');
}

// Pointer capture makes release reliable even if a thumb slides off the button.
for (const target of [element('hop'), element('world')]) {
  target.addEventListener('pointerdown', event => {
    if (event.button !== 0 || inputPointer !== null) return;
    event.preventDefault();
    inputPointer = event.pointerId;
    target.setPointerCapture(event.pointerId);
    beginCharge();
  });
  target.addEventListener('pointerup', event => {
    if (event.pointerId !== inputPointer) return;
    releaseCharge();
    inputPointer = null;
  });
  target.addEventListener('pointercancel', () => { heldSeconds = null; inputPointer = null; });
}

document.addEventListener('keydown', event => {
  if (event.code === 'Space' && !['BUTTON', 'A'].includes(document.activeElement.tagName)) {
    event.preventDefault();
    if (!event.repeat) beginCharge();
  }
  if (event.code === 'KeyP' && !event.repeat) togglePause();
});
document.addEventListener('keyup', event => {
  if (event.code === 'Space') { event.preventDefault(); releaseCharge(); }
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && screen === 'playing') togglePause();
});
// Losing window focus cancels an unfinished charge; visibility changes pause the run.
// Embedded previews can briefly move focus while the game remains visible.
window.addEventListener('blur', () => { heldSeconds = null; inputPointer = null; });
window.addEventListener('resize', renderer.resize);
element('play').addEventListener('click', event => { event.currentTarget.blur(); startGame(); });
element('again').addEventListener('click', event => { event.currentTarget.blur(); startGame(); });
element('pause').addEventListener('click', togglePause);
element('resume').addEventListener('click', togglePause);
element('sound').addEventListener('click', () => {
  soundEnabled = !soundEnabled;
  if (soundEnabled) {
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    audio.resume();
  }
  element('sound').innerHTML = soundEnabled ? '♪' : '♪<span class="slash">/</span>';
  element('sound').setAttribute('aria-label', soundEnabled ? 'Turn sound off' : 'Turn sound on');
});

function tone(frequency, duration = 0.12) {
  if (!soundEnabled || !audio) return;
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  oscillator.type = 'sine';
  oscillator.frequency.setValueAtTime(frequency, audio.currentTime);
  oscillator.frequency.exponentialRampToValueAtTime(frequency * 0.7, audio.currentTime + duration);
  gain.gain.setValueAtTime(0.07, audio.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + duration);
  oscillator.connect(gain).connect(audio.destination);
  oscillator.start();
  oscillator.stop(audio.currentTime + duration);
}

function processEvents() {
  for (const event of world.events) {
    if (event.type === 'carrot') {
      tone(880);
      element('toast').textContent = '+25  CARROT!';
      element('toast').classList.add('show');
      toastUntil = animationTime + 0.8;
    }
    if (event.type === 'land') tone(310, 0.08);
    if (event.type === 'jump') tone(440, 0.09);
    if (event.type === 'bonus') {
      tone(1100, 0.25);
      element('bonus').classList.add('show');
      bonusUntil = animationTime + 2;
    }
    if (event.type === 'fall') { tone(160, 0.3); finishGame(); }
  }
  world.events.length = 0;
}

function frame(now) {
  const dt = Math.min((now - lastFrame) / 1000, 0.05);
  lastFrame = now;
  animationTime += dt;
  if (screen === 'playing') {
    if (heldSeconds !== null) heldSeconds = Math.min(RULES.fullChargeSeconds, heldSeconds + dt);
    // Fixed small steps make collision behavior consistent on 30/60/120 Hz phones.
    const steps = Math.max(1, Math.ceil(dt / (1 / 120)));
    for (let i = 0; i < steps && !world.dead; i++) updateWorld(world, dt / steps);
    processEvents();
    updateHud();
  }
  if (animationTime > toastUntil) element('toast').classList.remove('show');
  if (animationTime > bonusUntil) element('bonus').classList.remove('show');
  renderer.draw(world, { time: animationTime, heldSeconds, decorative: screen === 'intro' });
  requestAnimationFrame(frame);
}

showScreen('intro');
requestAnimationFrame(frame);
