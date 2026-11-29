// Tumbleworks renderer: canvas 2D drawing of the foundry yard, the parts,
// the particles and the dense side HUD panel.
import { MATERIALS, PARTS, partById } from './parts.js';
import { YARDS } from './yards.js';

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const PANEL_X = 960;
export const PLAY_W = 952;

const SKY_TOP = '#2b3a55';
const SKY_BOT = '#7a6a52';
const PANEL_BG = '#221a12';
const PANEL_LINE = '#4a3823';

export const PANEL_LAYOUT = {
  yards: YARDS.map((yd, i) => ({ id: yd.id, y0: 58 + i * 20, y1: 78 + i * 20 })),
  buttons: [
    { x: 974, y: 608, w: 90, h: 26, action: 'play' },
    { x: 1072, y: 608, w: 90, h: 26, action: 'undo' },
    { x: 1170, y: 608, w: 90, h: 26, action: 'clear' },
    { x: 974, y: 638, w: 142, h: 24, action: 'demo' },
    { x: 1124, y: 638, w: 142, h: 24, action: 'help' },
  ],
};

export function drawGame(ctx, world, state) {
  ctx.save();
  if (world.shake > 0.4) {
    ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  }
  drawSky(ctx, world, state);
  drawGravityZones(ctx, world, state);
  drawTerrain(ctx, world);
  drawLinks(ctx, world);
  drawPoints(ctx, world);
  drawBombs(ctx, world);
  drawBells(ctx, world);
  drawGoalMarkers(ctx, world);
  drawParticles(ctx, world);
  drawFloatTexts(ctx, world);
  drawBuildGhost(ctx, world, state);
  ctx.restore();
  drawHudPanel(ctx, world, state);
  if (state.help) drawHelpOverlay(ctx);
  if (state.phase === 'won' || state.phase === 'lost') drawResultBanner(ctx, state);
}

