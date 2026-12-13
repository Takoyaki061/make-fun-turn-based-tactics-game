// EMBERLINE — game state, turn flow and the render loop.
// Rules live in combat.js / pathfinding.js / ai.js; this file conducts.
import { VIEW_W, VIEW_H, key, manhattan, tileCenter } from './config.js';
import { makeRng, seedFromQuery } from './rng.js';
import { startingArmies, aliveUnits, unitAt, CLASSES } from './units.js';
import { moveRange, pathTo, targetsInRange } from './pathfinding.js';
import { resolveAttack, emberNova, mendAlly, logLine, checkEnd } from './combat.js';
import { planEnemyMove } from './ai.js';
import { braziers } from './map.js';
import { drawBoard, drawOverlays, drawUnits, drawFx } from './render.js';
import { drawHeader, drawSidePanel, drawBanner, drawOverlaysHud } from './hud.js';
import { attachInput } from './input.js';
import { playSfx } from './audio.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = VIEW_W; canvas.height = VIEW_H;
const ctx = canvas.getContext('2d');

let state;
let battleToken = 0;

function newState() {
  return {
    units: startingArmies(), round: 1, phase: 'player', time: 0,
    selected: null, inspected: null, mode: 'idle', hover: null, cursor: { x: 3, y: 4 },
    moveTiles: null, hoverPath: null, targetTiles: [], forecastTarget: null, novaPreview: null,
    log: [{ text: 'The Ashen Host is crossing. Hold the bridge!', color: '#ffd9a8' },
          { text: 'Click a keeper to move. Hover a foe for the forecast.', color: '#cfe3dd' }],
    floaters: [], projectiles: [], blasts: [], sfx: [], buttons: [],
    banner: 'ROUND 1 — YOUR MOVE', bannerT: 1.6, help: false,
    undoTile: null, armedHitRun: false, secondMove: false,
    rng: makeRng(seedFromQuery()),
  };
}

function refreshTargets() {
  const sel = state.selected;
  state.targetTiles = [];
  state.forecastTarget = null;
  state.novaPreview = null;
  if (!sel || sel.acted || state.phase !== 'player') return;
  if (state.mode === 'ability' && sel.cls === 'archer') {
    state.targetTiles = targetsInRange(state, sel, 'enemy', sel.x, sel.y, 2, 4).map((u) => ({ x: u.x, y: u.y }));
  } else if (state.mode === 'ability' && sel.cls === 'mender') {
    state.targetTiles = targetsInRange(state, sel, 'player', sel.x, sel.y, 0, 2)
      .filter((u) => u.hp < u.maxHp).map((u) => ({ x: u.x, y: u.y }));
  } else if (state.mode === 'ability' && sel.cls === 'adept') {
    state.targetTiles = [];
  } else {
    state.targetTiles = targetsInRange(state, sel, 'enemy').map((u) => ({ x: u.x, y: u.y }));
  }
  onHover(state.hover);
}

function selectUnit(unit) {
  state.selected = unit;
  state.inspected = unit;
  state.undoTile = null;
  state.armedHitRun = false;
  state.secondMove = false;
  if (unit && !unit.acted && state.phase === 'player') {
    state.mode = 'move';
    state.moveTiles = moveRange(state, unit);
    state.sfx.push('select');
  } else {
    state.mode = 'idle';
    state.moveTiles = null;
  }
  refreshTargets();
}

