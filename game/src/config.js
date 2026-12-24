// Neon Nomads — world constants, palette and tuning.
// One clear job: every number the rest of the game agrees on lives here.

export const WORLD_SIZE = 3600; // the desert is a 3600 x 3600 square, crossed on foot or by hoverbike
export const WORLD_SEED = 20261224; // fixed seed: the same desert every visit
export const RELIC_TOTAL = 7;
export const SCRAP_TOTAL = 26;
export const BIKE_PAD_TOTAL = 3;
export const RIVAL_TOTAL = 3;

export const PLAYER_RADIUS = 15;
export const PLAYER_FOOT_SPEED = 185; // px per second on foot
export const PLAYER_BIKE_SPEED = 385; // px per second on the hoverbike
export const PLAYER_ACCEL = 900; // how fast movement builds up — movement has weight
export const PLAYER_FRICTION = 5.2; // velocity decay per second when no key is held
export const PLAYER_MAX_HEALTH = 100;
export const DUEL_LOSS_DAMAGE = 15;
export const DUEL_RANGE = 34; // a rival this close starts a duel
export const PICKUP_RANGE = 34;

export const CRAFT_COST = { pulse: 3, shield: 4, boost: 2 };
export const PULSE_DURATION = 20; // seconds the relics stay revealed on the map
export const BOOST_DURATION = 3; // seconds of burst speed
export const BOOST_MULTIPLIER = 1.9;
export const SCORE = { relic: 200, scrap: 10, duelWin: 150, landmark: 50, craft: 25 };

export const PALETTE = {
  skyTop: '#0b0630',
  skyMid: '#170b45',
  ground: '#1a0f38',
  duneLight: '#241447',
  duneDark: '#120a2a',
  grid: 'rgba(120, 220, 255, 0.05)',
  route: '#39e6ff',
  player: '#39e6ff',
  playerBike: '#2affc4',
  relic: '#ffd94d',
  scrap: '#ffb347',
  rival: '#ff3df0',
  text: '#eaf6ff',
};

// The seven landmarks of the desert, in the order the glowing route visits them.
export const LANDMARK_DEFS = [
  { id: 'spire', name: 'Neon Spire', x: 1800, y: 640, radius: 150, color: '#39e6ff',
    blurb: 'A tower of frozen lightning. The Spire hums the desert awake.' },
  { id: 'gate', name: 'Dune Gate', x: 2920, y: 1180, radius: 140, color: '#ffb347',
    blurb: 'Two amber arches. Every nomad passes through; few pass back the same.' },
  { id: 'bazaar', name: 'Rust Bazaar', x: 2430, y: 2380, radius: 160, color: '#ff8a3d',
    blurb: 'Stalls of salvaged chrome. Scrap changes hands here, and so do rumours.' },
  { id: 'satellite', name: 'Crashed Satellite', x: 3010, y: 2960, radius: 130, color: '#b78cff',
    blurb: 'A fallen star that still dreams in violet. Its dish points home.' },
  { id: 'oasis', name: 'Mirage Oasis', x: 880, y: 2720, radius: 150, color: '#2affc4',
    blurb: 'Cool water that may or may not be real. Nomads drink anyway.' },
  { id: 'arcade', name: 'Sunken Arcade', x: 660, y: 1480, radius: 150, color: '#ff3df0',
    blurb: 'A drowned hall of games. The machines still blink their high scores.' },
  { id: 'canyon', name: 'Glow Canyon', x: 1420, y: 2050, radius: 170, color: '#8dff5a',
    blurb: 'A crack in the world, lit from below by something patient.' },
];

export const RIVAL_DEFS = [
  { id: 'vex', name: 'Vex', color: '#ff3df0', home: 'arcade', taunt: 'Vex laughs: "Those relics were mine first, drifter."' },
  { id: 'marlow', name: 'Marlow', color: '#ffb347', home: 'bazaar', taunt: 'Marlow drawls: "Hand over the scrap and walk away, friend."' },
  { id: 'kite', name: 'Kite', color: '#b78cff', home: 'canyon', taunt: 'Kite whispers: "The canyon remembers every thief, little nomad."' },
];

export const PLAYER_SPAWN = { x: 1800, y: 3100 };
