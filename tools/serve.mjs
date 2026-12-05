import http from "node:http";
import { readFile } from "node:fs/promises";
import { resolve, extname, sep } from "node:path";

const root = resolve("dist");
const types = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".webmanifest": "application/manifest+json",
};
const server = http.createServer(async (request, response) => {
  try {
    const pathname = decodeURIComponent(
      new URL(request.url, "http://localhost").pathname,
    );
    // Local QA route only: not copied to dist or either store app, and uses isolated progress keys.
    if (pathname === "/dev/level-8") {
      const html = (await readFile(resolve(root, "index.html"), "utf8"))
        .replace("<head>", '<head><base href="/">')
        .replace('src="game.js"', 'src="/dev/level-8.js"');
      response
        .writeHead(200, {
          "Content-Type": "text/html",
          "Cache-Control": "no-store",
        })
        .end(html);
      return;
    }
    if (pathname === "/dev/level-8.js") {
      let source = await readFile(resolve(root, "game.js"), "utf8");
      source = source
        .replaceAll('from "./game/', 'from "/game/')
        .replaceAll("bunny-bounce-best", "bunny-bounce-preview-best")
        .replaceAll("bunny-bounce-unlocked", "bunny-bounce-preview-unlocked");
      source +=
        '\nstartGame(8); element("modeBadge").textContent = "LEVEL 8 PREVIEW"; world.hazards.forEach((bird, index) => {bird.x = world.bunny.x + 180 + index * 180;});\n';
      response
        .writeHead(200, {
          "Content-Type": "text/javascript",
          "Cache-Control": "no-store",
        })
        .end(source);
      return;
    }
    const file = resolve(
      root,
      "." + (pathname === "/" ? "/index.html" : pathname),
    );
    if (!file.startsWith(root + sep)) {
      response.writeHead(403).end("Forbidden");
      return;
    }
    const content = await readFile(file);
    response.writeHead(200, {
      "Content-Type": types[extname(file)] || "application/octet-stream",
      "Cache-Control": "no-store",
    });
    response.end(content);
  } catch {
    response.writeHead(404).end("Not found");
  }
});
server.listen(4173, "0.0.0.0", () =>
  console.log("Bunny Bounce: http://localhost:4173"),
);
