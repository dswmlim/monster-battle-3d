import { defineConfig } from "vite";

// Minimal config. base:"./" keeps asset paths relative so the built
// dist/ works when opened from a static host or sub-path on GitHub Pages.
export default defineConfig({
  base: "./",
  server: { port: 5173 },
  build: { outDir: "dist", sourcemap: false }
});
