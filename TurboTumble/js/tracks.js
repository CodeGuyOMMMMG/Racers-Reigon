/* ============================================================
   Turbo Tumble - track definitions, geometry & baked artwork
   ============================================================ */

const TRACK_THEMES = {
  sunset: {
    label: 'Sunset',
    bg: '#e9a94c', ground: '#79c25b', ground2: '#63ad48', ground3: '#a6dd7a',
    track: '#4a4e69', trackDark: '#34374d', line: '#ffe8b0',
    curbA: '#ff595e', curbB: '#fff8e7',
    decor: 'sunset', accent: '#ff9f1c', dust: '#c8b26a', pattern: 'grass',
  },
  candy: {
    label: 'Candy',
    bg: '#ffb3d9', ground: '#ffd6ea', ground2: '#ffc0df', ground3: '#fff0f8',
    track: '#7d6bb8', trackDark: '#65559c', line: '#fff3fa',
    curbA: '#ff4d9d', curbB: '#fff8e7',
    decor: 'candy', accent: '#ff4d9d', dust: '#ff9ecb', pattern: 'candy',
  },
  neon: {
    label: 'Neon',
    bg: '#11142b', ground: '#1b2044', ground2: '#232a56', ground3: '#2c3568',
    track: '#2b3054', trackDark: '#20243f', line: '#4cc9f0',
    curbA: '#f72585', curbB: '#4cc9f0',
    decor: 'neon', accent: '#4cc9f0', dust: '#7b7bd1', pattern: 'grid',
  },
  frost: {
    label: 'Frost',
    bg: '#d7ecf7', ground: '#eaf6fc', ground2: '#d9edf7', ground3: '#ffffff',
    track: '#6b8fb5', trackDark: '#56779a', line: '#eaf6ff',
    curbA: '#4cc9f0', curbB: '#ffffff',
    decor: 'frost', accent: '#4cc9f0', dust: '#ffffff', pattern: 'snow',
  },
  desert: {
    label: 'Desert',
    bg: '#e8b662', ground: '#e6c07b', ground2: '#d8ae63', ground3: '#f4dda3',
    track: '#6b5f52', trackDark: '#574d42', line: '#fff1cc',
    curbA: '#e76f51', curbB: '#fff4d6',
    decor: 'desert', accent: '#f4a261', dust: '#f0d59b', pattern: 'sand',
  },
  jungle: {
    label: 'Jungle',
    bg: '#3f7a34', ground: '#4c8a3c', ground2: '#3d7330', ground3: '#6cae52',
    track: '#5c5244', trackDark: '#4a4236', line: '#ffe9b8',
    curbA: '#ffb703', curbB: '#fff8e7',
    decor: 'jungle', accent: '#80ed99', dust: '#8a6f4d', pattern: 'jungle',
  },
  lava: {
    label: 'Lava',
    bg: '#2a1220', ground: '#2d1822', ground2: '#3d1d26', ground3: '#55282c',
    track: '#2b2733', trackDark: '#211e29', line: '#ff9f1c',
    curbA: '#ff6b35', curbB: '#ffd166',
    decor: 'lava', accent: '#ff6b35', dust: '#5a2a24', pattern: 'lava',
  },
  city: {
    label: 'City',
    bg: '#5d6673', ground: '#767f8a', ground2: '#626a75', ground3: '#8d96a1',
    track: '#33363f', trackDark: '#272a31', line: '#f1faee',
    curbA: '#f72585', curbB: '#4cc9f0',
    decor: 'city', accent: '#4cc9f0', dust: '#aab2bd', pattern: 'city',
  },
};

const SURFACES = {
  asphalt: { label: 'Asphalt', grip: 3.3, speed: 1.0, accel: 1.0 },
  sugar: { label: 'Sugar', grip: 4.0, speed: 1.0, accel: 1.0 },
  light: { label: 'Light Road', grip: 3.0, speed: 1.02, accel: 1.05 },
  ice: { label: 'Ice', grip: 1.15, speed: 1.03, accel: 0.9 },
  sand: { label: 'Sand', grip: 2.1, speed: 0.92, accel: 0.95 },
  dirt: { label: 'Dirt', grip: 2.5, speed: 0.9, accel: 0.95 },
};

/* A race-circuit loop: an ellipse shaped by a few smooth harmonics and
   local "bays", then sheared and rotated so it doesn't read as a ball.
   Radius stays positive and single-valued per angle, so it can't cross itself. */
function circuitPoints(cx, cy, rx, ry, opts = {}) {
  const n = opts.n || 22;
  const base = opts.base == null ? 0.9 : opts.base;
  const waves = opts.waves || [];
  const bays = opts.bays || [];
  const shear = opts.shear || 0;
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * U.TAU;
    let f = base;
    for (const [k, amp, phase] of waves) f += amp * Math.sin(k * a + phase);
    for (const b of bays) {
      const d = Math.abs((((a - b.a + Math.PI) % U.TAU) + U.TAU) % U.TAU - Math.PI);
      f += b.amp * Math.exp(-(d * d) / (2 * b.w * b.w));
    }
    let x = cx + Math.cos(a) * rx * f;
    const y = cy + Math.sin(a) * ry * f;
    x += (y - cy) * shear;
    pts.push([Math.round(x), Math.round(y)]);
  }

  // start the lap on the straightest control point
  let best = 0, bestScore = Infinity;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n];
    const a1 = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]);
    const a2 = Math.atan2(p2[1] - p1[1], p2[0] - p1[0]);
    const d = Math.abs(((a2 - a1 + Math.PI) % U.TAU + U.TAU) % U.TAU - Math.PI);
    if (d < bestScore) { bestScore = d; best = i; }
  }
  return pts.slice(best).concat(pts.slice(0, best));
}

