// World generation: a seeded mountain pass of nine connected regions (3x3).
// Each region is a carved clearing with its own terrain; region centres are joined
// by a spanning tree of trails plus one loop, so the pass is always connected.
import { MAP, REGION_NAMES } from './config.js';
import { rollInt, rollPick, rollShuffle } from './rng.js';
import { GEAR_REGIONS } from './gear.js';
import { QUESTS } from './quest.js';

export const TILE = {
  rock: '#', trail: '.', meadow: ',', pine: 'T', stream: '~',
  peak: '^', ice: '=', dark: ':', thorn: '"', fog: '%', snow: ';',
  gate: '+', shrine: '>', relic: '*',
};

function emptyGrid() {
  const grid = [];
  for (let y = 0; y < MAP.height; y += 1) grid.push(new Array(MAP.width).fill(TILE.rock));
  return grid;
}

/** Which region (1-9) a cell belongs to. */
export function regionOf(x, y) {
  const col = Math.min(2, Math.floor(x / 18));
  const row = Math.min(2, Math.floor(y / 9));
  return row * 3 + col + 1;
}

function regionRect(n) {
  const col = (n - 1) % 3;
  const row = Math.floor((n - 1) / 3);
  return { x0: col * 18, y0: row * 9, x1: col * 18 + 17, y1: row * 9 + 8 };
}

function carveRoom(grid, rect, rng, kind) {
  const x0 = rect.x0 + 2 + rollInt(rng, 2);
  const y0 = rect.y0 + 1 + rollInt(rng, 2);
  const x1 = rect.x1 - 2 - rollInt(rng, 2);
  const y1 = rect.y1 - 1 - rollInt(rng, 2);
  for (let y = y0; y <= y1; y += 1) {
    for (let x = x0; x <= x1; x += 1) {
      let tile = TILE.trail;
      const r = rng();
      if (kind === 'meadow' && r < 0.25) tile = TILE.meadow;
      else if (kind === 'pine' && r < 0.3) tile = TILE.pine;
      else if (kind === 'snow' && r < 0.25) tile = TILE.snow;
      grid[y][x] = tile;
    }
  }
  return { cx: Math.floor((x0 + x1) / 2), cy: Math.floor((y0 + y1) / 2) };
}

function carveTrail(grid, ax, ay, bx, by, rng, trailTiles) {
  let x = ax;
  let y = ay;
  const horizFirst = rng() < 0.5;
  const stepX = () => {
    while (x !== bx) {
      x += Math.sign(bx - x);
      if (grid[y][x] === TILE.rock) grid[y][x] = TILE.trail;
      trailTiles.add(`${x},${y}`);
    }
  };
  const stepY = () => {
    while (y !== by) {
      y += Math.sign(by - y);
      if (grid[y][x] === TILE.rock) grid[y][x] = TILE.trail;
      trailTiles.add(`${x},${y}`);
    }
  };
  if (horizFirst) { stepX(); stepY(); } else { stepY(); stepX(); }
}

