import { RULES, clamp, velocityForSettings } from "./game/rules.js";
import { createWorld, hop, updateWorld } from "./game/world.js";
import { createRenderer } from "./game/draw.js";
import { LEVELS, levelRules } from "./game/levels.js";
import { createMusic } from "./game/music.js";

const element = (id) => document.getElementById(id);
const renderer = createRenderer(element("world"));
let world = createWorld();
let screen = "intro";
let heldSeconds = null;
let inputPointer = null;
let pointerOrigin = null;
let settings = { height: 0.5, speed: 0.38 };
let best = 0;
let difficulty = "classic";
let unlockedLevel = 1;
let soundEnabled = false;
let audio;
let music;
let musicEnabled = false;
let lastFrame = performance.now();
let animationTime = 0;
let toastUntil = 0;
let bonusUntil = 0;

function loadBest() {
  best = 0;
  try {
    const saved = localStorage.getItem("bunny-bounce-best-" + difficulty);
    const legacy =
      difficulty === "classic" ? localStorage.getItem("bunny-bounce-best") : 0;
    best = Number(saved ?? legacy) || 0;
  } catch {
    /* Private browsing can disallow storage. */
  }
  element("hudBest").textContent = best;
}

function selectMode(mode) {
  difficulty = mode;
  element("classicMode").setAttribute(
    "aria-pressed",
    String(mode === "classic"),
  );
  element("hardMode").setAttribute("aria-pressed", String(mode === "hard"));
  element("modeBadge").textContent = mode === "hard" ? "HARD MODE" : "CLASSIC";
  loadBest();
  refreshLevels();
}

function refreshLevels() {
  unlockedLevel = 1;
  try {
    unlockedLevel = clamp(
      Number(localStorage.getItem("bunny-bounce-unlocked-" + difficulty)) || 1,
      1,
      LEVELS.length,
    );
  } catch {}
  const selected = Math.min(
    Number(element("startLevel").value) || 1,
    unlockedLevel,
  );
  element("startLevel").replaceChildren(
    ...LEVELS.slice(0, unlockedLevel).map((level, index) => {
      const option = document.createElement("option");
      option.value = index + 1;
      option.textContent = `${index + 1} · ${level.name}`;
      return option;
    }),
  );
  element("startLevel").value = selected;
}
element("classicMode").addEventListener("click", () => selectMode("classic"));
element("hardMode").addEventListener("click", () => selectMode("hard"));
element("changeMode").addEventListener("click", () => showScreen("intro"));
selectMode("classic");

function showScreen(next) {
  screen = next;
  for (const name of ["intro", "end", "paused", "level"])
    element(name).classList.toggle("hidden", name !== next);
  element("controls").classList.toggle("hidden", next !== "playing");
  element("pause").disabled = !["playing", "paused"].includes(next);
  element("levelHud").classList.toggle("hidden", next !== "playing");
  element("pause").textContent = next === "paused" ? "▶" : "Ⅱ";
  element("pause").setAttribute(
    "aria-label",
    next === "paused" ? "Resume game" : "Pause game",
  );
  syncMusic();
}

function ensureAudio() {
  audio ||= new (window.AudioContext || window.webkitAudioContext)();
  music ||= createMusic(audio);
  audio.resume();
}

function syncMusic() {
  if (!music) return;
  if (musicEnabled && screen !== "paused" && !document.hidden) music.start();
  else music.stop();
}

element("music").addEventListener("click", () => {
  musicEnabled = !musicEnabled;
  if (musicEnabled) ensureAudio();
  element("music").innerHTML = musicEnabled
    ? "♫"
    : '♫<span class="slash">/</span>';
  element("music").setAttribute(
    "aria-label",
    musicEnabled ? "Turn music off" : "Turn music on",
  );
  element("music").setAttribute("aria-pressed", String(musicEnabled));
  syncMusic();
});

function startGame(
  level = Number(element("startLevel").value) || 1,
  carry = null,
) {
  world = createWorld(Math.random, level, carry);
  heldSeconds = null;
  inputPointer = null;
  settings = { height: 0.5, speed: 0.38 };
  syncAimControls();
  toastUntil = 0;
  bonusUntil = 0;
  element("toast").classList.remove("show");
  element("bonus").classList.remove("show");
  element("toast").textContent = "";
  showScreen("playing");
  updateHud();
}

