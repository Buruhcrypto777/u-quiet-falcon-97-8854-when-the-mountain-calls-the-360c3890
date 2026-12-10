// Drawing only: the game state and the current screen in, pixels out. The
// 1280x720 playfield is scaled to fit the window. ASCII glyphs, one colour per
// kind of thing, so the map reads at a glance even shrunk small.
import { VIEW, MAP, MAP_ORIGIN, PANEL, PALETTE, FONT, REGION_NAMES, CREDITS, LOG_LINES } from './config.js';
import { TILE, regionOf } from './worldgen.js';
import { GEAR } from './gear.js';
import { ENEMIES, CHOICES, gearChoiceUsable } from './encounter.js';
import { sight } from './game.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

const TILE_COLORS = {
  '#': '#565e6e', '.': '#b9b2a0', ',': '#7fae6a', T: '#4f9e57', '~': '#5aa9c9',
  '^': '#8a93a3', '=': '#9fd8ef', ':': '#7a6a9e', '"': '#6fae4f', '%': '#aab6c9', ';': '#cfd8e3',
  '+': '#ffd76a', '>': '#ffd76a', '*': '#ffd76a',
};

function tileGlyph(t) {
  return t;
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / VIEW.width, height / VIEW.height);
    view.x = (width - VIEW.width * view.scale) / 2;
    view.y = (height - VIEW.height * view.scale) / 2;
  }
  window.addEventListener('resize', resize);
  resize();

  const fonts = new Map();
  function text(value, x, y, size, color, align = 'left', bold = false) {
    const key = `${size}:${bold ? 1 : 0}`;
    if (!fonts.has(key)) fonts.set(key, `${bold ? 'bold ' : ''}${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.fillText(value, x, y);
  }

  function box(x, y, w, h, fill, edge) {
    context.fillStyle = fill;
    context.fillRect(x, y, w, h);
    if (edge) {
      context.strokeStyle = edge;
      context.lineWidth = 1;
      context.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    }
  }

  function drawMap(game) {
    const p = game.player;
    const see = sight(game);
    box(MAP_ORIGIN.x - 6, MAP_ORIGIN.y - 6, MAP.width * MAP.cell + 12, MAP.height * MAP.cell + 12, '#10131a', PALETTE.panelEdge);
    for (let y = 0; y < MAP.height; y += 1) {
      for (let x = 0; x < MAP.width; x += 1) {
        const t = game.world.grid[y][x];
        const d = Math.abs(x - p.x) + Math.abs(y - p.y);
        const px = MAP_ORIGIN.x + x * MAP.cell;
        const py = MAP_ORIGIN.y + y * MAP.cell;
        const remembered = game.seen.has(`${x},${y}`);
        if (d > see && !remembered) continue; // never-seen ground stays black
        const dim = d > see - 3 || (d > see && remembered);
        let glyph = tileGlyph(t);
        let color = TILE_COLORS[t] || PALETTE.text;
        if (dim) color = '#4a4f5c';
        // Overlays only show while the tile is in sight; remembered ground is terrain alone.
        if (d <= see) {
          const gear = game.world.gear.find((g) => !g.taken && g.x === x && g.y === y);
          if (gear) { glyph = '!'; color = PALETTE.bright; }
          if (x === game.world.clue.x && y === game.world.clue.y) { glyph = '?'; color = PALETTE.quest; }
          if (x === game.world.rumourStone.x && y === game.world.rumourStone.y) { glyph = '?'; color = '#9a8fc9'; }
          const o = game.world.objective;
          if (!o.done && x === o.x && y === o.y) { glyph = o.glyph; color = PALETTE.quest; }
          const enemy = game.world.enemies.find((e) => e.alive && e.x === x && e.y === y);
          if (enemy) { glyph = ENEMIES[enemy.kind].glyph; color = enemy.kind === 'beast' ? PALETTE.beast : '#ff9d5c'; }
          if (x === p.x && y === p.y) { glyph = '@'; color = '#ffffff'; }
        }
        text(glyph, px + 3, py + 13, 15, color, 'left', glyph === '@' || glyph === '*');
      }
    }
    // Region numbers at each region centre, faint, so the nine regions read at a glance.
    for (let n = 1; n <= 9; n += 1) {
      const c = game.world.centres[n];
      const px = MAP_ORIGIN.x + c.cx * MAP.cell;
      const py = MAP_ORIGIN.y + c.cy * MAP.cell;
      text(String(n), px - 14, py - 10, 11, '#3d4454');
    }
  }

  function drawPanel(game) {
    const x = PANEL.x;
    const w = PANEL.width;
    box(x, 56, w, 468, PALETTE.panel, PALETTE.panelEdge);
    let y = 82;
    text('WHEN THE MOUNTAIN CALLS', x + 12, y, 15, PALETTE.title, 'left', true); y += 24;
    text(`SEED ${game.seed}   REGION ${regionOf(game.player.x, game.player.y)}/9`, x + 12, y, 13, PALETTE.text, 'left', true); y += 20;
    text(REGION_NAMES[regionOf(game.player.x, game.player.y) - 1] + (game.changedRegions.has(regionOf(game.player.x, game.player.y)) ? '  [CHANGED]' : ''), x + 12, y, 12, game.changed ? PALETTE.warn : PALETTE.muted); y += 22;
    text(`HP ${game.player.hp}   RATIONS ${game.player.rations}   TURNS ${game.turns}`, x + 12, y, 12, game.player.hp <= 5 ? PALETTE.hp : PALETTE.text, 'left', true); y += 26;
    text('QUEST — ' + game.quest.title, x + 12, y, 12, PALETTE.quest, 'left', true); y += 18;
    text(game.quest.short, x + 12, y, 12, PALETTE.text); y += 18;
    text(game.objectiveDone ? 'Objective done — return to the shrine (>)' : 'Objective: ' + game.quest.target, x + 12, y, 11, game.objectiveDone ? PALETTE.good : PALETTE.muted); y += 24;
    text(game.clueFound ? 'CLUE (true): ' + clueLine(game) : 'CLUE: find the carved stone (?) in region 3', x + 12, y, 11, game.clueFound ? PALETTE.good : PALETTE.muted); y += 30;
    text('GEAR', x + 12, y, 12, PALETTE.text, 'left', true); y += 18;
    if (game.player.gear.length === 0) { text('None yet — search the pass (!).', x + 12, y, 11, PALETTE.muted); y += 16; }
    for (const id of game.player.gear) {
      text(`+ ${GEAR[id].name} — ${GEAR[id].short}`, x + 12, y, 11, PALETTE.text);
      y += 16;
    }
    y += 8;
    text(game.changed ? 'PASS: CHANGED — rockfalls, creatures, fog 6' : 'PASS: as the seed made it', x + 12, y, 11, game.changed ? PALETTE.warn : PALETTE.muted, 'left', true); y += 22;
    text('LOG', x + 12, y, 12, PALETTE.text, 'left', true); y += 18;
    for (const line of game.log.slice(-4)) {
      if (y > 500) break;
      y = wrapText(line, x + 12, y, w - 24, 11, PALETTE.muted) + 15;
    }
  }

  function clueLine(game) {
    if (game.questKind === 'relic') return 'Relic in region 9, Summit Reliquary.';
    if (game.questKind === 'curse') return 'Idol in region 7, Fog Hollow.';
    return 'Beast dens in region 8, High Crags.';
  }

  function wrapText(value, x, y, maxW, size, color) {
    const words = value.split(' ');
    let line = '';
    let yy = y;
    for (const word of words) {
      const test = line ? line + ' ' + word : word;
      context.font = `${size}px ${FONT}`;
      if (context.measureText(test).width > maxW && line) {
        text(line, x, yy, size, color);
        line = word;
        yy += 13;
      } else line = test;
    }
    if (line) text(line, x, yy, size, color);
    return yy;
  }

  function drawBottom(game) {
    text('ARROWS / WASD move (1 turn)   G pick up   1-4 encounter choice   R restart   N new seed', 16, 556, 12, PALETTE.muted);
    text('@ you   ! gear   ? clue stone   * objective   = ice (Crampons)   : dark (Lantern)   " thorns (Thornbrand)   % fog (Charm)', 16, 576, 12, PALETTE.muted);
    text(CREDITS, 16, 700, 11, PALETTE.muted);
    if (game.changed) text('THE PASS HAS CHANGED — the way back is not the way up.', 16, 540, 13, PALETTE.warn, 'left', true);
  }

  function drawEncounter(game) {
    const enc = game.encounter;
    if (!enc) return;
    const def = ENEMIES[enc.kind];
    box(340, 240, 600, 240, '#1a1410', PALETTE.warn);
    text(`ENCOUNTER — ${def.name.toUpperCase()}`, 364, 276, 18, PALETTE.warn, 'left', true);
    text(enc.kind === 'beast' ? 'The Grey Beast guards the crags. Driving it out finishes the quest.' : 'An ordinary creature of the pass blocks your trail.', 364, 302, 13, PALETTE.text);
    text('Every choice changes how this ends:', 364, 326, 12, PALETTE.muted);
    let y = 352;
    for (const c of CHOICES) {
      const usable = c.id !== 'gear' || gearChoiceUsable(enc.enemy, game.player.gear);
      text(c.label + '  ' + c.hint + (c.id === 'gear' && !usable ? '  (no fitting gear)' : ''), 364, y, 13, usable ? PALETTE.text : '#5a606e');
      y += 24;
    }
    const gearList = game.player.gear.map((id) => GEAR[id].name).join(', ') || 'none';
    text(`HP ${game.player.hp}   Rations ${game.player.rations}   Gear: ${gearList.length > 52 ? gearList.slice(0, 52) + '…' : gearList}`, 364, y + 8, 12, PALETTE.muted);
  }

  function drawTitle(game) {
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, VIEW.width, VIEW.height);
    text('WHEN THE', 640, 180, 44, PALETTE.text, 'center', true);
    text('MOUNTAIN CALLS', 640, 232, 44, PALETTE.title, 'center', true);
    text('  /\\  /\\  /\\  /\\  /\\  /\\  /\\  ', 640, 290, 20, PALETTE.rock, 'center');
    text(' /  \\/  \\/  \\/  \\/  \\/  \\/  \\ ', 640, 314, 20, PALETTE.rock, 'center');
    text('An original ASCII roguelike — one @, nine regions, one quest per seed.', 640, 360, 15, PALETTE.text, 'center');
    text(`SEED ${game.seed} — QUEST: ${game.quest.title}`, 640, 392, 15, PALETTE.quest, 'center', true);
    text(game.quest.intro, 640, 420, 13, PALETTE.muted, 'center');
    text('Press ENTER or SPACE to begin. Arrows / WASD move. G picks up. 1-4 answer encounters.', 640, 470, 13, PALETTE.text, 'center');
    text(CREDITS, 640, 660, 11, PALETTE.muted, 'center');
  }

  function drawOver(game) {
    context.fillStyle = 'rgba(13,15,20,0.88)';
    context.fillRect(0, 0, VIEW.width, VIEW.height);
    const o = game.outcome;
    box(290, 120, 700, 480, '#171208', o && o.result === 'VICTORY' ? PALETTE.good : PALETTE.hp);
    text(o ? o.result : 'RUN OVER', 640, 172, 36, o && o.result === 'VICTORY' ? PALETTE.good : PALETTE.hp, 'center', true);
    text(o ? o.cause : '', 640, 210, 15, PALETTE.text, 'center');
    let y = 260;
    const lines = [
      `Quest: ${o ? o.quest : ''} — ${o && o.questDone ? 'COMPLETED' : 'not completed'}`,
      `Seed ${game.seed}   Turns ${o ? o.turns : 0}   Regions visited ${o ? o.regionsVisited : 0}/9`,
      `Gear found (${o ? o.gearFound : 0}): ${o ? o.gearList : ''}`,
      `True clue found: ${o && o.clueFound ? 'YES' : 'NO'}   Pass changed on the way back: ${o && o.passChanged ? 'YES' : 'NO'}`,
    ];
    for (const line of lines) { text(line, 640, y, 14, PALETTE.text, 'center'); y += 28; }
    y += 12;
    text('Press R to climb again (new seed with N).', 640, y, 13, PALETTE.muted, 'center');
    text(CREDITS, 640, 566, 11, PALETTE.muted, 'center');
  }

  function draw(game, screen) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    if (screen === SCREEN_TITLE) { drawTitle(game); return; }
    drawMap(game);
    drawPanel(game);
    drawBottom(game);
    if (screen === SCREEN_OVER) drawOver(game);
    else drawEncounter(game);
  }

  return { draw, resize };
}
