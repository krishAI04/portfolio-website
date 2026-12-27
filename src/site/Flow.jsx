// Ink drawings in the colours of the planet, 40 by 40. Each part: [shape, colour]; a part without colour is only ink.
const G = '#8dbb4f', L = '#5f9a45', C = '#cf6a4c', Y = '#f0b02c', T = '#4f8f97', S = '#bfe0df', W = '#fffdf6';
const DRAWN = {
  plant: [['M20 25C10 24 7 16 8 8c8 2 12 8 12 17Z', G], ['M20 25c0-9 4-16 12-18 1 9-3 17-12 18Z', L], ['M11 25h18l-3 11H14Z', C]],
  sizes: [['M7 28c-4-3-4-6-3-9 3 1 4 5 3 9Z', G], ['M3 28h8l-1 8H4Z', C], ['M20 26c-6-4-5-10-3-14 4 3 5 9 3 14Z', L], ['M15 26h10l-2 10h-6Z', C], ['M33 24c-7-6-6-14-3-20 6 5 7 14 3 20Z', G], ['M28 24h10l-2 12h-6Z', C]],
  chat: [['M5 6h30v21H18l-8 8v-8H5Z', '#cfe8a8'], ['M12 14h16M12 20h10']],
  list: [['M8 5h24v31H8Z', W], ['M15 2h10v6H15Z', Y], ['M13 15l2 2 4-4M23 15h5M13 23l2 2 4-4M23 23h5M13 31h10']],
  tree: [['M18 22h5v14h-5Z', C], ['M20 4c6 0 10 4 10 8 5 2 5 10 0 12-4 2-16 2-20 0-5-2-5-10 0-12 0-4 4-8 10-8Z', L], ['M7 36h27']],
  photo: [['M4 7h32v26H4Z', W], ['M8 11h24v18H8Z', S], ['M8 29c5-10 9-10 13-4 3-4 7-4 11 4Z', L], ['M26 14a2.5 2.5 0 1 1-.01 0Z', Y]],
  phone: [['M11 3h18v34H11Z', T], ['M14 8h12v22H14Z', W], ['M17 16h6v5h-6Z', G], ['M19 33.5h2']],
  scroll: [['M11 3h18v34H11Z', T], ['M14 8h12v22H14Z', W], ['M20 25V13M16 17l4-5 4 5'], ['M19 33.5h2']],
  open: [['M5 17h30v19H5Z', Y], ['M9 21h22v11H9Z', S], ['M18 19h4v11h-4Z', C], ['M20 3c5 0 8 3 9 7 4 3 2 10-2 10H13c-4 0-6-7-2-10 1-4 4-7 9-7Z', L]],
  sheet: [['M5 6h30v28H5Z', W], ['M5 6h30v8H5Z', L], ['M5 21h30M5 27.5h30M15 14v20M25 14v20']],
  pencil: [['M7 33l3-9L27 7l6 6-17 17Z', Y], ['M7 33l3-9 6 6Z', W], ['M23 11l6 6']],
  slip: [['M9 4h22v32l-4-3-3.5 3-3.5-3-3.5 3-3.5-3-4 3Z', W], ['M14 11h7v4h-7Z', Y], ['M14 20h12M14 26h8']],
  three: [['M8 3h24v34H8Z', W], ['M12 7h8v3.5h-8Z', Y], ['M12 18h8v3.5h-8Z', T], ['M12 29h8v3.5h-8Z', C], ['M8 14h24M8 25.5h24M24 9h4M24 20h4M24 31h4']],
  print: [['M11 4h18v14H11Z', W], ['M4 15h32v15H4Z', T], ['M10 24h20v12H10Z', W], ['M15 30h10M30 19.5h1']],
  field: [['M3 35c4-13 30-13 34 0Z', C], ['M20 26V13'], ['M20 18C13 18 10 13 10 8c7 0 10 4 10 10Z', L], ['M20 14c0-6 4-9 11-9 0 6-4 9-11 9Z', G]],
  weather: [['M27 4a7 7 0 1 1-.01 0Z', Y], ['M11 28c-10 0-9-12-1-12 1-8 14-8 15 0 9-1 10 12 2 12Z', S], ['M12 32l-2 4M20 32l-2 4M28 32l-2 4']],
  done: [['M20 4a16 16 0 1 1-.01 0Z', G], ['M12 20l6 6 10-12']],
};

/** Three drawings with arrows between them: what happens, one step after the other. */
export default function Flow({ steps }) {
  return (
    <ol className="trio">
      {steps.map(([name, text], i) => (
        <li key={text}>
          {i > 0 && <svg className="arrow" viewBox="0 0 26 14" aria-hidden="true"><path d="M2 9C8 3 16 3 23 7M17 2l6 5-7 4" /></svg>}
          <svg viewBox="-1 -1 42 42" aria-hidden="true">{DRAWN[name].map(([d, color]) => <path key={d} d={d} fill={color ?? 'none'} />)}</svg>{text}
        </li>
      ))}
    </ol>
  );
}
