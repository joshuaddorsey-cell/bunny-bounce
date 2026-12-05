// Keep tuning values in one place so changing the feel doesn't mean hunting through rendering code.
export const RULES = Object.freeze({
  gravity: 1250,
  jumpSpeed: 590,
  minimumSpeed: 145,
  extraSpeed: 140,
  fullChargeSeconds: 0.75,
  bunnyRadius: 18,
  carrotPoints: 25,
  hopPoints: 10,
  pointsPerSecond: 2,
  bonusEverySeconds: 10,
  survivalBonus: 50,
});

export function clamp(value, minimum, maximum) {
  return Math.min(maximum, Math.max(minimum, value));
}

export function jumpVelocity(heldSeconds) {
  const charge = clamp(heldSeconds / RULES.fullChargeSeconds, 0, 1);
  return {
    x: RULES.minimumSpeed + charge * RULES.extraSpeed,
    y: -RULES.jumpSpeed,
  };
}

// Height and forward speed are independent. The two sliders and drag gesture share these values.
export function velocityForSettings({ height, speed }) {
  return {
    x: 90 + clamp(speed, 0, 1) * 240,
    y: -(380 + clamp(height, 0, 1) * 420),
  };
}

// Used by the aim dots and by the tests; simulation uses the same constant acceleration.
export function trajectory(start, velocity, seconds) {
  return {
    x: start.x + velocity.x * seconds,
    y: start.y + velocity.y * seconds + 0.5 * RULES.gravity * seconds * seconds,
  };
}

export function scoreFor({ carrots, hops, activeSeconds }) {
  const bonuses = Math.floor((activeSeconds + 1e-8) / RULES.bonusEverySeconds);
  return (
    carrots * RULES.carrotPoints +
    hops * RULES.hopPoints +
    Math.floor(activeSeconds * RULES.pointsPerSecond) +
    bonuses * RULES.survivalBonus
  );
}

// Test the entire movement segment, so a fast hop cannot skip over a small carrot.
export function segmentTouchesCircle(start, end, circle, radius) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const lengthSquared = dx * dx + dy * dy;
  const amount =
    lengthSquared === 0
      ? 0
      : clamp(
          ((circle.x - start.x) * dx + (circle.y - start.y) * dy) /
            lengthSquared,
          0,
          1,
        );
  return (
    Math.hypot(
      circle.x - start.x - dx * amount,
      circle.y - start.y - dy * amount,
    ) <= radius
  );
}
