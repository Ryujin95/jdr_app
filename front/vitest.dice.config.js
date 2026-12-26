import { defineConfig, mergeConfig } from "vitest/config";
import viteConfig from "./vite.config.js";

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      environment: "jsdom",
      include: ["tests/ui/dice3D.test.jsx", "tests/ui/diceSound.test.jsx"],
      pool: "threads",
      restoreMocks: true,
    },
  })
);
