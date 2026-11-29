// Tumbleworks shot staging: deterministic mid-action scenes for the four
// screenshots. Each shot builds a yard, constructs a busy contraption,
// runs the simulation a fixed number of steps, then sets window.__shotReady.
import { addPoint, burstParticles, createWorld, mulberry32, stepWorld } from './physics.js';
import { buildBalloon, buildBeam, buildBomb, buildIronBall, buildWheel } from './parts.js';
import { demoBuild, setupYard, yardById } from './yards.js';

function runSteps(world, n) {
  for (let i = 0; i < n; i++) stepWorld(world, 1 / 60);
}

function resetShot(world, state, yardId, scrap, spent, bark) {
  const yard = yardById(yardId);
  world.rng = mulberry32(20261129);
  setupYard(world, yard);
  state.yardId = yardId;
  state.scrap = scrap;
  state.spent = spent;
  state.bark = bark;
  state.phase = 'play';
  state.result = null;
  state.resultText = '';
  state.showGravity = true;
  return yard;
}

// Cover: the Tower of Bells mid-collapse, bombs chaining, bells ringing,
// wind alarm on, half the scrap spent, HUD dense.
export function stageCoverShot(world, state) {
  const yard = resetShot(world, state, 'tower', 250, 250,
    'Foreman Bramm: "She holds! She HOLDS! ...Oh no. BRACE!"');
  demoBuild(world, yard);
  buildBomb(world, 400, 640);
  buildBomb(world, 560, 640);
  world.bombs[0].timer = 0.8;
  world.bombs[1].timer = 1.4;
  world.gust = 0.2;
  // Loose debris already flying: planks and an iron ball mid-air.
  const d1 = addPoint(world, 380, 300, { r: 5, mass: 1, mat: 'pine', kind: 'node' });
  const d2 = addPoint(world, 560, 260, { r: 5, mass: 1, mat: 'pine', kind: 'node' });
  d1.px = d1.x + 4; d1.py = d1.y + 6;
  d2.px = d2.x - 5; d2.py = d2.y + 5;
  buildIronBall(world, 620, 380);
  burstParticles(world, 480, 500, '#c98f4e', 20, 4);
  runSteps(world, 55);
  world.bells[0].rung = true; world.bells[0].ringT = world.time - 0.3;
  world.bells[1].rung = true; world.bells[1].ringT = world.time - 0.6;
}

// Chasm: a wheeled cart with a balloon, the Brass Cog aboard, mid-flight
// over the chasm with the far ledge in sight.
export function stageChasmShot(world, state) {
  const yard = resetShot(world, state, 'chasm', 320, 180,
    'Foreman Bramm: "FLY, you beautiful cart, FLY!"');
  // Cart deck with two wheels and a balloon, parked mid-air over the gap.
  buildBeam(world, 380, 460, 560, 460, 'iron');
  buildBeam(world, 380, 460, 470, 410, 'pine');
  buildBeam(world, 560, 460, 470, 410, 'pine');
  buildWheel(world, 410, 485, 'rubber');
  buildWheel(world, 530, 485, 'rubber');
  buildBalloon(world, 470, 380);
  buildBalloon(world, 420, 390);
  if (world.cog) { world.cog.x = 470; world.cog.y = 425; world.cog.px = 470; world.cog.py = 425; }
  runSteps(world, 20);
}

// Tower: the tower mid-topple, bomb chain going off, bells ringing.
export function stageTowerShot(world, state) {
  const yard = resetShot(world, state, 'tower', 290, 210,
    'Foreman Bramm: "The bells! THE BELLS ARE RINGING!"');
  demoBuild(world, yard);
  // Start the tower already leaning right, mid-topple, with momentum.
  for (const p of world.points) {
    if (!p.dead && p.y < 420) {
      p.x += 16;
      p.px = p.x - 1.4;
    }
  }
  buildBomb(world, 430, 620);
  buildBomb(world, 520, 620);
  buildBomb(world, 480, 540);
  world.bombs[0].timer = 1.0;
  world.bombs[1].timer = 1.4;
  world.bombs[2].timer = 1.8;
  world.gust = 0.45;
  runSteps(world, 48);
  world.bells[0].rung = true; world.bells[0].ringT = world.time - 0.2;
  world.bells[2].rung = true; world.bells[2].ringT = world.time - 0.5;
}

// Balloon: the iron chest rising on balloons toward the sky hook,
// ballast swinging below, wind meter live.
export function stageBalloonShot(world, state) {
  const yard = resetShot(world, state, 'balloon', 300, 200,
    'Foreman Bramm: "Up she goes. Gently... GENTLY!"');
  buildBalloon(world, 780, 280);
  buildBalloon(world, 830, 300);
  buildBalloon(world, 740, 310);
  buildBalloon(world, 860, 280);
  if (world.chest) {
    world.chest.x = 800; world.chest.y = 330;
    world.chest.px = 800; world.chest.py = 330;
  }
  buildIronBall(world, 780, 420);
  buildBeam(world, 760, 360, 840, 360, 'pine');
  world.gust = 0.2;
  runSteps(world, 40);
}

export const SHOT_STAGERS = {
  cover: stageCoverShot,
  chasm: stageChasmShot,
  tower: stageTowerShot,
  balloon: stageBalloonShot,
};

export function stageShotByName(world, state, name) {
  const fn = SHOT_STAGERS[name];
  if (!fn) return false;
  fn(world, state);
  return true;
}

export { createWorld };
