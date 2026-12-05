import {
  RULES,
  jumpVelocity,
  scoreFor,
  segmentTouchesCircle,
} from "./rules.js";
import { levelRules } from "./levels.js";

const BALL_COLORS = ["#ef92ac", "#f9be60", "#9d99d1", "#83c7bc", "#85b8de"];

export function createWorld(random = Math.random, level = 1, carry = null) {
  const world = {
    random,
    level,
    levelHops: 0,
    levelComplete: false,
    elapsed: 0,
    hazards:
      level >= 5
        ? Array.from({ length: level >= 7 ? 2 : 1 }, (_, i) => ({
            x: 530 + i * 290,
            y: 305 + i * 40,
            vx: -(55 + level * 4),
            phase: i * 2,
          }))
        : [],
    bunny: { x: 100, y: 420, vx: 0, vy: 0, onBall: 0, squash: 0 },
    balls: [{ x: 100, y: 480, radius: 42, color: BALL_COLORS[0], bounce: 0 }],
    carrots: [],
    particles: [],
    camera: 0,
    activeSeconds: 0,
    hops: 0,
    collected: 0,
    bonusCount: 0,
    score: 0,
    dead: false,
    events: [],
  };
  world.bunny.y = world.balls[0].y - world.balls[0].radius - RULES.bunnyRadius;
  if (carry) {
    world.activeSeconds = carry.activeSeconds;
    world.hops = carry.hops;
    world.collected = carry.collected;
    world.bonusCount = carry.bonusCount;
    world.score = carry.score;
  }
  extendWorld(world);
  return world;
}

function extendWorld(world) {
  while (world.balls.at(-1).x < world.bunny.x + 1300) {
    const previous = world.balls.at(-1);
    const index = world.balls.length;
    const rules = levelRules(world.level);
    const gap = rules.gap + world.random() * rules.gapSpread;
    const ball = {
      x: previous.x + gap,
      y: 480 + (world.random() - 0.5) * rules.elevation,
      radius: rules.radius,
      color: BALL_COLORS[index % BALL_COLORS.length],
      bounce: 0,
    };
    world.balls.push(ball);
    world.carrots.push({
      x: (previous.x + ball.x) / 2,
      y: Math.min(previous.y, ball.y) - 170,
      collected: false,
      phase: world.random() * 6,
    });
    if (index > 3 && index % 3 === 0) {
      world.carrots.push({
        x: ball.x - 35,
        y: ball.y - 145,
        collected: false,
        phase: world.random() * 6,
      });
    }
  }
}

export function hop(world, heldSeconds, aimedVelocity = null) {
  if (world.dead || world.levelComplete || world.bunny.onBall === null)
    return false;
  const velocity = aimedVelocity || jumpVelocity(heldSeconds);
  world.bunny.vx = velocity.x;
  world.bunny.vy = velocity.y;
  world.bunny.onBall = null;
  world.events.push({ type: "jump" });
  return true;
}

export function predictLanding(world, velocity) {
  const start = world.bunny;
  const candidates = [];
  for (const ball of world.balls) {
    const y = ball.y - ball.radius - RULES.bunnyRadius;
    const discriminant = velocity.y ** 2 + 2 * RULES.gravity * (y - start.y);
    if (discriminant < 0) continue;
    const seconds = (-velocity.y + Math.sqrt(discriminant)) / RULES.gravity;
    const x = start.x + velocity.x * seconds;
    if (seconds > 0.05 && Math.abs(x - ball.x) <= ball.radius * 0.85 + 6) {
      candidates.push({ x, y, seconds, ball });
    }
  }
  return candidates.sort((a, b) => a.seconds - b.seconds)[0] || null;
}

function burst(world, x, y, color, count = 9) {
  for (let i = 0; i < count; i++) {
    world.particles.push({
      x,
      y,
      vx: (world.random() - 0.5) * 130,
      vy: -40 - world.random() * 100,
      life: 0.7,
      color,
    });
  }
}

