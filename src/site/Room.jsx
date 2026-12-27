import { useEffect, useRef, useState } from 'react';
import { CLIENTS, DEMOS, KHETRI, NUMBERS, PRAISE, QUESTIONS, STEPS, UPWORK, WINS } from './content.js';
import Flow from './Flow.jsx';
import { filmPlays, play } from './sound.js';

/** Words ~between these signs~ are left out on a phone. */
const say = text => text.split('~').map((t, i) => i % 2 ? <span key={i} className="more">{t}</span> : t);
const PLACE = { top: ['shop-inside', 'the shop'], demos: ['workshop-inside', 'the workshop'], proof: ['trophies-inside', 'the trophy room'] };
const away = { target: '_blank', rel: 'noreferrer' };

/** The picture of a place: tall for phones, wide for laptops. The live planet replaces it where it can run. */
export function Scene({ name, alt, first, own }) {
  return (
    <picture className={own ? 'scene own' : 'scene'}>
      <source media="(min-width: 900px) and (orientation: landscape)" srcSet={`/scenes/${name}-wide.webp`} width="1680" height="1000" />
      <img src={`/scenes/${name}-phone.webp`} width="780" height="1688" alt={alt} loading={first ? 'eager' : 'lazy'} fetchPriority={first ? 'high' : undefined} decoding="async" />
    </picture>
  );
}

/** Turns the small sounds on and off. */
export const Speaker = ({ sound, hear }) => {
  const seen = useRef(null), see = () => { seen.current = sound; }; // the press itself can already start the sound, so what counts is the icon the visitor pressed
  return (
  <button className="sound" type="button" aria-label="Sound" aria-pressed={sound === 'on'} onPointerDown={see} onKeyDown={see} onClick={() => { hear((seen.current ?? sound) === 'on' ? 'off' : 'on'); seen.current = null; }}>
    <svg viewBox="0 0 24 24" aria-hidden="true"><path className="cone" d="M4 9.5h3.5L12 5.5v13l-4.5-4H4Z" /><path d={sound === 'on' ? 'M15.5 9.5c1.3 1.5 1.3 3.5 0 5M18 7c2.7 3 2.7 7 0 10' : 'M16 9.5l5 5M21 9.5l-5 5'} /></svg>
  </button>
  );
};

function Film({ world }) {
  const film = e => { const v = e.target, r = v.getBoundingClientRect(), off = v.paused || v.ended; filmPlays(!off); world.live?.filming(off ? null : { x: r.left + r.width / 2, y: r.top + r.height / 2 }); }; // Loop watches it
  useEffect(() => { const full = () => world.live?.pause(!!document.fullscreenElement); document.addEventListener('fullscreenchange', full); return () => { document.removeEventListener('fullscreenchange', full); world.live?.pause(false); filmPlays(false); }; }, [world]); // nobody sees him behind a full-screen video
  return (
    <video controls playsInline preload="none" poster="/video/intro.webp" width="1280" height="720" aria-label="Introduction video with Loop, one minute" onPlay={film} onPause={film} onEnded={film}>
      <source src="/video/intro-small.mp4" type="video/mp4" media="(max-width: 700px)" />
      <source src="/video/intro.mp4" type="video/mp4" />
      <track kind="captions" src="/video/intro.vtt" srcLang="en" label="English" default />
    </video>
  );
}

/** The words of each inside, one part at a time: [heading, the rest]. */
function partsOf(id, { world, answer, choose, leave }) {
  if (id === 'top') return [
    ['One minute with Loop', <><p className="more">What I do, in simple words.</p><Film world={world} /></>],
    ['Which one sounds like you?', <ul className="ask">{QUESTIONS.map(([key, text, to]) => <li key={key}><a href={to} className={answer === key ? 'chosen' : undefined} onClick={e => { e.preventDefault(); play('tick'); choose(key); leave(to); }}><span>{say(text)}</span>{answer === key && <span className="unseen"> (your answer)</span>}</a></li>)}</ul>],
  ];
  if (id === 'demos') return [
    ...DEMOS.map(d => [<>{d.name} <span className="tag">Demo</span></>, <><p><b>{d.who}</b> {say(d.what)}</p><div className="buttons"><a className="button" href={d.link} aria-label={`Try it: ${d.name} demo`} {...away}>Try it</a></div></>, <img className="shot" src={`/scenes/${d.image}.webp`} width={d.w} height={d.h} alt={d.alt} decoding="async" />]),
    ['How it works', <ol className="how">{STEPS.map(([a, b]) => <li key={a}><b>{a}</b> {say(b)}</li>)}</ol>],
    [<>Khetri <span className="tag">Team project</span></>, <><p><b>The problem:</b> farmers have to look in many places for weather, water and market prices.</p><p><b>What we made:</b> {say('one farming app~, in Hindi and English~. It says what to plant, when to water and if a crop looks sick. It won a hackathon.')}</p><Flow steps={KHETRI} /><div className="buttons"><a className="button" href="https://github.com/Devbysahilsingh/HackInMotion-RICR-HIM-1096" {...away}>See the code</a></div></>],
  ];
  if (id === 'proof') return [
    ['Rated 4.9 out of 5', <><p>{say('Upwork is a website where clients hire freelancers and rate them after the job.~ My identity is verified there too.~')}</p><dl className="numbers">{NUMBERS.map(([n, t]) => <div key={t}><dt>{t}</dt><dd>{n}</dd></div>)}</dl><div className="buttons"><a className="button" href={UPWORK} aria-label="Check it: my Upwork profile" {...away}>Check it</a></div></>],
    ['What clients wrote', <ul className="praise">{PRAISE.map(([stars, text]) => <li key={text}><blockquote>“{text}”</blockquote><p><span aria-hidden="true">★</span> {stars}, client on Upwork</p></li>)}</ul>],
    ['What others told me', <ul className="built said">{CLIENTS.map(c => <li key={c.id}><b>{c.name}</b><br />{say(c.told)}</li>)}</ul>],
    ['Two hackathon wins', <><p>{say('A hackathon is a race to build working software in a very short time.')}</p><ul className="built said wins">{WINS.map(([name, text]) => <li key={name}><b>{name}</b><br />{say(text)}</li>)}</ul></>],
  ];
  const c = CLIENTS.find(x => x.id === id);
  return [
    [c.problem, <><p>{say(c.about)}</p><Flow steps={c.before} /></>],
    [c.fix, <>{c.how.map(line => <p key={line} className={/^~[^~]*~$/.test(line) ? 'more' : undefined}>{say(line)}</p>)}<Flow steps={c.after} /></>],
    ['What I built', <><ul className="built">{c.built.map(b => <li key={b}>{say(b)}</li>)}</ul>{!c.live && <p className="told">{c.told}</p>}</>],
    ...(c.live ? [['See it live', <><p>{c.told.replaceAll('~', '')}</p><div className="buttons"><a className="button" href={c.site} {...away}>Visit the site</a></div></>, <img className="shot" src={`/scenes/live-${c.live}.webp`} width="1200" height="520" alt={`The real ${c.name} website on a laptop and a phone.`} decoding="async" />]] : []),
  ];
}

