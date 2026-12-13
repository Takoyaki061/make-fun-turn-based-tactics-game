// Canvas rendering: terrain, range overlays that never hide the board,
// distinct unit silhouettes per class, projectiles and damage floaters.
import { BOARD_X, BOARD_Y, COLS, ROWS, TILE, PALETTE, key, tileCenter } from './config.js';
import { MAP } from './map.js';
import { CLASSES } from './units.js';

const tileXY = (x, y) => ({ px: BOARD_X + x * TILE, py: BOARD_Y + y * TILE });

function drawTerrainTile(ctx, kind, x, y, t) {
  const { px, py } = tileXY(x, y);
  const checker = (x + y) % 2 === 0;
  if (kind === 'river' || kind === 'ford') {
    ctx.fillStyle = checker ? '#1d5f7a' : '#1a5570';
    ctx.fillRect(px, py, TILE, TILE);
    ctx.strokeStyle = 'rgba(160,225,255,0.5)'; ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const wy = py + 12 + i * 18 + Math.sin(t * 2 + x + i * 2) * 2;
      ctx.beginPath(); ctx.moveTo(px + 6, wy);
      ctx.quadraticCurveTo(px + TILE / 2, wy - 5, px + TILE - 6, wy); ctx.stroke();
    }
    if (kind === 'ford') {
      ctx.fillStyle = '#8d99a0';
      [[14, 16], [34, 26], [20, 42], [42, 44]].forEach(([ox, oy]) => {
        ctx.beginPath(); ctx.ellipse(px + ox, py + oy, 8, 5, 0, 0, 7); ctx.fill();
      });
    }
    return;
  }
  const grass = { plain: checker ? '#2e5d4b' : '#2a5544', forest: '#22493a', hill: '#6b6242',
    bridge: '#5d4630', rock: '#3d4a4a', brazier: checker ? '#2e5d4b' : '#2a5544' }[kind];
  ctx.fillStyle = grass; ctx.fillRect(px, py, TILE, TILE);
  if (kind === 'plain' || kind === 'brazier') {
    ctx.strokeStyle = 'rgba(140,220,170,0.25)'; ctx.lineWidth = 1.5;
    for (const [ox, oy] of [[12, 44], [44, 16], [28, 52]]) {
      ctx.beginPath(); ctx.moveTo(px + ox, py + oy); ctx.lineTo(px + ox - 3, py + oy - 7);
      ctx.moveTo(px + ox, py + oy); ctx.lineTo(px + ox + 3, py + oy - 8); ctx.stroke();
    }
  }
  if (kind === 'forest') {
    for (const [ox, oy, s] of [[18, 40, 1], [40, 34, 1.25], [29, 50, 0.85]]) {
      ctx.fillStyle = '#4a3520'; ctx.fillRect(px + ox - 2, py + oy, 4, 8);
      ctx.fillStyle = '#173d2c';
      ctx.beginPath(); ctx.moveTo(px + ox, py + oy - 26 * s);
      ctx.lineTo(px + ox - 11 * s, py + oy + 2); ctx.lineTo(px + ox + 11 * s, py + oy + 2);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#1f5240';
      ctx.beginPath(); ctx.moveTo(px + ox, py + oy - 26 * s);
      ctx.lineTo(px + ox - 7 * s, py + oy - 6); ctx.lineTo(px + ox + 7 * s, py + oy - 6);
      ctx.closePath(); ctx.fill();
    }
  }
  if (kind === 'hill') {
    ctx.fillStyle = '#7d734e';
    ctx.beginPath(); ctx.moveTo(px + 4, py + TILE - 6); ctx.lineTo(px + TILE / 2, py + 12);
    ctx.lineTo(px + TILE - 4, py + TILE - 6); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = 'rgba(242,227,194,0.55)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(px + 16, py + 38); ctx.lineTo(px + TILE - 16, py + 38); ctx.stroke();
    ctx.fillStyle = '#f2e3c2';
    ctx.beginPath(); ctx.moveTo(px + TILE / 2 - 6, py + 20); ctx.lineTo(px + TILE / 2, py + 11);
    ctx.lineTo(px + TILE / 2 + 6, py + 20); ctx.closePath(); ctx.fill();
  }
  if (kind === 'bridge') {
    ctx.fillStyle = '#1d5f7a'; ctx.fillRect(px, py, TILE, TILE);
    ctx.fillStyle = '#7a5a38';
    for (let i = 0; i < 5; i++) ctx.fillRect(px + 2, py + 4 + i * 12, TILE - 4, 9);
    ctx.fillStyle = '#5d4630'; ctx.fillRect(px, py, 5, TILE); ctx.fillRect(px + TILE - 5, py, 5, TILE);
  }
  if (kind === 'rock') {
    ctx.fillStyle = '#5a6a6e';
    ctx.beginPath(); ctx.moveTo(px + 8, py + 50); ctx.lineTo(px + 20, py + 16); ctx.lineTo(px + 38, py + 10);
    ctx.lineTo(px + 52, py + 34); ctx.lineTo(px + 50, py + 50); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#74868a';
    ctx.beginPath(); ctx.moveTo(px + 20, py + 16); ctx.lineTo(px + 38, py + 10); ctx.lineTo(px + 40, py + 30);
    ctx.lineTo(px + 26, py + 34); ctx.closePath(); ctx.fill();
  }
  if (kind === 'brazier') {
    const cx = px + TILE / 2, cy = py + TILE / 2 + 8;
    const glow = ctx.createRadialGradient(cx, cy - 8, 2, cx, cy - 8, 34);
    glow.addColorStop(0, 'rgba(255,180,80,0.55)'); glow.addColorStop(1, 'rgba(255,180,80,0)');
    ctx.fillStyle = glow; ctx.fillRect(px - 6, py - 6, TILE + 12, TILE + 12);
    ctx.fillStyle = '#2c2c34';
    ctx.beginPath(); ctx.moveTo(cx - 13, cy); ctx.lineTo(cx + 13, cy); ctx.lineTo(cx + 7, cy + 10);
    ctx.lineTo(cx - 7, cy + 10); ctx.closePath(); ctx.fill();
    ctx.fillRect(cx - 2, cy + 10, 4, 10);
    const fl = 1 + Math.sin(t * 9 + x * 3) * 0.16;
    ctx.fillStyle = '#ff9a3c';
    ctx.beginPath(); ctx.ellipse(cx, cy - 9 * fl, 7, 13 * fl, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath(); ctx.ellipse(cx, cy - 6 * fl, 3.6, 8 * fl, 0, 0, 7); ctx.fill();
  }
}

