// Shared by the demos. Everything runs in the visitor's browser: no server, no login, nothing saved.
const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const rs = (n) => '₹' + Math.round(n).toLocaleString('en-IN');
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const chatLink = (product) => 'https://wa.me/919039208734?text=' + encodeURIComponent(`Hi Krish, I tried your ${product} demo. I'd like something similar for my business.`);

/** The guide bar. steps: { key, title, text, btn, sel, prep, met, beat, after }. `after` is the line shown once it's done. `beat` is how long to show the screen before pressing. `met` says the visitor already did it, so it's skipped. The app calls tour.done(key) when a step really happens. */
function makeTour({ steps, product, endTitle, endText, reset }) {
  let i = 0, playing = false, timer = 0, busy = false, result = '';
  const dock = document.createElement('aside');
  dock.className = 'dock'; dock.setAttribute('aria-label', 'Demo guide');
  dock.innerHTML = '<div role="status"></div><div class="btns"></div><ol aria-hidden="true"></ol>';
  document.body.append(dock);
  document.querySelectorAll('[data-chat]').forEach((a) => { a.href = chatLink(product); });

  const mark = () => {
    document.querySelectorAll('.hint').forEach((e) => e.classList.remove('hint'));
    if (steps[i]) $(steps[i].sel)?.classList.add('hint');
  };
  function draw() {
    const s = steps[i], [text, btns, bar] = dock.children;
    text.innerHTML = s ? (result ? `<b>${result}</b><span>Next: ${s.title.charAt(0).toLowerCase() + s.title.slice(1)}</span>` : `<b>${i + 1} of ${steps.length}. ${s.title}</b><span>${s.text}</span>`) : `<b>${endTitle}</b><span>${endText}</span>`;
    btns.innerHTML = s
      ? `<button class="quiet" data-play>${playing ? 'Pause' : 'Play all'}</button><button class="go" data-next>${s.btn}</button>`
      : `<button class="quiet" data-again>Start again</button><a class="go" href="${chatLink(product)}" target="_blank" rel="noopener">Message Krish</a>`;
    bar.innerHTML = steps.map((_, n) => `<li class="${n < i ? 'on' : ''}"></li>`).join('');
    mark();
  }
  function next() {
    const s = steps[i];
    if (!s || busy) return;
    busy = true;
    s.prep?.(); result = ''; draw();
    const el = $(s.sel);
    if (el) {
      const r = el.getBoundingClientRect();
      if (el.closest('.side') || r.top < 10 || r.bottom > innerHeight - dock.offsetHeight - 30) (el.closest('.side') ? $('.window') : el).scrollIntoView({ block: el.closest('.side') ? 'start' : 'center', behavior: calm ? 'auto' : 'smooth' });
    }
    // a short beat, so people see which button is being pressed
    setTimeout(() => { busy = false; if (steps[i] === s) $(s.sel)?.click(); }, s.beat || (calm ? 0 : 700));
  }
  function play(on) {
    playing = on; clearTimeout(timer); draw();
    if (on) next();
  }
  dock.addEventListener('click', (e) => {
    if (e.target.closest('[data-next]')) { playing = false; clearTimeout(timer); next(); }
    if (e.target.closest('[data-play]')) play(!playing);
    if (e.target.closest('[data-again]')) { i = 0; result = ''; reset(); draw(); $('.window').scrollIntoView(); }
  });
  document.addEventListener('click', (e) => {
    if (!e.target.closest('[data-tour]')) return;
    if (!steps[i]) { i = 0; result = ''; reset(); }
    $('.window').scrollIntoView(); play(true);
  });
  draw();
  return {
    mark,
    done(key) {
      const was = i;
      if (steps[i]?.key === key) { result = steps[i].after; i++; }
      while (steps[i]?.met?.()) i++;
      if (i === was) return;
      if (!steps[i]) playing = false;
      draw(); clearTimeout(timer);
      if (playing) timer = setTimeout(() => playing && next(), 4200);
    },
  };
}
