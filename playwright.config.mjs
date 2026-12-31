import {defineConfig,devices} from "@playwright/test";

export default defineConfig({
  testDir:"./tests/browser",
  fullyParallel:false,
  workers:1,
  timeout:120_000,
  globalTimeout:15*60_000, // a bateria inteira gasta 8 a 10 min no CI (2026-12-31)
  expect:{timeout:10_000},
  reporter:[["list"],["./tests/browser/test-begin-reporter.cjs"]],
  use:{
    ...devices["Desktop Chrome"],
    baseURL:"http://127.0.0.1:3000",
    viewport:{width:390,height:844},
    trace:"retain-on-failure",
    screenshot:"only-on-failure",
    video:"retain-on-failure"
  },
  webServer:{
    command:"APLUS_INTERNAL_TOOLS=1 FORMULA_A11Y_FIXTURE=1 NEXT_PUBLIC_APPROVA_RANKING=1 DATABASE_URL='' NEXT_PUBLIC_NEON_AUTH_URL='' NEXT_PUBLIC_NEON_DATA_API_URL='' npm run build && FORMULA_A11Y_FIXTURE=1 npm run start -- --hostname 127.0.0.1",
    url:"http://127.0.0.1:3000",
    reuseExistingServer:false,
    timeout:240_000
  }
});
