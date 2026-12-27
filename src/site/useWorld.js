import { useEffect, useState } from 'react';
import { angleAt, STEP } from '../world/trip.js';
import { STOPS } from '../world/stops.js';
import { hear, play } from './sound.js';

const $ = document => document.documentElement.classList;
/** Runs the live planet behind the page and ties it to the scroll. Gives back the number of the stop on screen, and a handle for the insides.
 *  `enter(id)` is called when somebody taps the place Loop stands at. */
export function useWorld(canvas, enter, ids, withInside) {
  const [now, setNow] = useState(0), [handle] = useState(() => ({ live: null, inside: null }));
  useEffect(() => {
    const root = $(document), sections = [...document.querySelectorAll('[data-stop]')], words = [...document.querySelectorAll('.words')], feet = document.querySelector('.feet'), veil = document.querySelector('.veil');
    let world = null, stops = [], gone = false, frame = 0, giveUp = 0;
    const measure = () => { const h = innerHeight; stops = sections.map(s => { const r = s.getBoundingClientRect(); return r.top + scrollY + Math.min(r.height, 2 * h) / 2 - h / 2; }); stops[0] = 0; stops[stops.length - 1] = document.documentElement.scrollHeight - h;
      // Very large letters do not fit under the place: then the words scroll with the page again.
      root.remove('flow'); if (root.contains('live')) { const low = document.querySelector('body > #root > .bar').getBoundingClientRect().top, wide = innerWidth > h; if (words.some(w => w.getBoundingClientRect().bottom > (wide ? h - 8 : low - 6))) root.add('flow'); }
    };
    const place = () => {
      frame = 0; const angle = angleAt(scrollY, stops); const at = angle / STEP; setNow(Math.round(at)); world?.goTo(angle);
      sections.forEach((s, i) => s.classList.toggle('here', Math.abs(at - i) < 0.3));
      const line = feet.offsetHeight + 26; for (const w of words) { const cut = Math.min(9999, line - w.getBoundingClientRect().top); w.style.setProperty('--cut', cut > 0 ? `${Math.round(cut)}px` : '-60px'); }
    };
    const scrolled = () => { frame ||= requestAnimationFrame(place); if (scrollY > 40) finish(); };
    const finish = () => { if (!root.contains('opening') && !root.contains('opens')) return; clearTimeout(giveUp); if (world) { root.add('live'); world.skip(); } root.remove('opening', 'opens'); remember(); };
    const remember = () => { try { sessionStorage.setItem('seen', '1'); } catch { /* private mode */ } };
    const sizes = new ResizeObserver(() => { measure(); scrolled(); }); sizes.observe(document.querySelector('main')); measure(); place();
    addEventListener('scroll', scrolled, { passive: true });

    /* Arrow keys and a sideways drag only move the scroll position, so nobody can get lost. */
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const key = e => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || !['ArrowLeft', 'ArrowRight'].includes(e.key) || e.target.closest('video, dialog, input, .places') || handle.inside !== null) return;
      const i = Math.round(angleAt(scrollY, stops) / STEP) + (e.key === 'ArrowRight' ? 1 : -1); if (i >= 0 && i < stops.length) { e.preventDefault(); scrollTo({ top: stops[i], behavior: calm ? 'auto' : 'smooth' }); }
    };
    let grab = null;
    const down = e => { grab = e.button || e.target.closest('a, button, video, dialog') ? null : { x: e.clientX, y: e.clientY, last: e.clientX, far: 0, mouse: e.pointerType === 'mouse' && !e.target.closest('h1, h2, h3, p') }; };
    const drag = e => { if (!grab) return; const dx = e.clientX - grab.last; grab.last = e.clientX; grab.far += Math.abs(dx); if (world && grab.far > 12 && (grab.mouse || e.pointerType === 'touch')) scrollBy({ top: -dx * 2.2, behavior: 'instant' }); };
    const up = e => { if (grab && grab.far < 8 && Math.abs(e.clientY - grab.y) < 8 && world) {
        if (world.hits(e.clientX, e.clientY)) { world.loop.jump(); play('pop'); } else { const id = ids[Math.round(angleAt(scrollY, stops) / STEP)]; if (withInside.includes(id) && !e.target.closest('h1, h2, p') && world.hitsPlace(e.clientX, e.clientY)) enter(id); }
      } grab = null; };
    // A link in words that are out of sight can still be reached with the Tab key: then the planet turns to it.
    const focus = e => { const i = sections.indexOf(e.target.closest('[data-stop]')); if (i >= 0 && !sections[i].classList.contains('here') && e.target.matches(':focus-visible')) scrollTo({ top: stops[i], behavior: 'instant' }); };
    const drop = () => { grab = null; };
    const look = e => { if (handle.inside !== null) world?.look(e.clientX, e.clientY, e.pointerType !== 'mouse'); }, away = e => { if (e.pointerType === 'mouse') world?.look(); }; // lifting a finger also counts as leaving
    const main = document.querySelector('main'); main.addEventListener('focusin', focus);
    addEventListener('keydown', key); main.addEventListener('pointerdown', down); addEventListener('pointermove', drag, { passive: true }); addEventListener('pointerup', up); addEventListener('pointercancel', drop);
    addEventListener('pointermove', look, { passive: true }); addEventListener('pointerdown', look, { passive: true }); document.documentElement.addEventListener('pointerleave', away);

    const wanted = !calm && !navigator.connection?.saveData && typeof DecompressionStream === 'function' && !!window.WebGL2RenderingContext;
    const stay = () => { root.remove('opening', 'opens', 'live', 'still'); };         // the pictures take over
    if (!wanted) stay(); else {
      giveUp = setTimeout(() => { if (!world) stay(); }, 7000);
      const go = async () => {
        const fill = k => document.documentElement.style.setProperty('--load', k); fill(0.12); // the "o" of the name fills up while things load
        const [{ mountWorld }] = await Promise.all([import('../world/world.js'), document.fonts.ready]); if (gone) return; fill(0.25);
        let opening; const letter = () => { const o = document.querySelector('.o').getBoundingClientRect(); return { x: o.left + o.width / 2, y: o.top + o.height * 0.52, r: o.width * 0.46 }; };
        if (root.contains('opening')) opening = { ...letter(), measure() { for (const a of document.querySelector('.word').getAnimations()) a.finish(); if (root.contains('opening')) Object.assign(opening, letter()); } }; // measured again when the word has arrived
        // floor(): the panel is measured with its longest words, so the picture stays still when they change
        world = await mountWorld(canvas.current, { stops: STOPS, feet: () => feet.offsetHeight, floor: () => { const p = document.querySelector('.panel'); if (!p) return innerHeight * 0.5; p.classList.add('all'); const y = p.offsetTop; p.classList.remove('all'); return y - 16; }, onVeil: v => { veil.style.opacity = v; }, opening, onLoad: k => fill(0.25 + 0.75 * k), onFrame: () => { if (world) hear(world.loop); }, onLost: () => { hear(null); stay(); }, onBack: () => root.add('live') });
        if (gone) return world.destroy();
        if (import.meta.env.DEV) window.world = world;
        const a = angleAt(scrollY, stops); world.goTo(a, a > 0); handle.live = world;
        if (handle.inside !== null) await world.enter(handle.inside, true).catch(() => {}); // the visitor already stood inside, in front of the picture
        if (opening && root.contains('opening')) { root.add('opens', 'live'); root.remove('opening'); remember(); setTimeout(() => root.remove('opens'), 5200); } else { root.add('live'); world.skip(); }
        measure(); place(); setTimeout(() => { if (!gone && root.contains('live')) root.add('still'); }, 200);
      };
      const begin = () => go().catch(stay); // the words are on screen before any of this loads
      requestAnimationFrame(() => setTimeout(begin, 0));
    }
    return () => {
      gone = true; clearTimeout(giveUp); cancelAnimationFrame(frame); sizes.disconnect(); hear(null); world?.destroy(); handle.live = null; main.removeEventListener('focusin', focus); removeEventListener('scroll', scrolled);
      removeEventListener('keydown', key); main.removeEventListener('pointerdown', down); removeEventListener('pointermove', drag); removeEventListener('pointerup', up); removeEventListener('pointercancel', drop);
      removeEventListener('pointermove', look); removeEventListener('pointerdown', look); document.documentElement.removeEventListener('pointerleave', away);
    };
  }, [canvas, enter, handle, ids, withInside]);
  return { now, world: handle };
}
