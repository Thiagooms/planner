import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
      "server-only": path.resolve(import.meta.dirname, "./node_modules/server-only/empty.js"),
    },
  },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    globalSetup: ["./tests/global-setup.ts"],
    hookTimeout: 60_000,
    coverage: {
      include: ["src/lib/calendar.ts", "src/modules/professional/**"],
      thresholds: { "src/modules/professional/recurrence.ts": { 100: true }, lines: 90, branches: 90 },
    },
  },
});