/** Inside a place. The camera and the words stand still; only Next and the way back change something. */
export default function Room({ room, stop, world, answer, choose, leave, gone, bar, sound, hear }) {
  const box = useRef(null), steps = useRef(null), [part, setPart] = useState(0), [ready, setReady] = useState(false), [flat, setFlat] = useState(false), [words, setWords] = useState(null), [flip, setFlip] = useState(null);
  const { id, out, direct } = room, client = CLIENTS.find(c => c.id === id), parts = partsOf(id, { world, answer, choose, leave });
  const latest = useRef(gone); useEffect(() => { latest.current = gone; });

  useEffect(() => {
    let on = true; const root = document.documentElement.classList, d = box.current;
    if (!d.open) d.showModal(); d.focus({ preventScroll: true }); root.remove('opening', 'opens'); root.add('inside'); world.inside = stop;
    const show = () => { if (on) { setReady(true); world.live?.act(0); } };
    if (world.live) world.live.enter(stop, direct).then(show, () => { if (on) { setFlat(true); show(); } }); else show();
    return () => { on = false; root.remove('inside'); world.inside = null; };
  }, [world, stop, direct]);
  useEffect(() => {
    if (!out) return; let on = true;
    setReady(false); box.current.querySelector('video')?.pause();
    Promise.resolve(world.live?.leave()).then(() => { if (on) { box.current?.close(); latest.current(); } });
    return () => { on = false; };
  }, [out, world]);
  const go = n => {
    play('page');
    setFlip({ n, way: n > part ? 'up' : 'down' }); setPart(n); box.current.querySelector('video')?.pause(); world.live?.filming(null); world.live?.act(n); steps.current.scrollTop = 0;
    requestAnimationFrame(() => steps.current?.children[n].querySelector('h2').focus({ preventScroll: true }));
  };
  useEffect(() => { if (!words) return; const t = setTimeout(() => setWords(null), 2800); return () => clearTimeout(t); }, [words]);
  const tap = e => {
    if (e.target !== e.currentTarget || !world.live?.hits(e.clientX, e.clientY)) return;
    const at = world.live.hush(); if (at) setWords(w => w ?? at); else { world.live.loop.jump(); play('pop'); }
  };
  const reply = v => { hear(v); box.current.querySelector('.sound').focus({ preventScroll: true }); };
  return (
    <dialog ref={box} className={`${ready && !out ? 'ready' : ''}${flat ? ' flat' : ''}`} tabIndex={-1} aria-label={`Inside ${client?.name ?? PLACE[id][1]}`} onCancel={e => { e.preventDefault(); if (!out) leave(); }} onClick={tap}>
      <Scene first name={client?.inside ?? PLACE[id][0]} alt="" own />
      <button className="button quiet back" type="button" onClick={() => !out && leave()}><span aria-hidden="true">←</span> Back to the globe</button>
      <Speaker sound={sound} hear={hear} />
      {sound === null && <div className="slip" role="group" aria-labelledby="slip"><p id="slip">Sound and music?</p><button className="button" type="button" onClick={() => reply('on')}>Yes</button><button className="button quiet" type="button" onClick={() => reply('off')}>No</button></div>}
      <div className="panel" style={{ '--left': parts.length - 1 - part }}>
        <div className="steps" ref={steps}>
          {parts.map(([title, body, top], i) => <section key={i} inert={i !== part}>{top}<h2 tabIndex={-1}>{title}</h2>{body}</section>)}
        </div>
        {flip && <i key={flip.n} className={`leaf ${flip.way}`} aria-hidden="true" onAnimationEnd={() => setFlip(null)} />}
        <div className="turn">
          <span aria-label={`Part ${part + 1} of ${parts.length}`}>{part + 1} of {parts.length}</span>
          {part > 0 && <button className="button quiet" type="button" onClick={() => go(part - 1)}>Previous</button>}
          <button className="button" type="button" disabled={part === parts.length - 1} onClick={() => go(part + 1)}>Next</button>
        </div>
      </div>
      <div role="status">{words && !out && <p className="says" style={{ '--x': `${Math.round(words.x)}px`, top: words.y }}>Stop it! I’m listening!</p>}</div>
      {bar}
    </dialog>
  );
}
