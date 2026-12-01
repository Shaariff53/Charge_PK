// ESLint flat config: Expo's recommended rules for React Native / expo-router apps.
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const globals = require('globals');

module.exports = defineConfig([
  expoConfig,
  {
    // public/maplibre holds MapLibre's worker, copied from node_modules (scripts/copy-map-worker.js).
    ignores: ['dist/*', '.expo/*', 'public/maplibre/*'],
  },
  {
    // Plain Node scripts and tool configs (not app code).
    files: ['*.js', 'scripts/**/*.js'],
    languageOptions: { globals: globals.node },
  },
]);
