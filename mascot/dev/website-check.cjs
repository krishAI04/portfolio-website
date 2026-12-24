// Proves that changes for video don't alter the website panda.
//   node dev/website-check.cjs save      records every moving part over a fixed 60 second performance
//   node dev/website-check.cjs compare   plays it again and reports the largest difference
const path = require('path'), fs = require('fs'), dir = path.join(__dirname, '..');
const esbuild = require(require.resolve('esbuild', { paths: [process.env.ESBUILD_FROM || dir] }));
const out = path.join(dir, 'preview', 'website-check.bundle.cjs'), file = path.join(dir, 'preview', 'website-check.json');
esbuild.buildSync({ stdin: { contents: "export * from './src/panda-model.js'; export * from './src/panda-animator.js'; export * as THREE from 'three';", resolveDir: dir }, bundle: true, platform: 'node', format: 'cjs', outfile: out, nodePaths: process.env.THREE_FROM ? [process.env.THREE_FROM] : [] });
const { buildPanda, PandaAnimator } = require(out);
const names = 'body chest head skull earR earL eyeR eyeL gazeR gazeL lidR lidL glasses mouth openMouth stringR stringL upperArmR upperArmL foreArmR foreArmL pawR pawL fingersR fingersL fingerSetR fingerSetL footR footL laptop laptopLid'.split(' ');
let seed = 21; const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const panda = buildPanda(), A = new PandaAnimator(panda, { random }), rows = [];
for (let i = 0; i < 3600; i++) {
  if (i % 700 === 100) A.play('typing'); if (i % 700 === 520) A.play('idle');
  if (i % 410 === 50) A.wave(); if (i % 290 === 200) A.happy();
  if (i % 60 === 0) A.lookAt(random() * 2 - 1, random() * 2 - 1);
  A.update(1 / 60);
  if (i % 5 === 0) { panda.root.updateMatrixWorld(true); rows.push(names.flatMap(n => panda.parts[n].matrixWorld.elements.map(v => +v.toFixed(6)))); }
}
fs.unlinkSync(out);
if (process.argv[2] === 'save') { fs.writeFileSync(file, JSON.stringify(rows)); console.log('saved', rows.length, 'moments,', names.length, 'parts'); }
else {
  const old = JSON.parse(fs.readFileSync(file)); let max = 0, where = '';
  rows.forEach((r, i) => r.forEach((v, j) => { const d = Math.abs(v - old[i][j]); if (d > max) { max = d; where = names[j >> 4] + ' at ' + (i * 5 / 60).toFixed(2) + 's'; } }));
  console.log(max < 1e-5 ? 'IDENTICAL' : 'DIFFERENT', 'largest difference', max, where);
  process.exit(max < 1e-5 ? 0 : 1);
}
