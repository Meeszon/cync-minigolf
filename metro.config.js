const fs = require('fs');
const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');
const { linkLicensedFonts, fallbackFile, generatedFile } = require('./scripts/licensed-fonts');

linkLicensedFonts();

const config = getDefaultConfig(__dirname);

// The shared cache keys files by their path in the project, so without this a worktree (its
// node_modules linked to this checkout's) bundles expo-router pointing at another checkout's routes.
config.cacheVersion = `${config.cacheVersion ?? ''}:${__dirname}`;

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
