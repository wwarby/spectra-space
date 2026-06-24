import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["website/**/*.test.{js,jsx}"],
    coverage: {
      provider: "v8",
      reporter: ["text", "json", "html"],
      include: ["website/app/**/*.js", "website/src/**/*.js", "website/middleware.js"],
      exclude: [
        "website/**/*.test.{js,jsx}",
        "**/devErrorOverlay.js",
        "**/robots.js",
        "**/constants.js"
      ]
    }
  }
});
