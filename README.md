# Monster Battle 3D

A minimal, fully-playable **3D turn-based monster battle** game (Pokemon-style) built with **vanilla JS + Three.js + Vite**. One arena, three creatures, deterministic combat, and an automated GIF recorder for the README.

![demo](recordings/demo.gif)

## Features
- Start screen → battle loop → win/lose → restart (`R`)
- 3D arena: lighting, shadows, auto-orbit camera, idle bob, hit flash + shake
- 3 creatures (Pyrokit / Aquafin / Florabud), 4 moves each incl. status/buff/debuff
- Deterministic, seeded combat math: damage, crit, accuracy, poison, paralysis, stat stages
- Battle log UI + HP bars + status badges
- Headless GIF pipeline (Playwright + ffmpeg)

## Project Structure
```
monster-battle-3d/
├── index.html
├── package.json
├── vite.config.js
├── scripts/record-gif.mjs
├── assets/README.md
└── src/
    ├── main.js
    ├── style.css
    ├── data/creatures.js
    ├── core/{rng,combat,battle}.js
    ├── scene/{arena,creature}.js
    └── ui/{hud,sfx}.js
```

## Requirements
- Node.js 18+
- For GIF recording: **ffmpeg** on PATH + Playwright Chromium

## How to Run (dev)
```bash
npm install
npm run dev
# open the printed URL (default http://localhost:5173)
```

## How to Build
```bash
npm run build
npm run preview   # serves dist/ at http://localhost:4173
```

## Combat Formulas
```
damage = floor( ((2*50/5 + 2) * power * (ATK_eff/DEF_eff)) / 50 ) + 2
final  = max(1, floor(damage * crit * rand(0.85..1.0)))
crit   = 1.5x at 6.25% chance
poison = 1/16 max HP per turn
buffs  = ATK/DEF stage +/-1, x1.5 or /1.5
paralysis = -25% SPD, 25% skip chance
```
Turn order = effective SPD (RNG breaks ties). A 200-turn cap guarantees termination.

## How to Generate the GIF

One-time setup:
```bash
npx playwright install chromium
# ffmpeg:  macOS -> brew install ffmpeg
#          Windows -> winget install Gyan.FFmpeg
#          Ubuntu  -> sudo apt-get install -y ffmpeg
ffmpeg -version
```

Record (two terminals):
```bash
# Terminal 1:
npm run dev
# Terminal 2:
node scripts/record-gif.mjs --url http://localhost:5173 --seed 42
# Output: recordings/demo.gif
```

## License
MIT. No paid assets — creatures are procedural, SFX synthesized at runtime.
