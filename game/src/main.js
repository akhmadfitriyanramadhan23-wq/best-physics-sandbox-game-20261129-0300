// Tumbleworks main: game state, the loop, yard switching, win handling
// and the deterministic screenshot staging hook (?shot=<name>&seed=1).
import { createWorld, mulberry32, stepWorld } from './physics.js';
import { checkYardWin, demoBuild, setupYard, yardById } from './yards.js';
import { drawGame } from './render.js';
import { attachInput } from './input.js';
import { stageShotByName } from './staging.js';
import {
  ensureAudio, playBellSound, playBoomSound, playClickSound,
  playCreakSound, playLoseSound, playSnapSound, playWinSound,
} from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

export const gameState = {
  yardId: 'chasm',
  scrap: 500,
  spent: 0,
  tool: 'beam',
  material: 'pine',
  angle: 0,
  phase: 'build',
  speed: 1,
  showGravity: false,
  help: false,
  bark: '',
  mouse: null,
  dragStart: null,
  undoStack: [],
  results: {},
  result: null,
  resultText: '',
  shotMode: false,
};

const world = createWorld();
world.phase = 'build';
let lastEventCount = 0;

function loadYard(yardId) {
  const yard = yardById(yardId);
  gameState.yardId = yardId;
  gameState.scrap = 500;
  gameState.spent = 0;
  gameState.phase = 'build';
  gameState.result = null;
  gameState.resultText = '';
  gameState.undoStack = [];
  gameState.bark = yard.brief;
  setupYard(world, yard);
  world.phase = 'build';
  lastEventCount = 0;
}

function togglePlay() {
  if (gameState.phase === 'build') {
    gameState.phase = 'play';
    world.phase = 'play';
    gameState.bark = 'Foreman Bramm: "Let her rip!"';
    ensureAudio();
  } else if (gameState.phase === 'play') {
    gameState.phase = 'build';
    world.phase = 'build';
    gameState.bark = 'Foreman Bramm: "Hold up. Back to the bench."';
  }
  playClickSound();
}

function clearYard() {
  const yard = yardById(gameState.yardId);
  gameState.scrap = 500;
  gameState.spent = 0;
  gameState.phase = 'build';
  gameState.result = null;
  gameState.resultText = '';
  gameState.undoStack = [];
  setupYard(world, yard);
  world.phase = 'build';
  gameState.bark = 'Foreman Bramm: "Clean slate. Build it better."';
  playClickSound();
}

function undo() {
  const snap = gameState.undoStack.pop();
  if (!snap) return;
  const byId = new Map(snap.points.map((p) => [p.id, p]));
  world.points = snap.points.map((p) => ({ ...p }));
  const live = new Map(world.points.map((p) => [p.id, p]));
  world.links = snap.links.map((l) => ({
    a: live.get(l.aId), b: live.get(l.bId),
    rest: l.rest, strength: l.strength, kind: l.kind, mat: l.mat,
    min: l.min, max: l.max, broken: false, stress: 0,
  })).filter((l) => l.a && l.b);
  world.bombs = snap.bombs.map((b) => ({ ...b }));
  world.magnets = world.points.filter((p) => p.kind === 'magnet');
  world.pistons = world.pistons.filter((ps) => world.links.includes(ps.link));
  gameState.scrap = snap.scrap;
  gameState.spent = snap.spent;
  playClickSound();
}

function runDemoBuild() {
  const yard = yardById(gameState.yardId);
  const cost = 60;
  if (gameState.scrap < cost) {
    gameState.bark = 'Foreman Bramm: "Demo build costs 60 scrap. Earn it first!"';
    return;
  }
  gameState.scrap -= cost;
  gameState.spent += cost;
  demoBuild(world, yard);
  gameState.bark = 'Foreman Bramm: "There is a starter rig. Improve it!"';
  playClickSound();
}

const ctrl = {
  selectYard(yardId) {
    loadYard(yardId);
    playClickSound();
  },
  togglePlay,
  clearYard,
  undo,
  pressButton(action) {
    if (action === 'play') togglePlay();
    else if (action === 'undo') undo();
    else if (action === 'clear') clearYard();
    else if (action === 'demo') runDemoBuild();
    else if (action === 'help') gameState.help = !gameState.help;
  },
};

attachInput(canvas, world, gameState, ctrl);

function handleWorldEvents() {
  const fresh = world.events.slice(lastEventCount);
  lastEventCount = world.events.length;
  for (const ev of fresh) {
    if (ev.type === 'snap') playSnapSound();
    else if (ev.type === 'boom') playBoomSound();
    else if (ev.type === 'bell') {
      playBellSound();
      gameState.scrap += 15;
      gameState.bark = 'Foreman Bramm: "A bell! +15 scrap!"';
    } else if (ev.type === 'quake') {
      world.gust = 0.5;
      gameState.bark = 'Foreman Bramm: "QUAKE! HOLD ON!"';
      playCreakSound();
    }
  }
}

function gameLoop() {
  if (gameState.phase === 'play' && !gameState.shotMode) {
    stepWorld(world, (1 / 60) * gameState.speed);
    handleWorldEvents();
    const yard = yardById(gameState.yardId);
    const outcome = checkYardWin(world, yard, gameState);
    if (outcome) {
      gameState.result = outcome;
      gameState.resultText = outcome.text;
      if (outcome.won) {
        gameState.phase = 'won';
        world.phase = 'won';
        gameState.scrap += outcome.reward;
        gameState.results[gameState.yardId] = { stars: outcome.stars, net: outcome.net };
        gameState.bark = 'Foreman Bramm: "SHE HOLDS! Pay the crew!"';
        playWinSound();
      } else {
        gameState.phase = 'lost';
        world.phase = 'lost';
        gameState.bark = 'Foreman Bramm: "Back to the drawing board."';
        playLoseSound();
      }
    }
  }
  drawGame(ctx, world, gameState);
  requestAnimationFrame(gameLoop);
}

// Screenshot staging: ?shot=cover|chasm|tower|balloon&seed=1 builds a
// deterministic mid-action scene, then signals readiness to the shooter.
// Test hook: expose the live world and state for headless play-testing.
window.__tumbleworks = { world, state: gameState };

const params = new URLSearchParams(window.location.search);
const shotName = params.get('shot');
if (shotName) {
  const seed = Number(params.get('seed') ?? '1');
  world.rng = mulberry32(seed);
  gameState.shotMode = true;
  loadYard('chasm');
  const staged = stageShotByName(world, gameState, shotName);
  if (staged) {
    drawGame(ctx, world, gameState);
    window.__shotReady = true;
  }
} else {
  loadYard('chasm');
  gameState.help = false;
  requestAnimationFrame(gameLoop);
}
