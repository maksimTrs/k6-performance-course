// Bundling when you need npm packages
// Install:  npm install            (once, in this folder: esbuild and zod)
// Build:    node 06_bundling.mjs   (writes dist/06_contract.test.js)
// Run:      k6 run dist/06_contract.test.js
// This is a Node.js script, not a k6 script. It runs BEFORE k6.
// The full version is framework/bundling/build.mjs.

// ---
// esbuild is a bundler: it follows every import of a file and writes ONE
// file that contains all of it. That is how an npm package gets into k6:
// its code is copied into the script.
// You do NOT need this for TypeScript; k6 runs .ts files itself.
// You need it only for the few tests that import an npm package.
import { build } from 'esbuild';

// ---
// The entry point is the test that imports from npm, here zod.
// bundle: true is the switch that pulls the package's code in.
// format 'esm' keeps `export default` and `export const options`,
// which is how k6 finds the test function and the options.
const result = await build({
  entryPoints: ['06_contract.test.ts'],
  outdir: 'dist',
  bundle: true,
  format: 'esm',
  target: 'es2022',

  // ---
  // k6 is not Node and not a browser, so the platform is 'neutral'.
  // With 'neutral', esbuild reads no "main fields" of a package.json, so we name
  // them: 'module' first, then 'main'. Packages with an "exports" map (zod has one)
  // resolve without it; older packages need it.
  platform: 'neutral',
  mainFields: ['module', 'main'],

  // ---
  // The most important line. k6 modules and URL imports must STAY imports:
  // they exist only inside k6, esbuild cannot find them on disk.
  // Forget this and the build fails with: Could not resolve "k6/http".
  external: ['k6', 'k6/*', 'https://*'],

  // ---
  // A source map links each line of the bundle back to YOUR .ts file,
  // so you can find your code in it. The metafile is the size report below.
  sourcemap: true,
  metafile: true,
});

// ---
// Print the size. Every virtual user loads the whole bundle into its own
// memory, so the size is multiplied by the number of VUs.
// This is why you bundle a small validation library, and why you do not
// bundle lodash, moment or a JavaScript faker into a load test.
for (const [file, info] of Object.entries(result.metafile.outputs)) {
  if (file.endsWith('.js')) console.log(`${file}  ${(info.bytes / 1024).toFixed(1)} kB`);
}
