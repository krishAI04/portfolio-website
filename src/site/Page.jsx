import { useCallback, useEffect, useRef, useState } from 'react';
import { CLIENTS, UPWORK } from './content.js';
import { messageFor, whatsapp } from './message.js';
import { STOPS } from '../world/stops.js';
import { useWorld } from './useWorld.js';
import Room, { Scene, Speaker } from './Room.jsx';
import { onPlaying, play, saved, setSound } from './sound.js';

const CALL = 'tel:+919039208734';
const away = { target: '_blank', rel: 'noreferrer' };
const IDS = ['top', ...CLIENTS.map(c => c.id), 'demos', 'proof', 'contact', 'end'];
/** The places a visitor can step into have their own address, such as #inside-nature-care. */
const HAS_INSIDE = IDS.slice(0, 6), roomIn = hash => { const id = hash.replace(/^#inside-/, ''); return id !== hash && HAS_INSIDE.includes(id) ? id : null; };

/** A stop on the planet. Its few words stand still under the place; scrolling only turns the planet. */
function Stop({ scene, alt, first, className = '', children, ...rest }) {
  return <section className={`stop ${className}`} data-stop {...rest}><Scene name={scene} alt={alt} first={first} /><div className="words">{children}</div></section>;
}
/** A mouse with a turning wheel, or a finger that swipes: scrolling is how you walk. A tap goes to the next place. The hand is from lucide.dev (ISC). */
const ScrollSign = ({ next }) => (
  <a className="scroll" href={`#${next}`}>
    <svg className="mouse" viewBox="0 0 24 34" aria-hidden="true"><rect x="2" y="2" width="20" height="30" rx="10" /><path d="M12 9v5" /></svg>
    <svg className="finger" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 11v-1a2 2 0 0 0-4 0M14 10V9a2 2 0 0 0-4 0v1M10 9.5V4a2 2 0 0 0-4 0v10M18 11a2 2 0 1 1 4 0v3a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15" /></svg>
    <span>Scroll to move<span className="unseen"> to {STOPS[IDS.indexOf(next)].name}</span></span>
  </a>
);
const StepInside = ({ id, name, enter }) => <div className="buttons"><a className="button" href={`#inside-${id}`} aria-label={name && `Step inside: ${name}`} onClick={e => { e.preventDefault(); enter(id); }}>Step inside</a><ScrollSign next={IDS[IDS.indexOf(id) + 1]} /></div>;

/** Dots on a ring, one for each place on the planet. It opens the list of places. */
function Places({ now }) {
  const [open, setOpen] = useState(false), box = useRef(null);
  useEffect(() => {
    if (!open) return;
    const out = e => { if (e.key === 'Escape' || (e.type === 'pointerdown' && !box.current.contains(e.target))) { setOpen(false); if (e.key) box.current.firstChild.focus(); } };
    addEventListener('keydown', out); addEventListener('pointerdown', out);
    return () => { removeEventListener('keydown', out); removeEventListener('pointerdown', out); };
  }, [open]);
  return (
    <nav className="places" aria-label="Places" ref={box}>
      <button type="button" aria-expanded={open} aria-label="Show all places" onClick={() => setOpen(!open)}>
        <svg viewBox="0 0 44 44" width="44" height="44" aria-hidden="true">{STOPS.map((s, i) => { const a = (i / STOPS.length) * Math.PI * 2 - Math.PI / 2; return <circle key={s.name} cx={(22 + 13 * Math.cos(a)).toFixed(2)} cy={(22 + 13 * Math.sin(a)).toFixed(2)} r={i === now ? 4.6 : 2.6} className={i === now ? 'now' : undefined} />; })}</svg>
      </button>
      {open && <ul>{STOPS.map((s, i) => <li key={s.name}><a href={`#${IDS[i]}`} aria-current={i === now ? 'location' : undefined} onClick={() => setOpen(false)}>{s.name}</a></li>)}</ul>}
    </nav>
  );
}

const Bar = ({ chat }) => (
  <nav className="bar" aria-label="Contact Krish">
    <a className="button quiet" href={CALL}>Call</a>
    <a className="button gold" href={chat} {...away}>WhatsApp</a>
  </nav>
);

export default function Page() {
  const [asked, setAsked] = useState('wait'), [plays, setPlays] = useState(false), sound = asked === 'on' && !plays ? 'wait' : asked; // 'on', 'off', 'wait': the browser wants a tap first, or null: not asked yet
  useEffect(() => onPlaying(setPlays), []);
  const hear = useCallback(v => { setSound(v); setAsked(v); if (v === 'on') play('yes'); }, []);
  useEffect(() => { const v = saved(); if (v === 'on') setSound(v); setAsked(v); }, []);
  const [answer, setAnswer] = useState(null), [room, setRoom] = useState(null); // room: { id, out, direct }
  useEffect(() => { try { setAnswer(sessionStorage.getItem('answer')); } catch { /* private mode: the page works without it */ } }, []);
  const choose = a => { setAnswer(a); try { sessionStorage.setItem('answer', a); } catch { /* same */ } };
  const enter = useCallback(id => { history.pushState({ inside: true }, '', `#inside-${id}`); setRoom({ id }); play('enter'); }, []);
  const canvas = useRef(null), opener = useRef(null), { now, world } = useWorld(canvas, enter, IDS, HAS_INSIDE), chat = whatsapp(answer);

  useEffect(() => {                                                    // the address decides, so Back, Forward and shared links all work
    const look = direct => {
      const id = roomIn(location.hash);
      if (id && direct === true) document.getElementById(id).scrollIntoView({ behavior: 'instant' });
      setRoom(r => id ? (r?.id === id && !r.out ? r : { id, direct: direct === true }) : r && { ...r, out: true });
    };
    const moved = () => look(false); look(true); addEventListener('popstate', moved);
    return () => removeEventListener('popstate', moved);
  }, []);
  /** Back to the globe, or on to another stop. */
  const leave = to => {
    if (to) history.replaceState(null, '', to); else if (history.state?.inside) return history.back(); else history.replaceState(null, '', `#${room.id}`);
    setRoom(r => r && { ...r, out: true, to });
  };
  const gone = () => {
    const { id, to } = room; setRoom(null); const target = to?.slice(1) || id;
    if (to) document.getElementById(target).scrollIntoView();
    requestAnimationFrame(() => (document.querySelector(`#${CSS.escape(target)} .words .button`) ?? opener.current)?.focus({ preventScroll: true }));
  };
  return (
    <>
      <a className="skip" href="#contact">Skip to contact</a>
      <canvas ref={canvas} aria-hidden="true" /><i className="feet" /><i className="veil" />
      <header>
        <a className="logo" href="#top" aria-label="Loop by Krish Yadav"><span className="word" aria-hidden="true">L<span>o</span><span className="o">o</span>p</span><span className="by" aria-hidden="true">by Krish Yadav</span></a>
        <Speaker sound={sound} hear={hear} /><Places now={now} />
      </header>
      <main id="top">
        <Stop scene="shop" first className="first" aria-labelledby="title" alt="A worried shop owner holds a ringing phone. Next to him Loop, a panda in a yellow hoodie, waves hello.">
          <h1 id="title">What's giving you a headache?</h1>
          <p>I build websites and software that fix it.<span className="extra"> Walk with me.</span></p>
          <p className="proof"><a href={UPWORK} {...away}><span aria-hidden="true">★</span> 4.9 <span className="extra">out of 5 </span>as a freelancer on Upwork</a></p>
          <p className="extra names">Work for Nature Care Nursery, Nature Touch and Techno Creations</p>
          <StepInside id="top" name="the shop" enter={enter} />
        </Stop>

        {CLIENTS.map(c => (
          <Stop key={c.id} scene={c.scene} alt={c.alt} id={c.id} aria-labelledby={`${c.id}-title`}>
            <h2 id={`${c.id}-title`}>{c.short}</h2><p>{c.line}</p>
            <StepInside id={c.id} name={c.short} enter={enter} />
          </Stop>
        ))}

        <Stop scene="workshop" id="demos" aria-labelledby="demos-title" alt="Loop presents a workshop with two big screens. One says BuildFlow, the other says Assetra. Both are marked demo.">
          <h2 id="demos-title">Two demos you can try</h2><p>I built these to show what is possible. They are not client work.</p>
          <StepInside id="demos" name="the workshop" enter={enter} />
        </Stop>

        <Stop scene="trophies" id="proof" aria-labelledby="proof-title" alt="Loop presents a room with two gold cups and five gold stars. A sign says Trophy room.">
          <h2 id="proof-title">Can you trust me?</h2><p>Don't take my word for it. Read what clients say.</p>
          <StepInside id="proof" name="the trophy room" enter={enter} />
        </Stop>

        <Stop scene="phone" className="box" id="contact" tabIndex={-1} aria-labelledby="contact-title" alt="A red phone box in a small garden at sunset. Loop makes the call me sign.">
          <h2 id="contact-title">Your message is ready.</h2>
          <p className="bubble" aria-live="polite">{messageFor(answer)}</p>
          <p className="extra">You can change it before you send it.</p>
          <div className="buttons">
            <a className="button gold" href={chat} {...away}>Send on WhatsApp</a>
            <a className="button quiet extra" href={CALL}>Call +91 90392 08734</a>
          </div>
        </Stop>

        <Stop scene="end" className="last" id="end" aria-labelledby="end-title" alt="Sunset at the same shop. The owner relaxes with sunglasses and a cup of tea while Loop waves goodbye.">
          <h2 id="end-title">Now take that day off.</h2>
          <p>I'm Krish Yadav. Loop is me in panda form. Call, and you'll talk to me.</p>
          <footer>
            <a href="mailto:krish39yadav@gmail.com">Email</a>
            <a href="https://www.linkedin.com/in/krish-yadav-65a519277" {...away}>LinkedIn</a>
            <a href="https://github.com/krishAI04" {...away}>GitHub</a>
          </footer>
        </Stop>
      </main>
      <Bar chat={chat} />
      {room && <Room key={room.id} room={room} stop={IDS.indexOf(room.id)} world={world} answer={answer} choose={choose} leave={leave} gone={gone} sound={sound} hear={hear} bar={<Bar chat={chat} />} />}
    </>
  );
}
