// Every tuning number, colour and name in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below
// depends on the screen size. All names, places and creatures are original.
export const VIEW = { width: 1280, height: 720 };
export const MAP = { width: 54, height: 27, cell: 17 };
export const MAP_ORIGIN = { x: 16, y: 64 };
export const PANEL = { x: 950, width: 314 };

export const PLAYER_HP = 20;
export const PLAYER_RATIONS = 3;
export const SIGHT = 9;
export const SIGHT_CHANGED = 6;

export const REGION_NAMES = [
  'Gate Meadow', 'Pinewood Shelf', 'Carved Stones',
  'Icefall Bridge', 'Thorn Hollow', 'Old Shrine',
  'Fog Hollow', 'High Crags', 'Summit Reliquary',
];

export const PALETTE = {
  backdrop: '#0d0f14',
  panel: '#161a23',
  panelEdge: '#2c3444',
  text: '#e8e4d8',
  muted: '#8b93a3',
  bright: '#ffd76a',
  hp: '#e5534b',
  good: '#7ddc8a',
  warn: '#f2a541',
  water: '#5aa9c9',
  pine: '#4f9e57',
  snow: '#cfd8e3',
  rock: '#6b7280',
  quest: '#ffd76a',
  beast: '#e5534b',
  title: '#ffd76a',
};

export const FONT = '"IBM Plex Mono", "DejaVu Sans Mono", Menlo, Consolas, monospace';
export const BEST_KEY = 'mountain-calls.best';

/** The credit line shown on every screen, including in screenshots. */
export const CREDITS = 'CREDITS: all ASCII art is original, drawn for this game — no borrowed art, music or names.';
/** How many log lines the side panel keeps visible. */
export const LOG_LINES = 6;