function onHover(tile) {
  state.hover = tile;
  state.hoverPath = null;
  state.forecastTarget = null;
  state.novaPreview = null;
  const sel = state.selected;
  if (!tile) return;
  const hovered = unitAt(state, tile.x, tile.y);
  if (hovered) state.inspected = hovered;
  else if (sel) state.inspected = sel;
  if (!sel || sel.acted || state.phase !== 'player') return;
  if (state.mode === 'move' && state.moveTiles && state.moveTiles.has(key(tile.x, tile.y))) {
    state.hoverPath = pathTo(state.moveTiles, tile.x, tile.y);
  }
  if (state.mode === 'ability' && sel.cls === 'adept') {
    const d = manhattan(sel, tile);
    if (d >= 1 && d <= 2) {
      state.novaPreview = [tile, { x: tile.x + 1, y: tile.y }, { x: tile.x - 1, y: tile.y },
        { x: tile.x, y: tile.y + 1 }, { x: tile.x, y: tile.y - 1 }];
      if (hovered && hovered.side === 'enemy') state.forecastTarget = hovered;
    }
    return;
  }
  if (hovered && hovered.side === 'enemy') {
    const rMin = state.mode === 'ability' && sel.cls === 'archer' ? 2 : sel.rMin;
    const rMax = state.mode === 'ability' && sel.cls === 'archer' ? 4 : sel.rMax;
    const d = manhattan(sel, hovered);
    if (d >= rMin && d <= rMax) state.forecastTarget = hovered;
  }
}

function finishUnit(unit) {
  unit.acted = true;
  state.selected = null;
  state.mode = 'idle';
  state.moveTiles = null;
  state.targetTiles = [];
  state.forecastTarget = null;
  state.novaPreview = null;
  state.undoTile = null;
  checkEnd(state);
  if (state.phase === 'player' && aliveUnits(state, 'player').every((u) => u.acted)) {
    logLine(state, 'All keepers have acted — the Host moves.', '#ffd9a8');
    setTimeout(() => { if (state.phase === 'player') endPlayerTurn(); }, 650);
  }
}

function doAttack(attacker, defender, opts = {}) {
  resolveAttack(state, attacker, defender, opts);
  if (attacker.cls === 'skirmisher' && state.armedHitRun && attacker.alive && state.phase === 'player') {
    state.armedHitRun = false;
    attacker.cooldown = 2;
    state.secondMove = true;
    state.mode = 'move';
    state.moveTiles = moveRange(state, attacker);
    logLine(state, attacker.name + ' darts away — move again, then Wait.', '#b8f0e2');
    refreshTargets();
    return;
  }
  finishUnit(attacker);
}

function onTile(x, y) {
  if (state.phase !== 'player' || state.help) return;
  const clicked = unitAt(state, x, y);
  const sel = state.selected;
  if (sel && !sel.acted) {
    // Ability targeting first.
    if (state.mode === 'ability') {
      if (sel.cls === 'archer' && clicked && clicked.side === 'enemy') {
        const d = manhattan(sel, clicked);
        if (d >= 2 && d <= 4) { sel.cooldown = 2; doAttack(sel, clicked, { atkMod: -4, hitMod: 10, mark: true, noCounter: true }); return; }
      }
      if (sel.cls === 'adept') {
        const d = Math.abs(sel.x - x) + Math.abs(sel.y - y);
        if (d >= 1 && d <= 2) { sel.cooldown = 3; emberNova(state, sel, x, y); finishUnit(sel); return; }
      }
      if (sel.cls === 'mender' && clicked && clicked.side === 'player' && manhattan(sel, clicked) <= 2) {
        mendAlly(state, sel, clicked); finishUnit(sel); return;
      }
    }
    // Attack a foe in range.
    if (clicked && clicked.side === 'enemy' && state.mode !== 'ability') {
      const d = manhattan(sel, clicked);
      if (d >= sel.rMin && d <= sel.rMax) { doAttack(sel, clicked); return; }
      state.inspected = clicked;
      logLine(state, clicked.name + ' is out of ' + sel.name + '’s range (' +
        (sel.rMin === sel.rMax ? sel.rMin : sel.rMin + '–' + sel.rMax) + '). Move closer first.', '#ffd9a8');
      return;
    }
    // Move to a blue tile.
    if (state.mode === 'move' && state.moveTiles && state.moveTiles.has(key(x, y)) && !(x === sel.x && y === sel.y)) {
      if (!state.secondMove) state.undoTile = { x: sel.x, y: sel.y };
      sel.x = x; sel.y = y; sel.moved = true;
      state.sfx.push('move');
      state.mode = 'attack';
      state.moveTiles = null;
      state.hoverPath = null;
      refreshTargets();
      const foes = targetsInRange(state, sel, 'enemy');
      if (foes.length) logLine(state, sel.name + ' can strike ' + foes.map((f) => f.name).join(', ') + ' — hover for forecast.', '#b8f0e2');
      return;
    }
    if (clicked && clicked.side === 'player' && clicked.id !== sel.id && !clicked.acted) { selectUnit(clicked); return; }
    if (clicked) { state.inspected = clicked; return; }
    return;
  }
  if (clicked && clicked.side === 'player' && !clicked.acted) selectUnit(clicked);
  else if (clicked) { state.inspected = clicked; state.selected = null; state.mode = 'idle'; }
}

