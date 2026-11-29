// Tumbleworks challenge yards: terrain, goal objects, objectives, rewards
// and win checks for the five named yards plus the free Sandbox yard.
import { addGravityZone, addLink, addPoint, addTerrain, burstParticles } from './physics.js';
import { buildBalloon, buildBeam, buildIronBall, buildWheel } from './parts.js';

export const YARDS = [
  {
    id: 'chasm', name: 'Chasm Crossing', num: 1, par: 180, reward: 120,
    objective: 'Get the Brass Cog across the chasm to the far ledge.',
    brief: 'Foreman Bramm: "No bridge, no pay. Mind the drop!"',
    wind: 0.06, quakeAt: -1,
  },
  {
    id: 'tower', name: 'Tower of Bells', num: 2, par: 220, reward: 140,
    objective: 'Build a tower 3 bells high that survives the quake gust.',
    brief: 'Foreman Bramm: "Three bells high, or it never happened."',
    wind: 0.1, quakeAt: 14,
  },
  {
    id: 'catapult', name: 'Catapult Trial', num: 3, par: 150, reward: 110,
    objective: 'Fling the cargo crate over the high wall.',
    brief: 'Foreman Bramm: "Over the wall, not through it!"',
    wind: 0.02, quakeAt: -1,
  },
  {
    id: 'balloon', name: 'Balloon Lift', num: 4, par: 200, reward: 130,
    objective: 'Lift the iron chest up to the sky hook.',
    brief: 'Foreman Bramm: "Up she goes. Gently does it."',
    wind: 0.14, quakeAt: -1,
  },
  {
    id: 'demolition', name: 'Demolition Day', num: 5, par: 160, reward: 120,
    objective: 'Topple the Old Mill with the least scrap spent.',
    brief: 'Foreman Bramm: "Bring the Old Mill down, lads!"',
    wind: 0.04, quakeAt: -1,
  },
  {
    id: 'sandbox', name: 'Free Sandbox', num: 6, par: 0, reward: 0,
    objective: 'No objective. Build anything. Break everything.',
    brief: 'Foreman Bramm: "Yard is yours. Try not to die."',
    wind: 0.08, quakeAt: -1,
  },
];

export function yardById(id) {
  return YARDS.find((y) => y.id === id) ?? YARDS[0];
}

// Lay out a yard's fixed scenery: ground ledges, walls, hooks, bells, mill.
export function setupYard(world, yard) {
  world.terrain.length = 0; world.zones.length = 0; world.bells.length = 0;
  world.points.length = 0; world.links.length = 0;
  world.bombs.length = 0; world.magnets.length = 0; world.pistons.length = 0;
  world.particles.length = 0; world.floats.length = 0; world.events.length = 0;
  world.time = 0; world.wind = 0; world.gust = 0; world.shake = 0;
  world.quakeAt = yard.quakeAt > 0 ? yard.quakeAt : -1;
  world.yardId = yard.id;

  if (yard.id === 'chasm') {
    addTerrain(world, 0, 560, 330, 560, 'stone');
    addTerrain(world, 620, 560, 952, 560, 'stone');
    addTerrain(world, 0, 660, 952, 660, 'stone');
    const cog = addPoint(world, 150, 520, { r: 15, mass: 2, kind: 'cog', label: 'Brass Cog' });
    cog.spin = 0;
    world.cog = cog;
    addGravityZone(world, 380, 380, 190, 180, true);
  } else if (yard.id === 'tower') {
    addTerrain(world, 0, 660, 952, 660, 'stone');
    addTerrain(world, 300, 660, 660, 660, 'wood');
    world.bells = [
      { x: 480, y: 300, rung: false, ringT: -1 },
      { x: 430, y: 210, rung: false, ringT: -1 },
      { x: 530, y: 130, rung: false, ringT: -1 },
    ];
    for (const b of world.bells) {
      addPoint(world, b.x, b.y, { r: 4, mass: 0.5, kind: 'bellpeg', fixed: true });
    }
  } else if (yard.id === 'catapult') {
    addTerrain(world, 0, 660, 952, 660, 'stone');
    addTerrain(world, 0, 560, 300, 560, 'wood');
    addTerrain(world, 640, 660, 660, 380, 'stone');
    addTerrain(world, 660, 380, 760, 380, 'stone');
    const crate = addPoint(world, 150, 520, { r: 15, mass: 2.2, kind: 'crate', label: 'Cargo Crate' });
    world.crate = crate;
  } else if (yard.id === 'balloon') {
    addTerrain(world, 0, 660, 952, 660, 'stone');
    addTerrain(world, 700, 660, 952, 660, 'wood');
    addTerrain(world, 700, 200, 952, 200, 'iron');
    const chest = addPoint(world, 300, 620, { r: 16, mass: 3.5, kind: 'chest', label: 'Iron Chest' });
    world.chest = chest;
    world.hook = { x: 826, y: 200 };
    addGravityZone(world, 120, 120, 150, 200, true);
  } else if (yard.id === 'demolition') {
    addTerrain(world, 0, 660, 952, 660, 'stone');
    // The Old Mill: a rickety wooden tower with a sail, built from live points.
    const millPts = [];
    const base = [[420, 650], [500, 650], [420, 540], [500, 540], [420, 430], [500, 430], [460, 340]];
    for (const [x, y] of base) {
      millPts.push(addPoint(world, x, y, { r: 5, mass: 1.2, mat: 'pine', kind: 'mill', label: 'Old Mill' }));
    }
    const pairs = [[0, 1], [2, 3], [4, 5], [0, 2], [1, 3], [2, 4], [3, 5], [4, 6], [5, 6], [0, 3], [1, 2], [2, 5], [3, 4]];
    for (const [a, b] of pairs) addLink(world, millPts[a], millPts[b], { strength: 5, mat: 'pine', kind: 'millbeam' });
    world.mill = millPts;
    world.millTop = millPts[6];
    const ball = buildIronBall(world, 180, 300);
    world.wrecker = ball;
  } else {
    addTerrain(world, 0, 660, 952, 660, 'stone');
    addTerrain(world, 120, 500, 300, 500, 'wood');
    addTerrain(world, 660, 500, 840, 500, 'wood');
    addGravityZone(world, 700, 120, 180, 180, true);
  }
}

