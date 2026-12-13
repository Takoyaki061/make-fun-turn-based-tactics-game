// HUD: title bar, objective, turn-order strip, unit card, damage forecast,
// action buttons and the battle log. Buttons register hit-rects each frame.
import { BOARD_X, BOARD_Y, COLS, ROWS, TILE, PANEL_X, VIEW_W, VIEW_H, PALETTE } from './config.js';
import { CLASSES, aliveUnits } from './units.js';
import { terrainNameAt, terrainBlurb } from './map.js';
import { forecast } from './combat.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PALETTE.panel; roundRect(ctx, x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 1.5; ctx.stroke();
}
function text(ctx, s, x, y, size, color, align = 'left', bold = false) {
  ctx.fillStyle = color; ctx.font = (bold ? 'bold ' : '') + size + 'px system-ui';
  ctx.textAlign = align; ctx.fillText(s, x, y);
}

export function drawHeader(ctx, state) {
  ctx.fillStyle = '#0a161c'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const grad = ctx.createLinearGradient(0, 0, VIEW_W, 0);
  grad.addColorStop(0, '#10262e'); grad.addColorStop(0.6, '#14313a'); grad.addColorStop(1, '#2a2118');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, VIEW_W, 68);
  ctx.fillStyle = PALETTE.ember; ctx.fillRect(0, 68, VIEW_W, 3);
  text(ctx, '🔥 EMBERLINE', 22, 34, 30, PALETTE.parchment, 'left', true);
  text(ctx, 'Hold the Ashford Crossing — a turn-based tactics battle', 24, 58, 14.5, PALETTE.muted);
  const foes = aliveUnits(state, 'enemy').length;
  const keepers = aliveUnits(state, 'player').length;
  text(ctx, 'ROUND ' + state.round, 700, 32, 22, PALETTE.gold, 'center', true);
  const phaseLabel = state.phase === 'player' ? '▶ YOUR MOVE' : state.phase === 'enemy' ? '▶ ASHEN HOST MOVES'
    : state.phase === 'won' ? '★ VICTORY' : '✖ DEFEAT';
  text(ctx, phaseLabel, 700, 58, 16, state.phase === 'enemy' ? PALETTE.enemy : PALETTE.teal, 'center', true);
  text(ctx, 'Keepers ' + keepers + '  ⚔  Ashen Host ' + foes, VIEW_W - 24, 34, 19, PALETTE.parchment, 'right', true);
  text(ctx, 'Objective: defeat the whole Ashen Host', VIEW_W - 24, 58, 14, PALETTE.muted, 'right');
  // Footer strip under the board: hovered tile + controls.
  const fy = BOARD_Y + ROWS * TILE + 18;
  if (state.hover) {
    text(ctx, terrainNameAt(state.hover.x, state.hover.y) + ' — ' + terrainBlurb(state.hover.x, state.hover.y),
      BOARD_X, fy + 16, 15, PALETTE.parchment);
  }
  text(ctx, 'Click keeper → blue tiles move → red foe attacks · Tab next · E end turn · H help · R restart',
    BOARD_X, fy + 42, 13.5, PALETTE.muted);
}

function drawTurnOrder(ctx, state, x, y, w) {
  text(ctx, 'TURN ORDER', x + 14, y + 22, 13, PALETTE.muted, 'left', true);
  const order = [...state.units].filter((u) => u.alive)
    .sort((a, b) => (a.side === b.side ? a.id - b.id : a.side === 'player' ? -1 : 1));
  let cx = x + 14;
  for (const u of order) {
    const chipW = 34;
    if (cx + chipW > x + w - 8) break;
    const active = state.selected && state.selected.id === u.id;
    const spent = u.side === 'player' && u.acted && state.phase === 'player';
    ctx.fillStyle = active ? '#5a4517' : u.side === 'player' ? '#0f3d36' : '#4a1f24';
    roundRect(ctx, cx, y + 30, chipW, 40, 7); ctx.fill();
    ctx.strokeStyle = active ? PALETTE.gold : u.side === 'player' ? PALETTE.player : PALETTE.enemy;
    ctx.lineWidth = active ? 2.5 : 1.2; ctx.stroke();
    text(ctx, CLASSES[u.cls].glyph, cx + chipW / 2, y + 50, 17, spent ? '#7a8a88' : '#fff', 'center', true);
    text(ctx, String(u.hp), cx + chipW / 2, y + 65, 11, spent ? '#7a8a88' : PALETTE.parchment, 'center', true);
    if (spent) text(ctx, '✓', cx + chipW - 7, y + 42, 12, PALETTE.teal, 'center', true);
    cx += chipW + 5;
  }
  text(ctx, 'Keepers act first, then the Host. ✓ = already acted.', x + 14, y + 86, 12.5, PALETTE.muted);
}

