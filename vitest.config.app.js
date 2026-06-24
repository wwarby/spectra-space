import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.{js,jsx}"],
    coverage: {
      provider: "v8",
      reporter: ["text", "json", "html"],
      include: ["src/**/*.{js,jsx}"],
      exclude: [
        "src/locales/**",
        "src/**/*.test.{js,jsx}",
        "src/components/**",
        "src/providers/**",
        "src/App.jsx",
        "src/AppShell.jsx",
        "src/main.jsx"
      ],
      thresholds: {
        statements: 70,
        branches: 65,
        functions: 75,
        lines: 70
      }
    }
  }
});
