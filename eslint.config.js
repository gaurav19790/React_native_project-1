// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require("eslint-config-expo/flat");

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ["dist/**", "web-build/**", "supabase/functions/**", "artifacts/**", "playwright-report/**", "test-results/**"],
  }
]);
