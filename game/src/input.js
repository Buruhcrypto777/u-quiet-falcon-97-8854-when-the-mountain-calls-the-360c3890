// Keyboard input: one keypress is one turn. Arrow keys and WASD move, G picks
// up, 1-4 answer an open encounter, Enter/Space confirms, R restarts, N reseeds.
export const ACTION_CONFIRM = 1;
export const ACTION_RESTART = 2;
export const ACTION_NEW_SEED = 4;

const DIRS = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  Numpad8: [0, -1], Numpad2: [0, 1], Numpad4: [-1, 0], Numpad6: [1, 0],
  Numpad7: [-1, -1], Numpad9: [1, -1], Numpad1: [-1, 1], Numpad3: [1, 1],
  w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0],
  W: [0, -1], S: [0, 1], A: [-1, 0], D: [1, 0],
};

export function createInput() {
  const queue = [];
  let actions = 0;
  function onKey(event) {
    if (event.repeat) return;
    const k = event.key;
    if (DIRS[k]) {
      queue.push({ type: 'move', dx: DIRS[k][0], dy: DIRS[k][1] });
      event.preventDefault();
    } else if (k === 'Enter' || k === ' ') {
      actions |= ACTION_CONFIRM;
      event.preventDefault();
    } else if (k === 'g' || k === 'G') {
      queue.push({ type: 'pickup' });
    } else if (k === 'r' || k === 'R') {
      actions |= ACTION_RESTART;
    } else if (k === 'n' || k === 'N') {
      actions |= ACTION_NEW_SEED;
    } else if (['1', '2', '3', '4'].includes(k)) {
      queue.push({ type: 'choice', choice: ['fight', 'lure', 'sneak', 'gear'][Number(k) - 1] });
    }
  }
  window.addEventListener('keydown', onKey);
  return {
    takeMoves() {
      const out = queue.splice(0, queue.length);
      return out;
    },
    takeActions() {
      const out = actions;
      actions = 0;
      return out;
    },
  };
}
