// Tumbleworks physics engine: verlet point-mass bodies, breakable distance
// constraints, segment terrain collisions, wind and gravity-flip zones.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function random01() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createWorld() {
  return {
    points: [], links: [], terrain: [], zones: [], bells: [],
    particles: [], floats: [], bombs: [], magnets: [], pistons: [],
    gravity: 0.42, wind: 0, gust: 0, time: 0, shake: 0, quakeAt: -1,
    rng: mulberry32(1), nextId: 1, events: [],
  };
}

export function addPoint(world, x, y, opts = {}) {
  const p = {
    id: world.nextId++, x, y, px: x, py: y, r: opts.r ?? 5,
    mass: opts.mass ?? 1, fixed: !!opts.fixed, kind: opts.kind ?? 'node',
    mat: opts.mat ?? 'pine', dead: false, flash: 0, lift: opts.lift ?? 0,
    label: opts.label ?? '', vx: 0, vy: 0,
  };
  world.points.push(p);
  return p;
}

export function addLink(world, a, b, opts = {}) {
  const rest = opts.rest ?? Math.hypot(a.x - b.x, a.y - b.y);
  const link = {
    a, b, rest, strength: opts.strength ?? 9, kind: opts.kind ?? 'beam',
    mat: opts.mat ?? 'pine', broken: false, stress: 0,
    min: opts.min ?? rest, max: opts.max ?? rest,
  };
  world.links.push(link);
  return link;
}

export function addTerrain(world, x1, y1, x2, y2, mat = 'stone') {
  const seg = { x1, y1, x2, y2, mat };
  world.terrain.push(seg);
  return seg;
}

export function addGravityZone(world, x, y, w, h, flip) {
  const z = { x, y, w, h, flip: !!flip };
  world.zones.push(z);
  return z;
}

export function spawnParticle(world, x, y, vx, vy, color, life, size) {
  world.particles.push({ x, y, vx, vy, color, life, maxLife: life, size: size ?? 3 });
}

export function burstParticles(world, x, y, color, n, speed) {
  for (let i = 0; i < n; i++) {
    const a = world.rng() * Math.PI * 2;
    const s = speed * (0.3 + world.rng() * 0.7);
    spawnParticle(world, x, y, Math.cos(a) * s, Math.sin(a) * s - 1, color, 30 + world.rng() * 40, 2 + world.rng() * 3);
  }
}

export function addFloatText(world, x, y, text, color) {
  world.floats.push({ x, y, text, color: color ?? '#ffd34d', life: 90 });
}

function pointInZone(z, p) {
  return p.x >= z.x && p.x <= z.x + z.w && p.y >= z.y && p.y <= z.y + z.h;
}

export function stepWorld(world, dt) {
  world.time += dt;
  const g = world.gravity;
  // Wind: slow sine swell plus gust spikes.
  const swell = Math.sin(world.time * 0.35) * 0.05;
  world.wind = world.wind * 0.98 + (swell + world.gust) * 0.02;
  if (world.gust > 0.01) world.gust *= 0.985;
  if (world.quakeAt > 0 && world.time >= world.quakeAt) {
    world.shake = 9; world.quakeAt = -1;
    world.events.push({ type: 'quake', at: world.time });
  }
  if (world.shake > 0) world.shake *= 0.92;

  for (const p of world.points) {
    if (p.dead || p.fixed) continue;
    let gx = 0, gy = g;
    for (const z of world.zones) {
      if (pointInZone(z, p)) { gy = z.flip ? -g * 0.8 : g; }
    }
    const vx = (p.x - p.px) * 0.985;
    const vy = (p.y - p.py) * 0.985;
    p.px = p.x; p.py = p.y;
    p.x += vx + (world.wind + gx) * dt * dt * 60;
    p.y += vy + (gy - (p.lift ?? 0)) * dt * dt * 60;
    p.vx = vx; p.vy = vy;
    if (p.flash > 0) p.flash -= 1;
  }

  // Magnets pull iron points.
  for (const m of world.magnets) {
    if (m.dead) continue;
    for (const p of world.points) {
      if (p.dead || p.fixed || p.mat !== 'iron') continue;
      const dx = m.x - p.x, dy = m.y - p.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < 170 * 170 && d2 > 64) {
        const d = Math.sqrt(d2), pull = 0.9 * (1 - d / 170);
        p.x += (dx / d) * pull; p.y += (dy / d) * pull;
      }
    }
  }

  // Pistons breathe: rest length oscillates on a timer.
  for (const ps of world.pistons) {
    if (ps.link.broken) continue;
    const phase = Math.sin(world.time * 0.09 + ps.phase) * 0.5 + 0.5;
    ps.link.rest = ps.min + (ps.max - ps.min) * phase;
  }

  // Bombs tick down, then detonate: radial impulse + debris + chain.
  for (const b of world.bombs) {
    if (b.dead) continue;
    b.timer -= dt;
    if (b.timer <= 0) detonateBomb(world, b);
  }

  // Constraint iterations: hold beams, ropes and wheels together, break under load.
  for (let iter = 0; iter < 4; iter++) {
    for (const l of world.links) {
      if (l.broken) continue;
      const dx = l.b.x - l.a.x, dy = l.b.y - l.a.y;
      const d = Math.hypot(dx, dy) || 0.001;
      const strain = Math.abs(d - l.rest) / l.rest;
      l.stress = Math.max(l.stress * 0.9, strain);
      if (strain > l.strength * 0.02) {
        l.a.flash = 6; l.b.flash = 6;
        if (strain > l.strength * 0.055) {
          l.broken = true;
          burstParticles(world, (l.a.x + l.b.x) / 2, (l.a.y + l.b.y) / 2, '#c98f4e', 8, 2.5);
          world.events.push({ type: 'snap', at: world.time, x: l.a.x, y: l.a.y });
          continue;
        }
      }
      const diff = (d - l.rest) / d;
      const wa = l.a.fixed ? 0 : 1 / l.a.mass;
      const wb = l.b.fixed ? 0 : 1 / l.b.mass;
      const sum = wa + wb;
      if (sum === 0) continue;
      const ka = wa / sum, kb = wb / sum;
      l.a.x += dx * diff * ka; l.a.y += dy * diff * ka;
      l.b.x -= dx * diff * kb; l.b.y -= dy * diff * kb;
    }
  }

  collideTerrain(world);
  updateParticles(world);
}

