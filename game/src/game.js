// Game state and turns: movement, pickup, clue, objective, the changed pass,
// encounters and the run's outcome. One keypress is one turn.
import { PLAYER_HP, PLAYER_RATIONS, SIGHT, SIGHT_CHANGED } from './config.js';
import { createRng, rollInt } from './rng.js';
import { generateWorld, regionOf, TILE } from './worldgen.js';
import { QUESTS, QUEST_KINDS, trueClue, rumour, questForSeed } from './quest.js';
import { GEAR, HAZARDS } from './gear.js';
import { ENEMIES, resolveEncounter } from './encounter.js';

export function createGame(seed) {
  const rng = createRng(seed);
  const questKind = questForSeed(seed);
  const world = generateWorld(seed, rng, questKind);
  const game = {
    seed, rng, world, questKind, quest: QUESTS[questKind],
    player: { x: world.start.x, y: world.start.y, hp: PLAYER_HP, rations: PLAYER_RATIONS, gear: [] },
    turns: 0, phase: 'title', encounter: null,
    clueFound: false, rumourFound: false, objectiveDone: false,
    changed: false, won: false, dead: false, deathCause: '',
    visited: new Set([1]), log: [], outcome: null,
    changedRegions: new Set(), seen: new Set(),
  };
  markSeen(game);
  log(game, `Seed ${seed}. ${game.quest.intro}`);
  log(game, 'Move with arrow keys / WASD. G picks things up. 1-4 answer encounters.');
  return game;
}

export function log(game, text) {
  game.log.push(text);
  if (game.log.length > 9) game.log.shift();
}

export function sight(game) {
  return game.changed ? SIGHT_CHANGED : SIGHT;
}

/** Remember every tile currently in sight: explored ground stays dimly visible. */
export function markSeen(game) {
  const see = sight(game);
  for (let y = 0; y < 27; y += 1) {
    for (let x = 0; x < 54; x += 1) {
      if (Math.abs(x - game.player.x) + Math.abs(y - game.player.y) <= see) game.seen.add(`${x},${y}`);
    }
  }
}

function tileAt(game, x, y) {
  return game.world.grid[y][x];
}

function enemyAt(game, x, y) {
  return game.world.enemies.find((e) => e.alive && e.x === x && e.y === y) || null;
}

function gearAt(game, x, y) {
  return game.world.gear.find((g) => !g.taken && g.x === x && g.y === y) || null;
}

/** Breadth-first path over walkable tiles (hazards need their gear). */
export function findPath(game, from, to) {
  const key = (x, y) => `${x},${y}`;
  const prev = new Map([[key(from.x, from.y), null]]);
  const queue = [{ x: from.x, y: from.y }];
  const blocked = (x, y) => {
    if (x < 0 || y < 0 || x >= 54 || y >= 27) return true;
    const t = tileAt(game, x, y);
    if (t === TILE.rock || t === TILE.peak) return true;
    const hz = HAZARDS[t];
    if (hz && !game.player.gear.includes(hz.gear)) return true;
    return false;
  };
  while (queue.length > 0) {
    const cur = queue.shift();
    if (cur.x === to.x && cur.y === to.y) {
      const path = [];
      let k = key(cur.x, cur.y);
      while (prev.get(k)) {
        const [px, py] = k.split(',').map(Number);
        path.unshift({ x: px, y: py });
        k = prev.get(k);
      }
      return path;
    }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      if (blocked(nx, ny) || prev.has(key(nx, ny))) continue;
      prev.set(key(nx, ny), key(cur.x, cur.y));
      queue.push({ x: nx, y: ny });
    }
  }
  return null;
}

function walkable(game, x, y) {
  if (x < 0 || y < 0 || x >= 54 || y >= 27) return false;
  const t = tileAt(game, x, y);
  if (t === TILE.rock || t === TILE.peak) return false;
  const hz = HAZARDS[t];
  if (hz && !game.player.gear.includes(hz.gear)) {
    log(game, hz.warn);
    return false;
  }
  return true;
}

