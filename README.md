# Bunny Bounce

A phone-first endless hopping game. You are a little bunny hopping across bouncy balls above the clouds. Catch floating carrots and earn survival bonuses. Miss a ball and you fall.

This repository contains a playable browser proof of concept for a future mobile app.

## Play

You independently control **height** and **forward speed**. Adjust the two sliders, then tap Hop. Or hold the game screen/button and drag: up/down changes height, left/right changes speed. Release to jump. The dotted path updates live; a green ring marks a predicted landing. On a keyboard, release Space to hop with your selected settings. Press P to pause.

## Run locally

Choose **Classic** for trajectory dots and a landing target, or **Hard** for the same physics with no aiming guides. Each mode has its own local best score. Difficulty is chosen before a run.

Requires Node.js 20 or newer. No packages need installing.

```sh
npm start
```

Open the local URL printed in the terminal. To run the gameplay checks:

```sh
npm test
```

## Read the code

| File | Responsibility |
| --- | --- |
| `dist/index.html` | Screen structure, accessible controls, and score displays |
| `dist/style.css` | Responsive layout and visual style |
| `dist/game/rules.js` | Scoring constants and jump physics |
| `dist/game/world.js` | Platforms, carrots, collisions, and simulation |
| `dist/game/draw.js` | Canvas artwork and animation |
| `dist/game.js` | Input, screens, sound, and the frame loop |
| `dist/icon.svg` | Original little bunny app icon |
| `tests/` | Gameplay checks independent of the browser |

## Prototype scope

Includes touch and keyboard input, local personal best, restart, pause, optional sound, carrot scoring, and survival bonuses. No ads, accounts, purchases, analytics, or backend. The prototype does not imply App Store or Google Play submission.

Mobile packaging, device testing, progression, and store assets come after gameplay review. All artwork is original vector/canvas code. Fonts are served by Google Fonts, with local system-font fallbacks.
