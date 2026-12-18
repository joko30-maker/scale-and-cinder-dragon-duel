// cards.js — the element wheel, the card pool, and the five dragon bosses.
// Every card is original to Scale & Cinder: name, art glyph, cost and effect.

export const ELEMENTS = {
  flame: { label: 'Flame', glyph: '▲', icon: '🔥', color: '#ff5a3c', soft: '#ffd9cf', beats: 'thorn' },
  thorn: { label: 'Thorn', glyph: '❧', icon: '🌿', color: '#39c26d', soft: '#d2f2dd', beats: 'storm' },
  storm: { label: 'Storm', glyph: '◆', icon: '⚡', color: '#9b6bff', soft: '#e7ddff', beats: 'tide' },
  tide:  { label: 'Tide',  glyph: '●', icon: '🌊', color: '#2e9bff', soft: '#d3ebff', beats: 'flame' },
  stone: { label: 'Stone', glyph: '⬣', icon: '🪨', color: '#e8a33d', soft: '#ffe9c9', beats: 'storm' },
};

export function elementAdvantage(attackElement, defenderElement) {
  if (!attackElement || !defenderElement) return 1;
  if (ELEMENTS[attackElement]?.beats === defenderElement) return 1.5;
  if (ELEMENTS[defenderElement]?.beats === attackElement) return 0.75;
  return 1;
}

// kind: strike (damage), guard (shield), mend (heal), trick (draw/energy),
//       hex (damage over time), surge (big finisher)
export const CARD_POOL = [
  { id: 'cinder-claw',   name: 'Cinder Claw',    element: 'flame', cost: 1, kind: 'strike', power: 6,  icon: '🐾', text: 'Deal 6 damage.' },
  { id: 'ember-breath',  name: 'Ember Breath',   element: 'flame', cost: 2, kind: 'strike', power: 11, icon: '🔥', text: 'Deal 11 damage. Apply Burn 2.' , burn: 2 },
  { id: 'ashen-ward',    name: 'Ashen Ward',     element: 'flame', cost: 1, kind: 'guard',  power: 8,  icon: '🛡', text: 'Gain 8 Shield.' },
  { id: 'wildfire',      name: 'Wildfire Roar',  element: 'flame', cost: 3, kind: 'surge',  power: 18, icon: '🌋', text: 'Deal 18 damage. Apply Burn 3.', burn: 3 },
  { id: 'thorn-lash',    name: 'Thorn Lash',     element: 'thorn', cost: 1, kind: 'strike', power: 5,  icon: '🌿', text: 'Deal 5 damage. Draw 1.', draw: 1 },
  { id: 'briar-armor',   name: 'Briar Armor',    element: 'thorn', cost: 2, kind: 'guard',  power: 13, icon: '🌵', text: 'Gain 13 Shield.' },
  { id: 'sap-mend',      name: 'Sap Mend',       element: 'thorn', cost: 1, kind: 'mend',   power: 7,  icon: '🍯', text: 'Heal 7 HP.' },
  { id: 'venom-fang',    name: 'Venom Fang',     element: 'thorn', cost: 2, kind: 'hex',    power: 4,  icon: '🦷', text: 'Deal 4. Apply Venom 4.', venom: 4 },
  { id: 'spark-bite',    name: 'Spark Bite',     element: 'storm', cost: 1, kind: 'strike', power: 7,  icon: '⚡', text: 'Deal 7 damage.' },
  { id: 'gale-step',     name: 'Gale Step',      element: 'storm', cost: 0, kind: 'trick',  power: 0,  icon: '🌀', text: 'Draw 2 cards.', draw: 2 },
  { id: 'thunder-maw',   name: 'Thunder Maw',    element: 'storm', cost: 3, kind: 'surge',  power: 20, icon: '🌩', text: 'Deal 20 damage.' },
  { id: 'static-veil',   name: 'Static Veil',    element: 'storm', cost: 1, kind: 'guard',  power: 7,  icon: '✨', text: 'Gain 7 Shield. +1 Energy.', energy: 1 },
  { id: 'tide-snap',     name: 'Tide Snap',      element: 'tide',  cost: 1, kind: 'strike', power: 6,  icon: '🌊', text: 'Deal 6 damage. Heal 2.', heal: 2 },
  { id: 'mist-shroud',   name: 'Mist Shroud',    element: 'tide',  cost: 2, kind: 'guard',  power: 11, icon: '🌫', text: 'Gain 11 Shield. Draw 1.', draw: 1 },
  { id: 'deep-current',  name: 'Deep Current',   element: 'tide',  cost: 2, kind: 'trick',  power: 0,  icon: '🐚', text: 'Draw 2. +1 Energy.', draw: 2, energy: 1 },
  { id: 'abyss-jaw',     name: 'Abyss Jaw',      element: 'tide',  cost: 3, kind: 'surge',  power: 17, icon: '🦈', text: 'Deal 17 damage. Heal 4.', heal: 4 },
  { id: 'pebble-toss',   name: 'Pebble Toss',    element: 'stone', cost: 0, kind: 'strike', power: 4,  icon: '🪨', text: 'Deal 4 damage.' },
  { id: 'granite-hide',  name: 'Granite Hide',   element: 'stone', cost: 2, kind: 'guard',  power: 15, icon: '🧱', text: 'Gain 15 Shield.' },
  { id: 'quake-stomp',   name: 'Quake Stomp',    element: 'stone', cost: 3, kind: 'surge',  power: 16, icon: '💥', text: 'Deal 16. Gain 6 Shield.', shield: 6 },
  { id: 'gem-hoard',     name: 'Gem Hoard',      element: 'stone', cost: 1, kind: 'trick',  power: 0,  icon: '💎', text: '+2 Energy this turn.', energy: 2 },
  { id: 'heart-of-coals',name: 'Heart of Coals', element: 'flame', cost: 2, kind: 'mend',   power: 12, icon: '❤️‍🔥', text: 'Heal 12 HP.' },
  { id: 'root-snare',    name: 'Root Snare',     element: 'thorn', cost: 2, kind: 'hex',    power: 3,  icon: '🪢', text: 'Deal 3. Dragon deals −4 next turn.', weaken: 4 },
];

