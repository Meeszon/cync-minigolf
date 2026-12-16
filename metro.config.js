// Learn more https://docs.expo.dev/guides/customizing-metro/
const fs = require('fs');
const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');
const { linkLicensedFonts, fallbackFile, generatedFile } = require('./scripts/licensed-fonts');

// Link the paid fonts when they are on this machine; a fresh clone falls back to free fonts.
// See assets/fonts/README.md.
linkLicensedFonts();

const config = getDefaultConfig(__dirname);

// Agent worktrees inside this checkout each hold a full app and node_modules; watching them times Metro out.
const worktrees = path.join(__dirname, '.claude', 'worktrees', path.sep);
config.resolver.blockList = [].concat(
  config.resolver.blockList ?? [],
  new RegExp(`^${worktrees.replace(/[\\^$.*+?()[\]{}|]/g, '\\$&')}`),
);

const resolveRequest = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  const resolution = (resolveRequest ?? context.resolveRequest)(context, moduleName, platform);
  if (
    resolution.type === 'sourceFile' &&
    path.relative(fallbackFile, resolution.filePath) === '' &&
    fs.existsSync(generatedFile)
  ) {
    return { type: 'sourceFile', filePath: generatedFile };
  }
  return resolution;
};

module.exports = config;
