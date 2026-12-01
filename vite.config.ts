import { reactRouter } from "@react-router/dev/vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";
import tsconfigPaths from "vite-tsconfig-paths";

// BASE_PATH is the path the built app is served from: unset in development,
// "/prb-hq-admin/" for GitHub Pages (see README, Deploy).
export default defineConfig({
  base: process.env.BASE_PATH ?? "/",
  plugins: [tailwindcss(), reactRouter(), tsconfigPaths()],
  // One copy of React, or Base UI's context hooks read a different instance.
  resolve: { dedupe: ["react", "react-dom"] },
  optimizeDeps: { include: ["react", "react-dom", "react-dom/client"] },
  server: { port: 5180 },
});
