/**
 * The web map (MapLibre GL) draws tiles in a Web Worker that ships as a separate file.
 * Metro cannot bundle it, so we copy it into public/, which Expo serves in development and
 * copies into dist/ on export. The map then loads it from our own origin: no CDN.
 * Runs from metro.config.js, so it is always in step with the installed maplibre-gl version.
 */
const fs = require('fs');
const path = require('path');

const TARGET = path.join(__dirname, '..', 'public', 'maplibre', 'maplibre-gl-worker.js');

function copyMapWorker() {
  const source = require.resolve('maplibre-gl/dist/maplibre-gl-worker.mjs', { paths: [path.join(__dirname, '..')] });
  const same = fs.existsSync(TARGET) && fs.statSync(TARGET).size === fs.statSync(source).size && fs.readFileSync(TARGET).equals(fs.readFileSync(source));
  if (same) return;
  fs.mkdirSync(path.dirname(TARGET), { recursive: true });
  fs.copyFileSync(source, TARGET);
}

module.exports = copyMapWorker;
if (require.main === module) copyMapWorker();
