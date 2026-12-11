// Bundle the web UI into charchat/static/dist/{app.js,app.css}.
//
//   npm install && npm run build
//
// One ES module serves both the standalone page (render({ el })) and the
// notebook widget (anywidget calls render({ model, el })). Preact, its hooks
// and htm come from charchat/static/vendor, so no network is needed.
import * as esbuild from 'esbuild';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import fs from 'node:fs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const staticDir = path.join(root, 'charchat', 'static');
const vendor = path.join(staticDir, 'vendor');
const out = path.join(staticDir, 'dist');

const VENDOR = {
  preact: path.join(vendor, 'preact.module.js'),
  'preact/hooks': path.join(vendor, 'hooks.module.js'),
  htm: path.join(vendor, 'htm.module.js'),
};
const vendorPlugin = {
  name: 'vendor',
  setup(build) {
    build.onResolve({ filter: /^(preact|preact\/hooks|htm)$/ }, (args) => ({ path: VENDOR[args.path] }));
  },
};

const banner = '/* foxfire character chat. Includes Preact (MIT), htm (Apache-2.0) and Lucide icons (ISC); '
  + 'see static/vendor/LICENSES.txt. */';
const minify = !process.argv.includes('--dev');

fs.mkdirSync(out, { recursive: true });
const js = await esbuild.build({
  entryPoints: [path.join(staticDir, 'js', 'entry.js')],
  outfile: path.join(out, 'app.js'),
  bundle: true,
  format: 'esm',
  target: ['es2020'],
  charset: 'utf8',
  minify,
  legalComments: 'none',
  banner: { js: banner },
  plugins: [vendorPlugin],
  metafile: true,
  logLevel: 'warning',
});
const css = await esbuild.build({
  entryPoints: [path.join(staticDir, 'app.css')],
  outfile: path.join(out, 'app.css'),
  bundle: true,
  // Lowers CSS nesting; container queries and color-mix need these browsers anyway.
  target: ['chrome111', 'edge111', 'firefox113', 'safari16.2'],
  charset: 'utf8',
  minify,
  metafile: true,
  logLevel: 'warning',
});
for (const r of [js, css]) {
  for (const [file, info] of Object.entries(r.metafile.outputs)) {
    console.log(`${path.relative(root, path.resolve(root, file))}  ${(info.bytes / 1024).toFixed(1)} KiB`);
  }
}
