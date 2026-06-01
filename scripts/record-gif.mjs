// Headless gameplay recorder -> GIF.
// 1) Launches the running Vite dev/preview server URL in Playwright Chromium.
// 2) Starts a deterministic auto-battle (?auto=1&seed=...).
// 3) Captures frames at a fixed interval, then pipes them to ffmpeg.
//
// Requires: a running server (npm run dev OR npm run preview) and ffmpeg on PATH.
//
// Usage:
//   npx playwright install chromium      (one time)
//   npm run dev    # in another terminal  (or: npm run build && npm run preview)
//   node scripts/record-gif.mjs --url http://localhost:5173 --seed 42

import { chromium } from "playwright";
import { spawnSync } from "node:child_process";
import { mkdirSync, rmSync, existsSync } from "node:fs";
import { join } from "node:path";

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, arr) => {
    if (a.startsWith("--")) acc.push([a.slice(2), arr[i + 1]]);
    return acc;
  }, [])
);

const URL = args.url || "http://localhost:5173";
const SEED = args.seed || "42";
const FPS = 12;
const DURATION_MS = 14000;          // ~14s of gameplay
const FRAME_DIR = "recordings/frames";
const OUT_GIF = "recordings/demo.gif";

function ffmpegAvailable() {
  return spawnSync("ffmpeg", ["-version"], { stdio: "ignore" }).status === 0;
}

async function main() {
  if (!ffmpegAvailable()) {
    console.error("ERROR: ffmpeg not found on PATH. Install it (see README) and retry.");
    process.exit(1);
  }

  rmSync("recordings", { recursive: true, force: true });
  mkdirSync(FRAME_DIR, { recursive: true });

  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 960, height: 600 } });

  // Load with auto-battle flags so no human input is needed.
  await page.goto(`${URL}/?auto=1&seed=${SEED}`, { waitUntil: "networkidle" });

  // Kick off the scripted battle + autoplay (don't await; we capture during it).
  await page.evaluate(() => window.__demo.autoPlay(800));

  const frameInterval = 1000 / FPS;
  const totalFrames = Math.floor(DURATION_MS / frameInterval);
  console.log(`Capturing ${totalFrames} frames @ ${FPS}fps ...`);

  for (let i = 0; i < totalFrames; i++) {
    const n = String(i).padStart(4, "0");
    await page.screenshot({ path: join(FRAME_DIR, `frame_${n}.png`) });
    await page.waitForTimeout(frameInterval);
  }

  await browser.close();

  // Encode GIF via two-pass palette for clean colors.
  console.log("Encoding GIF with ffmpeg ...");
  const palette = join("recordings", "palette.png");
  const pattern = join(FRAME_DIR, "frame_%04d.png");

  spawnSync("ffmpeg", ["-y", "-i", pattern, "-vf", `fps=${FPS},scale=640:-1:flags=lanczos,palettegen`, palette], { stdio: "inherit" });
  spawnSync("ffmpeg", ["-y", "-i", pattern, "-i", palette,
    "-lavfi", `fps=${FPS},scale=640:-1:flags=lanczos [x]; [x][1:v] paletteuse`, OUT_GIF], { stdio: "inherit" });

  if (existsSync(OUT_GIF)) console.log(`Done -> ${OUT_GIF}`);
  else { console.error("GIF encoding failed."); process.exit(1); }
}

main().catch((e) => { console.error(e); process.exit(1); });