export function drawBoard(ctx, state) {
  const t = state.time;
  ctx.fillStyle = '#0a161c';
  ctx.fillRect(BOARD_X - 8, BOARD_Y - 8, COLS * TILE + 16, ROWS * TILE + 16);
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) drawTerrainTile(ctx, MAP[y][x], x, y, t);
  // Grid lines stay visible under every overlay.
  ctx.strokeStyle = 'rgba(220,245,235,0.16)'; ctx.lineWidth = 1;
  for (let x = 0; x <= COLS; x++) { ctx.beginPath(); ctx.moveTo(BOARD_X + x * TILE, BOARD_Y); ctx.lineTo(BOARD_X + x * TILE, BOARD_Y + ROWS * TILE); ctx.stroke(); }
  for (let y = 0; y <= ROWS; y++) { ctx.beginPath(); ctx.moveTo(BOARD_X, BOARD_Y + y * TILE); ctx.lineTo(BOARD_X + COLS * TILE, BOARD_Y + y * TILE); ctx.stroke(); }
  ctx.strokeStyle = PALETTE.panelEdge; ctx.lineWidth = 3;
  ctx.strokeRect(BOARD_X - 2, BOARD_Y - 2, COLS * TILE + 4, ROWS * TILE + 4);
}

function overlayTile(ctx, x, y, fill, edge, inset = 3) {
  const { px, py } = tileXY(x, y);
  ctx.fillStyle = fill; ctx.fillRect(px + inset, py + inset, TILE - inset * 2, TILE - inset * 2);
  ctx.strokeStyle = edge; ctx.lineWidth = 2;
  ctx.strokeRect(px + inset, py + inset, TILE - inset * 2, TILE - inset * 2);
}

