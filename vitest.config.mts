import path from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

/** Vitest config: Node by default for pure tests; `*.test.tsx` opts into jsdom. */
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { "@": path.resolve(import.meta.dirname, ".") },
  },
  test: {
    environment: "node",
    include: ["**/*.test.{ts,tsx}"],
    exclude: ["node_modules/**", ".next/**", "tmp-foundation/**", "e2e/**"],
    setupFiles: ["./vitest.setup.ts"],
  },
});