const TRACK_DEFS = [
  {
    id: 'sunset', name: 'Sunset Speedway',
    blurb: 'Golden-hour circuit with flowing esses and a long coast straight.',
    theme: 'sunset', surface: 'asphalt', difficulty: 1, width: 390,
    points: circuitPoints(2900, 2250, 2500, 1450, { n: 20, base: 0.92, waves: [[2, 0.08, 0.4], [3, 0.04, 2.2]], bays: [{ a: 0.6, amp: -0.34, w: 0.24 }], shear: 0.18 }),
    boostPads: [{ t: 0.10, off: 0 }, { t: 0.28, off: -0.45 }, { t: 0.47, off: 0.45 }, { t: 0.66, off: 0 }, { t: 0.85, off: -0.4 }],
  },
  {
    id: 'candy', name: 'Candy Canyon',
    blurb: 'Sticky sugar tarmac through giant lollipops and gumdrop hills.',
    theme: 'candy', surface: 'sugar', difficulty: 2, width: 370,
    points: circuitPoints(2900, 2250, 2400, 1600, { n: 22, base: 0.90, waves: [[2, 0.12, 1.2], [3, 0.05, 0]], bays: [{ a: 2.2, amp: 0.16, w: 0.3 }, { a: 5.2, amp: -0.3, w: 0.22 }], shear: -0.15 }),
    boostPads: [{ t: 0.08, off: 0.4 }, { t: 0.24, off: -0.4 }, { t: 0.42, off: 0 }, { t: 0.60, off: 0.42 }, { t: 0.79, off: -0.42 }, { t: 0.93, off: 0 }],
  },
  {
    id: 'neon', name: 'Neon Nights',
    blurb: 'Glowing downtown loop with tight technical switchbacks.',
    theme: 'neon', surface: 'light', difficulty: 3, width: 350,
    points: circuitPoints(2900, 2250, 2600, 1350, { n: 24, base: 0.88, waves: [[2, 0.10, 0.2], [4, 0.05, 1.5]], bays: [{ a: 1.2, amp: -0.3, w: 0.2 }, { a: 4.2, amp: -0.25, w: 0.2 }], shear: 0.12 }),
    boostPads: [{ t: 0.06, off: 0 }, { t: 0.22, off: 0.42 }, { t: 0.40, off: -0.42 }, { t: 0.58, off: 0.4 }, { t: 0.76, off: -0.4 }, { t: 0.91, off: 0 }],
  },
  {
    id: 'frost', name: 'Frosty Peaks',
    blurb: 'A slippery ice pass through snowy pines. Brake early!',
    theme: 'frost', surface: 'ice', difficulty: 3, width: 380,
    points: circuitPoints(2900, 2250, 2450, 1550, { n: 22, base: 0.91, waves: [[3, 0.08, 1.8], [2, 0.06, 3.4]], bays: [{ a: 3.4, amp: -0.28, w: 0.26 }, { a: 0.2, amp: 0.1, w: 0.2 }], shear: -0.2 }),
    boostPads: [{ t: 0.12, off: -0.42 }, { t: 0.30, off: 0.42 }, { t: 0.48, off: 0 }, { t: 0.67, off: -0.4 }, { t: 0.86, off: 0.4 }],
  },
  {
    id: 'desert', name: 'Dune Dash',
    blurb: 'Loose sand, cacti and sun-bleached hairpins.',
    theme: 'desert', surface: 'sand', difficulty: 2, width: 400,
    points: circuitPoints(2900, 2250, 2550, 1450, { n: 24, base: 0.90, waves: [[2, 0.09, 0.8], [3, 0.05, 2.6]], bays: [{ a: 4.8, amp: -0.33, w: 0.24 }, { a: 1.6, amp: -0.15, w: 0.25 }], shear: 0.22 }),
    boostPads: [{ t: 0.14, off: 0 }, { t: 0.33, off: 0.45 }, { t: 0.52, off: -0.45 }, { t: 0.71, off: 0.3 }, { t: 0.90, off: 0 }],
  },
  {
    id: 'jungle', name: 'Jungle Jam',
    blurb: 'A muddy rainforest run buried in vines and palm trees.',
    theme: 'jungle', surface: 'dirt', difficulty: 2, width: 370,
    points: circuitPoints(2900, 2250, 2500, 1500, { n: 26, base: 0.89, waves: [[3, 0.09, 2.2], [2, 0.07, 0.4]], bays: [{ a: 0.9, amp: -0.26, w: 0.22 }, { a: 3.9, amp: -0.22, w: 0.24 }], shear: -0.1 }),
    boostPads: [{ t: 0.07, off: 0.4 }, { t: 0.25, off: 0 }, { t: 0.44, off: -0.4 }, { t: 0.63, off: 0.4 }, { t: 0.82, off: -0.2 }],
  },
  {
    id: 'lava', name: 'Volcano Rush',
    blurb: 'A smoking caldera circuit lined with molten rock.',
    theme: 'lava', surface: 'asphalt', difficulty: 3, width: 360,
    points: circuitPoints(2900, 2250, 2650, 1400, { n: 22, base: 0.87, waves: [[2, 0.11, 2.8], [3, 0.06, 0.6]], bays: [{ a: 2.8, amp: -0.32, w: 0.2 }, { a: 5.8, amp: -0.2, w: 0.25 }], shear: 0.08 }),
    boostPads: [{ t: 0.09, off: 0 }, { t: 0.27, off: 0.42 }, { t: 0.46, off: -0.42 }, { t: 0.65, off: 0 }, { t: 0.84, off: 0.42 }],
  },
  {
    id: 'city', name: 'Downtown Drift',
    blurb: 'Concrete canyons, billboards and a tricky fountain roundabout.',
    theme: 'city', surface: 'asphalt', difficulty: 2, width: 370,
    points: circuitPoints(2900, 2250, 2450, 1550, { n: 26, base: 0.90, waves: [[4, 0.06, 0.9], [2, 0.08, 2.4]], bays: [{ a: 1.8, amp: -0.27, w: 0.2 }, { a: 4.4, amp: 0.12, w: 0.18 }, { a: 5.6, amp: -0.22, w: 0.22 }], shear: -0.12 }),
    boostPads: [{ t: 0.11, off: 0.42 }, { t: 0.29, off: -0.42 }, { t: 0.48, off: 0 }, { t: 0.66, off: 0.42 }, { t: 0.85, off: -0.3 }],
  },
  {
    id: 'piquet', name: 'Brasília Blitz',
    blurb: 'A long South American sweep with fast power sections.',
    theme: 'jungle', surface: 'dirt', difficulty: 1, width: CIRCUIT_DATA.piquet.width,
    points: CIRCUIT_DATA.piquet.points,
    boostPads: [{ t: 0.12, off: 0 }, { t: 0.3, off: -0.4 }, { t: 0.5, off: 0.4 }, { t: 0.7, off: 0 }, { t: 0.88, off: 0.3 }],
  },
  {
    id: 'mugello', name: 'Mugello Meltdown',
    blurb: 'Rolling Tuscan curves and one very long main straight.',
    theme: 'sunset', surface: 'asphalt', difficulty: 1, width: CIRCUIT_DATA.mugello.width,
    points: CIRCUIT_DATA.mugello.points,
    boostPads: [{ t: 0.1, off: 0.4 }, { t: 0.28, off: 0 }, { t: 0.46, off: -0.4 }, { t: 0.64, off: 0 }, { t: 0.84, off: 0.4 }],
  },
  {
    id: 'watkins', name: 'Glen Gust',
    blurb: 'A classic American road course through autumn woodland.',
    theme: 'frost', surface: 'asphalt', difficulty: 2, width: CIRCUIT_DATA.watkins.width,
    points: CIRCUIT_DATA.watkins.points,
    boostPads: [{ t: 0.14, off: 0 }, { t: 0.34, off: 0.4 }, { t: 0.52, off: -0.4 }, { t: 0.72, off: 0 }, { t: 0.9, off: -0.3 }],
  },
  {
    id: 'galvez', name: 'Buenos Aires Burn',
    blurb: 'Wide city circuit with stop-and-go corners and a huge straight.',
    theme: 'city', surface: 'asphalt', difficulty: 1, width: CIRCUIT_DATA.galvez.width,
    points: CIRCUIT_DATA.galvez.points,
    boostPads: [{ t: 0.1, off: -0.4 }, { t: 0.3, off: 0.4 }, { t: 0.48, off: 0 }, { t: 0.68, off: -0.4 }, { t: 0.86, off: 0.4 }],
  },
  {
    id: 'zandvoort', name: 'Dune Drift',
    blurb: 'Seaside sand, blind crests and banked candy-coloured corners.',
    theme: 'candy', surface: 'sugar', difficulty: 2, width: CIRCUIT_DATA.zandvoort.width,
    points: CIRCUIT_DATA.zandvoort.points,
    boostPads: [{ t: 0.08, off: 0 }, { t: 0.26, off: -0.4 }, { t: 0.44, off: 0.4 }, { t: 0.62, off: 0 }, { t: 0.8, off: -0.4 }, { t: 0.94, off: 0.3 }],
  },
  {
    id: 'interlagos', name: 'São Paulo Samba',
    blurb: 'A counter-clockwise classic with a twisty infield and a long main straight.',
    theme: 'city', surface: 'asphalt', difficulty: 2, width: CIRCUIT_DATA.interlagos.width,
    points: CIRCUIT_DATA.interlagos.points,
    boostPads: [{ t: 0.11, off: 0.4 }, { t: 0.3, off: 0 }, { t: 0.5, off: -0.4 }, { t: 0.7, off: 0.4 }, { t: 0.88, off: 0 }],
  },
  {
    id: 'estoril', name: 'Estoril Echo',
    blurb: 'Portugal’s old-school rollercoaster with a famously long final bend.',
    theme: 'sunset', surface: 'asphalt', difficulty: 2, width: CIRCUIT_DATA.estoril.width,
    points: CIRCUIT_DATA.estoril.points,
    boostPads: [{ t: 0.09, off: 0 }, { t: 0.27, off: 0.4 }, { t: 0.45, off: -0.4 }, { t: 0.66, off: 0 }, { t: 0.85, off: 0.4 }],
  },
  {
    id: 'losail', name: 'Desert Diamond',
    blurb: 'Floodlit desert speed with wide, flowing curves.',
    theme: 'desert', surface: 'sand', difficulty: 1, width: CIRCUIT_DATA.losail.width,
    points: CIRCUIT_DATA.losail.points,
    boostPads: [{ t: 0.12, off: -0.4 }, { t: 0.31, off: 0.4 }, { t: 0.5, off: 0 }, { t: 0.7, off: -0.4 }, { t: 0.88, off: 0.4 }],
  },
  {
    id: 'kyalami', name: 'Kyalami Kick',
    blurb: 'High-altitude South African sweepers with a fast final corner.',
    theme: 'lava', surface: 'asphalt', difficulty: 2, width: CIRCUIT_DATA.kyalami.width,
    points: CIRCUIT_DATA.kyalami.points,
    boostPads: [{ t: 0.1, off: 0.4 }, { t: 0.29, off: -0.4 }, { t: 0.48, off: 0 }, { t: 0.67, off: 0.4 }, { t: 0.86, off: -0.3 }],
  },
  {
    id: 'indy', name: 'Indy Lights',
    blurb: 'An American superspeedway loop under neon lights.',
    theme: 'neon', surface: 'light', difficulty: 2, width: CIRCUIT_DATA.indy.width,
    points: CIRCUIT_DATA.indy.points,
    boostPads: [{ t: 0.08, off: 0 }, { t: 0.26, off: -0.4 }, { t: 0.46, off: 0.4 }, { t: 0.66, off: 0 }, { t: 0.85, off: -0.4 }],
  },
];

