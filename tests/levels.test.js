import test from "node:test";
import assert from "node:assert/strict";
import {
  createWorld,
  hop,
  updateWorld,
  predictLanding,
} from "../dist/game/world.js";
import { LEVELS } from "../dist/game/levels.js";
import { velocityForSettings } from "../dist/game/rules.js";

test("every generated gap has a reachable landing throughout all eight levels", () => {
  for (let level = 1; level <= LEVELS.length; level++) {
    for (const random of [() => 0, () => 0.5, () => 0.999]) {
      const world = createWorld(random, level);
      world.hazards = [];
      for (let hopNumber = 0; hopNumber < 6; hopNumber++) {
        const nextBall = world.balls[world.bunny.onBall + 1];
        let chosen;
        for (let height = 0; height <= 1.001 && !chosen; height += 0.1) {
          for (let speed = 0; speed <= 1.001; speed += 0.025) {
            const velocity = velocityForSettings({ height, speed });
            const prediction = predictLanding(world, velocity);
            if (prediction?.ball === nextBall) {
              chosen = velocity;
              break;
            }
          }
        }
        assert.ok(
          chosen,
          `Level ${level}, hop ${hopNumber + 1} must be reachable`,
        );
        hop(world, 0, chosen);
        for (
          let frame = 0;
          frame < 300 && world.bunny.onBall === null && !world.dead;
          frame++
        )
          updateWorld(world, 1 / 120);
        assert.equal(world.dead, false);
      }
      assert.equal(world.levelComplete, true);
      assert.equal(world.levelHops, 6);
      assert.equal(hop(world, 0), false);
    }
  }
});

test("level continuation carries the run score but resets the level progress", () => {
  const first = createWorld(() => 0.5);
  Object.assign(first, {
    collected: 4,
    hops: 6,
    activeSeconds: 7,
    score: 174,
    bonusCount: 0,
  });
  const next = createWorld(() => 0.5, 2, first);
  assert.equal(next.collected, 4);
  assert.equal(next.score, 174);
  assert.equal(next.level, 2);
  assert.equal(next.levelHops, 0);
  assert.equal(next.levelComplete, false);
});

test("birds appear only in later levels and cannot hurt a perched bunny", () => {
  assert.equal(createWorld(() => 0.5, 4).hazards.length, 0);
  const world = createWorld(() => 0.5, 5);
  assert.equal(world.hazards.length, 1);
  world.hazards[0] = { x: world.bunny.x, y: world.bunny.y, vx: 0, phase: 0 };
  updateWorld(world, 1 / 120);
  assert.equal(world.dead, false);
  hop(world, 0);
  updateWorld(world, 1 / 120);
  assert.equal(world.dead, true);
  assert.equal(world.deathReason, "bird");
});
