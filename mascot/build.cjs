// Builds dist/: `node build.cjs`. Needs `three` and `esbuild`, from npm install here
// or from other folders through THREE_FROM and ESBUILD_FROM.
const path = require('path'), fs = require('fs');
const esbuild = require(require.resolve('esbuild', { paths: [process.env.ESBUILD_FROM || __dirname] }));
const shared = { bundle: true, minify: true, format: 'esm', target: 'es2022', nodePaths: process.env.THREE_FROM ? [process.env.THREE_FROM] : [] };
esbuild.buildSync({ ...shared, entryPoints: ['src/element.js'], outfile: 'dist/panda-mascot.js', absWorkingDir: __dirname });
esbuild.buildSync({ ...shared, entryPoints: ['src/live.js'], outfile: 'dist/panda-3d.js', absWorkingDir: __dirname });
for (const f of ['panda-mascot.js', 'panda-3d.js']) {
  const b = fs.readFileSync(path.join(__dirname, 'dist', f));
  console.log(f, (b.length / 1024).toFixed(1) + ' KB,', (require('zlib').gzipSync(b).length / 1024).toFixed(1) + ' KB compressed');
}
