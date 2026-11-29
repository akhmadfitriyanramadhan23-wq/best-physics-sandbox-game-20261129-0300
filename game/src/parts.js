// Tumbleworks part catalogue: materials, costs, palette and part builders.
// Every buildable part is one entry here, so the palette, the HUD and the
// shot staging all agree on names, prices and hotkeys.
import { addLink, addPoint, burstParticles } from './physics.js';

export const MATERIALS = {
  pine: { name: 'Pine Wood', color: '#c98f4e', dark: '#8a5f2c', strength: 9, mass: 1, breakLabel: 'creaks' },
  iron: { name: 'Iron', color: '#8d9aa8', dark: '#5c6672', strength: 22, mass: 2.4, breakLabel: 'groans' },
  glass: { name: 'Glass', color: '#a8d8e8', dark: '#6fa8bc', strength: 4, mass: 0.8, breakLabel: 'shatters' },
  rubber: { name: 'Rubber', color: '#4d4d55', dark: '#2e2e33', strength: 14, mass: 0.9, breakLabel: 'stretches' },
};

export const PARTS = [
  { id: 'beam', name: 'Beam', key: '1', cost: 10, hint: 'Drag between two points', kind: 'drag' },
  { id: 'wheel', name: 'Wheel', key: '2', cost: 25, hint: 'Click to place, rolls free', kind: 'click' },
  { id: 'balloon', name: 'Balloon', key: '3', cost: 30, hint: 'Click to place, lifts up', kind: 'click' },
  { id: 'piston', name: 'Piston', key: '4', cost: 40, hint: 'Drag: pumps on a timer', kind: 'drag' },
  { id: 'rope', name: 'Rope', key: '5', cost: 5, hint: 'Drag: hangs and swings', kind: 'drag' },
  { id: 'bomb', name: 'Powder Bomb', key: '6', cost: 50, hint: 'Click: blows in 2 seconds', kind: 'click' },
  { id: 'magnet', name: 'Magnet', key: '7', cost: 35, hint: 'Click: pulls iron near', kind: 'click' },
  { id: 'anchor', name: 'Anchor', key: '8', cost: 0, hint: 'Click: pins a fixed point', kind: 'click' },
  { id: 'ball', name: 'Iron Ball', key: '9', cost: 15, hint: 'Click: heavy wrecking ball', kind: 'click' },
];

export function partById(id) {
  return PARTS.find((p) => p.id === id) ?? PARTS[0];
}

export function materialStrength(mat) {
  return MATERIALS[mat]?.strength ?? 9;
}

export function materialMass(mat) {
  return MATERIALS[mat]?.mass ?? 1;
}

// Find an existing build point near (x, y) so new beams snap to old joints.
export function nearestPoint(world, x, y, maxDist = 16) {
  let best = null, bestD = maxDist;
  for (const p of world.points) {
    if (p.dead || p.kind === 'cog' || p.kind === 'crate' || p.kind === 'chest') continue;
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestD) { best = p; bestD = d; }
  }
  return best;
}

export function buildBeam(world, x1, y1, x2, y2, mat) {
  const m = MATERIALS[mat] ?? MATERIALS.pine;
  const a = nearestPoint(world, x1, y1) ?? addPoint(world, x1, y1, { mat, mass: m.mass });
  const b = nearestPoint(world, x2, y2) ?? addPoint(world, x2, y2, { mat, mass: m.mass });
  if (a === b) return null;
  if (world.links.some((l) => !l.broken && ((l.a === a && l.b === b) || (l.a === b && l.b === a)))) return null;
  const link = addLink(world, a, b, { strength: m.strength, mat, kind: 'beam' });
  a.mat = mat; b.mat = mat;
  return link;
}

export function buildWheel(world, x, y, mat) {
  const p = addPoint(world, x, y, { r: 16, mass: 2, mat: mat ?? 'rubber', kind: 'wheel' });
  p.spin = 0;
  return p;
}

export function buildBalloon(world, x, y) {
  const p = addPoint(world, x, y, { r: 13, mass: 0.4, mat: 'rubber', kind: 'balloon', lift: 0.85 });
  // A short tether link so the balloon can be tied to a structure.
  const anchor = nearestPoint(world, x, y + 34, 40);
  if (anchor) addLink(world, p, anchor, { strength: 6, mat: 'rubber', kind: 'tether' });
  burstParticles(world, x, y, '#ff6b6b', 4, 1);
  return p;
}

export function buildPiston(world, x1, y1, x2, y2) {
  const a = nearestPoint(world, x1, y1) ?? addPoint(world, x1, y1, { mat: 'iron', mass: 2 });
  const b = nearestPoint(world, x2, y2) ?? addPoint(world, x2, y2, { mat: 'iron', mass: 2 });
  if (a === b) return null;
  const rest = Math.hypot(a.x - b.x, a.y - b.y);
  const link = addLink(world, a, b, { strength: 24, mat: 'iron', kind: 'piston', rest, min: rest * 0.6, max: rest * 1.35 });
  world.pistons.push({ link, phase: world.rng() * Math.PI * 2, min: rest * 0.6, max: rest * 1.35 });
  return link;
}

export function buildRope(world, x1, y1, x2, y2) {
  const segs = Math.max(2, Math.round(Math.hypot(x2 - x1, y2 - y1) / 22));
  let prev = nearestPoint(world, x1, y1) ?? addPoint(world, x1, y1, { mat: 'rubber', mass: 0.6 });
  for (let i = 1; i <= segs; i++) {
    const t = i / segs;
    const p = addPoint(world, x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, { r: 3, mat: 'rubber', mass: 0.5, kind: 'rope' });
    addLink(world, prev, p, { strength: 12, mat: 'rubber', kind: 'rope' });
    prev = p;
  }
  return prev;
}

export function buildBomb(world, x, y) {
  const b = { x, y, timer: 2.0, dead: false };
  world.bombs.push(b);
  return b;
}

export function buildMagnet(world, x, y) {
  const p = addPoint(world, x, y, { r: 11, mass: 3, mat: 'iron', kind: 'magnet', fixed: false });
  world.magnets.push(p);
  return p;
}

export function buildAnchor(world, x, y) {
  return addPoint(world, x, y, { r: 6, mass: 1, mat: 'iron', kind: 'anchor', fixed: true });
}

export function buildIronBall(world, x, y) {
  return addPoint(world, x, y, { r: 14, mass: 5, mat: 'iron', kind: 'ball' });
}

// Remove the nearest player-built part (right-click erase).
export function eraseNear(world, x, y) {
  let best = null, bestD = 22;
  for (const p of world.points) {
    if (p.dead || p.fixed || p.kind === 'cog' || p.kind === 'crate' || p.kind === 'chest' || p.kind === 'mill') continue;
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bestD) { best = p; bestD = d; }
  }
  if (!best) return false;
  best.dead = true;
  for (const l of world.links) {
    if (l.a === best || l.b === best) l.broken = true;
  }
  world.bombs = world.bombs.filter((b) => Math.hypot(b.x - x, b.y - y) > 22);
  burstParticles(world, best.x, best.y, '#888888', 6, 2);
  return true;
}