function statLine(ctx, label, value, x, y) {
  text(ctx, label, x, y, 13, PALETTE.muted);
  text(ctx, value, x + 118, y, 13.5, PALETTE.parchment, 'left', true);
}

function drawUnitCard(ctx, state, x, y, w) {
  const u = state.inspected || state.selected;
  panel(ctx, x, y, w, 150);
  if (!u) {
    text(ctx, 'Select a keeper', x + 16, y + 34, 19, PALETTE.parchment, 'left', true);
    text(ctx, 'Blue tiles = where they can move.', x + 16, y + 60, 14, PALETTE.muted);
    text(ctx, 'Red tiles = foes they can strike.', x + 16, y + 82, 14, PALETTE.muted);
    text(ctx, 'Hover a foe to preview damage', x + 16, y + 104, 14, PALETTE.muted);
    text(ctx, 'before you commit to the attack.', x + 16, y + 126, 14, PALETTE.muted);
    return;
  }
  const c = CLASSES[u.cls];
  text(ctx, u.name + ' · ' + c.label, x + 16, y + 30, 20,
    u.side === 'player' ? PALETTE.teal : PALETTE.enemy, 'left', true);
  text(ctx, 'on ' + terrainNameAt(u.x, u.y), x + w - 16, y + 30, 13.5, PALETTE.muted, 'right');
  // HP bar
  ctx.fillStyle = 'rgba(0,0,0,0.5)'; roundRect(ctx, x + 16, y + 40, w - 32, 14, 5); ctx.fill();
  const ratio = Math.max(0, u.hp / u.maxHp);
  ctx.fillStyle = ratio > 0.5 ? '#5ad66f' : ratio > 0.28 ? '#ffb347' : '#ff5252';
  if (ratio > 0) { roundRect(ctx, x + 16, y + 40, (w - 32) * ratio, 14, 5); ctx.fill(); }
  ctx.font = 'bold 12px system-ui'; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(8,18,22,0.85)'; ctx.strokeText('HP ' + u.hp + ' / ' + u.maxHp, x + w / 2, y + 51.5); text(ctx, 'HP ' + u.hp + ' / ' + u.maxHp, x + w / 2, y + 51.5, 12, '#ffffff', 'center', true);
  statLine(ctx, 'Move', u.move + ' tiles', x + 16, y + 76);
  statLine(ctx, 'Range', u.rMin === u.rMax ? String(u.rMin) : u.rMin + '–' + u.rMax, x + 16, y + 96);
  statLine(ctx, 'Attack', String(u.atk), x + 250, y + 76);
  statLine(ctx, 'Defence', String(u.def + (u.braced ? 4 : 0)) + (u.braced ? ' (braced)' : ''), x + 250, y + 96);
  statLine(ctx, 'Hit / Crit', u.hit + '% / ' + u.crit + '%', x + 16, y + 116);
  if (u.marked) text(ctx, '✦ flare-marked: +20% to be hit', x + 250, y + 116, 13, PALETTE.ember, 'left', true);
  text(ctx, c.ability ? '★ ' + c.abilityText : c.blurb, x + 16, y + 138, 13, PALETTE.gold);
}

