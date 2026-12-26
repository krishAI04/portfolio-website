# Loop, the panda mascot

Loop is an animated 3D panda for any website, in a hoodie with the hood down and jogger pants. Everything a site needs is in `dist/`.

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

## Change the panda

The source is in `src/`: `panda-model.js` for the shape and colours, `panda-animator.js` for the movement.
Rebuild with `npm install`, then `npm run build`. `node dev/website-check.cjs save` before a change and `compare` after it checks that it still moves the same. The images come from `dev/export.js`. The head is white, so put a colour behind it; the icons already have one.

The panda is a personal brand character. All rights reserved, see `LICENSE`. Three.js is included under the MIT licence.
