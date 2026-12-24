// Saves a panda video:   node videos/make-video.cjs videos/example.js
// Uses Edge or Chrome (hidden) to draw and ffmpeg to save. Results go to videos/out/.
const path = require('path'), fs = require('fs'), os = require('os'), http = require('http'), { spawn, spawnSync } = require('child_process');
const dir = path.join(__dirname, '..'), stop = m => { console.error(m); process.exit(1); };
const script = process.argv[2] && path.resolve(process.argv[2]);
if (!script || !fs.existsSync(script)) stop('Which video? For example: node videos/make-video.cjs videos/example.js');
const ffmpeg = process.env.FFMPEG || 'ffmpeg';
if (spawnSync(ffmpeg, ['-version']).status !== 0) stop('ffmpeg was not found. Install it, or set FFMPEG to its location.');
const browser = [process.env.BROWSER_PATH, ...['ProgramFiles(x86)', 'ProgramFiles', 'LOCALAPPDATA'].flatMap(v => process.env[v] ? [path.join(process.env[v], 'Google/Chrome/Application/chrome.exe'), path.join(process.env[v], 'Microsoft/Edge/Application/msedge.exe')] : []),
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(p => p && fs.existsSync(p));
if (!browser) stop('Chrome or Edge was not found. Set BROWSER_PATH to its location.');

(async () => {
  const esbuild = require(require.resolve('esbuild', { paths: [process.env.ESBUILD_FROM || dir] }));
  const nodePaths = process.env.THREE_FROM ? [process.env.THREE_FROM] : [];
  const settings = await import('data:text/javascript;base64,' + Buffer.from((await esbuild.build({ entryPoints: [script], bundle: true, format: 'esm', write: false, nodePaths })).outputFiles[0].text).toString('base64')).then(m => m.default);
  const { width = 1920, height = 1080, fps = 30, background = null, voice = null } = settings;
  if (width % 2 || height % 2) stop('Width and height must be even numbers.');
  const beside = f => path.resolve(path.dirname(script), f), voiceFile = voice && beside(voice);
  if (voiceFile && !fs.existsSync(voiceFile)) stop(`The voice recording was not found: ${voiceFile}`);
  const js = (await esbuild.build({ entryPoints: [path.join(__dirname, 'page.js')], bundle: true, minify: true, format: 'iife', write: false, nodePaths,
    plugins: [{ name: 'script', setup(b) { b.onResolve({ filter: /^video-script$/ }, () => ({ path: script })); } }] })).outputFiles[0].text;
  let sound = Buffer.alloc(0);
  if (voiceFile) {
    const r = spawnSync(ffmpeg, ['-v', 'error', '-i', voiceFile, '-ac', '1', '-ar', '16000', '-f', 's16le', '-'], { maxBuffer: 1 << 30 });
    if (r.status) stop('The voice recording could not be read: ' + r.stderr);
    sound = r.stdout;
  }

  const out = path.join(__dirname, 'out', path.basename(script).replace(/\.\w+$/, '')); fs.mkdirSync(path.dirname(out), { recursive: true });
  const voiceIn = voiceFile ? ['-i', voiceFile] : [], hasVoice = !!voiceFile;
  // The browser's pictures have their colours multiplied by the transparency, and start at the bottom row.
  const bt709 = ['-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv'], yuv = 'scale=out_color_matrix=bt709:out_range=tv';
  let files, args;
  if (background) {
    files = [out + '.mp4'];
    args = [...voiceIn, '-vf', `vflip,format=rgb0,${yuv},format=yuv420p`, '-map', '0:v', ...(hasVoice ? ['-map', '1:a', '-c:a', 'aac', '-b:a', '192k'] : []), '-c:v', 'libx264', '-crf', '16', '-preset', 'medium', ...bt709, '-movflags', '+faststart', files[0]];
  } else {
    const kinds = { // .mov for video editors, .webm for websites
      mov: ['yuva444p10le', '-c:v', 'prores_ks', '-profile:v', '4444', '-vendor', 'apl0', '-alpha_bits', '16', ...(hasVoice ? ['-c:a', 'pcm_s16le'] : [])],
      webm: ['yuva420p', '-c:v', 'libvpx-vp9', '-crf', '20', '-b:v', '0', '-row-mt', '1', '-tile-columns', '2', '-threads', '8', '-deadline', 'realtime', '-cpu-used', '6', '-auto-alt-ref', '0', ...(hasVoice ? ['-c:a', 'libopus', '-b:a', '128k'] : [])],
    };
    const wanted = settings.save || ['mov'];
    if (!wanted.length || wanted.some(k => !kinds[k])) stop("save can be ['mov'], ['webm'] or both.");
    files = wanted.map(k => `${out}.${k}`);
    args = [...voiceIn, ...wanted.flatMap((k, i) => ['-map', '0:v', ...(hasVoice ? ['-map', '1:a'] : []), '-vf', `vflip,format=gbrap,${yuv},format=${kinds[k][0]}`, ...kinds[k].slice(1), ...bt709, files[i]])];
  }
  const save = spawn(ffmpeg, ['-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${width}x${height}`, '-r', String(fps), '-i', '-', ...args], { stdio: ['pipe', 'inherit', 'pipe'] });
  let problem = ''; save.stderr.on('data', d => { problem += d; }); save.stdin.on('error', () => {});

  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'panda-video-')), began = Date.now();
  const early = new Map();                                             // frames that arrived before their turn
  let frames = 0, page, started = false, finished = false;
  const close = () => { page?.kill(); server.close(); server.closeAllConnections?.(); setTimeout(() => { try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); } catch {} }, 800); };
  const fail = m => { if (finished) return; finished = true; console.error('\nThe video was not saved. ' + m); save.kill(); close(); process.exitCode = 1; };
  save.on('close', code => {
    if (finished) return;
    if (code) return fail('ffmpeg: ' + problem);
    finished = true; close();
    console.log(`\rSaved ${(frames / fps).toFixed(1)} seconds in ${((Date.now() - began) / 1000).toFixed(0)} s`);
    for (const f of files) console.log(`  ${f}  ${(fs.statSync(f).size / 1e6).toFixed(1)} MB`);
  });
  const server = http.createServer((q, a) => {
    const name = q.url.split('?')[0];
    if (q.method === 'GET') {
      if (name === '/') { started = true; a.setHeader('content-type', 'text/html'); return a.end('<!doctype html><meta charset="utf-8"><canvas></canvas><script src="page.js"></script>'); }
      if (name === '/page.js') { a.setHeader('content-type', 'text/javascript'); return a.end(js); }
      if (name === '/settings') return a.end(JSON.stringify({ width, height, fps }));
      if (name === '/voice') return a.end(sound);
      const file = beside(decodeURIComponent(name.slice(1)));             // pictures used by the script
      if (file.startsWith(path.dirname(script) + path.sep) && /\.(png|jpe?g|webp)$/i.test(file) && fs.existsSync(file)) return fs.createReadStream(file).pipe(a);
      a.statusCode = 404; return a.end();
    }
    const parts = []; q.on('data', d => parts.push(d)); q.on('end', () => {
      const body = Buffer.concat(parts);
      if (name === '/error') { a.end(); return fail(body.toString()); }
      if (name === '/done') { a.end(); return save.stdin.end(); }
      if (body.length !== width * height * 4) { a.statusCode = 400; return a.end('A frame arrived incomplete.'); }
      early.set(+q.url.split('?')[1], [body, a]);
      while (early.has(frames)) {
        const [picture, answer] = early.get(frames); early.delete(frames);
        if (++frames % fps === 0) process.stdout.write(`\r${frames / fps} seconds drawn`);
        if (save.stdin.write(picture)) answer.end(); else save.stdin.once('drain', () => answer.end());
      }
    });
  });
  server.listen(0, '127.0.0.1', () => {
    page = spawn(browser, ['--headless=new', `--user-data-dir=${profile}`, '--no-first-run', '--disable-extensions', '--mute-audio', '--force-color-profile=srgb', '--disable-background-timer-throttling', `http://127.0.0.1:${server.address().port}/`], { stdio: 'ignore' });
    page.on('error', e => fail(e.message)); page.on('exit', () => setTimeout(() => { if (!started) fail('The browser closed before it started.'); }, 500));
    setTimeout(() => { if (!started) fail('The browser did not start within 30 seconds.'); }, 30000).unref();
  });
})().catch(e => stop(e.message));
