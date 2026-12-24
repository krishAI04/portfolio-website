// Bundles dev/<name>.js into one self-contained page: node dev/build-preview.cjs still
// THREE_FROM and ESBUILD_FROM point at existing node_modules folders, until this project has its own.
const path = require('path'), fs = require('fs'), dir = path.join(__dirname, '..');
const name = process.argv[2];
const esbuild = require(require.resolve('esbuild', { paths: [process.env.ESBUILD_FROM || dir] }));
const js = esbuild.buildSync({ entryPoints: [path.join(__dirname, name + '.js')], bundle: true, minify: true, write: false, format: 'esm',
  nodePaths: process.env.THREE_FROM ? [process.env.THREE_FROM] : [] }).outputFiles[0].text.replace(/<\/script/g, '<\\/script');
const html = fs.readFileSync(path.join(__dirname, name + '.html'), 'utf8').replace('/*BUNDLE*/', () => js)
  .replace('/*POSTER*/', () => 'data:image/webp;base64,' + fs.readFileSync(path.join(dir, 'dist/images/panda-still.webp')).toString('base64'));
fs.mkdirSync(path.join(dir, 'preview'), { recursive: true });
fs.writeFileSync(path.join(dir, 'preview', name + '.html'), html);
console.log(name + '.html', (html.length / 1024).toFixed(0) + ' KB');