export function move(game, dx, dy) {
  if (game.phase !== 'play' || game.encounter) return;
  const nx = game.player.x + dx;
  const ny = game.player.y + dy;
  if (nx < 0 || ny < 0 || nx >= 54 || ny >= 27) return;
  const enemy = enemyAt(game, nx, ny);
  if (enemy) {
    game.encounter = { enemy, kind: enemy.kind };
    log(game, `A ${ENEMIES[enemy.kind].name} blocks the trail! Choose: 1 fight, 2 lure, 3 sneak, 4 use gear.`);
    return;
  }
  if (!walkable(game, nx, ny)) return;
  game.player.x = nx;
  game.player.y = ny;
  game.turns += 1;
  game.visited.add(regionOf(nx, ny));
  markSeen(game);
  stepEffects(game, nx, ny);
  checkTiles(game, nx, ny);
}

function stepEffects(game, x, y) {
  const t = tileAt(game, x, y);
  if (t === TILE.stream) log(game, 'Cold water over your boots. The trail goes on.');
  if (game.changed && game.rng() < 0.06) {
    game.player.hp -= 1;
    log(game, 'The changed pass bites: loose stones cut you. (-1 HP)');
    if (game.player.hp <= 0) die(game, 'the changed pass itself');
  }
}

function checkTiles(game, x, y) {
  const w = game.world;
  const g = gearAt(game, x, y);
  if (g) {
    g.taken = true;
    game.player.gear.push(g.id);
    log(game, `Picked up ${GEAR[g.id].name}. ${GEAR[g.id].blurb}`);
  }
  if (x === w.clue.x && y === w.clue.y && !game.clueFound) {
    game.clueFound = true;
    log(game, trueClue(game.questKind));
  }
  if (x === w.rumourStone.x && y === w.rumourStone.y && !game.rumourFound) {
    game.rumourFound = true;
    log(game, rumour(game.rng, game.questKind));
  }
  const o = w.objective;
  if (!o.done && x === o.x && y === o.y) {
    if (game.questKind === 'curse' && !game.player.gear.includes('thornbrand')) {
      log(game, 'The Cursed Idol resists bare hands. You need the Thornbrand to shatter it.');
      return;
    }
    if (game.questKind === 'beast') {
      game.encounter = { enemy: { kind: 'beast', x: o.x, y: o.y, alive: true, isObjective: true }, kind: 'beast' };
      log(game, 'The Grey Beast rises from the crags! Choose: 1 fight, 2 lure, 3 sneak, 4 use gear.');
      return;
    }
    completeObjective(game);
  }
  if (game.objectiveDone && x === w.shrine.x && y === w.shrine.y) win(game);
}

function completeObjective(game) {
  game.world.objective.done = true;
  game.objectiveDone = true;
  log(game, game.quest.doneText);
  changePass(game);
}

export function chooseEncounter(game, choice) {
  const enc = game.encounter;
  if (!enc) return;
  const res = resolveEncounter(game.rng, enc.enemy, choice, game.player);
  log(game, res.text);
  if (res.blocked) return;
  game.turns += 1;
  game.player.hp -= res.hpLoss;
  game.player.rations -= res.rationsLoss;
  if (res.slipped) {
    // Sneak past: step around the creature instead of through it.
    game.encounter = null;
    return;
  }
  if (res.enemyGone) {
    if (enc.enemy.isObjective) {
      game.world.enemies = game.world.enemies.filter((e) => e !== enc.enemy);
      game.encounter = null;
      completeObjective(game);
      return;
    }
    enc.enemy.alive = false;
    game.player.x = enc.enemy.x;
    game.player.y = enc.enemy.y;
    game.visited.add(regionOf(enc.enemy.x, enc.enemy.y));
    markSeen(game);
    // The tile the creature guarded may hold gear or a clue: check it.
    checkTiles(game, enc.enemy.x, enc.enemy.y);
  }
  game.encounter = null;
  if (res.noise > 0) maybeAttract(game);
  if (game.player.hp <= 0) die(game, `a ${ENEMIES[enc.kind].name}`);
}

