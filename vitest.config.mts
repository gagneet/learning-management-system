import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Unit/API/DB tests (Playwright E2E is separate: tests/*.spec.ts).
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL(".", import.meta.url)) } },
  test: {
    globals: true,
    environment: "node",
    include: ["tests/api/**/*.test.ts", "tests/db/**/*.test.ts"],
  },
});