function updateHud() {
  element("levelName").textContent = levelRules(world.level).name;
  element("levelProgress").textContent =
    `LEVEL ${world.level} · ${world.levelHops} / ${levelRules(world.level).hops} HOPS${world.level >= 5 ? " · WATCH FOR BIRDS" : ""}`;
  element("score").textContent = world.score;
  element("carrots").textContent = world.collected;
  element("time").textContent = Math.floor(world.activeSeconds) + "s";
  element("hopFill").style.transform =
    `scaleX(${heldSeconds === null ? 0 : settings.speed})`;
  element("hop").classList.toggle("charging", heldSeconds !== null);
  element("hop").classList.toggle("airborne", world.bunny.onBall === null);
  element("hopText").textContent =
    heldSeconds !== null
      ? "RELEASE TO HOP"
      : world.bunny.onBall === null
        ? "NICE LEAP!"
        : "HOP!";
  element("hopTip").textContent =
    world.hops === 0
      ? "SET HEIGHT + SPEED, THEN HOP"
      : "DRAG UP/DOWN FOR HEIGHT · LEFT/RIGHT FOR SPEED";
}

function finishGame() {
  const previousBest = best;
  best = Math.max(best, world.score);
  try {
    localStorage.setItem("bunny-bounce-best-" + difficulty, String(best));
  } catch {
    /* Scores still work without storage. */
  }
  element("finalScore").textContent = world.score;
  element("finalCarrots").textContent = world.collected;
  element("finalHops").textContent = world.hops;
  element("finalTime").textContent = Math.floor(world.activeSeconds) + "s";
  element("best").textContent = best;
  element("endMode").textContent =
    difficulty === "hard"
      ? "HARD MODE · NO GUIDES, ALL GUTS"
      : "CLASSIC · EVERY BUNNY FALLS SOMETIMES";
  element("hudBest").textContent = best;
  element("record").textContent =
    world.score > previousBest
      ? "NEW PERSONAL BEST!"
      : "A LITTLE PRACTICE GOES A LONG WAY";
  element("endMessage").textContent =
    world.deathReason === "bird"
      ? "A bird caught your hop! Try a different height or wait for it to pass."
      : world.hops === 0
        ? difficulty === "hard"
          ? "Try adjusting height and speed. You’ll find your rhythm."
          : "Adjust height and speed. Aim for the green landing ring."
        : "Those carrots aren’t going to collect themselves.";
  heldSeconds = null;
  inputPointer = null;
  showScreen("end");
}

function beginCharge() {
  if (
    screen !== "playing" ||
    world.bunny.onBall === null ||
    heldSeconds !== null
  )
    return;
  heldSeconds = 0;
}

function releaseCharge() {
  if (heldSeconds === null) return;
  if (screen === "playing")
    hop(world, heldSeconds, velocityForSettings(settings));
  heldSeconds = null;
}

function togglePause() {
  if (screen !== "playing" && screen !== "paused") return;
  heldSeconds = null;
  inputPointer = null;
  showScreen(screen === "playing" ? "paused" : "playing");
}

// Pointer capture makes release reliable even if a thumb slides off the button.
for (const target of [element("hop"), element("world")]) {
  target.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || inputPointer !== null) return;
    event.preventDefault();
    inputPointer = event.pointerId;
    pointerOrigin = { x: event.clientX, y: event.clientY, ...settings };
    target.setPointerCapture(event.pointerId);
    beginCharge();
  });
  target.addEventListener("pointermove", (event) => {
    if (
      event.pointerId !== inputPointer ||
      heldSeconds === null ||
      !pointerOrigin
    )
      return;
    const dx = event.clientX - pointerOrigin.x;
    const dy = event.clientY - pointerOrigin.y;
    if (Math.hypot(dx, dy) < 5) return;
    settings.speed = clamp(pointerOrigin.speed + dx / 180, 0, 1);
    settings.height = clamp(pointerOrigin.height - dy / 180, 0, 1);
    syncAimControls();
  });
  target.addEventListener("pointerup", (event) => {
    if (event.pointerId !== inputPointer) return;
    releaseCharge();
    inputPointer = null;
  });
  target.addEventListener("pointercancel", () => {
    heldSeconds = null;
    inputPointer = null;
  });
}

function syncAimControls() {
  for (const name of ["height", "speed"]) {
    element(name).value = Math.round(settings[name] * 100);
    element(name + "Value").textContent =
      Math.round(settings[name] * 100) + "%";
  }
}

for (const name of ["height", "speed"]) {
  element(name).addEventListener("input", (event) => {
    settings[name] = Number(event.target.value) / 100;
    syncAimControls();
  });
}

