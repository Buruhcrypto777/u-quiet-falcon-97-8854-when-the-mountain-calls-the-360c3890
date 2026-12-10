// Gear: the things found in the pass that gate danger and shape decisions.
// Each piece of gear opens one hazard and changes at least one encounter.
export const GEAR = {
  crampons: {
    id: 'crampons', name: 'Crampons', glyph: '!',
    blurb: 'Iron spikes for the ice. The frozen bridge can be crossed.',
    short: 'opens the ice bridge',
    gates: 'ice',
  },
  lantern: {
    id: 'lantern', name: 'Storm Lantern', glyph: '!',
    blurb: 'A shuttered lantern. The shadowed hollow can be entered.',
    short: 'opens the dark hollow',
    gates: 'dark',
  },
  thornbrand: {
    id: 'thornbrand', name: 'Thornbrand', glyph: '!',
    blurb: 'A short hooked blade. Thorn walls can be cut through.',
    short: 'cuts thorn walls',
    gates: 'thorn',
  },
  charm: {
    id: 'charm', name: 'Warding Charm', glyph: '!',
    blurb: 'A carved rowan charm. Cursed fog no longer saps your strength.',
    short: 'wards the cursed fog',
    gates: 'curse',
  },
  torch: {
    id: 'torch', name: 'Pitch Torch', glyph: '!',
    blurb: 'A bundle of pitch torches. Ridge wolves will not stand against flame.',
    short: 'wolves fear its flame',
    gates: 'wolf',
  },
  bell: {
    id: 'bell', name: 'Tin Bell', glyph: '!',
    blurb: 'A small tin bell. Its ring scatters stone crows.',
    short: 'scatters stone crows',
    gates: 'crow',
  },
};

/** The hazard a tile glyph guards, and the gear that opens it. */
export const HAZARDS = {
  '=': { gear: 'crampons', name: 'ice bridge', warn: 'The ice bridge is glass-slick. You need Crampons to cross.' },
  ':': { gear: 'lantern', name: 'shadowed hollow', warn: 'Darkness swallows the hollow. You need a Storm Lantern.' },
  '"': { gear: 'thornbrand', name: 'thorn wall', warn: 'Thorns knit too thick to push through. You need a Thornbrand.' },
  '%': { gear: 'charm', name: 'cursed fog', warn: 'The fog bites and turns you back. You need a Warding Charm.' },
};

/** Where each gear waits in the pass, by region number (1-9). Crampons sit in
 *  region 1 so the ice chokepoint into region 7 can never deadlock the run. */
export const GEAR_REGIONS = {
  crampons: 1, lantern: 3, thornbrand: 5, charm: 6, torch: 4, bell: 2,
};

/** The display name of a gear id, or the id itself when unknown. */
export function gearName(id) {
  return GEAR[id] ? GEAR[id].name : id;
}

/** The hazard a gear opens, or null when it opens no hazard. */
export function gearGate(id) {
  return GEAR[id] ? GEAR[id].gates : null;
}
