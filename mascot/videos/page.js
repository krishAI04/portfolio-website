// Runs inside the hidden browser that make-video.cjs opens: draws every frame and hands it back.
import video from 'video-script';
import { buildPanda } from '../src/panda-model.js';
import { PandaActor } from '../src/panda-actor.js';
import { createVideoStage } from '../src/video-stage.js';
import { mouthFromSound } from '../src/voice.js';

const send = async (path, body) => { const r = await fetch(path, { method: 'POST', body }); if (!r.ok) throw new Error(await r.text()); };
(async () => {
  const { width, height, fps } = await (await fetch('settings')).json();
  let seed = 7;                                                       // the same script always gives the same video
  const actor = new PandaActor(buildPanda({ full: true }), { random: () => (seed = seed * 16807 % 2147483647) / 2147483647 });
  const canvas = document.querySelector('canvas'), stage = createVideoStage(canvas, actor, { preserve: true });
  if (video.background) stage.renderer.setClearColor(video.background, 1);
  stage.renderer.setPixelRatio(1); stage.resize(width, height);
  const sound = await (await fetch('voice')).arrayBuffer();
  let voice = 0;
  if (sound.byteLength) { const track = mouthFromSound(Float32Array.from(new Int16Array(sound), v => v / 32768), 16000); voice = track.seconds; actor.speakWith(track); }
  video.play(actor);
  const gl = stage.renderer.getContext(), limit = (video.maxSeconds || 600) * fps;
  const spare = [0, 1, 2].map(() => new Uint8Array(width * height * 4)), sending = []; // draws the next frame while earlier ones are being saved
  let after = 0, frame = 0;
  for (; after < 0.6 * fps || frame < voice * fps; frame++) {
    if (frame > limit) throw new Error(`The video is longer than ${video.maxSeconds || 600} seconds. Set maxSeconds in the script if that is right.`);
    if (frame) for (let i = 0; i < 2; i++) actor.update(0.5 / fps); else actor.update(1e-4);
    while (actor.ready.length) await actor.ready.pop();
    stage.draw();
    if (sending.length === 3) spare.push(await sending.shift());
    const pixels = spare.pop();
    gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
    // See-through pixels arrive darkened by their transparency; video files want the plain colour.
    if (!video.background) for (let i = 3; i < pixels.length; i += 4) {
      const a = pixels[i];
      if (a && a < 255) for (let c = i - 3; c < i; c++) pixels[c] = Math.min(255, Math.round(pixels[c] * 255 / a));
    }
    const sent = send(`frame?${frame}`, pixels).then(() => pixels);
    sent.catch(() => {}); sending.push(sent);
    after = actor.busy ? 0 : after + 1;
  }
  await Promise.all(sending);
  await send('done', '');
})().catch(e => send('error', String(e?.message || e)));