export const STARTER_DECK = [
  'cinder-claw', 'cinder-claw', 'spark-bite', 'tide-snap', 'thorn-lash',
  'pebble-toss', 'ashen-ward', 'static-veil', 'sap-mend', 'gale-step',
  'ember-breath', 'briar-armor',
];

export const BOSSES = [
  { name: 'Pell the Puddlewing', title: 'Duel 1 · a soggy young tide-drake', element: 'tide',  hp: 42,  attack: 7,  face: '🐲', hue: 205, taunt: '“Mind the puddles, keeper!”' },
  { name: 'Bramblemaw',          title: 'Duel 2 · thorn-jaw of the hedgerow', element: 'thorn', hp: 58,  attack: 9,  face: '🦎', hue: 130, taunt: '“My hedge bites back.”' },
  { name: 'Vexalune Stormcoil',  title: 'Duel 3 · she who nests in thunder', element: 'storm', hp: 76,  attack: 11, face: '🐉', hue: 265, taunt: '“Count the seconds after lightning.”' },
  { name: 'Old Graniteback',     title: 'Duel 4 · a mountain that learned cards', element: 'stone', hp: 98, attack: 13, face: '🦕', hue: 35, taunt: '“Patience. Then avalanche.”' },
  { name: 'Searmother Ignivar',  title: 'Final duel · mother of every cinder', element: 'flame', hp: 124, attack: 16, face: '🔥', hue: 12, taunt: '“Show me a hand worth burning.”' },
];

export function cardById(id) {
  return CARD_POOL.find((c) => c.id === id);
}
