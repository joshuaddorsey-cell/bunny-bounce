import { RULES, trajectory } from "./rules.js";
import { predictLanding } from "./world.js";

// Rendering is deliberately separate from the game state: artwork can change without changing collisions.
export function createRenderer(canvas) {
  const context = canvas.getContext("2d");
  let width = 390;
  let height = 800;
  let scale = 1;
  let verticalOffset = 0;

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    scale =
      width > 700 ? Math.min(1.2, height / 820) : Math.min(1, width / 390);
    verticalOffset = height * 0.65 - 480 * scale;
  }

  function ellipse(x, y, rx, ry, color) {
    context.beginPath();
    context.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    context.fillStyle = color;
    context.fill();
  }

  function cloud(x, y, size, opacity = 1) {
    context.save();
    context.globalAlpha = opacity;
    ellipse(x, y, 43 * size, 12 * size, "#fffaf0");
    ellipse(x - 18 * size, y - 8 * size, 20 * size, 17 * size, "#fffaf0");
    ellipse(x + 7 * size, y - 13 * size, 26 * size, 24 * size, "#fffaf0");
    ellipse(x + 29 * size, y - 3 * size, 17 * size, 15 * size, "#fffaf0");
    context.restore();
  }

  function background(camera, time) {
    const sky = context.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, "#b6dfe9");
    sky.addColorStop(0.65, "#d2ece8");
    sky.addColorStop(1, "#e8f3c9");
    context.fillStyle = sky;
    context.fillRect(0, 0, width, height);
    ellipse(width * 0.81, height * 0.22, 42, 42, "#fff0bb");
    ellipse(width * 0.81, height * 0.22, 55, 55, "#fff8d51a");

    for (let i = -1; i < Math.ceil(width / 250) + 2; i++) {
      const x = i * 260 - ((camera * 0.17 + time * 3) % 260);
      cloud(x, height * 0.24 + Math.sin(i * 3) * 45, 0.8, 0.65);
      cloud(x + 110, height * 0.43 + Math.cos(i * 2) * 30, 0.45, 0.55);
    }
    for (let layer = 0; layer < 2; layer++) {
      context.fillStyle = layer === 0 ? "#a8d4c1" : "#c6dfb5";
      context.beginPath();
      context.moveTo(-100, height);
      const base = height * (layer === 0 ? 0.88 : 0.97);
      for (let x = -100; x < width + 110; x += 10) {
        const y =
          base -
          Math.sin((x + camera * (0.08 + layer * 0.02)) / 190 + layer * 2) * 38;
        context.lineTo(x, y);
      }
      context.lineTo(width + 100, height);
      context.closePath();
      context.fill();
    }
  }

  function carrot(x, y, rotation = 0) {
    context.save();
    context.translate(x, y);
    context.rotate(rotation + 0.35);
    context.lineWidth = 1.7;
    context.strokeStyle = "#d37d36";
    context.fillStyle = "#f6a34e";
    context.beginPath();
    context.moveTo(-7, -8);
    context.quadraticCurveTo(0, -14, 8, -7);
    context.quadraticCurveTo(10, 1, -3, 17);
    context.quadraticCurveTo(-10, 0, -7, -8);
    context.fill();
    context.stroke();
    context.beginPath();
    context.moveTo(-5, -2);
    context.lineTo(0, 0);
    context.moveTo(1, 5);
    context.lineTo(5, 6);
    context.stroke();
    context.strokeStyle = "#689b62";
    context.lineWidth = 3.5;
    context.lineCap = "round";
    context.beginPath();
    context.moveTo(0, -10);
    context.lineTo(-4, -21);
    context.moveTo(1, -10);
    context.lineTo(6, -23);
    context.moveTo(1, -10);
    context.lineTo(12, -17);
    context.stroke();
    context.restore();
  }

  function ball(platform, time) {
    const bounce = Math.sin(platform.bounce * Math.PI * 2) * platform.bounce;
    context.save();
    context.translate(platform.x, platform.y + bounce * 4);
    context.scale(1 + bounce * 0.08, 1 - bounce * 0.12);
    const radius = platform.radius;
    ellipse(4, radius + 14, radius * 0.75, 6, "#659d9a18");
    const gradient = context.createRadialGradient(
      -radius * 0.35,
      -radius * 0.45,
      2,
      radius * 0.2,
      radius * 0.2,
      radius * 1.4,
    );
    gradient.addColorStop(0, "#fff6e7");
    gradient.addColorStop(0.28, platform.color);
    gradient.addColorStop(1, platform.color);
    ellipse(0, 0, radius, radius, gradient);
    context.strokeStyle = "#49617355";
    context.lineWidth = 1.5;
    context.stroke();
    context.save();
    context.beginPath();
    context.arc(0, 0, radius - 1, 0, Math.PI * 2);
    context.clip();
    context.strokeStyle = "#fff6e733";
    context.lineWidth = 10;
    context.beginPath();
    context.ellipse(
      -radius * 0.2,
      0,
      radius * 0.45,
      radius * 1.3,
      -0.55,
      0,
      Math.PI * 2,
    );
    context.stroke();
    context.restore();
    ellipse(
      -radius * 0.29,
      -radius * 0.44,
      radius * 0.16,
      radius * 0.08,
      "#fffaf08a",
    );
    context.restore();
  }

  function bunny(character, heldSeconds, time) {
    const airborne = character.onBall === null;
    const squash =
      character.squash * 0.2 +
      (heldSeconds === null ? 0 : Math.min(heldSeconds, 0.75) * 0.18);
    context.save();
    context.translate(character.x, character.y);
    context.rotate(
      airborne ? Math.max(-0.23, Math.min(0.25, character.vy / 2200)) : 0,
    );
    context.scale(1 + squash, 1 - squash);
    context.strokeStyle = "#536674";
    context.lineWidth = 1.7;

    ellipse(-17, 8, 9, 9, "#fff9ed");
    context.stroke();
    for (const [x, lean] of [
      [-8, -0.17],
      [8, 0.13],
    ]) {
      context.save();
      context.translate(x, -20);
      context.rotate(lean + (airborne ? Math.sin(time * 14) * 0.08 : 0));
      ellipse(0, -14, 6, 19, "#fff9ed");
      context.stroke();
      ellipse(0, -15, 2.6, 12, "#ecb0ad");
      context.restore();
    }
    ellipse(0, -2, 20, 20, "#fff9ed");
    context.stroke();
    ellipse(12, 2, 4.5, 5, "#f4b5ad");
    ellipse(-11, 2, 4.5, 4, "#f4b5ad");
    const blinking = Math.sin(time * 0.9) > 0.996;
    ellipse(-5, -5, 1.7, blinking ? 0.7 : 3, "#354b59");
    ellipse(9, -5, 1.7, blinking ? 0.7 : 3, "#354b59");
    ellipse(3, 2, 2.4, 1.7, "#d58d8b");
    context.lineWidth = 1.1;
    context.beginPath();
    context.moveTo(3, 4);
    context.quadraticCurveTo(2, 9, -2, 6);
    context.moveTo(3, 4);
    context.quadraticCurveTo(5, 9, 8, 6);
    context.stroke();
    ellipse(-7, 17, 9, 4.5, "#fff9ed");
    context.stroke();
    ellipse(12, 17, 8, 4.5, "#fff9ed");
    context.stroke();
    context.restore();
  }

  function draw(
    world,
    {
      time = 0,
      heldSeconds = null,
      aimVelocity = null,
      showGuides = true,
      decorative = false,
    } = {},
  ) {
    context.clearRect(0, 0, width, height);
    background(world.camera, time);
    context.save();
    context.translate(width > 700 ? width * 0.25 : 0, verticalOffset);
    context.scale(scale, scale);
    context.translate(-world.camera, 0);
    for (const platform of world.balls) {
      if (
        platform.x > world.camera - 100 &&
        platform.x < world.camera + width / scale + 100
      )
        ball(platform, time);
    }
    for (const item of world.carrots) {
      if (item.collected) continue;
      const float = Math.sin(time * 2 + item.phase) * 4;
      ellipse(item.x, item.y + 5, 20, 20, "#fff9d344");
      carrot(item.x, item.y + float, Math.sin(time + item.phase) * 0.12);
    }
    for (const bird of world.hazards) {
      const y = bird.y + Math.sin(world.elapsed * 1.5 + bird.phase) * 12;
      context.save();
      context.translate(bird.x, y);
      ellipse(0, 0, 17, 11, "#699eb5");
      ellipse(-10, -6, 10, 10, "#80b4c5");
      context.fillStyle = "#edb955";
      context.beginPath();
      context.moveTo(-18, -7);
      context.lineTo(-29, -3);
      context.lineTo(-17, 0);
      context.fill();
      ellipse(-13, -8, 1.8, 2, "#263d4b");
      context.save();
      context.rotate(Math.sin(time * 15 + bird.phase) * 0.7);
      ellipse(5, -10, 8, 18, "#a6cfda");
      context.restore();
      context.fillStyle = "#699eb5";
      context.beginPath();
      context.moveTo(12, -3);
      context.lineTo(27, -10);
      context.lineTo(23, 5);
      context.fill();
      context.restore();
    }

    if (
      showGuides &&
      world.bunny.onBall !== null &&
      !decorative &&
      aimVelocity
    ) {
      const velocity = aimVelocity;
      const landing = predictLanding(world, velocity);
      const duration = landing
        ? landing.seconds
        : Math.min(1.5, (-2 * velocity.y) / RULES.gravity + 0.15);
      const guideColor = landing ? "#fbfff0" : "#d88579";
      for (let i = 1; i <= 25; i++) {
        const point = trajectory(world.bunny, velocity, (duration * i) / 25);
        context.globalAlpha = 0.9 - i / 45;
        ellipse(point.x, point.y, 2.5, 2.5, guideColor);
      }
      context.globalAlpha = 1;
      if (landing) {
        context.strokeStyle = "#5a9a7a";
        context.lineWidth = 2.5;
        context.beginPath();
        context.ellipse(
          landing.x,
          landing.y + RULES.bunnyRadius,
          17,
          6,
          0,
          0,
          Math.PI * 2,
        );
        context.stroke();
        ellipse(landing.x, landing.y + RULES.bunnyRadius, 4, 2, "#5a9a7a");
      }
    }
    bunny(world.bunny, heldSeconds, time);
    for (const particle of world.particles) {
      context.globalAlpha = Math.max(0, particle.life / 0.7);
      ellipse(particle.x, particle.y, 3, 3, particle.color);
    }
    context.globalAlpha = 1;
    // Soft cloud line marks the fall zone without looking like a solid floor.
    for (let i = -1; i < width / scale / 100 + 2; i++)
      cloud(world.camera + i * 110, 770 + Math.sin(i) * 10, 1.35, 0.65);
    context.restore();
  }

  resize();
  return { draw, resize };
}