export function updateWorld(world, dt) {
  if (world.dead || world.levelComplete) return;
  const bunny = world.bunny;
  const previous = { x: bunny.x, y: bunny.y };
  world.elapsed += dt;
  for (const bird of world.hazards) {
    bird.previousX = bird.x;
    bird.x += bird.vx * dt;
    if (bird.x < world.camera - 120)
      bird.x = Math.max(world.camera + 650, bunny.x + 500);
  }
  // Only time in flight earns survival points. Sitting on the first ball cannot farm a score.
  if (bunny.onBall === null) {
    world.activeSeconds += dt;
    bunny.x += bunny.vx * dt;
    bunny.y += bunny.vy * dt + 0.5 * RULES.gravity * dt * dt;
    bunny.vy += RULES.gravity * dt;

    if (bunny.vy > 0) {
      for (let index = 0; index < world.balls.length; index++) {
        const ball = world.balls[index];
        const landingY = ball.y - ball.radius - RULES.bunnyRadius;
        if (previous.y > landingY || bunny.y < landingY) continue;
        const progress = (landingY - previous.y) / (bunny.y - previous.y);
        const crossingX = previous.x + (bunny.x - previous.x) * progress;
        // A ball has a generous crown, but landing outside its width still means a fall.
        if (Math.abs(crossingX - ball.x) > ball.radius * 0.85 + 6) continue;
        bunny.x = crossingX;
        bunny.y = landingY;
        bunny.vx = 0;
        bunny.vy = 0;
        bunny.onBall = index;
        bunny.squash = 1;
        ball.bounce = 1;
        world.hops++;
        world.levelHops++;
        burst(world, bunny.x, landingY + 18, "#fff8e9", 7);
        world.events.push({ type: "land" });
        if (world.levelHops >= levelRules(world.level).hops) {
          world.levelComplete = true;
          world.events.push({ type: "levelComplete" });
        }
        break;
      }
    }

    for (const carrot of world.carrots) {
      if (
        !carrot.collected &&
        segmentTouchesCircle(previous, bunny, carrot, 30)
      ) {
        carrot.collected = true;
        world.collected++;
        burst(world, carrot.x, carrot.y, "#f6b34c");
        world.events.push({ type: "carrot", x: carrot.x, y: carrot.y });
      }
    }
    // Perched bunnies are safe. In flight, sweep relative movement so fast birds cannot tunnel through.
    for (const bird of world.hazards) {
      const birdY = bird.y + Math.sin(world.elapsed * 1.5 + bird.phase) * 12;
      const relativeStart = {
        x: previous.x - bird.previousX,
        y: previous.y - birdY,
      };
      const relativeEnd = { x: bunny.x - bird.x, y: bunny.y - birdY };
      if (
        bunny.onBall === null &&
        segmentTouchesCircle(relativeStart, relativeEnd, { x: 0, y: 0 }, 29)
      ) {
        world.dead = true;
        world.deathReason = "bird";
        world.levelComplete = false;
        world.events.push({ type: "fall" });
        break;
      }
    }
  }

  const bonusCount = Math.floor(
    (world.activeSeconds + 1e-8) / RULES.bonusEverySeconds,
  );
  if (bonusCount > world.bonusCount) {
    world.bonusCount = bonusCount;
    world.events.push({ type: "bonus" });
  }
  world.score = scoreFor({
    carrots: world.collected,
    hops: world.hops,
    activeSeconds: world.activeSeconds,
  });
  world.camera +=
    (Math.max(0, bunny.x - 110) - world.camera) * Math.min(1, dt * 4);
  bunny.squash = Math.max(0, bunny.squash - dt * 4);
  for (const ball of world.balls)
    ball.bounce = Math.max(0, ball.bounce - dt * 3);
  for (const particle of world.particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy += 180 * dt;
    particle.life -= dt;
  }
  world.particles = world.particles.filter((particle) => particle.life > 0);
  extendWorld(world);

  // Keep an endless run bounded without changing ball IDs used by the bunny.
  if (world.balls.length > 45 && bunny.onBall !== null && bunny.onBall > 15) {
    const removed = bunny.onBall - 3;
    world.balls.splice(0, removed);
    bunny.onBall -= removed;
  }
  world.carrots = world.carrots.filter(
    (carrot) => carrot.x > world.camera - 100,
  );
  if (bunny.y > 830 && !world.dead) {
    world.dead = true;
    world.events.push({ type: "fall" });
  }
}