export function drawOverlays(ctx, state) {
  const sel = state.selected;
  if (sel && state.phase === 'player' && !sel.acted) {
    if (state.mode === 'move' && state.moveTiles) {
      for (const node of state.moveTiles.values()) {
        if (node.x === sel.x && node.y === sel.y) continue;
        overlayTile(ctx, node.x, node.y, PALETTE.moveFill, 'rgba(140,225,255,0.45)');
      }
      // Path preview to the hovered tile.
      if (state.hoverPath && state.hoverPath.length > 1) {
        ctx.strokeStyle = '#bdefff'; ctx.lineWidth = 4; ctx.setLineDash([2, 7]); ctx.lineCap = 'round';
        ctx.beginPath();
        state.hoverPath.forEach((p, i) => {
          const c = tileCenter(p.x, p.y);
          if (i === 0) ctx.moveTo(c.px, c.py); else ctx.lineTo(c.px, c.py);
        });
        ctx.stroke(); ctx.setLineDash([]);
        const last = state.hoverPath[state.hoverPath.length - 1];
        const node = state.moveTiles.get(key(last.x, last.y));
        if (node) {
          const c = tileCenter(last.x, last.y);
          ctx.fillStyle = '#0d1b22'; ctx.beginPath(); ctx.arc(c.px + 20, c.py - 20, 11, 0, 7); ctx.fill();
          ctx.fillStyle = '#bdefff'; ctx.font = 'bold 13px system-ui'; ctx.textAlign = 'center';
          ctx.fillText(String(node.cost), c.px + 20, c.py - 16);
        }
      }
    }
    if (state.mode === 'attack' || state.mode === 'ability' || state.mode === 'move') {
      for (const tile of state.targetTiles || []) {
        const fill = state.mode === 'ability' && sel.cls === 'mender' ? PALETTE.healFill : PALETTE.atkFill;
        overlayTile(ctx, tile.x, tile.y, fill, PALETTE.atkEdge, 5);
      }
    }
    if (state.novaPreview) for (const tile of state.novaPreview) overlayTile(ctx, tile.x, tile.y, 'rgba(255,150,50,0.5)', '#ffb347', 2);
    // Selected ring + pulsing corner brackets.
    const { px, py } = tileXY(sel.x, sel.y);
    ctx.strokeStyle = PALETTE.gold; ctx.lineWidth = 3;
    ctx.strokeRect(px + 2, py + 2, TILE - 4, TILE - 4);
  }
  if (state.hover && state.phase === 'player') {
    const { px, py } = tileXY(state.hover.x, state.hover.y);
    ctx.strokeStyle = 'rgba(255,255,255,0.85)'; ctx.lineWidth = 2;
    ctx.strokeRect(px + 1, py + 1, TILE - 2, TILE - 2);
  }
  if (state.cursor && state.phase === 'player') {
    const { px, py } = tileXY(state.cursor.x, state.cursor.y);
    ctx.strokeStyle = 'rgba(255,209,102,0.6)'; ctx.lineWidth = 2; ctx.setLineDash([6, 5]);
    ctx.strokeRect(px + 4, py + 4, TILE - 8, TILE - 8); ctx.setLineDash([]);
  }
  for (const blast of state.blasts) {
    const c = tileCenter(blast.x, blast.y);
    const r = 20 + blast.t * 130;
    ctx.strokeStyle = 'rgba(255,160,60,' + Math.max(0, 0.9 - blast.t * 1.6) + ')';
    ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(c.px, c.py, r, 0, 7); ctx.stroke();
  }
}