function maybeAttract(game) {
  // A noisy fight can pull a nearby creature in: the next step may meet it.
  const near = game.world.enemies.filter((e) => e.alive && Math.abs(e.x - game.player.x) + Math.abs(e.y - game.player.y) <= 4);
  if (near.length > 0 && game.rng() < 0.5) {
    const e = near[0];
    e.x = game.player.x + 1;
    e.y = game.player.y;
    log(game, `The noise draws a ${ENEMIES[e.kind].name} closer...`);
  }
}

/** The return journey: rockfalls block old trails, new creatures move in, fog closes in. */
export function changePass(game) {
  game.changed = true;
  const grid = game.world.grid;
  const start = game.world.start;
  const shrine = game.world.shrine;
  // Rockfalls: block trail tiles, but only where the pass stays connected.
  let falls = 0;
  for (let tries = 0; tries < 60 && falls < 6; tries += 1) {
    const x = 2 + rollInt(game.rng, 50);
    const y = 2 + rollInt(game.rng, 23);
    if (grid[y][x] !== TILE.trail) continue;
    if (enemyAt(game, x, y)) continue;
    if (Math.abs(x - game.player.x) + Math.abs(y - game.player.y) < 3) continue;
    grid[y][x] = TILE.rock;
    // A rockfall must change the pass without sealing any of it off: the
    // player must still reach the shrine, every region centre and the clue.
    const stillOk = findPath(game, game.player, shrine) !== null
      && findPath(game, start, shrine) !== null
      && findPath(game, game.player, game.world.clue) !== null
      && [1, 2, 3, 4, 5, 6, 7, 8, 9].every((n) => findPath(game, game.player, game.world.centres[n]) !== null)
      && game.world.gear.every((g) => g.taken || findPath(game, game.player, { x: g.x, y: g.y }) !== null);
    if (!stillOk) {
      grid[y][x] = TILE.trail;
      continue;
    }
    falls += 1;
    game.changedRegions.add(regionOf(x, y));
  }
  // New creatures move into the changed pass.
  const kinds = ['wolf', 'crow', 'mite'];
  for (let i = 0; i < 3; i += 1) {
    for (let tries = 0; tries < 30; tries += 1) {
      const x = 2 + rollInt(game.rng, 50);
      const y = 2 + rollInt(game.rng, 23);
      if (grid[y][x] === TILE.trail && !enemyAt(game, x, y)) {
        game.world.enemies.push({ kind: kinds[i], x, y, alive: true });
        break;
      }
    }
  }
  log(game, 'THE PASS HAS CHANGED behind you: rockfalls block old trails, new creatures move in, fog closes to 6.');
  log(game, 'Get back to the shrine at the Gate (region 1) to finish the run.');
}

export function die(game, cause) {
  game.player.hp = 0;
  game.dead = true;
  game.deathCause = cause;
  game.phase = 'over';
  game.outcome = outcomeReport(game);
  log(game, `You died to ${cause}.`);
}

export function win(game) {
  game.won = true;
  game.phase = 'over';
  game.outcome = outcomeReport(game);
  log(game, game.quest.winText);
}

export function outcomeReport(game) {
  const p = game.player;
  return {
    result: game.won ? 'VICTORY' : 'DEATH',
    quest: game.quest.short,
    questDone: game.objectiveDone,
    cause: game.won ? game.quest.winText : `Slain by ${game.deathCause}`,
    turns: game.turns,
    regionsVisited: game.visited.size,
    gearFound: p.gear.length,
    gearList: p.gear.map((id) => GEAR[id].name).join(', ') || 'none',
    clueFound: game.clueFound,
    passChanged: game.changed,
    seed: game.seed,
  };
}

export function startRun(game) {
  game.phase = 'play';
}