function onButton(id) {
  if (id === 'restart') { restart(); return; }
  if (id === 'help') { state.help = !state.help; return; }
  if (state.phase !== 'player') return;
  const sel = state.selected;
  if (id === 'end') { endPlayerTurn(); return; }
  if (!sel || sel.acted) return;
  if (id === 'wait') { logLine(state, sel.name + ' waits, lantern raised.', '#cfe3dd'); finishUnit(sel); }
  if (id === 'undo' && state.undoTile) {
    sel.x = state.undoTile.x; sel.y = state.undoTile.y; sel.moved = false;
    state.undoTile = null; state.mode = 'move';
    state.moveTiles = moveRange(state, sel);
    refreshTargets();
  }
  if (id === 'ability') {
    if (sel.cooldown > 0) { logLine(state, CLASSES[sel.cls].ability + ' is recharging (' + sel.cooldown + ' rounds).', '#ffd9a8'); return; }
    if (sel.cls === 'warden') {
      sel.braced = true; sel.cooldown = 2;
      logLine(state, sel.name + ' braces behind the tower shield (+4 defence).', '#b8f0e2');
      state.sfx.push('select');
      finishUnit(sel);
    } else if (sel.cls === 'skirmisher') {
      state.armedHitRun = true; state.mode = 'attack';
      logLine(state, 'Hit & Run armed: strike a foe, then move again.', '#ffb347');
      refreshTargets();
    } else {
      state.mode = state.mode === 'ability' ? (sel.moved ? 'attack' : 'move') : 'ability';
      if (state.mode === 'move') state.moveTiles = moveRange(state, sel);
      logLine(state, CLASSES[sel.cls].abilityText, '#ffb347');
      refreshTargets();
    }
  }
}

