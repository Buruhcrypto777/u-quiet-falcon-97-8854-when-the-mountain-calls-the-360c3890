// Ordinary encounters: the tactical heart of the game. Bumping into a creature
// opens a choice; every choice changes how the encounter ends (health, rations,
// noise, or gear). No ordinary encounter is a forced coin flip.
export const ENEMIES = {
  wolf: { glyph: 'w', name: 'ridge wolf', hp: 4, dmg: [2, 4], gear: 'torch', gearVerb: 'Raise the torch — the wolf backs off, snarling.' },
  crow: { glyph: 'c', name: 'stone crow', hp: 2, dmg: [1, 2], gear: 'bell', gearVerb: 'Ring the tin bell — the crow bursts away in a clatter.' },
  mite: { glyph: 'm', name: 'frost mite', hp: 2, dmg: [1, 3], gear: null, gearVerb: '' },
  beast: { glyph: 'B', name: 'the Grey Beast', hp: 12, dmg: [4, 7], gear: 'torch', gearVerb: 'Thrust the torch at its eyes — the beast breaks and runs.' },
};

/** Whether the USE GEAR choice can do anything against this enemy with this gear. */
export function gearChoiceUsable(enemy, gear) {
  const def = ENEMIES[enemy.kind];
  if (def.gear && gear.includes(def.gear)) return true;
  if (enemy.kind === 'beast' && gear.includes('thornbrand')) return true;
  return false;
}

export const CHOICES = [
  { key: '1', id: 'fight', label: '1 FIGHT', hint: 'Blade work. Win clean or take a wound.' },
  { key: '2', id: 'lure', label: '2 LURE', hint: 'Spend 1 ration. It eats and wanders off.' },
  { key: '3', id: 'sneak', label: '3 SNEAK', hint: 'Slip past. Quiet luck — or an ambush.' },
  { key: '4', id: 'gear', label: '4 USE GEAR', hint: 'Torch, bell or blade — if you carry the right one.' },
];

/**
 * Resolve one encounter choice. Returns { text, hpLoss, rationsLoss, enemyDead,
 * enemyGone, noise } — the caller applies it and logs the text.
 */
export function resolveEncounter(rng, enemy, choice, state) {
  const def = ENEMIES[enemy.kind];
  const has = (id) => state.gear.includes(id);
  if (choice === 'fight') {
    const clean = rng() < 0.62;
    if (clean) return { text: `You fight the ${def.name} and win clean. It flees, bleeding.`, hpLoss: 0, rationsLoss: 0, enemyDead: true, enemyGone: true, noise: 0 };
    const loss = def.dmg[0] + Math.floor(rng() * (def.dmg[1] - def.dmg[0] + 1));
    return { text: `You fight the ${def.name} and win — but it tears at you (-${loss} HP).`, hpLoss: loss, rationsLoss: 0, enemyDead: true, enemyGone: true, noise: 1 };
  }
  if (choice === 'lure') {
    if (state.rations <= 0) return { text: 'No rations left to lure with. Choose again.', hpLoss: 0, rationsLoss: 0, enemyDead: false, enemyGone: false, noise: 0, blocked: true };
    return { text: `You toss a ration aside. The ${def.name} eats, then wanders off. (-1 ration)`, hpLoss: 0, rationsLoss: 1, enemyDead: false, enemyGone: true, noise: 0 };
  }
  if (choice === 'sneak') {
    if (rng() < 0.55) return { text: `You slip past the ${def.name} in the quiet. It never sees you.`, hpLoss: 0, rationsLoss: 0, enemyDead: false, enemyGone: false, noise: 0, slipped: true };
    const loss = 2;
    return { text: `The ${def.name} hears you and ambushes! (-${loss} HP) You drive it off.`, hpLoss: loss, rationsLoss: 0, enemyDead: true, enemyGone: true, noise: 1 };
  }
  if (choice === 'gear') {
    if (def.gear && has(def.gear)) {
      return { text: def.gearVerb, hpLoss: 0, rationsLoss: 0, enemyDead: false, enemyGone: true, noise: 0 };
    }
    if (enemy.kind === 'beast' && has('thornbrand')) {
      return { text: 'You stand your ground with the Thornbrand. The beast yields the crags.', hpLoss: 0, rationsLoss: 0, enemyDead: false, enemyGone: true, noise: 0, droveOut: true };
    }
    return { text: 'You carry nothing that turns this creature. Choose again.', hpLoss: 0, rationsLoss: 0, enemyDead: false, enemyGone: false, noise: 0, blocked: true };
  }
  return { text: '', hpLoss: 0, rationsLoss: 0, enemyDead: false, enemyGone: false, noise: 0 };
}
