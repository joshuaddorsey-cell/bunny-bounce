import { mkdir, writeFile } from "node:fs/promises";

// Build-time downloads only. Packaged apps read local fonts and work without a connection.
await mkdir("dist/fonts", { recursive: true });
const families = [
  ["DM Sans", 400, "dm-sans-400"],
  ["DM Sans", 700, "dm-sans-700"],
  ["Fredoka", 600, "fredoka-600"],
];
for (const [family, weight, name] of families) {
  const cssResponse = await fetch(
    `https://fonts.googleapis.com/css2?family=${family.replaceAll(" ", "+")}:wght@${weight}`,
  );
  if (!cssResponse.ok) throw Error(`Font stylesheet failed: ${family}`);
  const css = await cssResponse.text();
  const match = [
    ...css.matchAll(/url\((https:\/\/fonts.gstatic.com\/[^)]+)\)/g),
  ].at(-1);
  if (!match) throw Error(`No font source for ${family}`);
  const response = await fetch(match[1]);
  if (!response.ok) throw Error(`Font download failed: ${family}`);
  await writeFile(
    `dist/fonts/${name}.ttf`,
    Buffer.from(await response.arrayBuffer()),
  );
}
for (const name of ["dmsans", "fredoka"]) {
  const response = await fetch(
    `https://raw.githubusercontent.com/google/fonts/main/ofl/${name}/OFL.txt`,
  );
  if (!response.ok) throw Error(`Missing font license: ${name}`);
  await writeFile(`dist/fonts/${name}-OFL.txt`, await response.text());
}
