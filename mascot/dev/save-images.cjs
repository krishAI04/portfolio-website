// node dev/save-images.cjs <json from exportAll>: writes the images into dist/images
const fs = require('fs'), path = require('path');
const raw = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), all = typeof raw === 'string' ? JSON.parse(raw) : raw;
const dir = path.join(__dirname, '..', 'dist', 'images');
fs.mkdirSync(dir, { recursive: true });
for (const [name, url] of Object.entries(all)) {
  const b = Buffer.from(url.split(',')[1], 'base64');
  fs.writeFileSync(path.join(dir, name), b);
  console.log(name, (b.length / 1024).toFixed(0) + ' KB', name.endsWith('.png') ? `${b.readUInt32BE(16)}x${b.readUInt32BE(20)} colour type ${b[25]}` : '');
}
