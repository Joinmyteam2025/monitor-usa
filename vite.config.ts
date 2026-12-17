import fs from "node:fs";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import path from "path";
import { defineConfig, type Plugin } from "vite";

// Vercel runs `vite build`, not `npm run build`, so the prerender script
// never creates app.html or blog.html. Rewrites to those files then 404.
function copySpaShells(): Plugin {
  return {
    name: "copy-spa-shells",
    apply: "build",
    closeBundle() {
      const dist = path.resolve(import.meta.dirname, "dist");
      const index = path.join(dist, "index.html");
      if (!fs.existsSync(index)) return;
      for (const name of ["app.html", "blog.html"]) {
        const target = path.join(dist, name);
        if (!fs.existsSync(target)) fs.copyFileSync(index, target);
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), copySpaShells()],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "src"),
    },
  },
});
