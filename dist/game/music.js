// Original Bunny Bounce melody. All sound is synthesized locally; no recordings or downloads.
const MELODY = [
  72,
  null,
  76,
  79,
  76,
  null,
  74,
  72,
  69,
  null,
  72,
  76,
  74,
  null,
  72,
  null,
  67,
  null,
  72,
  74,
  76,
  79,
  81,
  null,
  79,
  76,
  74,
  null,
  72,
  null,
  null,
  null,
  72,
  76,
  79,
  null,
  84,
  null,
  81,
  79,
  76,
  null,
  74,
  72,
  69,
  null,
  72,
  null,
  67,
  72,
  74,
  null,
  76,
  74,
  72,
  69,
  67,
  null,
  69,
  71,
  72,
  null,
  null,
  null,
];
const BASS = [48, 45, 41, 43, 48, 45, 41, 43];

export function createMusic(context) {
  const master = context.createGain();
  master.gain.value = 0.45;
  master.connect(context.destination);
  const stepSeconds = 60 / 112 / 2;
  let timer = null;
  let nextTime = 0;
  let step = 0;
  const active = new Set();

  function note(midi, start, length, volume, type = "sine") {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.value = 440 * 2 ** ((midi - 69) / 12);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    oscillator.connect(gain).connect(master);
    active.add(oscillator);
    oscillator.onended = () => {
      active.delete(oscillator);
      oscillator.disconnect();
      gain.disconnect();
    };
    oscillator.start(start);
    oscillator.stop(start + length + 0.02);
  }

  function schedule() {
    while (nextTime < context.currentTime + 0.15) {
      const melody = MELODY[step % MELODY.length];
      if (melody !== null) {
        note(melody, nextTime, 0.22, 0.09, "triangle");
        note(melody + 12, nextTime, 0.12, 0.025);
      }
      if (step % 4 === 0)
        note(BASS[Math.floor(step / 8) % BASS.length], nextTime, 0.35, 0.12);
      if (step % 4 === 2)
        note(
          BASS[Math.floor(step / 8) % BASS.length] + 12,
          nextTime,
          0.16,
          0.045,
          "triangle",
        );
      step++;
      nextTime += stepSeconds;
    }
  }

  return {
    start() {
      if (timer !== null) return;
      context.resume();
      nextTime = context.currentTime + 0.04;
      schedule();
      timer = setInterval(schedule, 75);
    },
    stop() {
      clearInterval(timer);
      timer = null;
      for (const oscillator of active) {
        try {
          oscillator.stop();
        } catch {}
      }
      active.clear();
    },
  };
}
