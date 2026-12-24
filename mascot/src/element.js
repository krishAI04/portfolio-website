// <panda-mascot>: shows the still image at once, then swaps in the live 3D panda when it is
// close to the screen. Visitors with animations turned off keep the image, and never download the 3D code.
const here = import.meta.url;
const CSS = `
:host{display:block;aspect-ratio:.86;position:relative}
:host([hidden]){display:none}
button,img,canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
button{all:unset;position:absolute;inset:0;border-radius:16px;-webkit-tap-highlight-color:transparent;touch-action:manipulation}
button:focus-visible{outline:3px solid #1c5f63;outline-offset:4px}
img{object-fit:contain}
canvas{visibility:hidden}
.live canvas{visibility:visible}
.live img{visibility:hidden}`;

export class PandaMascot extends HTMLElement {
  static observedAttributes = ['mode', 'still', 'label'];
  /** Where the 3D code comes from. Can be replaced, for example by a bundler import. */
  static load = () => import(/* @vite-ignore */ /* webpackIgnore: true */ new URL('./panda-3d.js', here).href);

  #live = null; #loading = false; #paused = false; #seen = false; #greeted = false; #queue = [];
  #calm = matchMedia('(prefers-reduced-motion: reduce)');
  #check = () => this.#refresh();

  constructor() {
    super();
    const root = this.attachShadow({ mode: 'open' });
    root.innerHTML = `<style>${CSS}</style><div part="stage"><img alt="" decoding="async" draggable="false"></div>`;
    this.box = root.querySelector('div');
    this.img = root.querySelector('img');
  }

  connectedCallback() {
    this.img.src = this.getAttribute('poster') || new URL('./images/panda-still.webp', here).href;
    this.#name();
    this.watch = new IntersectionObserver(([e]) => { this.#seen = e.isIntersecting; this.#refresh(); }, { rootMargin: '150px' });
    this.watch.observe(this);
    this.#calm.addEventListener('change', this.#check);
    document.addEventListener('visibilitychange', this.#check);
  }

  disconnectedCallback() {
    this.watch.disconnect();
    this.#calm.removeEventListener('change', this.#check);
    document.removeEventListener('visibilitychange', this.#check);
    this.#seen = false;
    this.#unmount();
  }

  attributeChangedCallback(name) {
    if (!this.isConnected) return;
    if (name === 'mode') this.#live?.anim.play(this.mode);
    else { this.#name(); this.#refresh(); }
  }

  /** 'idle' or 'typing' */
  get mode() { return this.getAttribute('mode') === 'typing' ? 'typing' : 'idle'; }
  set mode(v) { this.setAttribute('mode', v); }
  /** true while the live 3D panda is showing, false while it is the still image */
  get live() { return !!this.#live; }

  wave() { this.#act(a => a.wave()); }
  celebrate() { this.#act(a => a.happy()); }
  pause() { this.#paused = true; this.#refresh(); }
  resume() { this.#paused = false; this.#refresh(); }

  get #still() { return this.#calm.matches || this.hasAttribute('still'); }
  #act(fn) { if (this.#still) return; if (this.#live) fn(this.#live.anim); else this.#queue = [fn]; }

  #name() {
    this.img.alt = this.button ? '' : this.getAttribute('label') || 'Panda in a yellow hoodie and round glasses, holding a laptop';
    this.button?.setAttribute('aria-label', this.getAttribute('label') || 'Panda mascot in a yellow hoodie. Press to make it happy');
  }

  #refresh() {
    if (this.#still) return this.#unmount();
    if (!this.#live) { if (this.#seen && !this.#paused && !document.hidden) this.#mount(); return; }
    if (this.#seen && !this.#paused && !document.hidden) this.#live.start(); else this.#live.stop();
  }

  async #mount() {
    if (this.#loading || this.failed) return;
    this.#loading = true;
    let canvas;
    try {
      const { mountPanda } = await PandaMascot.load();
      if (!this.isConnected || this.#still) return;
      canvas = document.createElement('canvas');
      canvas.setAttribute('aria-hidden', 'true');
      this.button = document.createElement('button');
      this.button.type = 'button';
      this.box.after(this.button);
      this.button.append(this.box);
      this.box.append(canvas);
      this.#live = mountPanda(canvas, {
        mode: this.mode,
        onFirstFrame: () => {
          this.box.classList.add('live');
          if (this.hasAttribute('greet') && !this.#greeted) { this.#greeted = true; setTimeout(() => this.wave(), 700); }
          for (const fn of this.#queue.splice(0)) fn(this.#live.anim);
          this.dispatchEvent(new Event('ready'));
        },
        onLost: () => { this.failed = true; this.#unmount(); },       // the graphics card gave up: keep the image
      });
      this.button.addEventListener('pointermove', e => { this.button.style.cursor = this.#live?.isOver(e.clientX, e.clientY) ? 'pointer' : ''; });
      this.button.addEventListener('click', e => { if (e.detail === 0 || this.#live?.isOver(e.clientX, e.clientY)) this.celebrate(); });
      this.#name();
    } catch (err) {                                                   // no 3D support or no connection: keep the image
      this.failed = true;
      this.#unmount();
      console.info('Panda mascot: showing the still image.', err);
    } finally { this.#loading = false; }
    this.#refresh();
  }

  #unmount() {
    this.#live?.destroy();
    this.#live = null;
    this.box.classList.remove('live');
    this.box.querySelector('canvas')?.remove();
    if (this.button) { this.button.before(this.box); this.button.remove(); this.button = null; }
    this.#name();
  }
}
if (!customElements.get('panda-mascot')) customElements.define('panda-mascot', PandaMascot);
