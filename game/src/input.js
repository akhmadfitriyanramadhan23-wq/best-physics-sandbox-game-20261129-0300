// Tumbleworks input: mouse placement, drag building, right-click erase,
// keyboard shortcuts and side-panel clicks. All coordinates are canvas
// pixels; the play field is x < 952 and the HUD panel is x >= 960.
import { PARTS, buildBalloon, buildBeam, buildBomb, buildIronBall, buildMagnet, buildAnchor, buildPiston, buildRope, buildWheel, eraseNear, partById } from './parts.js';
import { playClickSound, playPlaceSound } from './audio.js';
import { PANEL_LAYOUT } from './render.js';

const MAT_ORDER = ['pine', 'iron', 'glass', 'rubber'];

export function attachInput(canvas, world, state, ctrl) {
  let dragging = false;

  function canvasPos(ev) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((ev.clientX - rect.left) / rect.width) * 1280,
      y: ((ev.clientY - rect.top) / rect.height) * 720,
    };
  }

  function payCost(part) {
    if (state.scrap < part.cost) {
      state.bark = 'Foreman Bramm: "Not enough scrap for that, lad!"';
      return false;
    }
    state.scrap -= part.cost;
    state.spent += part.cost;
    return true;
  }

  function pushUndo() {
    state.undoStack.push({
      points: world.points.map((p) => ({ ...p })),
      links: world.links.map((l) => ({ aId: l.a.id, bId: l.b.id, rest: l.rest, strength: l.strength, kind: l.kind, mat: l.mat, min: l.min, max: l.max })),
      bombs: world.bombs.map((b) => ({ ...b })),
      scrap: state.scrap, spent: state.spent,
    });
    if (state.undoStack.length > 25) state.undoStack.shift();
  }

  function placeClickPart(x, y) {
    const part = partById(state.tool);
    if (!payCost(part)) return;
    pushUndo();
    if (part.id === 'wheel') buildWheel(world, x, y, 'rubber');
    else if (part.id === 'balloon') buildBalloon(world, x, y);
    else if (part.id === 'bomb') buildBomb(world, x, y);
    else if (part.id === 'magnet') buildMagnet(world, x, y);
    else if (part.id === 'anchor') buildAnchor(world, x, y);
    else if (part.id === 'ball') buildIronBall(world, x, y);
    playPlaceSound();
    state.bark = `Foreman Bramm: "${part.name} placed. ${state.scrap} scrap left."`;
  }

  function placeDragPart(x1, y1, x2, y2) {
    if (Math.hypot(x2 - x1, y2 - y1) < 12) return;
    const part = partById(state.tool);
    if (!payCost(part)) return;
    pushUndo();
    if (part.id === 'beam') buildBeam(world, x1, y1, x2, y2, state.material);
    else if (part.id === 'piston') buildPiston(world, x1, y1, x2, y2);
    else if (part.id === 'rope') buildRope(world, x1, y1, x2, y2);
    playPlaceSound();
  }

  function panelClick(x, y) {
    const L = PANEL_LAYOUT;
    for (let i = 0; i < L.yards.length; i++) {
      const r = L.yards[i];
      if (y >= r.y0 && y <= r.y1) { ctrl.selectYard(r.id); return true; }
    }
    for (const b of L.buttons) {
      if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
        ctrl.pressButton(b.action);
        return true;
      }
    }
    return false;
  }

  canvas.addEventListener('mousedown', (ev) => {
    const p = canvasPos(ev);
    state.mouse = p;
    if (p.x >= 960) { panelClick(p.x, p.y); return; }
    if (state.phase === 'won' || state.phase === 'lost') return;
    if (ev.button === 2) {
      pushUndo();
      if (eraseNear(world, p.x, p.y)) playClickSound();
      return;
    }
    if (state.phase !== 'build') return;
    dragging = true;
    state.dragStart = p;
  });

  canvas.addEventListener('mousemove', (ev) => {
    state.mouse = canvasPos(ev);
  });

  canvas.addEventListener('mouseup', (ev) => {
    const p = canvasPos(ev);
    state.mouse = p;
    if (!dragging || !state.dragStart) { dragging = false; return; }
    dragging = false;
    const part = partById(state.tool);
    if (part.kind === 'drag') placeDragPart(state.dragStart.x, state.dragStart.y, p.x, p.y);
    else placeClickPart(p.x, p.y);
    state.dragStart = null;
  });

  canvas.addEventListener('contextmenu', (ev) => ev.preventDefault());

  window.addEventListener('keydown', (ev) => {
    if (ev.repeat) return;
    const k = ev.key.toLowerCase();
    const part = PARTS.find((p) => p.key === ev.key);
    if (part) { state.tool = part.id; playClickSound(); return; }
    if (k === ' ') { ev.preventDefault(); ctrl.togglePlay(); }
    else if (k === 'x') ctrl.clearYard();
    else if (k === 'u') ctrl.undo();
    else if (k === 'g') { state.showGravity = !state.showGravity; }
    else if (k === 'h') { state.help = !state.help; }
    else if (k === 'm') {
      const i = MAT_ORDER.indexOf(state.material);
      state.material = MAT_ORDER[(i + 1) % MAT_ORDER.length];
      playClickSound();
    } else if (k === 'r') {
      state.angle = ((state.angle ?? 0) + 15) % 180;
    }
  });

  return { pushUndo };
}
