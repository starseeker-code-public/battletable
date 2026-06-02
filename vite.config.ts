import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";
import { fileURLToPath, URL } from "node:url";

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: "autoUpdate",
      // We register the SW manually via `src/pwa.ts`, so disable plugin
      // auto-injection to avoid a double-registration race.
      injectRegister: false,
      includeAssets: ["favicon.svg", "icon.svg"],
      manifest: {
        name: "BattleTable",
        short_name: "BattleTable",
        description: "Top-down digital tabletop planner for Warhammer 40K 10th ed.",
        theme_color: "#0b0f17",
        background_color: "#0b0f17",
        display: "standalone",
        orientation: "any",
        // App uses createHashRouter, so deep-launch must point at the board route.
        start_url: "/#/board",
        scope: "/",
        icons: [
          {
            src: "icon.svg",
            sizes: "any",
            type: "image/svg+xml",
            purpose: "any maskable",
          },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,svg,png,ico,webmanifest}"],
        // The Konva bundle is large; bump the cache size cap so it's allowed.
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        navigateFallback: "/index.html",
      },
      devOptions: {
        enabled: false,
      },
    }),
  ],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  build: {
    // Bump the warning ceiling: the konva vendor chunk is the bulk of the app
    // and there's no further splitting we can do without runtime cost.
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      output: {
        // Vendor chunks group dependencies by lifecycle so they can be cached
        // long-term and only invalidated when their own version bumps,
        // independent of app-code changes.
        manualChunks: {
          "vendor-react": ["react", "react-dom", "react-router-dom"],
          "vendor-konva": ["konva", "react-konva"],
          "vendor-geometry": ["@flatten-js/core", "rbush", "martinez-polygon-clipping"],
          "vendor-state": ["zustand", "dexie"],
          "vendor-validation": ["zod", "react-hook-form", "@hookform/resolvers"],
          "vendor-utils": ["date-fns", "ulid"],
        },
      },
    },
  },
});
