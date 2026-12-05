import sharp from "sharp";
import { fileURLToPath } from "node:url";
import { readFile } from "node:fs/promises";

// Original game icon and vector scenery, composed at Google's required feature size.
const bunny = await readFile(new URL("../dist/icon.svg", import.meta.url));
const icon = await sharp(bunny).resize(310, 310).png().toBuffer();
const art =
  Buffer.from(`<svg width="1024" height="500" xmlns="http://www.w3.org/2000/svg">
<defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#bce4ed"/><stop offset="1" stop-color="#e5f2d4"/></linearGradient></defs>
<rect width="1024" height="500" fill="url(#sky)"/>
<circle cx="875" cy="86" r="110" fill="#fff2bc"/>
<ellipse cx="177" cy="517" rx="280" ry="130" fill="#e88bb1"/>
<ellipse cx="642" cy="540" rx="180" ry="150" fill="#f7c462"/>
<ellipse cx="1025" cy="518" rx="160" ry="130" fill="#a5a1d8"/>
</svg>`);
const labels = [];
for (const [text, font, size, color, top] of [
  ["Bunny Bounce", "Fredoka SemiBold", 62, "#294451", 80],
  ["Carrot Quest", "Fredoka SemiBold", 36, "#986c52", 155],
  [
    "Big hops. Bouncy balls.\nJust one more carrot.",
    "DM Sans",
    25,
    "#426571",
    245,
  ],
]) {
  const fontfile = fileURLToPath(
    new URL(
      font.startsWith("Fredoka")
        ? "../dist/fonts/fredoka-600.ttf"
        : "../dist/fonts/dm-sans-400.ttf",
      import.meta.url,
    ),
  );
  const input = await sharp({
    text: {
      text: `<span foreground="${color}">${text}</span>`,
      font: `${font} ${size}`,
      fontfile,
      rgba: true,
      spacing: 10,
    },
  })
    .png()
    .toBuffer();
  labels.push({ input, left: 68, top });
}
await sharp(art)
  .composite([{ input: icon, left: 664, top: 150 }, ...labels])
  .png()
  .toFile(
    fileURLToPath(
      new URL("../store-assets/feature-1024x500.png", import.meta.url),
    ),
  );