/* ------------------------------------------------------------
   Geometry
   ------------------------------------------------------------ */
function catmullRomClosed(cp, samples) {
  const out = [];
  const n = cp.length;
  for (let i = 0; i < n; i++) {
    const p0 = cp[(i - 1 + n) % n];
    const p1 = cp[i];
    const p2 = cp[(i + 1) % n];
    const p3 = cp[(i + 2) % n];
    for (let s = 0; s < samples; s++) {
      const t = s / samples;
      const t2 = t * t, t3 = t2 * t;
      const f = (a, b, c, d) =>
        0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push({ x: f(p0[0], p1[0], p2[0], p3[0]), y: f(p0[1], p1[1], p2[1], p3[1]) });
    }
  }
  out.push({ x: out[0].x, y: out[0].y });
  return out;
}

function buildTrackGeometry(def) {
  const pts = catmullRomClosed(def.points, 14);
  const cum = [0];
  for (let i = 1; i < pts.length; i++) {
    cum.push(cum[i - 1] + U.dist(pts[i - 1].x, pts[i - 1].y, pts[i].x, pts[i].y));
  }
  const length = cum[cum.length - 1];

  const nearest = (x, y) => {
    let bestD2 = Infinity, bestSeg = 0, bestT = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      const abx = b.x - a.x, aby = b.y - a.y;
      const len2 = abx * abx + aby * aby;
      let tt = len2 > 0 ? ((x - a.x) * abx + (y - a.y) * aby) / len2 : 0;
      tt = U.clamp(tt, 0, 1);
      const dx = x - (a.x + abx * tt);
      const dy = y - (a.y + aby * tt);
      const d2 = dx * dx + dy * dy;
      if (d2 < bestD2) { bestD2 = d2; bestSeg = i; bestT = tt; }
    }
    const a = pts[bestSeg], b = pts[bestSeg + 1];
    const segLen = U.dist(a.x, a.y, b.x, b.y) || 1;
    const t = ((cum[bestSeg] + bestT * segLen) / length) % 1;
    const tx = (b.x - a.x) / segLen, ty = (b.y - a.y) / segLen;
    return {
      t, dist: Math.sqrt(bestD2), seg: bestSeg,
      x: a.x + (b.x - a.x) * bestT,
      y: a.y + (b.y - a.y) * bestT,
      tx, ty,
    };
  };

  const pointAt = (t) => {
    t = ((t % 1) + 1) % 1;
    const d = t * length;
    let lo = 0, hi = pts.length - 1;
    while (lo < hi - 1) {
      const mid = (lo + hi) >> 1;
      if (cum[mid] <= d) lo = mid; else hi = mid;
    }
    const a = pts[lo], b = pts[lo + 1];
    const segLen = cum[lo + 1] - cum[lo] || 1;
    const tt = U.clamp((d - cum[lo]) / segLen, 0, 1);
    const angle = Math.atan2(b.y - a.y, b.x - a.x);
    return {
      x: U.lerp(a.x, b.x, tt),
      y: U.lerp(a.y, b.y, tt),
      angle,
      nx: -Math.sin(angle),
      ny: Math.cos(angle),
    };
  };

  return { pts, cum, length, nearest, pointAt };
}

function trackLaps(def, length) {
  return def.laps || (length > 12500 ? 2 : 3);
}

/* ------------------------------------------------------------
   Baking helpers
   ------------------------------------------------------------ */
function tracePath(ctx, pts, from = 0, to = pts.length - 1) {
  ctx.beginPath();
  ctx.moveTo(pts[from].x, pts[from].y);
  for (let i = from + 1; i <= to; i++) ctx.lineTo(pts[i].x, pts[i].y);
}

