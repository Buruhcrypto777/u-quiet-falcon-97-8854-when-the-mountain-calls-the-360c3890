// Boot and the one loop: input is read every frame, each keypress is one turn,
// and the renderer paints what is there. The game moves between three screens:
// title, play and run over.
//
// ?seed=N fixes the pass. ?shot=start|play|return|death (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { createGame, move, chooseEncounter, startRun } from './game.js';
import { ACTION_CONFIRM, ACTION_NEW_SEED, ACTION_RESTART, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
let game = createGame(seed);
const renderer = createRenderer(canvas);

function runShot(name) {
  const scene = stageShot(name, game);
  let painted = 0;
  function paint() {
    renderer.draw(game, scene.screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput();
  let screen = SCREEN_TITLE;

  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    game = createGame(game.seed);
    startRun(game);
    screen = SCREEN_PLAY;
    announce(`Playing. ${game.quest.short}.`);
  }

  function frame() {
    requestAnimationFrame(frame);
    const actions = input.takeActions();
    if (actions & ACTION_RESTART) {
      game = createGame(game.seed);
      startRun(game);
      screen = SCREEN_PLAY;
      announce('New run, same seed.');
    } else if (actions & ACTION_NEW_SEED) {
      game = createGame(Math.floor(Math.random() * 4294967296));
      startRun(game);
      screen = SCREEN_PLAY;
      announce('New run, new seed.');
    } else if (actions & ACTION_CONFIRM && screen === SCREEN_TITLE) {
      startGame();
    } else if (actions & ACTION_CONFIRM && screen === SCREEN_OVER) {
      startGame();
    }
    for (const act of input.takeMoves()) {
      if (screen !== SCREEN_PLAY) continue;
      if (game.encounter) {
        if (act.type === 'choice') chooseEncounter(game, act.choice);
        continue;
      }
      if (act.type === 'move') move(game, act.dx, act.dy);
    }
    if (game.phase === 'over') screen = SCREEN_OVER;
    renderer.draw(game, screen);
  }

  announce('When the Mountain Calls. Press Enter to begin.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
