// Bundles the VPS catalogue server into one Node 22 ES module (dist-server/catalog-server.mjs)
// so the runtime image needs no node_modules and no TypeScript loader.
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

const root = fileURLToPath(new URL("../..", import.meta.url));

export default defineConfig({
  root,
  publicDir: false,
  logLevel: "warn",
  ssr: { noExternal: true, target: "node" },
  build: {
    ssr: "server/vps/main.ts",
    outDir: "dist-server",
    emptyOutDir: true,
    target: "node22",
    minify: false,
    rollupOptions: {
      output: { format: "es", entryFileNames: "catalog-server.mjs" },
    },
  },
});