function drawTrackSurface(ctx, pts, width, theme) {
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  tracePath(ctx, pts);
  ctx.lineWidth = width + 40;
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.stroke();

  tracePath(ctx, pts);
  ctx.lineWidth = width + 32;
  ctx.strokeStyle = theme.curbB;
  ctx.stroke();

  ctx.lineCap = 'butt';
  for (let i = 0; i < pts.length - 1; i += 10) {
    tracePath(ctx, pts, i, Math.min(i + 10, pts.length - 1));
    ctx.lineWidth = width + 32;
    ctx.strokeStyle = theme.curbA;
    ctx.stroke();
  }
  ctx.lineCap = 'round';

  tracePath(ctx, pts);
  ctx.lineWidth = width;
  ctx.strokeStyle = theme.track;
  ctx.stroke();

  tracePath(ctx, pts);
  ctx.lineWidth = width - 18;
  ctx.strokeStyle = 'rgba(255,255,255,0.035)';
  ctx.stroke();

  tracePath(ctx, pts);
  ctx.lineWidth = Math.max(30, width - 110);
  ctx.strokeStyle = 'rgba(0,0,0,0.05)';
  ctx.stroke();

  tracePath(ctx, pts);
  ctx.lineWidth = width - 12;
  ctx.strokeStyle = U.rgba(theme.line, 0.30);
  ctx.stroke();
  tracePath(ctx, pts);
  ctx.lineWidth = width - 21;
  ctx.strokeStyle = theme.track;
  ctx.stroke();

  const rng = U.mulberry32(1337);
  for (let i = 0; i < 900; i++) {
    const t = rng();
    const p = TRACK_TMP.pointAt(t);
    const off = (rng() * 2 - 1) * (width / 2 - 28);
    const x = p.x + p.nx * off;
    const y = p.y + p.ny * off;
    ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.06)';
    ctx.beginPath();
    ctx.ellipse(x, y, 1.5 + rng() * 5, 1 + rng() * 2.5, rng() * Math.PI, 0, U.TAU);
    ctx.fill();
  }

  for (let t = 0; t < 1; t += 0.0016) {
    const a = TRACK_TMP.pointAt(t);
    const b = TRACK_TMP.pointAt(t + 0.0016);
    const curv = Math.abs(U.angleDiff(b.angle, a.angle));
    if (curv < 0.05) continue;
    for (const offF of [-0.62, -0.46, 0.46, 0.62]) {
      const off = offF * width / 2;
      ctx.beginPath();
      ctx.moveTo(a.x + a.nx * off, a.y + a.ny * off);
      ctx.lineTo(b.x + b.nx * off, b.y + b.ny * off);
      ctx.lineWidth = 5;
      ctx.strokeStyle = 'rgba(16,19,31,0.10)';
      ctx.stroke();
    }
  }

  ctx.setLineDash([30, 34]);
  tracePath(ctx, pts);
  ctx.lineWidth = 5;
  ctx.strokeStyle = U.rgba(theme.line, 0.55);
  ctx.stroke();
  ctx.setLineDash([]);

  for (const t of [0.22, 0.46, 0.70, 0.94]) {
    const p = TRACK_TMP.pointAt(t);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);
    ctx.strokeStyle = 'rgba(255,255,255,0.24)';
    ctx.lineWidth = 7;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    for (let k = 0; k < 2; k++) {
      ctx.beginPath();
      ctx.moveTo(-18 + k * 18, -16);
      ctx.lineTo(2 + k * 18, 0);
      ctx.lineTo(-18 + k * 18, 16);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawStartLine(ctx, track) {
  const p = track.pointAt(0);
  const width = track.width;
  const cell = 26;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle);

  const cols = Math.floor(width / cell);
  const across = cols * cell;
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(-cell - 3, -across / 2 - 3, cell * 2 + 6, across + 6);

  for (let row = 0; row < 2; row++) {
    for (let c = 0; c < cols; c++) {
      const y = -across / 2 + c * cell;
      const x = row * cell - cell;
      ctx.fillStyle = (row + c) % 2 === 0 ? '#fffdf5' : '#1b1d2b';
      ctx.fillRect(x, y, cell, cell);
    }
  }
  ctx.restore();
}

function drawBoostPad(ctx, x, y, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  const g = ctx.createRadialGradient(0, 0, 6, 0, 0, 78);
  g.addColorStop(0, 'rgba(255,209,102,0.35)');
  g.addColorStop(1, 'rgba(255,209,102,0)');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(0, 0, 78, 52, 0, 0, U.TAU); ctx.fill();

  U.roundRect(ctx, -58, -31, 116, 62, 16);
  ctx.fillStyle = 'rgba(20,22,40,0.8)';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#ffd166';
  ctx.stroke();

  for (let i = 0; i < 3; i++) {
    const xx = -26 + i * 26;
    ctx.beginPath();
    ctx.moveTo(xx - 21, -15);
    ctx.lineTo(xx, 0);
    ctx.lineTo(xx - 21, 15);
    ctx.strokeStyle = i === 2 ? '#ff9f1c' : '#ffd166';
    ctx.lineWidth = 10;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.stroke();
  }
  ctx.restore();
}

function drawGuardrail(ctx, track, rail) {
  const theme = track.theme;
  const steps = Math.max(8, Math.round(((rail.to - rail.from) * track.length) / 18));
  const off = rail.side * (track.width / 2 + 10);
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const t = rail.from + (rail.to - rail.from) * (i / steps);
    const p = track.pointAt(t);
    pts.push({ x: p.x + p.nx * off, y: p.y + p.ny * off, angle: p.angle });
  }

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  tracePath(ctx, pts);
  ctx.lineWidth = 24;
  ctx.strokeStyle = 'rgba(0,0,0,0.20)';
  ctx.stroke();

  tracePath(ctx, pts);
  ctx.lineWidth = 8;
  ctx.strokeStyle = theme.curbA;
  ctx.stroke();

  // stacked tyre barrier
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    ctx.beginPath(); ctx.arc(p.x, p.y, 12.5, 0, U.TAU);
    ctx.fillStyle = '#1b1d24'; ctx.fill();
    ctx.beginPath(); ctx.arc(p.x, p.y, 8, 0, U.TAU);
    ctx.fillStyle = '#2c3140'; ctx.fill();
    ctx.beginPath(); ctx.arc(p.x, p.y, 3.6, 0, U.TAU);
    ctx.fillStyle = '#14161d'; ctx.fill();
    ctx.beginPath(); ctx.arc(p.x, p.y, 10, -2.6, -1.1);
    ctx.strokeStyle = 'rgba(255,255,255,0.20)';
    ctx.lineWidth = 2;
    ctx.stroke();
    if (i % 7 === 0) {
      ctx.beginPath(); ctx.arc(p.x, p.y, 10, 0, U.TAU);
      ctx.strokeStyle = theme.curbB;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
  ctx.restore();
}

/* Find the sharpest corners and put guardrails on their outside edge. */
function computeGuardrails(track) {
  const samples = 360;
  const step = 1 / samples;
  const ds = track.length * step;
  const radii = [];
  for (let i = 0; i < samples; i++) {
    const t = i / samples;
    const a = track.pointAt(t);
    const b = track.pointAt(t + step);
    const dTheta = Math.abs(U.angleDiff(b.angle, a.angle));
    radii.push(dTheta > 1e-4 ? ds / dTheta : 1e9);
  }

  // smooth circularly so corners become coherent stretches
  const win = 6;
  const smooth = new Array(samples);
  for (let i = 0; i < samples; i++) {
    let sum = 0;
    for (let k = -win; k <= win; k++) sum += radii[(i + k + samples) % samples];
    smooth[i] = sum / (win * 2 + 1);
  }

  const sorted = [...smooth].sort((a, b) => a - b);
  const threshold = sorted[Math.floor(samples * 0.22)];

  const raw = [];
  let cur = null;
  for (let i = 0; i < samples; i++) {
    if (smooth[i] <= threshold) {
      if (!cur) cur = { from: i / samples, to: (i + 1) / samples };
      else cur.to = (i + 1) / samples;
    } else if (cur) {
      raw.push(cur);
      cur = null;
    }
  }
  if (cur) raw.push(cur);

  const merged = [];
  for (const r of raw) {
    const last = merged[merged.length - 1];
    if (last && r.from - last.to < 0.015) last.to = r.to;
    else merged.push({ from: r.from, to: r.to });
  }
  const rails = merged.filter((r) => r.to - r.from > 0.02);

  for (const r of rails) {
    r.from = Math.max(0, r.from - 0.004);
    r.to = Math.min(1, r.to + 0.004);
    const midT = (r.from + r.to) / 2;
    const a1 = track.pointAt(midT - 0.008);
    const a2 = track.pointAt(midT + 0.008);
    const turn = U.angleDiff(a2.angle, a1.angle);
    // outside of the curve is opposite the turn direction
    r.side = turn > 0 ? -1 : 1;
  }
  return rails;
}

