const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
const root = __dirname.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const existing = config.resolver.blockList;
// Only generated folders at this project root. Dependency dist/ folders remain visible.
config.resolver.blockList = [
  ...(Array.isArray(existing) ? existing : existing ? [existing] : []),
  new RegExp(`^${root}[/\\\\](?:artifacts|dist|native-dist|\\.expo-temp|test-results(?:-[^/\\\\]+)?)(?:[/\\\\]|$)`),
  new RegExp(`^${root}[/\\\\]firebase[/\\\\]ai-functions(?:[/\\\\]|$)`),
  new RegExp(`^${root}[/\\\\]android[/\\\\](?:\\.gradle|build|app[/\\\\](?:build|\\.cxx))(?:[/\\\\]|$)`),
];
module.exports = config;
