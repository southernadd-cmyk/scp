// The Reach: a 64 x 64 valley. The story's places are fixed; the terrain between them is generated
// from a seed. x runs west to east, y runs north to south (north is y - 1).
// There is a second layout, the range: Lanternhold's small fenced training ground, drawn by hand,
// for the winter drill (js/rules/drill.js). useLayout() swaps which places PLACES holds.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ReachMap = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const SIZE = 64;
  const DIRS = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]];
  const FACINGS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];

  // Terrain, and what moving into it costs on top of the base cost, in half-hours.
  const TERRAIN = {
    moor: { name: 'open moor', extra: 0 },
    fell: { name: 'low fells', extra: 1 },
    forest: { name: 'pine forest', extra: 3 },
    mountain: { name: 'mountains', extra: 4 },
    lake: { name: 'a frozen lake', extra: 0 },
    perimeter: { name: 'the Perimeter fence', extra: 0, blocked: true },
  };

  // Places. stronghold: 'site' (major) or 'outpost' (minor); holder: who holds it at the start.
  const PLACES = [
    { id: 'undercroft', name: 'the Undercroft', kind: 'site', x: 32, y: 4, stronghold: 'site', holder: 'hushed', garrison: 1000 },
    { id: 'lanternhold', name: 'Lanternhold', kind: 'site', x: 32, y: 58, stronghold: 'site', holder: 'coalition', garrison: 800 },
    { id: 'corran', name: 'Site Corran', kind: 'site', x: 9, y: 40, stronghold: 'site', holder: 'coalition', garrison: 600 },
    { id: 'hollin', name: 'Site Hollin', kind: 'site', x: 55, y: 14, stronghold: 'site', holder: 'hushed', garrison: 500 },
    { id: 'kestrel', name: 'Kestrel outpost', kind: 'outpost', x: 20, y: 38, stronghold: 'outpost', holder: 'coalition', garrison: 200 },
    { id: 'dam', name: 'Harrow Dam', kind: 'dam', x: 46, y: 30, stronghold: 'outpost', holder: 'coalition', garrison: 200 },
    { id: 'coldfell', name: 'Cold Fell outpost', kind: 'outpost', x: 14, y: 12, stronghold: 'outpost', holder: 'hushed', garrison: 250 },
    { id: 'blacktarn', name: 'Black Tarn outpost', kind: 'outpost', x: 41, y: 11, stronghold: 'outpost', holder: 'hushed', garrison: 250 },
    { id: 'merrow', name: 'Merrow outpost', kind: 'outpost', x: 24, y: 20, stronghold: 'outpost', holder: 'hushed', garrison: 250 },
    { id: 'rime', name: 'Rime outpost', kind: 'outpost', x: 33, y: 27, stronghold: 'outpost', holder: 'coalition', garrison: 200 },
    { id: 'linnet', name: 'Linnet outpost', kind: 'outpost', x: 53, y: 40, stronghold: 'outpost', holder: 'coalition', garrison: 200 },
    { id: 'garth', name: 'Garth outpost', kind: 'outpost', x: 12, y: 53, stronghold: 'outpost', holder: 'coalition', garrison: 200 },
    { id: 'hask', name: 'Hask outpost', kind: 'outpost', x: 44, y: 50, stronghold: 'outpost', holder: 'coalition', garrison: 200 },
    { id: 'sallow', name: 'Sallow mast', kind: 'mast', x: 20, y: 8 },
    { id: 'brindle', name: 'Brindle mast', kind: 'mast', x: 48, y: 22 },
    { id: 'thorn', name: 'Thorn mast', kind: 'mast', x: 9, y: 28 },
    { id: 'evenlode', name: 'Evenlode mast', kind: 'mast', x: 36, y: 40 },
    { id: 'quarry', name: 'Quarry mast', kind: 'mast', x: 57, y: 53 },
    { id: 'saltash', name: 'Saltash mast', kind: 'mast', x: 23, y: 50 },
    { id: 'hobs', name: 'Hob\'s Tower', kind: 'tower', x: 39, y: 20 },
    { id: 'wick', name: 'Wick Tower', kind: 'tower', x: 6, y: 18 },
    { id: 'fane', name: 'Fane Tower', kind: 'tower', x: 59, y: 32 },
    { id: 'wythe', name: 'Wythe chapel', kind: 'chapel', x: 38, y: 47 },
    { id: 'ashby', name: 'Low Ashby', kind: 'village', x: 16, y: 30 },
    { id: 'carrow', name: 'Carrow', kind: 'village', x: 50, y: 7 },
    { id: 'hethel', name: 'Hethel Sanatorium', kind: 'sanatorium', x: 52, y: 46 },
    { id: 'skell', name: 'Skell rail depot', kind: 'depot', x: 25, y: 29 },
    { id: 'pike', name: 'Pike Observatory', kind: 'observatory', x: 12, y: 22 },
    { id: 'warehouse', name: 'the old furniture warehouse', kind: 'warehouse', x: 28, y: 44 },
    { id: 'ashcombe', name: 'Ashcombe stones', kind: 'stones', x: 6, y: 46 },
    { id: 'greymen', name: 'the Grey Men stones', kind: 'stones', x: 58, y: 24 },
    { id: 'harl', name: 'Harl Ring', kind: 'stones', x: 29, y: 15 },
  ];

  // ── The range: 18 x 18 with the fence, a week before the story ──
  // # fence, . moor, f forest, h fells, m mountains, l frozen pond.
  const RANGE_GRID = [
    '##################',
    '#mmmhh.....hhhmmm#',
    '#mh............hm#',
    '#h..............h#',
    '#.....ff.........#',
    '#.....fff........#',
    '#ff.......l......#',
    '#f.......lll.....#',
    '#f........l...f..#',
    '#.............f..#',
    '#................#',
    '#................#',
    '#...........hh...#',
    '#.ff.........h...#',
    '#............ff..#',
    '#.ff.........ff..#',
    '#ff..........fff.#',
    '##################',
  ];
  const RANGE_PLACES = [
    { id: 'lanternhold', name: 'Lanternhold', kind: 'site', x: 8, y: 15, stronghold: 'site', holder: 'coalition', garrison: 400 },
    { id: 'hut', name: 'the north hut', kind: 'outpost', x: 4, y: 11, stronghold: 'outpost', holder: 'coalition', garrison: 200 },
    { id: 'tower', name: 'the drill tower', kind: 'tower', x: 12, y: 4, stronghold: 'outpost', holder: 'hushed', garrison: 60 },
    { id: 'mast', name: 'the range mast', kind: 'mast', x: 13, y: 9 },
    { id: 'pen', name: 'the test pen', kind: 'depot', x: 4, y: 7 },
    { id: 'warehouse', name: 'the store shed', kind: 'warehouse', x: 11, y: 11 },
    { id: 'carrow', name: 'the empty barracks', kind: 'village', x: 3, y: 14 },
  ];
  const T_GRID = { '#': 'perimeter', '.': 'moor', f: 'forest', h: 'fell', m: 'mountain', l: 'lake' };
  function generateRange(seed) {
    const size = RANGE_GRID.length, tiles = [];
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) tiles.push(T_GRID[RANGE_GRID[y][x]]);
    for (const p of RANGE_PLACES) tiles[p.y * size + p.x] = 'moor';
    const at = new Map(RANGE_PLACES.map(p => [p.x + ',' + p.y, p]));
    return {
      seed, size, tiles, layout: 'range',
      terrain(x, y) { return x < 0 || y < 0 || x >= size || y >= size ? 'perimeter' : tiles[y * size + x]; },
      place(x, y) { return at.get(x + ',' + y) || null; },
      places: RANGE_PLACES,
    };
  }

  // Which places the rules see. PLACES is one shared array; its contents are swapped in place.
  const LAYOUTS = { valley: PLACES.slice(), range: RANGE_PLACES };
  let layout = 'valley';
  function useLayout(name) {
    if (!LAYOUTS[name]) name = 'valley';
    if (name === layout) return;
    PLACES.splice(0, PLACES.length, ...LAYOUTS[name]);
    layout = name;
  }

  // Small seeded random numbers (mulberry32).
  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Smooth value noise on a coarse grid.
  function noise(seed, cell) {
    const r = rng(seed), n = Math.ceil(SIZE / cell) + 2, g = [];
    for (let i = 0; i < n * n; i++) g.push(r());
    const at = (i, j) => g[j * n + i];
    const s = t => t * t * (3 - 2 * t);
    return (x, y) => {
      const fx = x / cell, fy = y / cell, i = Math.floor(fx), j = Math.floor(fy), u = s(fx - i), v = s(fy - j);
      const a = at(i, j) + (at(i + 1, j) - at(i, j)) * u;
      const b = at(i, j + 1) + (at(i + 1, j + 1) - at(i, j + 1)) * u;
      return a + (b - a) * v;
    };
  }

  function generate(seed, which = layout) {
    if (which === 'range') return generateRange(seed);
    const tiles = new Array(SIZE * SIZE);
    const h1 = noise(seed, 9), h2 = noise(seed + 101, 4), f1 = noise(seed + 202, 6), t1 = noise(seed + 303, 5);
    for (let y = 0; y < SIZE; y++) {
      for (let x = 0; x < SIZE; x++) {
        let t;
        if (x === 0 || y === 0 || x === SIZE - 1 || y === SIZE - 1) t = 'perimeter';
        else {
          // The north is high and mountainous; the south is open moor.
          const h = h1(x, y) * 0.7 + h2(x, y) * 0.3 + Math.max(0, (16 - y) / 16) * 0.3 - Math.max(0, (y - 44) / 20) * 0.2;
          if (h > 0.72) t = 'mountain';
          else if (h > 0.58) t = 'fell';
          else if (f1(x, y) > 0.6) t = 'forest';
          else if (t1(x, y) < 0.16 && h < 0.45) t = 'lake';
          else t = 'moor';
        }
        tiles[y * SIZE + x] = t;
      }
    }
    // Harrow Water, the frozen lake below the dam.
    for (let y = 31; y <= 36; y++) for (let x = 46; x <= 52; x++) {
      if (((x - 49) / 3.6) ** 2 + ((y - 33.5) / 2.8) ** 2 <= 1) tiles[y * SIZE + x] = 'lake';
    }
    // Places stand on open ground, with clear ground around the major sites.
    for (const p of LAYOUTS.valley) {
      tiles[p.y * SIZE + p.x] = 'moor';
      if (p.kind === 'site') for (const [dx, dy] of DIRS) {
        const i = (p.y + dy) * SIZE + p.x + dx;
        if (tiles[i] === 'mountain' || tiles[i] === 'lake') tiles[i] = 'fell';
      }
    }
    const valley = LAYOUTS.valley, placeAt = new Map(valley.map(p => [p.x + ',' + p.y, p]));
    return {
      seed, size: SIZE, tiles, layout: 'valley',
      terrain(x, y) { return x < 0 || y < 0 || x >= SIZE || y >= SIZE ? 'perimeter' : tiles[y * SIZE + x]; },
      place(x, y) { return placeAt.get(x + ',' + y) || null; },
      places: valley,
    };
  }

  const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
  // Steps in the eight directions (diagonals count as one).
  const steps = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));

  return { SIZE, DIRS, FACINGS, TERRAIN, PLACES, LAYOUTS, useLayout, layout: () => layout, rng, generate, dist, steps };
});