function drawGrandstand(ctx, x, y, angle, theme) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);

  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  U.roundRect(ctx, -96, -34, 200, 76, 14);
  ctx.fill();

  U.roundRect(ctx, -100, -40, 200, 76, 14);
  ctx.fillStyle = '#2b2f45';
  ctx.fill();

  const colors = ['#ffd166', '#ff4d6d', '#4cc9f0', '#2ec4b6', '#f1faee', '#9b5de5'];
  const rng = U.mulberry32(77);
  for (let row = 0; row < 4; row++) {
    for (let c = 0; c < 16; c++) {
      ctx.fillStyle = colors[Math.floor(rng() * colors.length)];
      ctx.beginPath();
      ctx.arc(-86 + c * 11.5, -26 + row * 13, 3.4, 0, U.TAU);
      ctx.fill();
    }
  }

  for (let i = 0; i < 8; i++) {
    U.roundRect(ctx, -100 + i * 25, -46, 25, 16, 4);
    ctx.fillStyle = i % 2 === 0 ? theme.curbA : theme.curbB;
    ctx.fill();
  }
  U.roundRect(ctx, -102, -50, 204, 8, 4);
  ctx.fillStyle = theme.trackDark;
  ctx.fill();
  ctx.restore();
}

/* decorations */
function drawDecor(ctx, kind, x, y, s, rng, theme) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rng() * 0.4 - 0.2);

  if (kind === 'tree') {
    ctx.fillStyle = 'rgba(0,0,0,0.16)';
    ctx.beginPath(); ctx.ellipse(5, 7, s * 0.9, s * 0.55, 0, 0, U.TAU); ctx.fill();
    ctx.fillStyle = '#7a4a2b';
    ctx.fillRect(-s * 0.1, -s * 0.1, s * 0.2, s * 0.6);
    ctx.fillStyle = '#2f7a32';
    ctx.beginPath(); ctx.arc(0, -s * 0.42, s * 0.58, 0, U.TAU); ctx.fill();
    ctx.fillStyle = '#3f8f3a';
    ctx.beginPath(); ctx.arc(-s * 0.3, -s * 0.2, s * 0.44, 0, U.TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(s * 0.32, -s * 0.16, s * 0.4, 0, U.TAU); ctx.fill();
    ctx.fillStyle = '#62c45c';
    ctx.beginPath(); ctx.arc(-s * 0.06, -s * 0.62, s * 0.35, 0, U.TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.beginPath(); ctx.arc(-s * 0.22, -s * 0.7, s * 0.16, 0, U.TAU); ctx.fill();
  } else if (kind === 'palm') {
    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    ctx.beginPath(); ctx.ellipse(5, 7, s * 0.85, s * 0.45, 0, 0, U.TAU); ctx.fill();
    ctx.strokeStyle = '#8a5a33';
    ctx.lineWidth = s * 0.16;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, s * 0.45); ctx.quadraticCurveTo(s * 0.14, -s * 0.1, s * 0.02, -s * 0.48); ctx.stroke();
    for (let i = 0; i < 6; i++) {
      const a = -Math.PI / 2 + (i - 2.5) * 0.55;
      ctx.fillStyle = i % 2 ? '#2f9e44' : '#37b24d';
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * s * 0.32, -s * 0.48 + Math.sin(a) * s * 0.32, s * 0.38, s * 0.15, a, 0, U.TAU);
      ctx.fill();
    }
    ctx.fillStyle = '#6a4c00';
    ctx.beginPath(); ctx.arc(0, -s * 0.48, s * 0.12, 0, U.TAU); ctx.fill();
  } else if (kind === 'bush') {
    ctx.fillStyle = 'rgba(0,0,0,0.14)';
    ctx.beginPath(); ctx.ellipse(4, 5, s * 0.75, s * 0.38, 0, 0, U.TAU); ctx.fill();
    ctx.fillStyle = '#3f8f3a';
    ctx.beginPath(); ctx.arc(-s * 0.32, 0, s * 0.36, 0, U.TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(s * 0.32, 0, s * 0.32, 0, U.TAU); ctx.fill();
    ctx.fillStyle = '#57ad4c';
    ctx.beginPath(); ctx.arc(0, -s * 0.16, s * 0.42, 0, U.TAU); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath(); ctx.arc(-s * 0.12, -s * 0.3, s * 0.16, 0, U.TAU); ctx.fill();
  } else if (kind === 'flower') {
    const cols = ['#ff8fab', '#ffd166', '#ffffff', '#b388ff'];
    ctx.fillStyle = cols[Math.floor(rng() * cols.length)];
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * U.TAU;
      ctx.beginPath(); ctx.arc(Math.cos(a) * s * 0.24, Math.sin(a) * s * 0.24, s * 0.2, 0, U.TAU); ctx.fill();
    }
    ctx.fillStyle = '#ffd43b';
    ctx.beginPath(); ctx.arc(0, 0, s * 0.17, 0, U.TAU); ctx.fill();
  } else if (kind === 'lolli') {
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = s * 0.14;
    ctx.beginPath(); ctx.moveTo(0, s * 0.7); ctx.lineTo(0, 0); ctx.stroke();
    ctx.fillStyle = '#ff8fc7';
    ctx.beginPath(); ctx.arc(0, -s * 0.25, s * 0.55, 0, U.TAU); ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = s * 0.12;
    ctx.beginPath();
    for (let a = 0; a < 8; a += 0.22) {
      const ang = a * 2;
      ctx.lineTo(Math.cos(ang) * s * 0.06 * a, -s * 0.25 + Math.sin(ang) * s * 0.06 * a);
    }
    ctx.stroke();
  } else if (kind === 'cane') {
    ctx.lineCap = 'round';
    ctx.lineWidth = s * 0.3;
    ctx.strokeStyle = '#fff';
    ctx.beginPath();
    ctx.moveTo(0, s * 0.7);
    ctx.lineTo(0, 0);
    ctx.arc(s * 0.26, 0, s * 0.26, Math.PI, Math.PI * 1.5, false);
    ctx.stroke();
    ctx.strokeStyle = '#ff4d6d';
    ctx.setLineDash([s * 0.17, s * 0.17]);
    ctx.stroke();
    ctx.setLineDash([]);
  } else if (kind === 'gumdrop') {
    const cols = ['#ff8fab', '#b388ff', '#80ed99', '#ffd166'];
    ctx.fillStyle = cols[Math.floor(rng() * cols.length)];
    ctx.beginPath();
    ctx.moveTo(-s * 0.5, s * 0.42);
    ctx.quadraticCurveTo(-s * 0.32, -s * 0.44, 0, -s * 0.5);
    ctx.quadraticCurveTo(s * 0.32, -s * 0.44, s * 0.5, s * 0.42);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.4)';
    ctx.beginPath(); ctx.ellipse(-s * 0.14, -s * 0.2, s * 0.11, s * 0.18, -0.5, 0, U.TAU); ctx.fill();
  } else if (kind === 'crystal') {
    ctx.shadowColor = theme.accent;
    ctx.shadowBlur = s * 0.9;
    ctx.fillStyle = U.rgba(theme.accent, 0.85);
    ctx.beginPath();
    ctx.moveTo(0, -s);
    ctx.lineTo(s * 0.38, -s * 0.1);
    ctx.lineTo(s * 0.19, s * 0.55);
    ctx.lineTo(-s * 0.19, s * 0.55);
    ctx.lineTo(-s * 0.38, -s * 0.1);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.45)';
    ctx.beginPath();
    ctx.moveTo(0, -s); ctx.lineTo(s * 0.38, -s * 0.1); ctx.lineTo(0, 0); ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
  } else if (kind === 'neonSign') {
    ctx.shadowColor = theme.accent;
    ctx.shadowBlur = s;
    ctx.strokeStyle = ['#f72585', '#4cc9f0', '#b5179e', '#80ffdb'][Math.floor(rng() * 4)];
    ctx.lineWidth = s * 0.12;
    U.roundRect(ctx, -s * 0.58, -s * 0.38, s * 1.16, s * 0.74, s * 0.17);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-s * 0.32, s * 0.1);
    ctx.lineTo(-s * 0.08, -s * 0.16);
    ctx.lineTo(s * 0.08, s * 0.06);
    ctx.lineTo(s * 0.32, -s * 0.14);
    ctx.stroke();
    ctx.shadowBlur = 0;
  } else if (kind === 'star') {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI / 2 + (i / 5) * U.TAU;
      const a2 = a + U.TAU / 10;
      ctx.lineTo(Math.cos(a) * s * 0.55, Math.sin(a) * s * 0.55);
      ctx.lineTo(Math.cos(a2) * s * 0.22, Math.sin(a2) * s * 0.22);
    }
    ctx.closePath();
    ctx.fill();
  } else if (kind === 'pine') {
    ctx.fillStyle = 'rgba(0,0,0,0.14)';
    ctx.beginPath(); ctx.ellipse(4, 6, s * 0.65, s * 0.32, 0, 0, U.TAU); ctx.fill();
    ctx.fillStyle = '#8a5a33';
    ctx.fillRect(-s * 0.09, s * 0.2, s * 0.18, s * 0.42);
    for (let i = 0; i < 3; i++) {
      const yy = s * 0.28 - i * s * 0.34;
      const ww = s * (0.62 - i * 0.13);
      ctx.fillStyle = i % 2 ? '#2f6f4e' : '#357a57';
      ctx.beginPath();
      ctx.moveTo(-ww, yy); ctx.lineTo(ww, yy); ctx.lineTo(0, yy - s * 0.52);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath();
      ctx.moveTo(-ww * 0.7, yy - s * 0.07); ctx.lineTo(ww * 0.7, yy - s * 0.07); ctx.lineTo(0, yy - s * 0.42);
      ctx.closePath(); ctx.fill();
    }
  } else if (kind === 'snowman') {
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.beginPath(); ctx.ellipse(4, 8, s * 0.6, s * 0.26, 0, 0, U.TAU); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(0, s * 0.2, s * 0.44, 0, U.TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(0, -s * 0.32, s * 0.32, 0, U.TAU); ctx.fill();
    ctx.fillStyle = '#ff9f1c';
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.34); ctx.lineTo(s * 0.38, -s * 0.27); ctx.lineTo(0, -s * 0.2);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#1b1d2b';
    ctx.beginPath(); ctx.arc(-s * 0.11, -s * 0.41, s * 0.055, 0, U.TAU); ctx.fill();
    ctx.beginPath(); ctx.arc(s * 0.11, -s * 0.41, s * 0.055, 0, U.TAU); ctx.fill();
  } else if (kind === 'rock') {
    ctx.fillStyle = 'rgba(0,0,0,0.14)';
    ctx.beginPath(); ctx.ellipse(4, 5, s * 0.6, s * 0.3, 0, 0, U.TAU); ctx.fill();
    ctx.fillStyle = '#8d99ae';
    ctx.beginPath();
    ctx.moveTo(-s * 0.55, s * 0.3);
    ctx.lineTo(-s * 0.35, -s * 0.27);
    ctx.lineTo(s * 0.11, -s * 0.44);
    ctx.lineTo(s * 0.5, -s * 0.06);
    ctx.lineTo(s * 0.38, s * 0.33);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.28)';
    ctx.beginPath();
    ctx.moveTo(-s * 0.33, -s * 0.22); ctx.lineTo(s * 0.06, -s * 0.37); ctx.lineTo(s * 0.22, -s * 0.11);
    ctx.closePath();
    ctx.fill();
  } else if (kind === 'cone') {
    ctx.fillStyle = 'rgba(0,0,0,0.14)';
    ctx.beginPath(); ctx.ellipse(2, 4, s * 0.34, s * 0.16, 0, 0, U.TAU); ctx.fill();
    ctx.fillStyle = '#ff6b35';
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.5);
    ctx.lineTo(s * 0.3, s * 0.3);
    ctx.lineTo(-s * 0.3, s * 0.3);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillRect(-s * 0.2, -s * 0.08, s * 0.4, s * 0.12);
  } else if (kind === 'cactus') {
    ctx.fillStyle = 'rgba(0,0,0,0.14)';
    ctx.beginPath(); ctx.ellipse(4, 6, s * 0.4, s * 0.18, 0, 0, U.TAU); ctx.fill();
    ctx.fillStyle = '#2f8f4e';
    U.roundRect(ctx, -s * 0.16, -s * 0.6, s * 0.32, s * 1.0, s * 0.16);
    ctx.fill();
    U.roundRect(ctx, -s * 0.48, -s * 0.2, s * 0.28, s * 0.16, s * 0.08);
    ctx.fill();
    U.roundRect(ctx, -s * 0.48, -s * 0.45, s * 0.16, s * 0.4, s * 0.08);
    ctx.fill();
    U.roundRect(ctx, s * 0.2, -s * 0.34, s * 0.28, s * 0.16, s * 0.08);
    ctx.fill();
    U.roundRect(ctx, s * 0.32, -s * 0.56, s * 0.16, s * 0.38, s * 0.08);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(-s * 0.05, -s * 0.5); ctx.lineTo(-s * 0.05, s * 0.3); ctx.stroke();
  } else if (kind === 'lavaPool') {
    ctx.shadowColor = '#ff6b35';
    ctx.shadowBlur = s * 0.8;
    ctx.fillStyle = '#7a2a12';
    ctx.beginPath();
    ctx.ellipse(0, 0, s * 0.8, s * 0.5, 0.3, 0, U.TAU);
    ctx.fill();
    ctx.fillStyle = '#ff6b35';
    ctx.beginPath();
    ctx.ellipse(-s * 0.1, -s * 0.05, s * 0.5, s * 0.28, 0.3, 0, U.TAU);
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.ellipse(-s * 0.16, -s * 0.08, s * 0.2, s * 0.1, 0.3, 0, U.TAU);
    ctx.fill();
    ctx.shadowBlur = 0;
  }
  ctx.restore();
}

