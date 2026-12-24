import path from "node:path";
import { defineConfig } from "vitest/config";

/** Vitest config: Node environment for pure lib/ logic; `@/` alias mirrors tsconfig paths. */
export default defineConfig({
  resolve: {
    alias: { "@": path.resolve(import.meta.dirname, ".") },
  },
  test: {
    environment: "node",
    include: ["**/*.test.ts"],
    exclude: ["node_modules/**", ".next/**", "tmp-foundation/**"],
  },
});