function drawForecast(ctx, state, x, y, w) {
  const sel = state.selected;
  const target = state.forecastTarget;
  panel(ctx, x, y, w, 132);
  if (!sel || !target || !target.alive) {
    text(ctx, 'DAMAGE FORECAST', x + 16, y + 26, 13, PALETTE.muted, 'left', true);
    text(ctx, 'Hover a red foe while a keeper is', x + 16, y + 54, 14.5, PALETTE.parchment);
    text(ctx, 'selected to see hit %, damage, crit', x + 16, y + 76, 14.5, PALETTE.parchment);
    text(ctx, 'and the counterattack — then click', x + 16, y + 98, 14.5, PALETTE.parchment);
    text(ctx, 'to strike. No surprises.', x + 16, y + 120, 14.5, PALETTE.parchment);
    return;
  }
  const opts = state.mode === 'ability' && sel.cls === 'archer' ? { atkMod: -4, hitMod: 10, mark: true } : {};
  const f = forecast(state, sel, target, opts);
  text(ctx, 'FORECAST — ' + sel.name + ' ⚔ ' + target.name, x + 16, y + 26, 14.5, PALETTE.gold, 'left', true);
  text(ctx, f.hit + '%', x + 16, y + 66, 34, f.hit >= 75 ? '#5ad66f' : f.hit >= 55 ? '#ffb347' : '#ff5252', 'left', true);
  text(ctx, 'hit', x + 16, y + 86, 12.5, PALETTE.muted);
  text(ctx, String(f.dmg), x + 130, y + 66, 34, PALETTE.parchment, 'left', true);
  text(ctx, 'damage' + (f.lethal ? ' — LETHAL!' : ' → foe at ' + f.defenderHpAfter + ' HP'),
    x + 130, y + 86, 12.5, f.lethal ? PALETTE.enemy : PALETTE.muted, 'left', f.lethal);
  text(ctx, f.crit + '% crit · ' + f.critDmg + ' dmg', x + 290, y + 66, 19, PALETTE.ember, 'left', true);
  text(ctx, 'critical', x + 290, y + 86, 12.5, PALETTE.muted);
  const why = f.reasons.length ? f.reasons.join(' · ') : 'clean shot, no terrain modifiers';
  text(ctx, 'Why: ' + why, x + 16, y + 108, 13, PALETTE.muted);
  text(ctx, f.counter
    ? 'Counter: ' + target.name + ' strikes back ' + f.counter.hit + '% for ' + f.counter.dmg + (f.counter.lethal ? ' — would fell ' + sel.name + '!' : '')
    : 'Counter: none — ' + target.name + ' cannot reach ' + sel.name + '.',
    x + 16, y + 126, 13, f.counter && f.counter.lethal ? PALETTE.enemy : PALETTE.parchment, 'left', !!(f.counter && f.counter.lethal));
}

function button(ctx, state, id, label, x, y, w, h, enabled, accent) {
  ctx.fillStyle = !enabled ? '#1a2c33' : accent ? '#7a4a17' : '#1d3d47';
  roundRect(ctx, x, y, w, h, 9); ctx.fill();
  ctx.strokeStyle = !enabled ? '#2a3d44' : accent ? PALETTE.ember : PALETTE.panelEdge;
  ctx.lineWidth = 1.6; ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 6, 16, enabled ? PALETTE.parchment : '#5f7370', 'center', true);
  if (enabled) state.buttons.push({ id, x, y, w, h });
}

export function drawSidePanel(ctx, state) {
  state.buttons = [];
  const x = PANEL_X, w = VIEW_W - PANEL_X - 20;
  panel(ctx, x, BOARD_Y, w, 96);
  drawTurnOrder(ctx, state, x, BOARD_Y, w);
  drawUnitCard(ctx, state, x, BOARD_Y + 104, w);
  drawForecast(ctx, state, x, BOARD_Y + 262, w);
  // Action buttons
  const by = BOARD_Y + 404;
  const sel = state.selected;
  const canAct = state.phase === 'player' && sel && !sel.acted;
  const ability = sel ? CLASSES[sel.cls].ability : '';
  button(ctx, state, 'ability', ability ? '★ ' + ability : '★ Ability', x, by, 158, 44,
    !!(canAct && sel.cooldown === 0), state.mode === 'ability');
  button(ctx, state, 'wait', 'Wait (.)', x + 166, by, 158, 44, !!canAct, false);
  button(ctx, state, 'undo', '↩ Undo move', x + 332, by, 158, 44, !!(canAct && sel.moved && state.undoTile), false);
  button(ctx, state, 'end', 'END TURN  ⏎ (E)', x, by + 52, 324, 48, state.phase === 'player', true);
  button(ctx, state, 'help', '? Help (H)', x + 332, by + 52, 158, 48, true, false);
  // Battle log
  const ly = by + 112;
  panel(ctx, x, ly, w, VIEW_H - ly - 14);
  text(ctx, 'BATTLE LOG', x + 16, ly + 24, 13, PALETTE.muted, 'left', true);
  state.log.slice(0, 5).forEach((line, i) => {
    text(ctx, '• ' + line.text, x + 16, ly + 48 + i * 21, 13.5, line.color);
  });
}

