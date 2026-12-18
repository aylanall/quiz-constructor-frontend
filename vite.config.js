import { defineConfig } from "vitest/config";

export default defineConfig({
  base: "/quiz-constructor-frontend/",
  test: {
    environment: "node",
    clearMocks: true,
  },
});