// Star thresholds on net payout (reward minus scrap spent).
export function starsForNet(yard, net) {
  if (yard.id === 'sandbox') return 0;
  if (net >= yard.reward * 0.55) return 3;
  if (net >= yard.reward * 0.3) return 2;
  if (net >= 0) return 1;
  return 0;
}

// Win checks, one per yard. Returns null while unfinished, or a result object.
export function checkYardWin(world, yard, state) {
  if (yard.id === 'chasm' && world.cog) {
    if (world.cog.x > 640 && world.cog.y > 480) return finishWin(world, yard, state, 'The Brass Cog rolled home!');
    if (world.cog.y > 655) return finishLose(state, 'The Cog fell into the chasm.');
  }
  if (yard.id === 'tower') {
    const high = world.points.filter((p) => !p.dead && p.y < 320 && p.kind !== 'bellpeg').length;
    const bellsUp = world.bells.filter((b) => b.rung).length;
    if (world.time > 18 && high >= 6) return finishWin(world, yard, state, `Tower stands! ${bellsUp} bell${bellsUp === 1 ? '' : 's'} rang.`);
    if (world.time > 18 && high < 3) return finishLose(state, 'The tower came down in the quake.');
  }
  if (yard.id === 'catapult' && world.crate) {
    if (world.crate.x > 700 && world.crate.y > 340) return finishWin(world, yard, state, 'Crate cleared the wall!');
    if (world.time > 25 && world.crate.x < 640) return finishLose(state, 'The crate never made it over.');
  }
  if (yard.id === 'balloon' && world.chest && world.hook) {
    if (Math.hypot(world.chest.x - world.hook.x, world.chest.y - world.hook.y) < 70) {
      return finishWin(world, yard, state, 'Chest hooked at the sky hook!');
    }
    if (world.time > 30) return finishLose(state, 'The chest never reached the hook.');
  }
  if (yard.id === 'demolition' && world.millTop) {
    const fallen = world.mill.filter((p) => p.y > 600 || Math.abs(p.x - 460) > 130).length;
    if (fallen >= 5) return finishWin(world, yard, state, `The Old Mill is down! ${fallen}/7 timbers felled.`);
    if (world.time > 30 && fallen < 3) return finishLose(state, 'The Old Mill still stands. Hit it harder.');
  }
  return null;
}

function finishWin(world, yard, state, text) {
  const net = yard.reward - state.spent + world.bells.filter((b) => b.rung).length * 15;
  const stars = starsForNet(yard, net);
  burstParticles(world, 480, 300, '#ffd34d', 40, 5);
  return { won: true, text, net, stars, reward: yard.reward };
}

function finishLose(state, text) {
  return { won: false, text, net: 0, stars: 0, reward: 0 };
}

// Deterministic auto-builds used by the shot staging (and the "Demo Build" button).
export function demoBuild(world, yard) {
  if (yard.id === 'chasm') {
    for (let i = 0; i < 5; i++) {
      buildBeam(world, 300 + i * 62, 560, 362 + i * 62, 560, 'pine');
      buildBeam(world, 300 + i * 62, 560, 331 + i * 62, 520, 'pine');
    }
    buildWheel(world, 380, 520, 'rubber');
    buildWheel(world, 560, 520, 'rubber');
    buildBeam(world, 380, 520, 560, 520, 'iron');
  } else if (yard.id === 'tower') {
    for (let level = 0; level < 4; level++) {
      const y = 660 - level * 78;
      buildBeam(world, 400, y, 560, y, 'pine');
      buildBeam(world, 400, y, 400, y - 78, 'pine');
      buildBeam(world, 560, y, 560, y - 78, 'pine');
      buildBeam(world, 400, y - 78, 560, y - 78, 'pine');
      buildBeam(world, 400, y, 560, y - 78, 'pine');
      buildBeam(world, 560, y, 400, y - 78, 'pine');
    }
  } else if (yard.id === 'catapult') {
    buildBeam(world, 120, 560, 320, 560, 'iron');
    buildBeam(world, 120, 560, 220, 460, 'iron');
    buildBeam(world, 320, 560, 220, 460, 'iron');
    buildBeam(world, 220, 460, 220, 380, 'pine');
    buildWheel(world, 140, 540, 'rubber');
  } else if (yard.id === 'balloon') {
    buildBalloon(world, 300, 560);
    buildBalloon(world, 340, 540);
    buildBalloon(world, 260, 540);
    buildBeam(world, 300, 620, 340, 600, 'pine');
  } else if (yard.id === 'demolition') {
    buildBeam(world, 120, 660, 300, 660, 'iron');
    buildIronBall(world, 320, 420);
    buildIronBall(world, 360, 380);
  } else {
    buildBeam(world, 140, 500, 300, 500, 'pine');
    buildBeam(world, 140, 500, 220, 400, 'pine');
    buildBeam(world, 300, 500, 220, 400, 'pine');
    buildWheel(world, 700, 470, 'rubber');
    buildBalloon(world, 760, 430);
  }
}