export function drawBanner(ctx, state) {
  if (!state.banner || state.bannerT <= 0) return;
  const alpha = Math.min(1, state.bannerT);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = 'rgba(8,18,22,0.72)';
  ctx.fillRect(0, 300, VIEW_W, 96);
  ctx.fillStyle = PALETTE.ember; ctx.fillRect(0, 300, VIEW_W, 3); ctx.fillRect(0, 393, VIEW_W, 3);
  text(ctx, state.banner, VIEW_W / 2, 362, 46, PALETTE.parchment, 'center', true);
  ctx.globalAlpha = 1;
}

export function drawOverlaysHud(ctx, state) {
  if (state.help) {
    ctx.fillStyle = 'rgba(6,14,18,0.88)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    panel(ctx, 290, 90, 700, 540);
    text(ctx, 'HOW TO PLAY — EMBERLINE', 640, 140, 28, PALETTE.gold, 'center', true);
    const lines = [
      'Goal: defeat the whole Ashen Host before your keepers fall.',
      '',
      '1. Click a keeper (teal ring). Blue tiles are their move range;',
      '    the dashed line previews the path and its cost.',
      '2. Click a blue tile to move, then click a red foe to attack.',
      '    Hovering a foe first shows the damage forecast.',
      '3. ★ Ability: Brace, Flare Shot, Ember Nova, Hit & Run, Mend.',
      '4. END TURN hands over to the Ashen Host. Braziers mend',
      '    adjacent keepers +4 HP at the start of your round.',
      '',
      'Terrain: Pinewood = cover (-20% to be hit) · High Hill =',
      '+2 attack, +10% hit · Ford = exposed · River/Crag block.',
      'The Wraith drifts over anything. Watch the Ash Brute.',
      '',
      'Keys: Tab next keeper · Arrows/WASD cursor · Enter confirm',
      'Esc cancel · . wait · Q ability · E end turn · H help · R restart',
      '',
      'Click anywhere or press H to return to the battle.',
    ];
    lines.forEach((l, i) => text(ctx, l, 340, 182 + i * 24, 16.5, PALETTE.parchment));
    return;
  }
  if (state.phase === 'won' || state.phase === 'lost') {
    ctx.fillStyle = state.phase === 'won' ? 'rgba(20,30,10,0.30)' : 'rgba(30,8,8,0.6)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    panel(ctx, 340, 200, 600, 320);
    const won = state.phase === 'won';
    text(ctx, won ? '★ VICTORY ★' : '✖ THE LIGHT GOES OUT', 640, 272, 42,
      won ? PALETTE.gold : PALETTE.enemy, 'center', true);
    text(ctx, won ? 'The Ashford Crossing is held. The lanterns stay lit.'
      : 'The Ashen Host crosses the river unopposed.',
      640, 312, 17, PALETTE.parchment, 'center');
    const survivors = aliveUnits(state, 'player').length;
    const fallen = 5 - survivors;
    text(ctx, 'Rounds fought: ' + state.round + '    Keepers standing: ' + survivors + '/5    Fallen: ' + fallen,
      640, 356, 17, PALETTE.muted, 'center');
    text(ctx, 'Foes scattered: ' + state.units.filter((u) => u.side === 'enemy' && !u.alive).length + '/7',
      640, 386, 17, PALETTE.muted, 'center');
    button(ctx, state, 'restart', '↻  PLAY AGAIN  (R)', 490, 420, 300, 56, true, true);
  }
}
