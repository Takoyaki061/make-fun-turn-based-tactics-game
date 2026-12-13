// Mouse + keyboard input. Translates pixels to tiles and keys to intents;
// all game rules live in main.js handlers passed in as `api`.
import { BOARD_X, BOARD_Y, TILE, COLS, ROWS, VIEW_W, VIEW_H } from './config.js';
import { unlockAudio } from './audio.js';

export function attachInput(canvas, state, api) {
  function toView(ev) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (ev.clientX - rect.left) * (VIEW_W / rect.width),
      y: (ev.clientY - rect.top) * (VIEW_H / rect.height),
    };
  }
  function toTile(p) {
    const x = Math.floor((p.x - BOARD_X) / TILE);
    const y = Math.floor((p.y - BOARD_Y) / TILE);
    return x >= 0 && y >= 0 && x < COLS && y < ROWS ? { x, y } : null;
  }
  canvas.addEventListener('mousemove', (ev) => {
    const tile = toTile(toView(ev));
    state.hover = tile;
    if (tile) state.cursor = tile;
    api.onHover(tile);
  });
  canvas.addEventListener('click', (ev) => {
    unlockAudio();
    const p = toView(ev);
    if (state.help) { state.help = false; return; }
    const btn = [...state.buttons].reverse().find((b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
    if (btn) { api.onButton(btn.id); return; }
    const tile = toTile(p);
    if (tile) api.onTile(tile.x, tile.y);
  });
  canvas.addEventListener('contextmenu', (ev) => { ev.preventDefault(); api.onCancel(); });
  window.addEventListener('keydown', (ev) => {
    unlockAudio();
    const k = ev.key.toLowerCase();
    const cur = state.cursor || { x: 0, y: 0 };
    if (k === 'arrowleft' || k === 'a') state.cursor = { x: Math.max(0, cur.x - 1), y: cur.y };
    else if (k === 'arrowright' || k === 'd') state.cursor = { x: Math.min(COLS - 1, cur.x + 1), y: cur.y };
    else if (k === 'arrowup' || k === 'w') state.cursor = { x: cur.x, y: Math.max(0, cur.y - 1) };
    else if (k === '.') { api.onButton('wait'); return; }
    else if (k === 'arrowdown' || k === 's') state.cursor = { x: cur.x, y: Math.min(ROWS - 1, cur.y + 1) };
    else if (k === 'enter' || k === ' ') { ev.preventDefault(); api.onTile(state.cursor.x, state.cursor.y); return; }
    else if (k === 'escape') { api.onCancel(); return; }
    else if (k === 'tab') { ev.preventDefault(); api.onNextUnit(); return; }
    else if (k === 'e') { api.onButton('end'); return; }
    else if (k === 'h') { state.help = !state.help; return; }
    else if (k === 'r') { api.onButton('restart'); return; }
    else if (k === 'q') { api.onButton('ability'); return; }
    else if (k === 'z') { api.onButton('undo'); return; }
    else if (k >= '1' && k <= '5') { api.onSelectIndex(Number(k) - 1); return; }
    else return;
    state.hover = state.cursor;
    api.onHover(state.cursor);
  });
}
