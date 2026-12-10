// Screenshot scenes: each one plays the real rules forward from a fresh world
// for a fixed script of moves, steered by a simple autopilot (BFS to the next
// goal, lure or fight when a creature blocks the way), so every frame is what a
// real game looks like and the same seed always gives the same frame.
import { findPath, move, chooseEncounter, startRun } from './game.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** Walk toward `target` one turn at a time, answering encounters on the way. */
function walkTo(game, target, maxSteps = 240) {
  for (let i = 0; i < maxSteps; i += 1) {
    if (game.phase !== 'play') return false;
    if (game.player.x === target.x && game.player.y === target.y) return true;
    if (game.encounter) {
      chooseEncounter(game, game.player.rations > 0 ? 'lure' : 'fight');
      continue;
    }
    const path = findPath(game, game.player, target);
    if (!path || path.length === 0) return false;
    const step = path[0];
    move(game, step.x - game.player.x, step.y - game.player.y);
  }
  return game.player.x === target.x && game.player.y === target.y;
}

function collectAllGear(game) {
  for (const g of game.world.gear) {
    if (!g.taken) walkTo(game, { x: g.x, y: g.y });
  }
}

function nearestEnemy(game) {
  let best = null;
  let bestD = Infinity;
  for (const e of game.world.enemies) {
    if (!e.alive) continue;
    const d = Math.abs(e.x - game.player.x) + Math.abs(e.y - game.player.y);
    if (d < bestD) { bestD = d; best = e; }
  }
  return best;
}

/** Set `game` to the named scene and return the screen to draw over it. */
export function stageShot(name, game) {
  startRun(game);
  if (name === 'start') {
    game.phase = 'title';
    return { screen: SCREEN_TITLE };
  }
  if (name === 'play') {
    // Gear first (Crampons wait by the Gate and open the ice), then the clue
    // stone, then walk into the nearest creature: the cover shows the map,
    // the quest panel with its true clue, and an open encounter choice.
    collectAllGear(game);
    walkTo(game, game.world.clue);
    const enemy = nearestEnemy(game);
    if (enemy) {
      const adj = { x: enemy.x, y: enemy.y - 1 };
      if (walkTo(game, adj)) move(game, 0, 1);
    }
    return { screen: SCREEN_PLAY };
  }
  if (name === 'return') {
    // Finish the quest, then start the way back: the pass has changed.
    collectAllGear(game);
    walkTo(game, game.world.clue);
    walkTo(game, game.world.objective);
    if (game.encounter) chooseEncounter(game, 'gear');
    if (!game.objectiveDone) walkTo(game, game.world.objective);
    // A few steps back toward the shrine, through the changed pass.
    const shrine = game.world.shrine;
    for (let i = 0; i < 8 && game.phase === 'play'; i += 1) {
      if (game.encounter) { chooseEncounter(game, 'lure'); continue; }
      const path = findPath(game, game.player, shrine);
      if (!path || path.length === 0) break;
      const step = path[0];
      move(game, step.x - game.player.x, step.y - game.player.y);
    }
    return { screen: game.phase === 'over' ? SCREEN_OVER : SCREEN_PLAY };
  }
  if (name === 'death') {
    // A reckless run: fight every creature met until the mountain wins.
    for (let round = 0; round < 60 && game.phase === 'play'; round += 1) {
      if (game.encounter) { chooseEncounter(game, 'fight'); continue; }
      const enemy = nearestEnemy(game);
      if (!enemy) break;
      const adj = { x: enemy.x, y: enemy.y - 1 };
      if (!walkTo(game, adj, 60)) break;
      move(game, 0, 1);
      if (game.encounter) chooseEncounter(game, 'fight');
      // A fresh creature moves into the cleared spot, as the pass does.
      if (game.phase === 'play' && !enemy.alive) {
        game.world.enemies.push({ kind: enemy.kind, x: enemy.x, y: enemy.y, alive: true });
      }
    }
    return { screen: SCREEN_OVER };
  }
  game.phase = 'title';
  return { screen: SCREEN_TITLE };
}
