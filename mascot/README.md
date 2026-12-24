# Panda mascot

An animated 3D panda for any website. Everything a site needs is in `dist/`.

## Add it to a website

1. Copy the whole `dist` folder into the site's public folder, for example as `/panda/`.
2. Add this to the page:

```html
<script type="module" src="/panda/panda-mascot.js"></script>
<panda-mascot greet style="width: 420px; max-width: 100%"></panda-mascot>
```

It works in plain HTML, React, Astro and others. Opening a page by double-clicking the file won't load it; use a web server.

| Attribute | What it does |
|---|---|
| `mode="typing"` | Types on the laptop. The default is `idle`. |
| `greet` | Waves once when it first appears. |
| `still` | Always shows the still image. |
| `label="..."` | Text for screen readers. |
| `poster="..."` | A different still image. |

```js
const panda = document.querySelector('panda-mascot');
panda.wave();
panda.celebrate();        // the happy reaction, also played on click
panda.mode = 'typing';    // or 'idle'
panda.pause(); panda.resume();
```

## Good to know

- The still image shows first. The 3D code (about 150 KB compressed) loads only when the panda is near the screen.
- Visitors with animations turned off keep the still image and never download the 3D code. The same image shows if 3D isn't available.
- It stops drawing when it is off screen or the tab is hidden, and lowers its own quality on slow devices.

## Make videos

You need ffmpeg and Chrome or Edge. Run `npm install` once, then:

```
node videos/make-video.cjs videos/example.js
```

The result is in `videos/out/`. To make your own, copy `videos/example.js` and change the list of movements:

```js
export default {
  width: 1920, height: 1080, fps: 30,   // 1080 x 1920 for Shorts and Reels
  background: null,                     // a colour such as '#cfe3e0' saves an .mp4; null is transparent
  save: ['mov'],                        // transparent only: 'mov' for video editors, 'webm' for websites, or both
  voice: 'my-voice.wav',                // optional: the mouth follows it and it is included in the video
  play(panda) {
    panda.enterFrom('left', -4).startAt(3.2).pointAt('right', 2).feel('surprised');
  },
};
```

Movements play one after another. Talking and expressions carry on while the next movement starts.

| Movement | What it does |
|---|---|
| `enterFrom('left', x)`, `leaveTo('right')` | Walks in or out of the picture. |
| `walkTo(x)` | 0 is the middle. In a wide video stay between -7 and 7. |
| `standUp()`, `sitDown()`, `jump(times)` | Walking and jumping stand up by themselves. |
| `pointAt(where, seconds)` | `left`, `right`, `up`, `up left`, `up right`, `down left`, `down right`, `camera`, or `{ x, y }`. |
| `present('left', seconds)` | Open paw: "here it is". |
| `count(3)`, `thumbsUp()`, `nod()`, `shakeHead()` | Counts to 3 at most. |
| `leanIn('left', seconds)` | Takes a closer look; also `right` and `camera`. |
| `sayHello()`, `celebrate()`, `typeFor(seconds)` | Wave, happy hop, typing. |
| `feel(mood)` | `thinking`, `surprised`, `confused`, `oops`, `sad`; `calm` goes back to normal. |
| `say('text')`, `finishTalking()` | Moves the mouth without sound, for when there is no recording. |
| `swapLaptop()`, `putLaptopAway()`, `takeLaptopOut('right')` | |
| `showSign('text')`, `showPhone('screenshot.png')`, `putPropAway()` | The picture goes beside the script. |
| `wait(seconds)`, `startAt(seconds)` | `startAt` matches a movement to a moment in the recording. |

Left and right are the viewer's. The panda frees a paw by itself when a movement needs it.
`node dev/build-preview.cjs actions` makes a page with a button for each movement. After changing the code, run `node dev/actor-check.cjs`;
`node dev/website-check.cjs save` before a change and `compare` after it checks that the website panda still moves the same.

## Change the panda

The source is in `src/`: `panda-model.js` for the shape and colours, `panda-animator.js` for the movement.
Rebuild with `npm install`, then `npm run build`. The images come from `dev/export.js`.

The panda is a personal brand character. All rights reserved, see `LICENSE`. Three.js is included under the MIT licence.
