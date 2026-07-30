/**
 * Tailwind CSS v4 is configured CSS-first: the design tokens (colours, fonts,
 * radii, shadows, animations) and the class-based `dark` variant all live in
 * `src/index.css` under `@theme` / `@custom-variant`, and source files are
 * auto-detected. This file is kept only for tooling that expects a config to
 * exist — values added here are NOT read by the build.
 *
 * @type {import('tailwindcss').Config}
 */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
}
