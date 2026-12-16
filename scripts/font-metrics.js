/**
 * Reads a font file's vertical metrics (head, hhea and OS/2 tables), for src/theme/fonts/font-metrics.ts
 * and its test. `npm run`-free: `node scripts/font-metrics.js <font files...>` prints them.
 */
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');

/** unitsPerEm, hhea ascender / descender / lineGap, OS/2 sCapHeight, in font units. */
function readFontMetrics(file) {
  const buf = fs.readFileSync(file);
  const tables = {};
  for (let i = 0; i < buf.readUInt16BE(4); i++) {
    const at = 12 + i * 16;
    tables[buf.toString('ascii', at, at + 4)] = buf.readUInt32BE(at + 8);
  }
  return {
    unitsPerEm: buf.readUInt16BE(tables.head + 18),
    ascender: buf.readInt16BE(tables.hhea + 4),
    descender: buf.readInt16BE(tables.hhea + 6),
    lineGap: buf.readInt16BE(tables.hhea + 8),
    capHeight: buf.readInt16BE(tables['OS/2'] + 88),
  };
}

/** The file of a Google face, e.g. HankenGrotesk_700Bold, in node_modules/@expo-google-fonts. */
function googleFontFile(face) {
  const [family, weight] = face.split('_');
  const pkg = family
    .replace(/([a-z])([A-Z])/g, '$1-$2')
    .replace(/([A-Z])([A-Z][a-z])/g, '$1-$2')
    .toLowerCase();
  return path.join(root, 'node_modules', '@expo-google-fonts', pkg, weight, `${face}.ttf`);
}

const licensedFontDirs = {
  NewKansas: 'new-kansas',
  AreaNormal: 'area',
};

/** The file of a licensed face, or null when it is not on this machine. */
function licensedFontFile(face) {
  const dir = licensedFontDirs[face.split('-')[0]];
  const file = path.join(root, 'assets', 'fonts', 'licensed', dir, `${face}.otf`);
  return fs.existsSync(file) ? file : null;
}

module.exports = { readFontMetrics, googleFontFile, licensedFontFile };

if (require.main === module) {
  for (const file of process.argv.slice(2)) {
    console.log(path.basename(file), readFontMetrics(file));
  }
}