/** Build the whole pass for a seed. Returns { grid, regions, start, shrine, clue, gear, enemies, objective, streams }. */
export function generateWorld(seed, rng, questKind) {
  const grid = emptyGrid();
  const kinds = ['meadow', 'pine', 'pine', 'snow', 'pine', 'meadow', 'snow', 'snow', 'meadow'];
  const centres = {};
  for (let n = 1; n <= 9; n += 1) centres[n] = carveRoom(grid, regionRect(n), rng, kinds[n - 1]);

  // Spanning tree over the 3x3 region graph, plus one loop trail.
  const edges = [];
  for (let n = 1; n <= 9; n += 1) {
    if (n % 3 !== 0) edges.push([n, n + 1]);
    if (n <= 6) edges.push([n, n + 3]);
  }
  const shuffled = rollShuffle(rng, edges);
  const parent = {};
  const find = (a) => (parent[a] === a ? a : (parent[a] = find(parent[a])));
  for (let n = 1; n <= 9; n += 1) parent[n] = n;
  const tree = [];
  for (const [a, b] of shuffled) {
    if (find(a) !== find(b)) {
      parent[find(a)] = find(b);
      tree.push([a, b]);
    }
  }
  tree.push(rollPick(rng, edges.filter(([a, b]) => !tree.some(([x, y]) => (x === a && y === b) || (x === b && y === a)))));
  const trails = [];
  const trailTiles = new Set();
  for (const [a, b] of tree) {
    carveTrail(grid, centres[a].cx, centres[a].cy, centres[b].cx, centres[b].cy, rng, trailTiles);
    trails.push([a, b]);
  }

  // Streams and peaks for texture (never on a trail or a room centre).
  for (let i = 0; i < 26; i += 1) {
    const x = rollInt(rng, MAP.width - 2) + 1;
    const y = rollInt(rng, MAP.height - 2) + 1;
    if (grid[y][x] === TILE.rock && rng() < 0.6) grid[y][x] = TILE.stream;
    else if (grid[y][x] === TILE.rock) grid[y][x] = TILE.peak;
  }

  // Hazards gate routes, never regions: ice blocks one trail into region 7
  // (Crampons wait in region 1, always reachable), while thorn, dark and fog
  // patches fill rooms off the trails, so the pass is never deadlocked.
  const edgeTo7 = trails.find(([a, b]) => a === 7 || b === 7);
  if (edgeTo7) {
    const [a, b] = edgeTo7;
    const mx = (centres[a].cx + centres[b].cx) / 2;
    const my = (centres[a].cy + centres[b].cy) / 2;
    const x0 = Math.min(centres[a].cx, centres[b].cx);
    const x1 = Math.max(centres[a].cx, centres[b].cx);
    const y0 = Math.min(centres[a].cy, centres[b].cy);
    const y1 = Math.max(centres[a].cy, centres[b].cy);
    const candidates = [];
    for (let y = y0; y <= y1; y += 1) {
      for (let x = x0; x <= x1; x += 1) {
        if (grid[y][x] === TILE.trail) candidates.push([x, y, (x - mx) ** 2 + (y - my) ** 2]);
      }
    }
    candidates.sort((p, q) => p[2] - q[2]);
    for (const [ix, iy] of candidates.slice(0, 2)) grid[iy][ix] = TILE.ice;
  }
  const scatterHazard = (region, glyph, count) => {
    const r = regionRect(region);
    for (let i = 0; i < count; i += 1) {
      const x = r.x0 + 2 + rollInt(rng, 13);
      const y = r.y0 + 1 + rollInt(rng, 6);
      if (trailTiles.has(`${x},${y}`)) continue;
      if (grid[y][x] === TILE.trail || grid[y][x] === TILE.meadow || grid[y][x] === TILE.pine) grid[y][x] = glyph;
    }
  };
  scatterHazard(5, TILE.thorn, 14);
  scatterHazard(7, TILE.dark, 10);
  scatterHazard(8, TILE.fog, 8);

  const start = { x: centres[1].cx, y: centres[1].cy };
  const shrine = { x: start.x, y: start.y - 1 };
  grid[shrine.y][shrine.x] = TILE.shrine;

  // Clue stone in region 3, rumour stone in region 6.
  const clue = { x: centres[3].cx, y: centres[3].cy };
  const rumourStone = { x: centres[6].cx + 2, y: centres[6].cy };

  // Gear: one piece per listed region, on a free trail tile near the centre.
  const gear = [];
  for (const [id, region] of Object.entries(GEAR_REGIONS)) {
    const c = centres[region];
    let gx = c.cx + 1;
    let gy = c.cy;
    if (grid[gy][gx] !== TILE.trail) { gx = c.cx; gy = c.cy + 1; }
    grid[gy][gx] = TILE.trail; // gear always waits on open ground, never on a hazard
    gear.push({ id, x: gx, y: gy, taken: false });
  }

  // Quest objective in its target region. The objective tile itself is always
  // walkable ground: a hazard must never sit on the thing the quest needs.
  const quest = QUESTS[questKind];
  const oc = centres[quest.targetRegion];
  const objective = { kind: questKind, x: oc.cx, y: oc.cy, glyph: quest.targetGlyph, done: false };
  if (grid[oc.cy][oc.cx] !== TILE.trail) grid[oc.cy][oc.cx] = TILE.trail;

  // Ordinary enemies: wolves, crows and mites scattered across regions 2-8.
  const enemyKinds = ['wolf', 'wolf', 'crow', 'crow', 'mite', 'wolf', 'crow', 'mite'];
  const enemies = [];
  const used = new Set([`${start.x},${start.y}`]);
  for (const kind of enemyKinds) {
    for (let tries = 0; tries < 40; tries += 1) {
      const region = 2 + rollInt(rng, 7);
      const r = regionRect(region);
      const x = r.x0 + 2 + rollInt(rng, 13);
      const y = r.y0 + 1 + rollInt(rng, 6);
      const tile = grid[y][x];
      if ((tile === TILE.trail || tile === TILE.meadow || tile === TILE.pine) && !used.has(`${x},${y}`)) {
        used.add(`${x},${y}`);
        enemies.push({ kind, x, y, alive: true });
        break;
      }
    }
  }

  return {
    seed, grid, centres, trails, start, shrine, clue, rumourStone,
    gear, enemies, objective, questKind,
    regions: REGION_NAMES.map((name, i) => ({ n: i + 1, name })),
  };
}
