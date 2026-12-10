// Quests: each seed sets exactly ONE of these three. The clue stone in region 3
// always tells the truth about where the objective waits.
export const QUEST_KINDS = ['relic', 'curse', 'beast'];

export const QUESTS = {
  relic: {
    kind: 'relic',
    title: 'RECOVER THE RELIC',
    short: 'Recover the Ember Relic',
    target: 'the Ember Relic',
    targetRegion: 9,
    targetGlyph: '*',
    intro: 'The Ember Relic sleeps in the Summit Reliquary. Bring it back to the shrine at the Gate.',
    doneText: 'You lift the Ember Relic. It is warm as a coal. Now get back down the pass.',
    winText: 'The relic is home. The mountain lets you go.',
  },
  curse: {
    kind: 'curse',
    title: 'BREAK THE CURSE',
    short: 'Break the Stone Curse',
    target: 'the Cursed Idol',
    targetRegion: 7,
    targetGlyph: '*',
    intro: 'A cursed idol in Fog Hollow withers the trail. Shatter it with the Thornbrand, then return.',
    doneText: 'The idol cracks and the withering stops. Now get back down the pass.',
    winText: 'The curse is broken. The trail breathes again.',
  },
  beast: {
    kind: 'beast',
    title: 'DRIVE OUT THE BEAST',
    short: 'Drive out the Beast',
    target: 'the Grey Beast',
    targetRegion: 8,
    targetGlyph: 'B',
    intro: 'A grey beast dens in the High Crags and hunts the trail. Drive it out with fire or blade, then return.',
    doneText: 'The beast is gone from the crags. Now get back down the pass.',
    winText: 'The beast is driven out. The pass is safe tonight.',
  },
};

/** The one quest a seed sets: seed % 3 picks it, so the same seed always means the same quest. */
export function questForSeed(seed) {
  return QUEST_KINDS[seed % 3];
}

/** The true clue, carved on the stone in region 3. It always names the real target region. */
export function trueClue(quest) {
  const region = QUESTS[quest].targetRegion;
  const names = {
    relic: `CLUE (true): "The Ember Relic sleeps in region ${region}, the Summit Reliquary, past the ice and thorns."`,
    curse: `CLUE (true): "The Cursed Idol stands in region ${region}, Fog Hollow, where the fog never lifts."`,
    beast: `CLUE (true): "The Grey Beast dens in region ${region}, the High Crags. Bring fire."`,
  };
  return names[quest];
}

/** A decoy rumour found elsewhere: plausible, wrong, and labelled a rumour so the true clue stays findable. */
export function rumour(rng, quest) {
  const wrong = [1, 2, 4, 5, 6, 8].filter((n) => n !== QUESTS[quest].targetRegion);
  const pick = wrong[Math.floor(rng() * wrong.length)];
  return `RUMOUR (unproven): "They say it is in region ${pick}." You are not sure.`;
}
