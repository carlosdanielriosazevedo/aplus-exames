import {defineConfig,configDefaults} from "vitest/config";

export default defineConfig({
  test:{
    exclude:[...configDefaults.exclude,"tests/browser/**",
      // Testes Playwright da app Android no emulador (job android-emulator), não do Vitest.
      "mobile/e2e/**"]
  }
});
