// Testes da app Android num emulador (job android-emulator de .github/workflows/android-build.yml).
// Não abre browser: o Playwright liga-se à WebView da app por adb (_android).
export default {
  testDir: ".",
  // android.spec.mjs corre em todas as builds; android-login.spec.mjs só quando pedido.
  testMatch: /android(-login)?\.spec\.mjs$/,
  timeout: 15 * 60_000,
  workers: 1,
  fullyParallel: false,
  retries: 0,
  reporter: [["list"]],
  use: { trace: "off", video: "off" }
};
