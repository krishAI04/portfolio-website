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

## Use it in videos

`src/panda-actor.js` is the panda with extra movements for videos. Websites never load it. List what it should do and it plays in order:

```js
import { buildPanda } from './src/panda-model.js';
import { PandaActor } from './src/panda-actor.js';
import { createVideoStage } from './src/video-stage.js';

const actor = new PandaActor(buildPanda({ full: true }));
const stage = createVideoStage(canvas, actor);
stage.resize(1920, 1080);
actor.sayHello().walkTo(-4).pointAt('right', 3).putLaptopAway().jump();
// for every frame: actor.update(1 / 30); stage.draw();
```

| Movement | What it does |
|---|---|
| `standUp()`, `sitDown()` | Changes position. Walking and jumping stand up by themselves. |
| `walkTo(x)` | Walks there. 0 is the middle; stay between -7 and 7. |
| `jump(times)` | Jumps in place. |
| `pointAt(where, seconds)` | `left`, `right`, `up`, `up left`, `up right`, `down left`, `down right`, `camera`, or `{ x, y }`. Swaps the laptop over if it is in the way. |
| `swapLaptop()` | Passes the laptop to the other paw. |
| `putLaptopAway()`, `takeLaptopOut('left' or 'right')` | Hides it behind the back, or brings it out. |
| `sayHello()`, `celebrate()`, `typeFor(seconds)`, `wait(seconds)` | Wave, happy hop, typing, pause. |

Left and right are the viewer's. `node dev/build-preview.cjs actions` makes a page with a button for each one;
`node dev/actor-check.cjs` checks them all; `node dev/website-check.cjs save` before a change and `compare` after it checks that the website panda still moves the same.

## Change the panda

The source is in `src/`: `panda-model.js` for the shape and colours, `panda-animator.js` for the movement.
Rebuild with `npm install`, then `npm run build`. The images come from `dev/export.js`.

The panda is a personal brand character. All rights reserved, see `LICENSE`. Three.js is included under the MIT licence.