const DECOR_SETS = {
  sunset: ['palm', 'palm', 'tree', 'bush', 'flower', 'rock', 'flower'],
  candy: ['lolli', 'lolli', 'cane', 'gumdrop', 'gumdrop', 'flower'],
  neon: ['crystal', 'crystal', 'neonSign', 'star', 'rock'],
  frost: ['pine', 'pine', 'snowman', 'rock', 'star', 'cone'],
  desert: ['cactus', 'cactus', 'rock', 'palm', 'cone', 'flower'],
  jungle: ['tree', 'tree', 'bush', 'flower', 'palm', 'rock'],
  lava: ['lavaPool', 'lavaPool', 'rock', 'crystal', 'cone'],
  city: ['neonSign', 'neonSign', 'star', 'rock', 'cone'],
};

/* temporary global hook used while baking (set in buildTrackWorld) */
const TRACK_TMP = { pointAt: () => ({ x: 0, y: 0, nx: 0, ny: 0, angle: 0 }) };

/* The baked world is rendered at half resolution: the playfield is huge but
   the background texture still fits comfortably in canvas memory. */
const WORLD_RS = 0.5;

function drawWorldFence(ctx, x0, y0, x1, y1, theme) {
  const w = x1 - x0, h = y1 - y0;
  ctx.save();
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 20;
  ctx.strokeRect(x0, y0, w, h);
  ctx.strokeStyle = theme.curbB;
  ctx.lineWidth = 12;
  ctx.strokeRect(x0, y0, w, h);
  ctx.setLineDash([30, 30]);
  ctx.strokeStyle = theme.curbA;
  ctx.lineWidth = 12;
  ctx.strokeRect(x0, y0, w, h);
  ctx.setLineDash([]);
  const step = 90;
  ctx.fillStyle = theme.trackDark;
  const post = (px, py) => {
    U.roundRect(ctx, px - 7, py - 7, 14, 14, 4);
    ctx.fill();
  };
  for (let x = x0; x <= x1; x += step) { post(x, y0); post(x, y1); }
  for (let y = y0; y <= y1; y += step) { post(x0, y); post(x1, y); }
  ctx.restore();
}