// --- Unit silhouettes: one readable shape per class -------------------------
function bodyBase(ctx, cx, cy, color, big) {
  const w = big ? 20 : 15;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx - w, cy + 18); ctx.quadraticCurveTo(cx - w, cy - 8, cx, cy - 14);
  ctx.quadraticCurveTo(cx + w, cy - 8, cx + w, cy + 18); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f2d5b8';
  ctx.beginPath(); ctx.arc(cx, cy - 16, big ? 10 : 8.5, 0, 7); ctx.fill();
}
function drawSilhouette(ctx, unit, cx, cy, t) {
  const foe = unit.side === 'enemy';
  const main = foe ? '#5a2e35' : '#1f6f63';
  const trim = foe ? '#ff6b5e' : '#37c8b4';
  ctx.lineCap = 'round';
  switch (unit.cls) {
    case 'warden': {
      bodyBase(ctx, cx, cy, main);
      ctx.fillStyle = '#c8a24a'; // tower shield
      ctx.beginPath(); ctx.moveTo(cx - 20, cy - 12); ctx.lineTo(cx - 4, cy - 12);
      ctx.lineTo(cx - 4, cy + 10); ctx.quadraticCurveTo(cx - 12, cy + 20, cx - 20, cy + 10);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#8a6a2a'; ctx.fillRect(cx - 14, cy - 8, 4, 20);
      ctx.strokeStyle = '#d9d9d9'; ctx.lineWidth = 3; // spear
      ctx.beginPath(); ctx.moveTo(cx + 16, cy + 18); ctx.lineTo(cx + 16, cy - 24); ctx.stroke();
      ctx.fillStyle = '#e8f2f2';
      ctx.beginPath(); ctx.moveTo(cx + 16, cy - 32); ctx.lineTo(cx + 11, cy - 22); ctx.lineTo(cx + 21, cy - 22); ctx.closePath(); ctx.fill();
      ctx.fillStyle = trim; ctx.fillRect(cx - 9, cy - 27, 18, 5); // helm crest
      break;
    }
    case 'archer': {
      bodyBase(ctx, cx, cy, '#2a5d8a');
      ctx.strokeStyle = '#a4713a'; ctx.lineWidth = 3.5; // bow
      ctx.beginPath(); ctx.arc(cx + 13, cy - 4, 17, -1.25, 1.25); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(cx + 18.5, cy - 20); ctx.lineTo(cx + 18.5, cy + 12); ctx.stroke();
      ctx.fillStyle = '#ffb347'; // lantern quiver glow
      ctx.beginPath(); ctx.arc(cx - 14, cy - 12, 4.5 + Math.sin(t * 6) * 0.7, 0, 7); ctx.fill();
      ctx.fillStyle = '#37c8b4';
      ctx.beginPath(); ctx.moveTo(cx - 10, cy - 20); ctx.quadraticCurveTo(cx, cy - 32, cx + 10, cy - 20);
      ctx.lineTo(cx + 8, cy - 14); ctx.lineTo(cx - 8, cy - 14); ctx.closePath(); ctx.fill(); // hood
      break;
    }
    case 'adept': {
      bodyBase(ctx, cx, cy, '#6a3a7a');
      ctx.fillStyle = '#4a2560'; // tall pointed hat
      ctx.beginPath(); ctx.moveTo(cx - 12, cy - 18); ctx.lineTo(cx + 3, cy - 44);
      ctx.lineTo(cx + 12, cy - 18); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#ffb347'; ctx.fillRect(cx - 13, cy - 20, 26, 4);
      const bob = Math.sin(t * 3 + unit.id) * 2;
      ctx.strokeStyle = '#c8a24a'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(cx + 14, cy - 14); ctx.lineTo(cx + 18, cy - 2 + bob); ctx.stroke();
      ctx.fillStyle = '#ff9a3c'; // censer coal
      ctx.beginPath(); ctx.arc(cx + 18, cy + 3 + bob, 6, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffd166';
      ctx.beginPath(); ctx.arc(cx + 18, cy + 3 + bob, 3, 0, 7); ctx.fill();
      break;
    }
    case 'skirmisher': {
      ctx.fillStyle = '#274b3a'; // crouched cloak
      ctx.beginPath(); ctx.moveTo(cx - 17, cy + 18); ctx.quadraticCurveTo(cx - 18, cy - 14, cx - 2, cy - 18);
      ctx.quadraticCurveTo(cx + 16, cy - 12, cx + 15, cy + 18); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#f2d5b8'; ctx.beginPath(); ctx.arc(cx + 2, cy - 17, 8, 0, 7); ctx.fill();
      ctx.fillStyle = '#173d2c'; ctx.fillRect(cx - 6, cy - 24, 16, 6); // mask band
      ctx.strokeStyle = '#e8f2f2'; ctx.lineWidth = 3; // twin knives
      ctx.beginPath(); ctx.moveTo(cx - 15, cy + 4); ctx.lineTo(cx - 24, cy - 8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + 15, cy + 4); ctx.lineTo(cx + 24, cy - 8); ctx.stroke();
      break;
    }
    case 'mender': {
      bodyBase(ctx, cx, cy, '#e8e0cc');
      ctx.fillStyle = '#c84a4a'; // cross sash
      ctx.fillRect(cx - 3, cy - 10, 6, 20); ctx.fillRect(cx - 8, cy - 5, 16, 6);
      ctx.strokeStyle = '#a4713a'; ctx.lineWidth = 3.5; // staff
      ctx.beginPath(); ctx.moveTo(cx + 16, cy + 18); ctx.lineTo(cx + 16, cy - 22); ctx.stroke();
      ctx.fillStyle = '#8affb0';
      ctx.beginPath(); ctx.arc(cx + 16, cy - 26, 5.5 + Math.sin(t * 4) * 0.8, 0, 7); ctx.fill();
      break;
    }
    case 'husk': {
      ctx.fillStyle = '#4a4038';
      ctx.beginPath(); ctx.moveTo(cx - 15, cy + 18); ctx.quadraticCurveTo(cx - 16, cy - 16, cx + 2, cy - 18);
      ctx.quadraticCurveTo(cx + 17, cy - 10, cx + 14, cy + 18); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#d8c8a8'; ctx.beginPath(); ctx.arc(cx + 3, cy - 17, 8, 0, 7); ctx.fill();
      ctx.fillStyle = '#ff5252';
      ctx.beginPath(); ctx.arc(cx, cy - 17, 1.8, 0, 7); ctx.arc(cx + 7, cy - 17, 1.8, 0, 7); ctx.fill();
      ctx.strokeStyle = '#8a7a5f'; ctx.lineWidth = 4; // claw arms
      ctx.beginPath(); ctx.moveTo(cx - 13, cy); ctx.lineTo(cx - 22, cy + 12); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + 13, cy); ctx.lineTo(cx + 22, cy + 12); ctx.stroke();
      break;
    }
    case 'spitter': {
      bodyBase(ctx, cx, cy, '#5d4a2a');
      ctx.fillStyle = '#c8762d'; // swollen cinder sac
      ctx.beginPath(); ctx.ellipse(cx, cy + 2, 13, 15, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#ffb347';
      ctx.beginPath(); ctx.ellipse(cx, cy + 4, 7, 9, 0, 0, 7); ctx.fill();
      ctx.fillStyle = '#3a2c1a';
      ctx.beginPath(); ctx.arc(cx, cy - 16, 8.5, 0, 7); ctx.fill();
      ctx.fillStyle = '#ff5252'; ctx.beginPath(); ctx.arc(cx, cy - 14, 2.6, 0, 7); ctx.fill();
      break;
    }
    case 'wraith': {
      ctx.globalAlpha = 0.88;
      ctx.fillStyle = '#7a8aa8';
      ctx.beginPath(); ctx.moveTo(cx - 14, cy + 18);
      ctx.quadraticCurveTo(cx - 8, cy + 10, cx - 4, cy + 18);
      ctx.quadraticCurveTo(cx, cy + 10, cx + 4, cy + 18);
      ctx.quadraticCurveTo(cx + 9, cy + 10, cx + 14, cy + 18);
      ctx.quadraticCurveTo(cx + 15, cy - 18, cx, cy - 24);
      ctx.quadraticCurveTo(cx - 15, cy - 18, cx - 14, cy + 18); ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#101820';
      ctx.beginPath(); ctx.ellipse(cx - 5, cy - 13, 2.6, 4, 0, 0, 7); ctx.ellipse(cx + 5, cy - 13, 2.6, 4, 0, 0, 7); ctx.fill();
      break;
    }
    case 'brute': {
      bodyBase(ctx, cx, cy, '#4a2a2e', true);
      ctx.fillStyle = '#2c1a1e';
      ctx.beginPath(); ctx.arc(cx, cy - 17, 11, 0, 7); ctx.fill();
      ctx.strokeStyle = '#d8c8a8'; ctx.lineWidth = 4; // horns
      ctx.beginPath(); ctx.moveTo(cx - 9, cy - 24); ctx.quadraticCurveTo(cx - 22, cy - 30, cx - 24, cy - 18); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + 9, cy - 24); ctx.quadraticCurveTo(cx + 22, cy - 30, cx + 24, cy - 18); ctx.stroke();
      ctx.fillStyle = '#ff5252';
      ctx.beginPath(); ctx.arc(cx - 4, cy - 17, 2.2, 0, 7); ctx.arc(cx + 4, cy - 17, 2.2, 0, 7); ctx.fill();
      ctx.fillStyle = '#c8a24a'; // war bell on chest
      ctx.beginPath(); ctx.moveTo(cx - 7, cy + 8); ctx.quadraticCurveTo(cx, cy - 6, cx + 7, cy + 8);
      ctx.lineTo(cx + 9, cy + 13); ctx.lineTo(cx - 9, cy + 13); ctx.closePath(); ctx.fill();
      break;
    }
    default: bodyBase(ctx, cx, cy, main);
  }
  if (unit.marked) {
    ctx.fillStyle = '#ffb347'; ctx.font = 'bold 15px system-ui'; ctx.textAlign = 'center';
    ctx.fillText('✦', cx + 18, cy - 26);
  }
  if (unit.braced) {
    ctx.strokeStyle = 'rgba(200,220,255,0.8)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(cx, cy, 26, Math.PI * 0.75, Math.PI * 1.85); ctx.stroke();
  }
}

