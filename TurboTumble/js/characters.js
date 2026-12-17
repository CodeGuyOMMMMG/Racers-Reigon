/* ============================================================
   Turbo Tumble - characters, car parts and stat maths
   ============================================================ */

const CHARACTERS = [
  { id: 'ruby',  name: 'Ruby',  desc: 'Red-hot racer',      color: '#ff4d6d', accent: '#ffd166', skin: '#ffd7b0', stats: { speed: 4, accel: 3, handling: 2 } },
  { id: 'bolt',  name: 'Bolt',  desc: 'Electric speedster', color: '#ffb703', accent: '#fb8500', skin: '#e8b48a', stats: { speed: 3, accel: 4, handling: 2 } },
  { id: 'mint',  name: 'Mint',  desc: 'Cool and calm',      color: '#2ec4b6', accent: '#cbf3f0', skin: '#ffd7b0', stats: { speed: 2, accel: 3, handling: 4 } },
  { id: 'grape', name: 'Grape', desc: 'Purple power',       color: '#9b5de5', accent: '#f15bb5', skin: '#d9a066', stats: { speed: 3, accel: 2, handling: 4 } },
  { id: 'sunny', name: 'Sunny', desc: 'Always smiling',     color: '#f9c74f', accent: '#f9844a', skin: '#ffd7b0', stats: { speed: 3, accel: 3, handling: 3 } },
  { id: 'frost', name: 'Frost', desc: 'Ice in the veins',   color: '#4cc9f0', accent: '#a9def9', skin: '#f2d5c0', stats: { speed: 4, accel: 2, handling: 3 } },
  { id: 'pixel', name: 'Pixel', desc: 'Retro legend',       color: '#f72585', accent: '#4cc9f0', skin: '#c98e5a', stats: { speed: 2, accel: 4, handling: 3 } },
  { id: 'shadow', name: 'Shadow', desc: 'Mysterious drifter', color: '#6c757d', accent: '#adb5bd', skin: '#b07b4f', stats: { speed: 4, accel: 3, handling: 3 } },
];

const BODIES = [
  { id: 'bug',   name: 'Bumble',  desc: 'Chunky & quick off the line', shape: 'bug',   stats: { speed: 2, accel: 5, handling: 3 } },
  { id: 'gt',    name: 'GT',      desc: 'Balanced all-rounder',        shape: 'gt',    stats: { speed: 4, accel: 3, handling: 3 } },
  { id: 'arrow', name: 'Arrow',   desc: 'Top-speed monster',           shape: 'arrow', stats: { speed: 5, accel: 2, handling: 2 } },
];

const WHEELS = [
  { id: 'street', name: 'Street',  desc: 'All-purpose rubber', color: '#343a40', stats: { speed: 2, accel: 2, handling: 3 } },
  { id: 'grip',   name: 'Grippy',  desc: 'Sticks to the road', color: '#1d3557', stats: { speed: 1, accel: 1, handling: 5 } },
  { id: 'slick',  name: 'Slick',   desc: 'Built for speed',    color: '#212529', stats: { speed: 4, accel: 2, handling: 1 } },
];

const PAINTS = [
  { id: 'cherry',    name: 'Cherry',    color: '#ff4d6d' },
  { id: 'sunshine',  name: 'Sunshine',  color: '#ffd166' },
  { id: 'mint',      name: 'Mint',      color: '#2ec4b6' },
  { id: 'sky',       name: 'Sky',       color: '#4cc9f0' },
  { id: 'grape',     name: 'Grape',     color: '#9b5de5' },
  { id: 'lime',      name: 'Lime',      color: '#a7c957' },
  { id: 'tangerine', name: 'Tangerine', color: '#f9844a' },
  { id: 'snow',      name: 'Snow',      color: '#f1faee' },
];

function defaultSelection(playerIndex = 0) {
  if (playerIndex === 0) {
    return { char: 0, body: 1, wheels: 0, paint: 0 };
  }
  return { char: 5, body: 0, wheels: 1, paint: 3 };
}

function randomSelection() {
  return {
    char: U.randInt(0, CHARACTERS.length - 1),
    body: U.randInt(0, BODIES.length - 1),
    wheels: U.randInt(0, WHEELS.length - 1),
    paint: U.randInt(0, PAINTS.length - 1),
  };
}

function buildKartConfig(sel) {
  const ch = CHARACTERS[sel.char % CHARACTERS.length];
  const body = BODIES[sel.body % BODIES.length];
  const wheels = WHEELS[sel.wheels % WHEELS.length];
  const paint = PAINTS[sel.paint % PAINTS.length];

  const total = {
    speed: ch.stats.speed + body.stats.speed + wheels.stats.speed,
    accel: ch.stats.accel + body.stats.accel + wheels.stats.accel,
    handling: ch.stats.handling + body.stats.handling + wheels.stats.handling,
  };

  return {
    char: ch,
    body,
    wheels,
    paint,
    totals: total,
    speedMul: 0.92 + total.speed * 0.012,
    accelMul: 0.80 + total.accel * 0.030,
    turnMul: 0.80 + total.handling * 0.030,
  };
}
