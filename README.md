# Bunny Bounce

A phone game about a little bunny hopping across bouncy balls. Collect floating carrots, earn survival bonuses, and dodge birds in later levels. Miss a ball and you fall.

Store title: **Bunny Bounce: Carrot Quest**. The phone icon says Bunny Bounce.

## Play

Set **Height** and **Speed** independently, then tap Hop. Holding and dragging also adjusts both controls; release to jump. Classic shows trajectory dots and a landing target. Hard removes both. Each mode has separate local scores and level unlocks.

Six landings complete a level. Eight authored levels introduce wider gaps, smaller balls, greater elevation changes, and flying birds in levels 5–8. A perched bunny is safe from birds. Music and sound effects are independently optional. All artwork and synthesized music are original; fonts and their licenses are bundled for offline play.

## Browser development

Node.js 22+ is required for the mobile tooling. The browser server and gameplay tests need no installed dependencies:

```sh
npm start
npm test
```

Open http://localhost:4173. The development-only `/dev/level-8` route previews late-game birds using isolated preview progress; it is never packaged in the mobile app.

## Mobile builds

```sh
pnpm install --frozen-lockfile --ignore-scripts
node node_modules/@capacitor/cli/bin/capacitor sync
```

Android uses JDK 21 and Android SDK 36. Build with `android/gradlew assembleDebug`. A signed release requires an explicitly supplied local `-PsigningPropertiesFile=...` containing the standard Android signing properties. Signing files and keys are excluded from Git.

iOS requires macOS and Xcode. Open `ios/App/App.xcodeproj`, select the App scheme, and configure your Apple team and provisioning. GitHub Actions builds simulator/device binaries and captures native launch/game screenshots. A compilation alone does not establish store approval.

## Read the code

| File | Responsibility |
| --- | --- |
| `dist/index.html` | Screens and accessible controls |
| `dist/style.css` | Responsive layout |
| `dist/game/rules.js` | Scoring constants and jump physics |
| `dist/game/levels.js` | Eight level definitions |
| `dist/game/world.js` | Platforms, carrots, birds, collisions, simulation |
| `dist/game/draw.js` | Canvas artwork and animation |
| `dist/game/music.js` | Optional original synthesized melody |
| `dist/game.js` | Input, screens, sound effects, frame loop |
| `tests/` | Eleven gameplay checks |
| `android/`, `ios/` | Native Capacitor projects |
| `STORE_LISTING.md` | Store copy and release disclosures |

No accounts, ads, purchases, analytics, or backend. Scores and unlocked levels stay on the device. Public support and privacy pages live in `docs/`; matching pages are bundled inside the app.
