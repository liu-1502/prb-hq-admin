/**
 * The URL of a file in `public/`, under whatever path the app is served from:
 * "/" in development, "/prb-hq-admin/" on GitHub Pages (vite `base`).
 */
export const asset = (path: string) =>
  import.meta.env.BASE_URL + path.replace(/^\//, "");