document.addEventListener("keydown", (event) => {
  if (
    event.code === "Space" &&
    !["BUTTON", "A"].includes(document.activeElement.tagName)
  ) {
    event.preventDefault();
    if (!event.repeat) beginCharge();
  }
  if (event.code === "KeyP" && !event.repeat) togglePause();
});
document.addEventListener("keyup", (event) => {
  if (event.code === "Space") {
    event.preventDefault();
    releaseCharge();
  }
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden && screen === "playing") togglePause();
  syncMusic();
});
// Losing window focus cancels an unfinished charge; visibility changes pause the run.
// Embedded previews can briefly move focus while the game remains visible.
window.addEventListener("blur", () => {
  heldSeconds = null;
  inputPointer = null;
});
window.addEventListener("resize", renderer.resize);
element("play").addEventListener("click", (event) => {
  event.currentTarget.blur();
  startGame();
});
element("again").addEventListener("click", (event) => {
  event.currentTarget.blur();
  startGame(world.level);
});
element("nextLevel").addEventListener("click", () => {
  if (world.level >= LEVELS.length) {
    refreshLevels();
    showScreen("intro");
    return;
  }
  startGame(world.level + 1, world);
});
element("levelMenu").addEventListener("click", () => {
  refreshLevels();
  showScreen("intro");
});

function completeLevel() {
  heldSeconds = null;
  inputPointer = null;
  unlockedLevel = Math.max(
    unlockedLevel,
    Math.min(LEVELS.length, world.level + 1),
  );
  best = Math.max(best, world.score);
  try {
    localStorage.setItem(
      "bunny-bounce-unlocked-" + difficulty,
      String(unlockedLevel),
    );
    localStorage.setItem("bunny-bounce-best-" + difficulty, String(best));
  } catch {}
  element("hudBest").textContent = best;
  element("completeBadge").textContent = `LEVEL ${world.level} COMPLETE`;
  element("levelScore").textContent = world.score;
  const finished = world.level === LEVELS.length;
  const next = levelRules(world.level + 1);
  element("nextDescription").textContent = finished
    ? "You mastered all eight gardens! Try them in Hard Mode or chase a new best score."
    : `Next: ${next.name}.${world.level + 1 >= 5 ? " Watch for birds crossing your path. You’re safe while perched." : " Six more hops to the next garden."}`;
  element("nextLevel").textContent = finished
    ? "Back to levels"
    : `Level ${world.level + 1} · ${next.name}`;
  refreshLevels();
  showScreen("level");
}
element("pause").addEventListener("click", togglePause);
element("resume").addEventListener("click", togglePause);
element("sound").addEventListener("click", () => {
  soundEnabled = !soundEnabled;
  if (soundEnabled) {
    ensureAudio();
  }
  element("sound").innerHTML = soundEnabled
    ? "FX"
    : 'FX<span class="slash">/</span>';
  element("sound").setAttribute(
    "aria-label",
    soundEnabled ? "Turn sound off" : "Turn sound on",
  );
});

function tone(frequency, duration = 0.12) {
  if (!soundEnabled || !audio) return;
  const oscillator = audio.createOscillator();
  const gain = audio.createGain();
  oscillator.type = "sine";
  oscillator.frequency.setValueAtTime(frequency, audio.currentTime);
  oscillator.frequency.exponentialRampToValueAtTime(
    frequency * 0.7,
    audio.currentTime + duration,
  );
  gain.gain.setValueAtTime(0.07, audio.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + duration);
  oscillator.connect(gain).connect(audio.destination);
  oscillator.start();
  oscillator.stop(audio.currentTime + duration);
}

function processEvents() {
  for (const event of world.events) {
    if (event.type === "carrot") {
      tone(880);
      element("toast").textContent = "+25  CARROT!";
      element("toast").classList.add("show");
      toastUntil = animationTime + 0.8;
    }
    if (event.type === "land") tone(310, 0.08);
    if (event.type === "jump") tone(440, 0.09);
    if (event.type === "levelComplete" && !world.dead) {
      tone(1000, 0.3);
      completeLevel();
    }
    if (event.type === "bonus") {
      tone(1100, 0.25);
      element("bonus").classList.add("show");
      bonusUntil = animationTime + 2;
    }
    if (event.type === "fall") {
      tone(160, 0.3);
      finishGame();
    }
  }
  world.events.length = 0;
}

function frame(now) {
  const dt = Math.min((now - lastFrame) / 1000, 0.05);
  lastFrame = now;
  animationTime += dt;
  if (screen === "playing") {
    if (heldSeconds !== null) heldSeconds = Math.min(0.75, heldSeconds + dt);
    // Fixed small steps make collision behavior consistent on 30/60/120 Hz phones.
    const steps = Math.max(1, Math.ceil(dt / (1 / 120)));
    for (let i = 0; i < steps && !world.dead && !world.levelComplete; i++)
      updateWorld(world, dt / steps);
    processEvents();
    updateHud();
  }
  if (animationTime > toastUntil) element("toast").classList.remove("show");
  if (animationTime > bonusUntil) element("bonus").classList.remove("show");
  renderer.draw(world, {
    time: animationTime,
    heldSeconds,
    aimVelocity: velocityForSettings(settings),
    showGuides: difficulty === "classic",
    decorative: screen === "intro",
  });
  requestAnimationFrame(frame);
}

syncAimControls();
showScreen("intro");
requestAnimationFrame(frame);
