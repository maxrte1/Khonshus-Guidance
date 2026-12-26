import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
import { resolve } from "node:path";
export default defineConfig({
  base: "./",
  appType: "mpa",
  plugins: [react(), tailwind()],
  build: {
    rollupOptions: {
      input: [
        "index",
        "routine",
        "journal",
        "chronicle",
        "settings",
        "goals",
      ].map((page) => resolve(import.meta.dirname, page + ".html")),
    },
  },
});
