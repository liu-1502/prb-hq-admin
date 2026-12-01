import type { Config } from "@react-router/dev/config";

export default {
  // The original console is a client-rendered SPA.
  ssr: false,
  // Routes live under the same path the files do (vite `base`).
  basename: process.env.BASE_PATH ?? "/",
} satisfies Config;
