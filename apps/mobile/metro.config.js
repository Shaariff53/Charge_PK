// Default Expo Metro config (it sets up the monorepo automatically), with one Windows fix:
// when the app is started from a folder spelled with a lowercase drive letter ("d:\..."),
// Metro fails to find workspace packages such as @charge-pk/shared, whose real path is "D:\...".
// Resolving the real, canonical path of this folder first avoids that.
const fs = require('fs');
const { getDefaultConfig } = require('expo/metro-config');
const copyMapWorker = require('./scripts/copy-map-worker');

// The web map's worker is served from public/ (see scripts/copy-map-worker.js).
copyMapWorker();

module.exports = getDefaultConfig(fs.realpathSync.native(__dirname));
