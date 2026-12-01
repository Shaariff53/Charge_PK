// Everything else is in app.json. This file only adds settings read from the environment.
//
// Maps: iOS uses Apple Maps (no key). Release Android builds use Google Maps and need a key with the
// "Maps SDK for Android" enabled, restricted to package pk.charge.app and the app's signing SHA-1.
// Set GOOGLE_MAPS_ANDROID_API_KEY as an EAS environment variable; never commit it. Expo Go and the
// web build (MapLibre + OpenStreetMap) need no key.
module.exports = ({ config }) => ({
  ...config,
  plugins: [...(config.plugins ?? []), ['react-native-maps', { androidGoogleMapsApiKey: process.env.GOOGLE_MAPS_ANDROID_API_KEY }]],
});