function buildTrackWorld(track) {
  const theme = track.theme;
  const m = 280;
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const p of track.pts) {
    minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
    minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
  }
  const offX = m - minX;
  const offY = m - minY;
  const w = Math.ceil(maxX - minX + m * 2);
  const h = Math.ceil(maxY - minY + m * 2);

  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(w * WORLD_RS);
  canvas.height = Math.ceil(h * WORLD_RS);
  const ctx = canvas.getContext('2d');

  const baseGrad = ctx.createLinearGradient(0, 0, w, h);
  baseGrad.addColorStop(0, theme.ground);
  baseGrad.addColorStop(0.55, theme.ground2);
  baseGrad.addColorStop(1, theme.ground);
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.save();
  ctx.scale(WORLD_RS, WORLD_RS);
  ctx.translate(offX, offY);

  const rng = U.mulberry32(track.def.id.length * 999 + 17);
  const pattern = theme.pattern || 'grass';

  // coarse point cloud for fast clearance checks while baking
  const coarse = [];
  for (let i = 0; i < track.pts.length; i += 18) coarse.push(track.pts[i]);
  const clearOfTrack = (x, y, margin) => {
    const m2 = margin * margin;
    for (const p of coarse) {
      const dx = p.x - x, dy = p.y - y;
      if (dx * dx + dy * dy < m2) return false;
    }
    return true;
  };

  if (pattern === 'grid') {
    ctx.strokeStyle = 'rgba(76,201,240,0.10)';
    ctx.lineWidth = 2;
    const step = 100;
    for (let x = minX - 300; x < maxX + 300; x += step) {
      ctx.beginPath(); ctx.moveTo(x, minY - 300); ctx.lineTo(x, maxY + 300); ctx.stroke();
    }
    for (let y = minY - 300; y < maxY + 300; y += step) {
      ctx.beginPath(); ctx.moveTo(minX - 300, y); ctx.lineTo(maxX + 300, y); ctx.stroke();
    }
    for (let i = 0; i < 420; i++) {
      const x = U.lerp(minX - 280, maxX + 280, rng());
      const y = U.lerp(minY - 280, maxY + 280, rng());
      ctx.fillStyle = rng() > 0.5 ? 'rgba(76,201,240,0.25)' : 'rgba(247,37,133,0.22)';
      ctx.beginPath(); ctx.arc(x, y, 2 + rng() * 3, 0, U.TAU); ctx.fill();
    }
  } else if (pattern === 'candy') {
    for (let i = 0; i < 600; i++) {
      const x = U.lerp(minX - 280, maxX + 280, rng());
      const y = U.lerp(minY - 280, maxY + 280, rng());
      ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.35)' : 'rgba(255,143,199,0.35)';
      ctx.beginPath();
      ctx.arc(x, y, 4 + rng() * 16, 0, U.TAU);
      ctx.fill();
    }
  } else if (pattern === 'snow') {
    for (let i = 0; i < 850; i++) {
      const x = U.lerp(minX - 280, maxX + 280, rng());
      const y = U.lerp(minY - 280, maxY + 280, rng());
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      ctx.beginPath(); ctx.arc(x, y, 1 + rng() * 2.5, 0, U.TAU); ctx.fill();
    }
    for (let i = 0; i < 160; i++) {
      const x = U.lerp(minX - 280, maxX + 280, rng());
      const y = U.lerp(minY - 280, maxY + 280, rng());
      ctx.strokeStyle = 'rgba(255,255,255,0.35)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 30, y - 4, x + 60, y);
      ctx.stroke();
    }
  } else if (pattern === 'sand') {
    for (let i = 0; i < 340; i++) {
      const x = U.lerp(minX - 280, maxX + 280, rng());
      const y = U.lerp(minY - 280, maxY + 280, rng());
      ctx.strokeStyle = rng() > 0.5 ? 'rgba(255,255,255,0.22)' : 'rgba(170,120,55,0.25)';
      ctx.lineWidth = 1.5 + rng() * 2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 22, y - 7, x + 48, y + 2);
      ctx.stroke();
    }
    for (let i = 0; i < 260; i++) {
      const x = U.lerp(minX - 280, maxX + 280, rng());
      const y = U.lerp(minY - 280, maxY + 280, rng());
      ctx.fillStyle = 'rgba(165,120,60,0.4)';
      ctx.beginPath();
      ctx.ellipse(x, y, 2 + rng() * 4, 1 + rng() * 2.5, rng() * Math.PI, 0, U.TAU);
      ctx.fill();
    }
  } else if (pattern === 'jungle') {
    for (let i = 0; i < 420; i++) {
      const x = U.lerp(minX - 280, maxX + 280, rng());
      const y = U.lerp(minY - 280, maxY + 280, rng());
      const a = rng() * Math.PI;
      ctx.fillStyle = rng() > 0.5 ? 'rgba(108,174,82,0.45)' : 'rgba(45,100,40,0.45)';
      ctx.beginPath();
      ctx.ellipse(x, y, 5 + rng() * 10, 2 + rng() * 4, a, 0, U.TAU);
      ctx.fill();
    }
  } else if (pattern === 'lava') {
    for (let i = 0; i < 110; i++) {
      let x = U.lerp(minX - 280, maxX + 280, rng());
      let y = U.lerp(minY - 280, maxY + 280, rng());
      ctx.strokeStyle = rng() > 0.5 ? 'rgba(255,107,53,0.30)' : 'rgba(255,159,28,0.22)';
      ctx.lineWidth = 1 + rng() * 2.5;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (let k = 0; k < 5; k++) {
        x += (rng() - 0.5) * 26;
        y += (rng() - 0.5) * 26;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    for (let i = 0; i < 240; i++) {
      const x = U.lerp(minX - 280, maxX + 280, rng());
      const y = U.lerp(minY - 280, maxY + 280, rng());
      ctx.fillStyle = 'rgba(255,107,53,0.45)';
      ctx.beginPath(); ctx.arc(x, y, 1 + rng() * 2.5, 0, U.TAU); ctx.fill();
    }
  } else if (pattern === 'city') {
    ctx.strokeStyle = 'rgba(0,0,0,0.14)';
    ctx.lineWidth = 2;
    const step = 160;
    for (let x = minX - 300; x < maxX + 300; x += step) {
      ctx.beginPath(); ctx.moveTo(x, minY - 300); ctx.lineTo(x, maxY + 300); ctx.stroke();
    }
    for (let y = minY - 300; y < maxY + 300; y += step) {
      ctx.beginPath(); ctx.moveTo(minX - 300, y); ctx.lineTo(maxX + 300, y); ctx.stroke();
    }
    for (let i = 0; i < 180; i++) {
      const x = U.lerp(minX - 280, maxX + 280, rng());
      const y = U.lerp(minY - 280, maxY + 280, rng());
      ctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.12)';
      ctx.beginPath(); ctx.arc(x, y, 2 + rng() * 5, 0, U.TAU); ctx.fill();
    }
  } else {
    for (let i = 0; i < 2400; i++) {
      const x = U.lerp(minX - 280, maxX + 280, rng());
      const y = U.lerp(minY - 280, maxY + 280, rng());
      const a = -Math.PI / 2 + (rng() - 0.5) * 0.9;
      const len = 4 + rng() * 7;
      ctx.strokeStyle = rng() > 0.5 ? 'rgba(255,255,255,0.18)' : 'rgba(48,110,40,0.35)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
      ctx.stroke();
    }
  }

  // soft ground patches
  for (let i = 0; i < 120; i++) {
    const x = U.lerp(minX - 280, maxX + 280, rng());
    const y = U.lerp(minY - 280, maxY + 280, rng());
    const r = 70 + rng() * 220;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, U.rgba(theme.ground2, 0.5));
    g.addColorStop(1, U.rgba(theme.ground2, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * (0.5 + rng() * 0.4), rng() * Math.PI, 0, U.TAU);
    ctx.fill();
  }

  // small ground detail
  for (let i = 0; i < 1400; i++) {
    const x = U.lerp(minX - 280, maxX + 280, rng());
    const y = U.lerp(minY - 280, maxY + 280, rng());
    if (!clearOfTrack(x, y, track.width / 2 + 30)) continue;
    ctx.fillStyle = rng() > 0.5 ? U.rgba(theme.ground3, 0.7) : U.rgba(theme.ground2, 0.8);
    const r = 1.5 + rng() * 4;
    ctx.beginPath(); ctx.arc(x, y, r, 0, U.TAU); ctx.fill();
  }

  // decorations
  const decorKinds = DECOR_SETS[theme.decor];
  const placedSpots = [];
  let placed = 0;
  let tries = 0;
  while (placed < 700 && tries < 14000) {
    tries++;
    const x = U.lerp(minX - 250, maxX + 250, rng());
    const y = U.lerp(minY - 250, maxY + 250, rng());
    if (!clearOfTrack(x, y, track.width / 2 + 85)) continue;
    if (placedSpots.some((p) => U.dist2(p[0], p[1], x, y) < 52 * 52)) continue;
    placedSpots.push([x, y]);
    const kind = decorKinds[Math.floor(rng() * decorKinds.length)];
    const s = 28 + rng() * 36;
    drawDecor(ctx, kind, x, y, s, rng, theme);
    placed++;
  }

  // the track itself
  TRACK_TMP.pointAt = track.pointAt;
  drawTrackSurface(ctx, track.pts, track.width, theme);
  drawStartLine(ctx, track);

  // tyre walls on the sharp corners
  for (const rail of track.rails) drawGuardrail(ctx, track, rail);

  // grandstands near the start and halfway round
  const standSpots = [
    { t: 0.015, side: -1 }, { t: 0.03, side: 1 }, { t: 0.5, side: 1 },
  ];
  for (const st of standSpots) {
    const p = track.pointAt(st.t);
    const off = st.side * (track.width / 2 + 170);
    const x = p.x + p.nx * off;
    const y = p.y + p.ny * off;
    if (track.nearest(x, y).dist > track.width / 2 + 70) {
      drawGrandstand(ctx, x, y, p.angle + (st.side > 0 ? 0 : Math.PI), theme);
    }
  }

  // boost pads
  track.pads = [];
  for (const bp of track.def.boostPads) {
    const p = track.pointAt(bp.t);
    const off = bp.off * (track.width / 2);
    const x = p.x + p.nx * off;
    const y = p.y + p.ny * off;
    drawBoostPad(ctx, x, y, p.angle);
    track.pads.push({
      x, y, angle: p.angle, hw: 58, hh: 31,
      cos: Math.cos(p.angle), sin: Math.sin(p.angle),
    });
  }

  // item boxes in rows
  track.boxSpots = [];
  const boxTs = [0.08, 0.24, 0.40, 0.56, 0.72, 0.88];
  for (const t of boxTs) {
    for (const offFrac of [-0.5, 0, 0.5]) {
      const p = track.pointAt(t);
      const off = offFrac * (track.width / 2);
      track.boxSpots.push({ x: p.x + p.nx * off, y: p.y + p.ny * off });
    }
  }

  // world border fence
  const fenceInset = 30;
  const fx0 = minX - m + fenceInset;
  const fy0 = minY - m + fenceInset;
  const fx1 = maxX + m - fenceInset;
  const fy1 = maxY + m - fenceInset;
  drawWorldFence(ctx, fx0, fy0, fx1, fy1, theme);
  track.bounds = {
    minX: fx0 + 26, minY: fy0 + 26,
    maxX: fx1 - 26, maxY: fy1 - 26,
  };

  ctx.restore();
  track.world = { canvas, offX, offY, w, h, rs: WORLD_RS };
}