function drawSky(ctx, world, state) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, SKY_TOP);
  grad.addColorStop(0.7, SKY_BOT);
  grad.addColorStop(1, '#3a2c1e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, PLAY_W, VIEW_H);
  // Foundry skyline: chimneys, cranes and a big riveted moon.
  ctx.fillStyle = '#241c14';
  ctx.fillRect(40, 420, 60, 240);
  ctx.fillRect(120, 460, 46, 200);
  ctx.fillRect(760, 430, 70, 230);
  ctx.fillRect(830, 470, 40, 190);
  ctx.fillStyle = '#1d1610';
  ctx.fillRect(200, 380, 12, 280);
  ctx.fillRect(200, 380, 160, 10);
  ctx.fillStyle = '#e8d9a8';
  ctx.beginPath(); ctx.arc(820, 110, 42, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#c9b478';
  ctx.beginPath(); ctx.arc(806, 100, 9, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(834, 122, 6, 0, Math.PI * 2); ctx.fill();
  // Drifting cloud puffs.
  ctx.fillStyle = 'rgba(232, 217, 168, 0.14)';
  for (let i = 0; i < 4; i++) {
    const cx = ((world.time * 6 + i * 260) % 1100) - 80;
    ctx.beginPath(); ctx.ellipse(cx, 90 + i * 40, 70, 16, 0, 0, Math.PI * 2); ctx.fill();
  }
  // Build grid dots in build phase.
  if (state.phase === 'build') {
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    for (let gx = 20; gx < PLAY_W; gx += 40) {
      for (let gy = 20; gy < 660; gy += 40) {
        ctx.fillRect(gx, gy, 2, 2);
      }
    }
  }
}

function drawGravityZones(ctx, world, state) {
  for (const z of world.zones) {
    ctx.save();
    ctx.globalAlpha = state.showGravity ? 0.4 : 0.13;
    ctx.fillStyle = z.flip ? '#9b59d0' : '#4d8fd1';
    ctx.fillRect(z.x, z.y, z.w, z.h);
    ctx.globalAlpha = 0.9;
    ctx.strokeStyle = z.flip ? '#d0a0ff' : '#9cc8ff';
    ctx.setLineDash([6, 6]);
    ctx.lineWidth = 2;
    ctx.strokeRect(z.x, z.y, z.w, z.h);
    ctx.setLineDash([]);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(z.flip ? '▲ GRAVITY FLIP ▲' : 'GRAVITY ZONE', z.x + z.w / 2, z.y + z.h - 10);
    ctx.restore();
  }
}

function drawTerrain(ctx, world) {
  for (const s of world.terrain) {
    const len = Math.hypot(s.x2 - s.x1, s.y2 - s.y1);
    const ang = Math.atan2(s.y2 - s.y1, s.x2 - s.x1);
    ctx.save();
    ctx.translate(s.x1, s.y1);
    ctx.rotate(ang);
    if (s.mat === 'wood') {
      ctx.fillStyle = '#7a5230';
      ctx.fillRect(0, -6, len, 12);
      ctx.fillStyle = '#a4713d';
      ctx.fillRect(0, -6, len, 5);
      ctx.fillStyle = '#5d3c20';
      for (let x = 8; x < len; x += 26) ctx.fillRect(x, -6, 2, 12);
    } else if (s.mat === 'iron') {
      ctx.fillStyle = '#5c6672';
      ctx.fillRect(0, -6, len, 12);
      ctx.fillStyle = '#8d9aa8';
      ctx.fillRect(0, -6, len, 4);
      ctx.fillStyle = '#3a424c';
      for (let x = 10; x < len; x += 30) { ctx.beginPath(); ctx.arc(x, 0, 3, 0, Math.PI * 2); ctx.fill(); }
    } else {
      ctx.fillStyle = '#4c4a44';
      ctx.fillRect(0, -6, len, 12);
      ctx.fillStyle = '#6e6a60';
      ctx.fillRect(0, -6, len, 5);
      ctx.fillStyle = '#3a3833';
      for (let x = 6; x < len; x += 34) ctx.fillRect(x, -2, 12, 3);
    }
    ctx.restore();
  }
  // The chasm pit glow.
  ctx.fillStyle = 'rgba(255, 90, 40, 0.12)';
  ctx.fillRect(330, 560, 290, 100);
}

function drawLinks(ctx, world) {
  for (const l of world.links) {
    if (l.broken) continue;
    const m = MATERIALS[l.mat] ?? MATERIALS.pine;
    const stress = l.stress ?? 0;
    ctx.save();
    ctx.strokeStyle = l.a.flash > 0 || l.b.flash > 0 ? '#ff5a3c' : m.color;
    ctx.lineWidth = l.kind === 'rope' || l.kind === 'tether' ? 2 : l.mat === 'iron' ? 6 : 7;
    if (l.kind === 'piston') {
      ctx.strokeStyle = '#d8b13c';
      ctx.lineWidth = 9;
    }
    ctx.beginPath();
    ctx.moveTo(l.a.x, l.a.y);
    ctx.lineTo(l.b.x, l.b.y);
    ctx.stroke();
    if (l.kind !== 'rope' && l.kind !== 'tether') {
      ctx.strokeStyle = m.dark;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(l.a.x, l.a.y + 2);
      ctx.lineTo(l.b.x, l.b.y + 2);
      ctx.stroke();
    }
    if (stress > 0.12) {
      ctx.strokeStyle = 'rgba(255, 60, 30, 0.85)';
      ctx.lineWidth = 2;
      const mx = (l.a.x + l.b.x) / 2, my = (l.a.y + l.b.y) / 2;
      ctx.beginPath(); ctx.arc(mx, my, 7 + stress * 30, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }
}

function drawPoints(ctx, world) {
  for (const p of world.points) {
    if (p.dead) continue;
    ctx.save();
    if (p.kind === 'wheel') {
      ctx.fillStyle = '#2e2e33';
      ctx.beginPath(); ctx.arc(p.x, p.y, 16, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#c9c9c9';
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(p.x, p.y, 16, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = '#8d9aa8';
      ctx.lineWidth = 2;
      const rot = (world.time * 0.05 + p.id) % (Math.PI * 2);
      for (let i = 0; i < 3; i++) {
        const a = rot + (i * Math.PI * 2) / 3;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + Math.cos(a) * 14, p.y + Math.sin(a) * 14); ctx.stroke();
      }
      ctx.fillStyle = '#d8b13c';
      ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, Math.PI * 2); ctx.fill();
    } else if (p.kind === 'balloon') {
      const bob = Math.sin(world.time * 0.08 + p.id) * 3;
      ctx.fillStyle = '#ff5a5a';
      ctx.beginPath(); ctx.ellipse(p.x, p.y + bob, 15, 19, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ff8a8a';
      ctx.beginPath(); ctx.ellipse(p.x - 5, p.y + bob - 6, 5, 8, -0.4, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#7a2a2a';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(p.x - 8, p.y + bob + 16); ctx.lineTo(p.x, p.y + 26); ctx.lineTo(p.x + 8, p.y + bob + 16); ctx.stroke();
      ctx.fillStyle = '#4d2a10';
      ctx.fillRect(p.x - 4, p.y + 24, 8, 6);
    } else if (p.kind === 'cog') {
      drawCog(ctx, p.x, p.y, 15, '#d8b13c', '#8a6d1f');
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('COG', p.x, p.y - 22);
    } else if (p.kind === 'crate') {
      ctx.fillStyle = '#a4713d';
      ctx.fillRect(p.x - 15, p.y - 15, 30, 30);
      ctx.strokeStyle = '#5d3c20';
      ctx.lineWidth = 3;
      ctx.strokeRect(p.x - 15, p.y - 15, 30, 30);
      ctx.beginPath(); ctx.moveTo(p.x - 15, p.y - 15); ctx.lineTo(p.x + 15, p.y + 15); ctx.moveTo(p.x + 15, p.y - 15); ctx.lineTo(p.x - 15, p.y + 15); ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('CRATE', p.x, p.y - 20);
    } else if (p.kind === 'chest') {
      ctx.fillStyle = '#5c3a1e';
      ctx.fillRect(p.x - 16, p.y - 12, 32, 24);
      ctx.fillStyle = '#7a5230';
      ctx.fillRect(p.x - 16, p.y - 16, 32, 8);
      ctx.fillStyle = '#d8b13c';
      ctx.fillRect(p.x - 3, p.y - 6, 6, 10);
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 9px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('CHEST', p.x, p.y - 22);
    } else if (p.kind === 'magnet') {
      ctx.strokeStyle = '#c0392b';
      ctx.lineWidth = 7;
      ctx.beginPath(); ctx.arc(p.x, p.y, 9, Math.PI, 0); ctx.stroke();
      ctx.strokeStyle = '#e8e8e8';
      ctx.beginPath(); ctx.moveTo(p.x - 9, p.y); ctx.lineTo(p.x - 9, p.y + 8); ctx.moveTo(p.x + 9, p.y); ctx.lineTo(p.x + 9, p.y + 8); ctx.stroke();
    } else if (p.kind === 'anchor') {
      ctx.fillStyle = '#d8b13c';
      ctx.beginPath(); ctx.moveTo(p.x, p.y - 10); ctx.lineTo(p.x + 8, p.y + 8); ctx.lineTo(p.x - 8, p.y + 8); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#8a6d1f';
      ctx.beginPath(); ctx.arc(p.x, p.y, 3, 0, Math.PI * 2); ctx.fill();
    } else if (p.kind === 'ball') {
      ctx.fillStyle = '#3a3f46';
      ctx.beginPath(); ctx.arc(p.x, p.y, 14, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#6a7078';
      ctx.beginPath(); ctx.arc(p.x - 4, p.y - 5, 5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#8d9aa8';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(p.x, p.y, 14, 0, Math.PI * 2); ctx.stroke();
    } else if (p.kind === 'bellpeg') {
      // invisible peg, drawn with the bell itself
    } else {
      const m = MATERIALS[p.mat] ?? MATERIALS.pine;
      ctx.fillStyle = p.flash > 0 ? '#ff5a3c' : m.color;
      ctx.strokeStyle = m.dark;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      if (p.kind === 'mill') {
        ctx.fillStyle = '#fff2c9';
        ctx.font = 'bold 8px monospace';
        ctx.textAlign = 'center';
        ctx.fillText('MILL', p.x, p.y - 10);
      }
    }
    ctx.restore();
  }
}

function drawCog(ctx, x, y, r, color, dark) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI * 2) / 8;
    ctx.rect(Math.cos(a) * r - 3, Math.sin(a) * r - 3, 6, 6);
  }
  ctx.fill();
  ctx.beginPath(); ctx.arc(0, 0, r * 0.8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = dark;
  ctx.beginPath(); ctx.arc(0, 0, r * 0.35, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawBombs(ctx, world) {
  for (const b of world.bombs) {
    if (b.dead) continue;
    ctx.save();
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath(); ctx.arc(b.x, b.y, 11, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#666';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(b.x, b.y, 11, 0, Math.PI * 2); ctx.stroke();
    const flick = Math.sin(world.time * 0.6) > 0;
    ctx.fillStyle = flick ? '#ffd34d' : '#ff5a3c';
    ctx.beginPath(); ctx.arc(b.x + 7, b.y - 9, 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(Math.max(0, b.timer).toFixed(1), b.x, b.y - 16);
    ctx.restore();
  }
}

function drawBells(ctx, world) {
  for (const bell of world.bells) {
    const ring = bell.rung && world.time - bell.ringT < 1.2;
    const wob = ring ? Math.sin((world.time - bell.ringT) * 20) * 0.2 : 0;
    ctx.save();
    ctx.translate(bell.x, bell.y);
    ctx.rotate(wob);
    ctx.fillStyle = ring ? '#ffe98a' : '#d8b13c';
    ctx.beginPath();
    ctx.moveTo(-12, 10); ctx.lineTo(-9, -8); ctx.quadraticCurveTo(0, -16, 9, -8); ctx.lineTo(12, 10);
    ctx.quadraticCurveTo(0, 15, -12, 10);
    ctx.fill();
    ctx.strokeStyle = '#8a6d1f';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#8a6d1f';
    ctx.beginPath(); ctx.arc(0, 13, 3, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    if (ring) {
      ctx.strokeStyle = 'rgba(255, 233, 138, 0.8)';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(bell.x, bell.y, 20 + (world.time - bell.ringT) * 30, 0, Math.PI * 2); ctx.stroke();
    }
  }
}

function drawGoalMarkers(ctx, world) {
  if (world.hook) {
    ctx.save();
    ctx.strokeStyle = '#d8b13c';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(world.hook.x, world.hook.y, 12, 0.4, Math.PI * 1.6); ctx.stroke();
    ctx.fillStyle = '#ffd34d';
    ctx.font = 'bold 11px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('SKY HOOK', world.hook.x, world.hook.y - 20);
    ctx.restore();
  }
  if (world.yardId === 'chasm') {
    ctx.fillStyle = '#ffd34d';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('▼ FAR LEDGE — DELIVER THE COG ▼', 786, 540);
  }
  if (world.yardId === 'tower') {
    ctx.fillStyle = '#ffd34d';
    ctx.font = 'bold 12px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('— BUILD 3 BELLS HIGH —', 480, 90);
  }
}

function drawParticles(ctx, world) {
  for (const pt of world.particles) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
    ctx.restore();
  }
}

function drawFloatTexts(ctx, world) {
  ctx.font = 'bold 13px monospace';
  ctx.textAlign = 'center';
  for (const f of world.floats) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, f.life / 40);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
    ctx.restore();
  }
}

function drawBuildGhost(ctx, world, state) {
  if (!state.mouse || state.phase !== 'build' || state.mouse.x > PLAY_W) return;
  const part = partById(state.tool);
  ctx.save();
  ctx.globalAlpha = 0.65;
  ctx.strokeStyle = '#ffd34d';
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 4]);
  if (part.kind === 'drag' && state.dragStart) {
    ctx.beginPath(); ctx.moveTo(state.dragStart.x, state.dragStart.y); ctx.lineTo(state.mouse.x, state.mouse.y); ctx.stroke();
    ctx.fillStyle = '#ffd34d';
    ctx.beginPath(); ctx.arc(state.dragStart.x, state.dragStart.y, 5, 0, Math.PI * 2); ctx.fill();
  } else if (part.kind === 'click') {
    ctx.beginPath(); ctx.arc(state.mouse.x, state.mouse.y, 14, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#ffd34d';
    ctx.font = '11px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`${part.name} — ${part.cost} scrap`, state.mouse.x + 18, state.mouse.y + 4);
  }
  ctx.restore();
}

// ---------- Side HUD panel ----------
function drawHudPanel(ctx, world, state) {
  ctx.save();
  ctx.fillStyle = PANEL_BG;
  ctx.fillRect(PANEL_X, 0, VIEW_W - PANEL_X, VIEW_H);
  ctx.strokeStyle = PANEL_LINE;
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(PANEL_X, 0); ctx.lineTo(PANEL_X, VIEW_H); ctx.stroke();

  let y = 12;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd34d';
  ctx.font = 'bold 22px monospace';
  ctx.fillText('TUMBLEWORKS', PANEL_X + 14, y + 12);
  ctx.fillStyle = '#c9a86a';
  ctx.font = '11px monospace';
  ctx.fillText('THE GRAVITY FOUNDRY', PANEL_X + 14, y + 28);
  y += 42;

  // Yard roster with stars.
  ctx.fillStyle = '#8a6d4d';
  ctx.font = 'bold 11px monospace';
  ctx.fillText('— CHALLENGE YARDS —', PANEL_X + 14, y);
  y += 16;
  for (const yd of YARDS) {
    const active = yd.id === state.yardId;
    const stars = state.results[yd.id]?.stars ?? 0;
    ctx.fillStyle = active ? '#3a2c1e' : 'transparent';
    if (active) ctx.fillRect(PANEL_X + 8, y - 12, 304, 20);
    ctx.fillStyle = active ? '#ffd34d' : '#e8dcc0';
    ctx.font = (active ? 'bold ' : '') + '12px monospace';
    ctx.fillText(`${yd.num}. ${yd.name}`, PANEL_X + 14, y + 2);
    ctx.fillStyle = '#ffd34d';
    ctx.textAlign = 'right';
    ctx.fillText('★'.repeat(stars) + '☆'.repeat(3 - stars), PANEL_X + 306, y + 2);
    ctx.textAlign = 'left';
    y += 20;
  }
  y += 4;

  // Scrap economy.
  ctx.fillStyle = '#8a6d4d';
  ctx.font = 'bold 11px monospace';
  ctx.fillText('— SCRAP ECONOMY —', PANEL_X + 14, y);
  y += 16;
  ctx.fillStyle = '#e8dcc0';
  ctx.font = '13px monospace';
  ctx.fillText(`Balance: ${state.scrap} scrap`, PANEL_X + 14, y);
  ctx.fillStyle = state.spent > 0 ? '#ff9a7a' : '#9fd68a';
  ctx.fillText(`Spent: ${state.spent}`, PANEL_X + 190, y);
  y += 16;
  const yard = YARDS.find((d) => d.id === state.yardId);
  ctx.fillStyle = '#c9a86a';
  ctx.font = '11px monospace';
  ctx.fillText(`Par ${yard.par}  •  Reward ${yard.reward}`, PANEL_X + 14, y);
  y += 18;

  // Objective box.
  ctx.fillStyle = '#2e2416';
  ctx.fillRect(PANEL_X + 10, y, 300, 46);
  ctx.strokeStyle = PANEL_LINE;
  ctx.strokeRect(PANEL_X + 10, y, 300, 46);
  ctx.fillStyle = '#ffd34d';
  ctx.font = 'bold 11px monospace';
  ctx.fillText('OBJECTIVE', PANEL_X + 18, y + 15);
  ctx.fillStyle = '#f0e6cc';
  ctx.font = '11px monospace';
  wrapText(ctx, yard.objective, PANEL_X + 18, y + 30, 284, 13);
  y += 56;

  // Parts palette with costs and hotkeys.
  ctx.fillStyle = '#8a6d4d';
  ctx.font = 'bold 11px monospace';
  ctx.fillText('— PARTS PALETTE —', PANEL_X + 14, y);
  y += 16;
  ctx.font = '12px monospace';
  for (const p of PARTS) {
    const sel = p.id === state.tool;
    if (sel) { ctx.fillStyle = '#4a3418'; ctx.fillRect(PANEL_X + 8, y - 12, 304, 19); }
    ctx.fillStyle = sel ? '#ffd34d' : '#e8dcc0';
    ctx.fillText(`[${p.key}] ${p.name}`, PANEL_X + 14, y + 2);
    ctx.textAlign = 'right';
    ctx.fillStyle = p.cost === 0 ? '#9fd68a' : '#ffd34d';
    ctx.fillText(p.cost === 0 ? 'FREE' : `${p.cost}`, PANEL_X + 306, y + 2);
    ctx.textAlign = 'left';
    y += 18;
  }
  y += 2;

  // Materials legend.
  ctx.fillStyle = '#8a6d4d';
  ctx.font = 'bold 11px monospace';
  ctx.fillText('— MATERIALS (M cycles) —', PANEL_X + 14, y);
  y += 14;
  ctx.font = '11px monospace';
  for (const [key, m] of Object.entries(MATERIALS)) {
    ctx.fillStyle = m.color;
    ctx.fillRect(PANEL_X + 14, y - 9, 12, 9);
    ctx.fillStyle = '#e8dcc0';
    const cur = key === state.material ? ' ◄' : '';
    ctx.fillText(`${m.name} · str ${m.strength}${cur}`, PANEL_X + 32, y);
    y += 13;
  }
  y += 2;

  // Wind + gravity indicators.
  ctx.fillStyle = '#8a6d4d';
  ctx.font = 'bold 11px monospace';
  ctx.fillText('— CONDITIONS —', PANEL_X + 14, y);
  y += 14;
  const windPct = Math.round(Math.abs(world.wind) * 100);
  ctx.fillStyle = '#e8dcc0';
  ctx.font = '12px monospace';
  ctx.fillText(`Wind: ${world.wind >= 0 ? '→' : '←'} ${windPct}%${world.gust > 0.05 ? '  GUST!' : ''}`, PANEL_X + 14, y);
  y += 14;
  ctx.fillText(`Gravity: ${state.showGravity ? 'ZONES SHOWN (G)' : 'normal'}`, PANEL_X + 14, y);
  y += 14;
  ctx.fillText(`Timer: ${Math.floor(world.time)}s  •  ${state.phase === 'play' ? '▶ RUNNING' : state.phase === 'build' ? '■ BUILDING' : state.phase.toUpperCase()}`, PANEL_X + 14, y);
  y += 18;

  // Buttons.
  drawButton(ctx, PANEL_X + 14, y, 90, 26, state.phase === 'play' ? '❚❚ PAUSE' : '▶ PLAY', state.phase === 'play');
  drawButton(ctx, PANEL_X + 112, y, 90, 26, 'UNDO (U)', false);
  drawButton(ctx, PANEL_X + 210, y, 90, 26, 'CLEAR (X)', false);
  y += 30;
  drawButton(ctx, PANEL_X + 14, y, 142, 24, 'DEMO BUILD', false);
  drawButton(ctx, PANEL_X + 164, y, 142, 24, 'HELP (H)', false);
  y += 30;

  // Foreman bark.
  ctx.fillStyle = '#c9a86a';
  ctx.font = 'italic 11px monospace';
  wrapText(ctx, state.bark || yard.brief, PANEL_X + 14, y, 292, 13);
  ctx.restore();
}

function drawButton(ctx, x, y, w, h, label, active) {
  ctx.fillStyle = active ? '#6a4a1a' : '#3a2c1e';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#8a6d4d';
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, w, h);
  ctx.fillStyle = '#ffd34d';
  ctx.font = 'bold 11px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(label, x + w / 2, y + 17);
  ctx.textAlign = 'left';
}

function wrapText(ctx, text, x, y, maxW, lineH) {
  const words = text.split(' ');
  let line = '';
  let cy = y;
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, cy);
      line = w;
      cy += lineH;
    } else line = test;
  }
  if (line) ctx.fillText(line, x, cy);
}

function drawHelpOverlay(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(20, 14, 8, 0.92)';
  ctx.fillRect(80, 80, 800, 520);
  ctx.strokeStyle = '#ffd34d';
  ctx.lineWidth = 2;
  ctx.strokeRect(80, 80, 800, 520);
  ctx.fillStyle = '#ffd34d';
  ctx.font = 'bold 20px monospace';
  ctx.fillText('HOW TO PLAY — TUMBLEWORKS', 110, 120);
  ctx.fillStyle = '#f0e6cc';
  ctx.font = '13px monospace';
  const lines = [
    'Drag with the mouse to lay beams, ropes and pistons.',
    'Click to place wheels, balloons, bombs, magnets and balls.',
    'Keys 1–9 pick a part. M cycles material (pine / iron / glass / rubber).',
    'R rotates your next drag. Right-click deletes a part.',
    'SPACE plays or pauses the machine. U undoes. X clears the yard.',
    'G shows the gravity-flip zones. H closes this help.',
    '',
    'Win a yard to earn its reward minus the scrap you spent.',
    'Three stars need a cheap, clever build. Bombs ring bells: +15 scrap each.',
    'Magnets pull iron. Pistons pump on a timer. Wind gusts break weak joints.',
    '',
    'Foreman Bramm is watching. Build something that holds.',
  ];
  lines.forEach((l, i) => ctx.fillText(l, 110, 150 + i * 24));
  ctx.restore();
}

function drawResultBanner(ctx, state) {
  const won = state.phase === 'won';
  ctx.save();
  ctx.fillStyle = won ? 'rgba(40, 80, 30, 0.92)' : 'rgba(90, 30, 20, 0.92)';
  ctx.fillRect(226, 240, 500, 150);
  ctx.strokeStyle = '#ffd34d';
  ctx.lineWidth = 3;
  ctx.strokeRect(226, 240, 500, 150);
  ctx.fillStyle = '#ffd34d';
  ctx.font = 'bold 28px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(won ? '★ YARD COMPLETE ★' : 'YARD FAILED', 476, 285);
  ctx.fillStyle = '#f0e6cc';
  ctx.font = '14px monospace';
  ctx.fillText(state.resultText ?? '', 476, 318);
  if (won && state.result) {
    ctx.font = 'bold 16px monospace';
    ctx.fillText(`Net payout: ${state.result.net} scrap   •   ${'★'.repeat(state.result.stars)}${'☆'.repeat(3 - state.result.stars)}`, 476, 348);
    ctx.font = '12px monospace';
    ctx.fillText('Click a yard on the right to play the next one.', 476, 372);
  } else {
    ctx.font = '12px monospace';
    ctx.fillText('Press X to clear and rebuild, or pick another yard.', 476, 348);
  }
  ctx.restore();
}
