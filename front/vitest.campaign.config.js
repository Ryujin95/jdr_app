import { defineConfig, mergeConfig } from "vitest/config";
import viteConfig from "./vite.config.js";

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      environment: "jsdom",
      include: [
        "tests/ui/authSession.test.jsx",
        "tests/ui/campaignPrototype.test.jsx",
        "tests/ui/campaignDiceIntegration.test.jsx",
        "tests/ui/campaignSettings.test.jsx",
        "tests/ui/characterIdentityFields.test.jsx",
        "tests/ui/mapContextMenu.test.jsx",
      ],
      pool: "threads",
      restoreMocks: true,
    },
  })
);