export function drawUnits(ctx, state) {
  const sorted = [...state.units].filter((u) => u.alive).sort((a, b) => a.py - b.py);
  for (const unit of sorted) {
    let cx = unit.px, cy = unit.py;
    if (unit.lunge > 0) {
      const k = Math.sin((0.28 - unit.lunge) / 0.28 * Math.PI) * 13;
      cx += unit.lungeDir.x * k; cy += unit.lungeDir.y * k;
    }
    const bob = Math.sin(state.time * 2.4 + unit.id * 1.7) * 1.4;
    // Ground ring: teal keeper, red foe, grey when spent.
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath(); ctx.ellipse(cx, cy + 21, 19, 6.5, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = unit.acted && unit.side === 'player' ? '#7a8a88'
      : unit.side === 'player' ? PALETTE.player : PALETTE.enemy;
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(cx, cy + 21, 19, 6.5, 0, 0, 7); ctx.stroke();
    if (unit.flash > 0) {
      ctx.fillStyle = 'rgba(255,90,70,' + unit.flash * 1.4 + ')';
      ctx.beginPath(); ctx.arc(cx, cy - 6, 27, 0, 7); ctx.fill();
    }
    ctx.save();
    if (unit.acted && unit.side === 'player' && state.phase === 'player') ctx.globalAlpha = 0.62;
    drawSilhouette(ctx, unit, cx, cy + bob, state.time);
    ctx.restore();
    // HP bar + number
    const w = 40, ratio = Math.max(0, unit.hp / unit.maxHp);
    ctx.fillStyle = 'rgba(8,18,22,0.85)'; ctx.fillRect(cx - w / 2 - 1, cy + 26, w + 2, 9);
    ctx.fillStyle = ratio > 0.5 ? '#5ad66f' : ratio > 0.28 ? '#ffb347' : '#ff5252';
    ctx.fillRect(cx - w / 2, cy + 27, w * ratio, 7);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 10px system-ui'; ctx.textAlign = 'center';
    ctx.fillText(unit.hp + '/' + unit.maxHp, cx, cy + 34.5);
    // Class glyph chip
    ctx.fillStyle = unit.side === 'player' ? '#0f3d36' : '#4a1f24';
    ctx.beginPath(); ctx.arc(cx - 21, cy - 24, 9, 0, 7); ctx.fill();
    ctx.strokeStyle = unit.side === 'player' ? PALETTE.player : PALETTE.enemy; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = 'bold 11px system-ui';
    ctx.fillText(CLASSES[unit.cls].glyph, cx - 21, cy - 20);
  }
}

export function drawFx(ctx, state) {
  for (const p of state.projectiles) {
    const a = tileCenter(p.x0, p.y0), b = tileCenter(p.x1, p.y1);
    const k = Math.min(1, p.t * 2.6);
    const x = a.px + (b.px - a.px) * k;
    const y = a.py - 14 + (b.py - a.py) * k - Math.sin(k * Math.PI) * 42;
    ctx.fillStyle = p.kind === 'spitter' || p.kind === 'adept' ? '#ff9a3c' : '#ffe9b0';
    ctx.beginPath(); ctx.arc(x, y, 4.5, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(255,200,120,0.6)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - (b.px - a.px) * 0.06, y + 8); ctx.stroke();
  }
  ctx.textAlign = 'center';
  for (const f of state.floaters) {
    const c = tileCenter(f.x, f.y);
    const alpha = Math.max(0, 1 - f.t / f.life);
    ctx.globalAlpha = alpha;
    ctx.font = 'bold ' + (f.big ? 24 : 17) + 'px system-ui';
    ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(8,18,22,0.9)';
    const y = c.py - 34 - f.t * 38;
    ctx.strokeText(f.text, c.px, y);
    ctx.fillStyle = f.color; ctx.fillText(f.text, c.px, y);
    ctx.globalAlpha = 1;
  }
}
