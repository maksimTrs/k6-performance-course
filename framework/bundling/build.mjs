// k6 cannot `import 'zod'`: it is not Node, there is no node_modules lookup.
// So for the FEW tests that need an npm package we bundle: esbuild copies the package's code
// into one file that k6 can run. Everything k6 provides itself stays an import.
//
//   node bundling/build.mjs      ->  dist/*.test.js

import { build } from 'esbuild';
import { readdirSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { dirname, relative, resolve } from 'node:path';

const entryPoints = readdirSync('bundling/src')
  .filter((file) => file.endsWith('.test.ts'))
  .map((file) => `bundling/src/${file}`);

const result = await build({
  entryPoints,
  outdir: 'dist',
  bundle: true,
  format: 'esm', // k6 wants ES modules: `export default`, `export const options`
  target: 'es2022',
  platform: 'neutral', // not node, not browser
  mainFields: ['module', 'main'], // "neutral" sets none, and npm packages need them to resolve
  // Leave these as imports. k6 resolves them itself at run time.
  external: ['k6', 'k6/*', 'https://*'],
  plugins: [rewriteOpenPaths()],
  sourcemap: true,
  metafile: true,
  logLevel: 'info',
});

for (const [file, info] of Object.entries(result.metafile.outputs)) {
  if (file.endsWith('.js')) console.log(`${file}  ${(info.bytes / 1024).toFixed(1)} kB`);
}

// data/index.ts calls open('./restrictions.json'), relative to ITS OWN file.
// After bundling there is one file in dist/, so that path would point nowhere.
// This plugin rewrites each open('./x') to the path as seen from dist/.
function rewriteOpenPaths() {
  return {
    name: 'rewrite-open-paths',
    setup(pluginBuild) {
      pluginBuild.onLoad({ filter: /\.ts$/ }, async (args) => {
        const source = await readFile(args.path, 'utf8');
        const contents = source.replace(/open\('(\.\.?\/[^']+)'\)/g, (_all, path) => {
          const fromDist = relative('dist', resolve(dirname(args.path), path));
          return `open('${fromDist.startsWith('.') ? fromDist : './' + fromDist}')`;
        });
        return { contents, loader: 'ts' };
      });
    },
  };
}
