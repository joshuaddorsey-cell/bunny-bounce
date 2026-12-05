// A short, authored difficulty curve. Every level uses the same height/speed controls.
export const LEVELS = Object.freeze([
  {
    name: "Bunny Meadow",
    gap: 150,
    gapSpread: 15,
    radius: 42,
    elevation: 18,
    hops: 6,
  },
  {
    name: "Carrot Cove",
    gap: 170,
    gapSpread: 25,
    radius: 39,
    elevation: 30,
    hops: 6,
  },
  {
    name: "Cloud Climb",
    gap: 180,
    gapSpread: 35,
    radius: 37,
    elevation: 65,
    hops: 6,
  },
  {
    name: "Tiny Targets",
    gap: 185,
    gapSpread: 40,
    radius: 30,
    elevation: 45,
    hops: 6,
  },
  {
    name: "Long Leaps",
    gap: 225,
    gapSpread: 40,
    radius: 32,
    elevation: 60,
    hops: 6,
  },
  {
    name: "Sky Garden",
    gap: 225,
    gapSpread: 55,
    radius: 29,
    elevation: 95,
    hops: 6,
  },
  {
    name: "Cloud Nine",
    gap: 250,
    gapSpread: 45,
    radius: 27,
    elevation: 105,
    hops: 6,
  },
  {
    name: "Moonlight Summit",
    gap: 260,
    gapSpread: 55,
    radius: 25,
    elevation: 120,
    hops: 6,
  },
]);

export function levelRules(number) {
  return LEVELS[Math.max(0, Math.min(LEVELS.length - 1, number - 1))];
}
