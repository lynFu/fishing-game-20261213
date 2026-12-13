// Shared layout constants, fishing spots, and shop upgrades.
export const W = 1280;
export const H = 720;
export const HORIZON = 438; // where sky meets water
export const DOCK_Y = 486; // top surface of the dock planks
export const ANGLER_X = 318;
export const CASTS_PER_DAY = 12;

export const SPOTS = [
  {
    id: 'shallows', name: 'Reed Shallows', depth: 'shallow · 2 m',
    blurb: 'Warm shallows, eager small fish.',
    skyTint: 0xffe0c0, waterTint: 0x9fd8c8, reedDensity: 1.5, lanterns: 1,
    castMin: 620, castMax: 980, bobberY: [512, 592],
  },
  {
    id: 'pier', name: 'Lantern Pier', depth: 'mid-water · 6 m',
    blurb: 'Lantern light draws a mixed crowd.',
    skyTint: 0xffffff, waterTint: 0xffffff, reedDensity: 0.7, lanterns: 3,
    castMin: 680, castMax: 1080, bobberY: [500, 612],
  },
  {
    id: 'channel', name: 'Deep Channel', depth: 'deep · 14 m',
    blurb: 'Dark water. Big shadows. Patience.',
    skyTint: 0xb9c8ff, waterTint: 0x7d94d8, reedDensity: 0.25, lanterns: 2,
    castMin: 740, castMax: 1160, bobberY: [492, 628],
  },
];

export const UPGRADES = [
  {
    id: 'rod', name: 'Rod', icon: '🎣',
    levels: ['Bamboo Rod', 'Cedar Rod', 'Carbon Rod', 'Moonwood Rod'],
    costs: [30, 70, 140],
    effect: (lvl) => `cast distance +${lvl * 45}`,
    nextEffect: 'cast farther into deep water',
  },
  {
    id: 'line', name: 'Line', icon: '🧵',
    levels: ['Twine Line', 'Braided Line', 'Silk Line', 'Starweave Line'],
    costs: [25, 60, 120],
    effect: (lvl) => `tension tolerance +${lvl * 8}`,
    nextEffect: 'wider safe tension zone',
  },
  {
    id: 'bait', name: 'Bait', icon: '🪱',
    levels: ['Bread Crust', 'River Worms', 'Glow Shrimp', 'Moon Moth'],
    costs: [20, 55, 110],
    effect: (lvl) => `bite rate +${lvl * 35}%`,
    nextEffect: 'faster bites, rarer fish',
  },
];