function onCancel() {
  if (state.help) { state.help = false; return; }
  const sel = state.selected;
  if (sel && state.mode === 'ability') { state.mode = sel.moved ? 'attack' : 'move'; refreshTargets(); return; }
  state.selected = null; state.mode = 'idle'; state.moveTiles = null; state.targetTiles = [];
}
function onNextUnit() {
  const ready = aliveUnits(state, 'player').filter((u) => !u.acted);
  if (!ready.length || state.phase !== 'player') return;
  const idx = state.selected ? ready.findIndex((u) => u.id === state.selected.id) : -1;
  selectUnit(ready[(idx + 1) % ready.length]);
}
function onSelectIndex(i) {
  const keepers = aliveUnits(state, 'player');
  if (keepers[i] && state.phase === 'player') selectUnit(keepers[i]);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function endPlayerTurn() {
  if (state.phase !== 'player') return;
  const token = battleToken;
  state.phase = 'enemy';
  state.selected = null; state.mode = 'idle'; state.moveTiles = null; state.targetTiles = [];
  state.banner = 'THE ASHEN HOST MOVES'; state.bannerT = 1.4;
  state.sfx.push('turn');
  await sleep(750);
  for (const foe of aliveUnits(state, 'enemy')) {
    if (token !== battleToken || state.phase !== 'enemy') return;
    if (!foe.alive) continue;
    const plan = planEnemyMove(state, foe);
    if (plan && (plan.x !== foe.x || plan.y !== foe.y)) {
      foe.x = plan.x; foe.y = plan.y;
      state.sfx.push('move');
      await sleep(520);
    }
    if (token !== battleToken) return;
    if (plan && plan.target && plan.target.alive) {
      const d = manhattan(foe, plan.target);
      if (d >= foe.rMin && d <= foe.rMax) resolveAttack(state, foe, plan.target);
      await sleep(620);
    } else {
      await sleep(180);
    }
    checkEnd(state);
    if (state.phase !== 'enemy') return;
  }
  if (token !== battleToken) return;
  startPlayerRound();
}

function startPlayerRound() {
  state.round++;
  state.phase = 'player';
  for (const u of state.units) {
    u.acted = false; u.moved = false; u.braced = false; u.marked = false;
    if (u.cooldown > 0) u.cooldown--;
  }
  // Braziers mend adjacent keepers.
  for (const b of braziers()) {
    for (const u of aliveUnits(state, 'player')) {
      if (manhattan(u, b) <= 1 && u.hp < u.maxHp) {
        const healed = Math.min(4, u.maxHp - u.hp);
        u.hp += healed;
        logLine(state, 'Brazier mends ' + u.name + ' (+' + healed + ' HP).', '#8affb0');
      }
    }
  }
  state.banner = 'ROUND ' + state.round + ' — YOUR MOVE';
  state.bannerT = 1.5;
  state.sfx.push('turn');
  const first = aliveUnits(state, 'player')[0];
  if (first) selectUnit(first);
}

function restart() {
  battleToken++;
  // Copy into the same object: input handlers captured this reference.
  Object.assign(state, newState());
  const first = aliveUnits(state, 'player')[0];
  if (first) selectUnit(first);
}

function update(dt) {
  state.time += dt;
  if (state.bannerT > 0) state.bannerT -= dt;
  for (const u of state.units) {
    const c = tileCenter(u.x, u.y);
    u.px += (c.px - u.px) * Math.min(1, dt * 9);
    u.py += (c.py - u.py) * Math.min(1, dt * 9);
    if (u.flash > 0) u.flash -= dt;
    if (u.lunge > 0) u.lunge -= dt;
  }
  state.floaters = state.floaters.filter((f) => (f.t += dt) < f.life);
  state.projectiles = state.projectiles.filter((p) => (p.t += dt) < 0.45);
  state.blasts = state.blasts.filter((b) => (b.t += dt) < 0.6);
  while (state.sfx.length) playSfx(state.sfx.shift());
}

function frame(now) {
  const dt = Math.min(0.05, (now - (frame.last || now)) / 1000);
  frame.last = now;
  update(dt);
  drawHeader(ctx, state);
  drawBoard(ctx, state);
  drawOverlays(ctx, state);
  drawUnits(ctx, state);
  drawFx(ctx, state);
  drawSidePanel(ctx, state);
  drawBanner(ctx, state);
  drawOverlaysHud(ctx, state);
  requestAnimationFrame(frame);
}

state = newState();
attachInput(canvas, state, { onTile, onButton, onHover, onCancel, onNextUnit, onSelectIndex });
// Input handlers close over `state` by reference at attach time; keep the
// object identity stable across restarts by copying fields instead.
const api = { selectUnit, onHover, onButton };
const shot = new URLSearchParams(location.search).get('shot');
if (shot) {
  state.banner = ''; state.bannerT = 0;
  stageShot(state, shot, api);
} else {
  const first = aliveUnits(state, 'player')[0];
  if (first) selectUnit(first);
}
requestAnimationFrame(frame);
