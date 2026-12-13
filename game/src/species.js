// The fish of Lantern Tide. Each species carries its own palette, body
// proportions, pattern style, habitat weights per spot, and fight strength,
// so the art code can draw nine visibly different fish from one routine.
export const SPECIES = [
  {
    id: 'minnow', name: 'Ember Minnow', rarity: 1, baseValue: 6, weight: [0.1, 0.4],
    len: 74, bodyW: 0.30, pattern: 'stripe', strength: 0.55, spots: [10, 6, 2],
    colors: { body: 0xe8853d, belly: 0xf7d9a8, fin: 0xf2a65a, accent: 0xb84a1e },
    desc: 'A spark with fins. Bites anything.',
  },
  {
    id: 'perch', name: 'Harbor Perch', rarity: 1, baseValue: 11, weight: [0.3, 1.1],
    len: 108, bodyW: 0.42, pattern: 'bands', strength: 0.8, spots: [7, 9, 4],
    colors: { body: 0x5f8f5a, belly: 0xdfe6b8, fin: 0xd96f32, accent: 0x2f5233 },
    desc: 'Striped dockside regular.',
  },
  {
    id: 'bream', name: 'Silver Bream', rarity: 2, baseValue: 18, weight: [0.5, 1.8],
    len: 118, bodyW: 0.52, pattern: 'scales', strength: 0.9, spots: [5, 8, 5],
    colors: { body: 0x9fb6c9, belly: 0xe8f1f6, fin: 0x6d8aa5, accent: 0x54707f },
    desc: 'A coin that learned to swim.',
  },
  {
    id: 'koi', name: 'Lantern Koi', rarity: 2, baseValue: 26, weight: [0.8, 2.6],
    len: 132, bodyW: 0.38, pattern: 'blotch', strength: 1.0, spots: [6, 7, 3],
    colors: { body: 0xf3ead8, belly: 0xfffaf0, fin: 0xe8d9b8, accent: 0xd94f30 },
    desc: 'Wears the harbor lights as spots.',
  },
  {
    id: 'pike', name: 'Reed Pike', rarity: 3, baseValue: 38, weight: [1.2, 4.2],
    len: 168, bodyW: 0.26, pattern: 'spots', strength: 1.25, spots: [6, 4, 5],
    colors: { body: 0x4a6b46, belly: 0xc9d6a4, fin: 0x39543a, accent: 0xe6e2b0 },
    desc: 'Long, patient, mostly teeth.',
  },
  {
    id: 'catfish', name: 'Dusk Catfish', rarity: 3, baseValue: 45, weight: [1.5, 5.5],
    len: 156, bodyW: 0.40, pattern: 'plain', strength: 1.35, spots: [3, 6, 7],
    colors: { body: 0x4c4a6e, belly: 0x9a93b8, fin: 0x38355a, accent: 0xcac2e8 },
    desc: 'Whiskers first, questions later.',
  },
  {
    id: 'eel', name: 'Glass Eel', rarity: 4, baseValue: 64, weight: [0.6, 2.0],
    len: 190, bodyW: 0.17, pattern: 'glowline', strength: 1.3, spots: [2, 4, 8],
    colors: { body: 0x7fc7c4, belly: 0xd8f4ee, fin: 0x5aa8a8, accent: 0xbffcff },
    desc: 'You see the light before the eel.',
  },
  {
    id: 'sturgeon', name: 'Channel Sturgeon', rarity: 4, baseValue: 92, weight: [4, 11],
    len: 210, bodyW: 0.34, pattern: 'plates', strength: 1.7, spots: [0, 3, 9],
    colors: { body: 0x6e6257, belly: 0xcbbfa8, fin: 0x544a40, accent: 0xe8dcc0 },
    desc: 'An armored freight train.',
  },
  {
    id: 'moonkoi', name: 'Moonlit Koi', rarity: 5, baseValue: 240, weight: [2.5, 6.5],
    len: 196, bodyW: 0.40, pattern: 'moon', strength: 1.9, spots: [0, 1, 3],
    colors: { body: 0xf6ecd2, belly: 0xfffdf4, fin: 0xf0d9a0, accent: 0xd9a441 },
    desc: 'Legend says it carries a piece of the moon.',
  },
];

export function pickSpecies(rng, spotIdx, baitLvl) {
  // Bait shifts weight toward rarer fish.
  const weights = SPECIES.map((s) => {
    const base = s.spots[spotIdx];
    if (base <= 0) return 0;
    return base * (1 + baitLvl * 0.45 * (s.rarity - 1));
  });
  const total = weights.reduce((a, b) => a + b, 0);
  let roll = rng() * total;
  for (let i = 0; i < SPECIES.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return SPECIES[i];
  }
  return SPECIES[0];
}

export function rollCatch(rng, species) {
  const t = Math.pow(rng(), 1.4); // skew toward smaller fish
  const weight = species.weight[0] + t * (species.weight[1] - species.weight[0]);
  const value = Math.max(2, Math.round(species.baseValue * (0.55 + 0.9 * t)));
  return { species, weight, value };
}