function buildMinimap(track) {
  const W = 440, H = 280, pad = 26;
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const p of track.pts) {
    minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
    minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
  }
  const bw = maxX - minX, bh = maxY - minY;
  const scale = Math.min((W - pad * 2) / bw, (H - pad * 2) / bh);
  const ox = (W - bw * scale) / 2 - minX * scale;
  const oy = (H - bh * scale) / 2 - minY * scale;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(track.pts[0].x * scale + ox, track.pts[0].y * scale + oy);
    for (const p of track.pts) ctx.lineTo(p.x * scale + ox, p.y * scale + oy);
  };
  path();
  ctx.lineWidth = 28;
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.stroke();
  path();
  ctx.lineWidth = 20;
  ctx.strokeStyle = track.theme.curbB;
  ctx.stroke();
  path();
  ctx.lineWidth = 14;
  ctx.strokeStyle = track.theme.track;
  ctx.stroke();

  const sp = track.pointAt(0);
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(sp.x * scale + ox, sp.y * scale + oy, 7, 0, U.TAU);
  ctx.fill();

  track.minimap = { canvas, scale, ox, oy, w: W, h: H };
}

/* ------------------------------------------------------------
   Build & cache (only keep one baked world in memory)
   ------------------------------------------------------------ */
const TRACK_CACHE = {};

function getTrack(defIndex) {
  const def = TRACK_DEFS[defIndex % TRACK_DEFS.length];
  if (TRACK_CACHE[def.id]) return TRACK_CACHE[def.id];

  for (const key of Object.keys(TRACK_CACHE)) delete TRACK_CACHE[key];

  // real-world circuit outline (see circuits.js), when available
  const real = typeof CIRCUIT_DATA !== 'undefined' ? CIRCUIT_DATA[def.id] : null;
  const MAP_SCALE = 2;
  const geoDef = real
    ? {
        ...def,
        width: real.width * MAP_SCALE,
        points: real.points.map(([x, y]) => [x * MAP_SCALE, y * MAP_SCALE]),
      }
    : def;
  const geo = buildTrackGeometry(geoDef);
  const track = {
    def,
    theme: TRACK_THEMES[def.theme],
    surface: SURFACES[def.surface] || SURFACES.asphalt,
    width: geoDef.width,
    laps: trackLaps(def, geo.length),
    ...geo,
  };
  track.rails = computeGuardrails(track);
  buildTrackWorld(track);
  buildMinimap(track);
  TRACK_CACHE[def.id] = track;
  return track;
}