function collideTerrain(world) {
  const FLOOR = 660;
  for (const p of world.points) {
    if (p.dead) continue;
    if (p.y + p.r > FLOOR && !p.fixed) {
      p.y = FLOOR - p.r;
      p.px = p.x - (p.x - p.px) * 0.4;
    }
    if (p.x < p.r) { p.x = p.r; }
    if (p.x > 952 - p.r) { p.x = 952 - p.r; }
    for (const s of world.terrain) {
      const dx = s.x2 - s.x1, dy = s.y2 - s.y1;
      const len2 = dx * dx + dy * dy || 1;
      let t = ((p.x - s.x1) * dx + (p.y - s.y1) * dy) / len2;
      t = Math.max(0, Math.min(1, t));
      const cx = s.x1 + dx * t, cy = s.y1 + dy * t;
      const ox = p.x - cx, oy = p.y - cy;
      const d = Math.hypot(ox, oy) || 0.001;
      if (d < p.r + 2) {
        p.x = cx + (ox / d) * (p.r + 2);
        p.y = cy + (oy / d) * (p.r + 2);
        p.px = p.x - (p.x - p.px) * 0.5;
        p.py = p.y - (p.y - p.py) * 0.5;
      }
    }
  }
}

function updateParticles(world) {
  for (const pt of world.particles) {
    pt.x += pt.vx; pt.y += pt.vy; pt.vy += 0.12; pt.life -= 1;
  }
  world.particles = world.particles.filter((pt) => pt.life > 0 && pt.y < 720);
  for (const f of world.floats) { f.y -= 0.6; f.life -= 1; }
  world.floats = world.floats.filter((f) => f.life > 0);
}

export function detonateBomb(world, bomb) {
  bomb.dead = true;
  world.shake = 10;
  burstParticles(world, bomb.x, bomb.y, '#ff9a3c', 26, 6);
  burstParticles(world, bomb.x, bomb.y, '#5a5a5a', 14, 3);
  world.events.push({ type: 'boom', at: world.time, x: bomb.x, y: bomb.y });
  for (const p of world.points) {
    if (p.dead || p.fixed) continue;
    const dx = p.x - bomb.x, dy = p.y - bomb.y;
    const d = Math.hypot(dx, dy) || 1;
    if (d < 150) {
      const force = (1 - d / 150) * 26;
      p.x += (dx / d) * force; p.y += (dy / d) * force - 4;
    }
  }
  for (const l of world.links) {
    if (l.broken) continue;
    const mx = (l.a.x + l.b.x) / 2, my = (l.a.y + l.b.y) / 2;
    if (Math.hypot(mx - bomb.x, my - bomb.y) < 110) {
      l.broken = true;
      burstParticles(world, mx, my, '#c98f4e', 6, 2);
    }
  }
  // Chain reaction: nearby bells ring and pay bonus scrap.
  for (const bell of world.bells) {
    if (!bell.rung && Math.hypot(bell.x - bomb.x, bell.y - bomb.y) < 190) {
      bell.rung = true; bell.ringT = world.time;
      world.events.push({ type: 'bell', at: world.time, x: bell.x, y: bell.y });
      addFloatText(world, bell.x, bell.y - 24, '+15 SCRAP', '#ffd34d');
    }
  }
}

export function countStandingLinks(world) {
  return world.links.filter((l) => !l.broken).length;
}

export function worldSnapshot(world) {
  return JSON.stringify({
    points: world.points.map((p) => ({ ...p })),
    links: world.links.map((l) => ({ a: l.a.id, b: l.b.id, rest: l.rest, strength: l.strength, kind: l.kind, mat: l.mat, min: l.min, max: l.max })),
  });
}
