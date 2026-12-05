import sharp from "sharp";
import { mkdir, readFile, writeFile } from "node:fs/promises";

const icon = await readFile("dist/icon.svg");
await mkdir("store-assets", { recursive: true });
await sharp(icon)
  .resize(1024)
  .flatten({ background: "#a9d9ca" })
  .png()
  .toFile("store-assets/icon-1024.png");
await sharp(icon)
  .resize(512)
  .flatten({ background: "#a9d9ca" })
  .png()
  .toFile("store-assets/icon-512.png");
await sharp(icon)
  .resize(1024)
  .flatten({ background: "#a9d9ca" })
  .png()
  .toFile("ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png");
for (const [density, size] of Object.entries({
  mdpi: 48,
  hdpi: 72,
  xhdpi: 96,
  xxhdpi: 144,
  xxxhdpi: 192,
})) {
  const directory = `android/app/src/main/res/mipmap-${density}`;
  await mkdir(directory, { recursive: true });
  for (const name of ["ic_launcher", "ic_launcher_round"])
    await sharp(icon).resize(size).png().toFile(`${directory}/${name}.png`);
  const safeIcon = await sharp(icon)
    .resize(Math.round(size * 1.3))
    .png()
    .toBuffer();
  const foregroundSize = Math.round(size * 2.25);
  await sharp({
    create: {
      width: foregroundSize,
      height: foregroundSize,
      channels: 4,
      background: "#00000000",
    },
  })
    .composite([{ input: safeIcon, gravity: "center" }])
    .png()
    .toFile(`${directory}/ic_launcher_foreground.png`);
}
// Branded splash image; keep the bunny small enough to survive platform cropping.
for (const directory of [
  "drawable",
  "drawable-land-hdpi",
  "drawable-land-mdpi",
  "drawable-land-xhdpi",
  "drawable-land-xxhdpi",
  "drawable-land-xxxhdpi",
  "drawable-port-hdpi",
  "drawable-port-mdpi",
  "drawable-port-xhdpi",
  "drawable-port-xxhdpi",
  "drawable-port-xxxhdpi",
]) {
  const path = `android/app/src/main/res/${directory}`;
  await mkdir(path, { recursive: true });
  await sharp({
    create: { width: 1200, height: 1200, channels: 4, background: "#bce4ed" },
  })
    .composite([
      {
        input: await sharp(icon).resize(220).png().toBuffer(),
        gravity: "center",
      },
    ])
    .png()
    .toFile(`${path}/splash.png`);
}
