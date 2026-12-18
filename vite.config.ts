import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// base relativo: la app funciona en usuario.github.io/cualquier-repo/
export default defineConfig({
  base: "./",
  plugins: [react(), tailwindcss()],
});
