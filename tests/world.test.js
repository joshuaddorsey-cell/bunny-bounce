import test from "node:test";
import assert from "node:assert/strict";
import {
  jumpVelocity,
  trajectory,
  scoreFor,
  segmentTouchesCircle,
} from "../dist/game/rules.js";
import { createWorld, hop, updateWorld } from "../dist/game/world.js";
import { velocityForSettings } from "../dist/game/rules.js";
import { predictLanding } from "../dist/game/world.js";

test("height and speed can be changed independently", () => {
  const normal = velocityForSettings({ height: 0.5, speed: 0.38 });
  const higher = velocityForSettings({ height: 1, speed: 0.38 });
  const faster = velocityForSettings({ height: 0.5, speed: 1 });
  assert.equal(normal.x, higher.x);
  assert.ok(higher.y < normal.y);
  assert.equal(normal.y, faster.y);
  assert.ok(faster.x > normal.x);
});

test("landing preview agrees with the actual aimed hop", () => {
  for (const height of [0.2, 0.5, 0.8]) {
    for (const speed of [0.2, 0.38, 0.7]) {
      const world = createWorld(() => 0.5);
      const velocity = velocityForSettings({ height, speed });
      const predicted = predictLanding(world, velocity);
      hop(world, 0, velocity);
      simulateFlight(world);
      assert.equal(world.dead, predicted === null);
      if (predicted) assert.ok(Math.abs(predicted.x - world.bunny.x) < 0.2);
    }
  }
});

function simulateFlight(world) {
  for (
    let frame = 0;
    frame < 300 && world.bunny.onBall === null && !world.dead;
    frame++
  )
    updateWorld(world, 1 / 120);
}

test("longer holds increase horizontal distance without changing jump height", () => {
  const tap = jumpVelocity(0);
  const hold = jumpVelocity(0.75);
  assert.ok(hold.x > tap.x);
  assert.equal(hold.y, tap.y);
  assert.deepEqual(jumpVelocity(10), hold);
  assert.ok(trajectory({ x: 0, y: 0 }, hold, 0.5).y < 0);
});

test("the opening jump is reachable and a landing stops the bunny", () => {
  const world = createWorld(() => 0.5);
  assert.equal(hop(world, 0.12), true);
  simulateFlight(world);
  assert.equal(world.dead, false);
  assert.equal(world.bunny.onBall, 1);
  assert.equal(world.hops, 1);
  assert.equal(world.bunny.vx, 0);
});

test("a miss falls instead of allowing an air jump", () => {
  const world = createWorld(() => 0.5);
  world.balls.splice(1);
  world.balls.push({ x: 10000, y: 480, radius: 40, color: "#fff", bounce: 0 });
  hop(world, 0);
  assert.equal(hop(world, 0.75), false);
  simulateFlight(world);
  assert.equal(world.dead, true);
  assert.equal(world.hops, 0);
});

test("a carrot crossed during a jump is collected once", () => {
  const world = createWorld(() => 0.5);
  world.carrots = [{ x: 130, y: 330, collected: false }];
  hop(world, 0.12);
  simulateFlight(world);
  assert.equal(world.collected, 1);
  updateWorld(world, 0.01);
  assert.equal(world.collected, 1);
  assert.ok(
    segmentTouchesCircle({ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 50, y: 0 }, 5),
  );
});

test("survival bonuses occur at ten seconds; idle time earns nothing", () => {
  assert.equal(scoreFor({ carrots: 2, hops: 3, activeSeconds: 9.9 }), 99);
  assert.equal(scoreFor({ carrots: 2, hops: 3, activeSeconds: 10 }), 150);
  const world = createWorld(() => 0.5);
  updateWorld(world, 50);
  assert.equal(world.activeSeconds, 0);
  assert.equal(world.score, 0);
});

test("new runs reset all scoring and death state", () => {
  const fresh = createWorld(() => 0.5);
  assert.equal(fresh.dead, false);
  assert.equal(fresh.collected, 0);
  assert.equal(fresh.hops, 0);
  assert.equal(fresh.score, 0);
  assert.equal(fresh.bunny.onBall, 0);
});
