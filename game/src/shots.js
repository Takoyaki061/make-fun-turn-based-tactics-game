// Deterministic staged states for screenshots (?shot=cover|move|nova|victory).
// These are real game states rendered by the game's own code — the same
// selection, overlays and forecast a player sees mid-battle.
import { tileCenter } from './config.js';
import { unitById } from './units.js';

function place(state, name, x, y, hp) {
  const u = state.units.find((v) => v.name === name && v.alive) || state.units.find((v) => v.name === name);
  if (!u) return null;
  u.x = x; u.y = y;
  const c = tileCenter(x, y); u.px = c.px; u.py = c.py;
  if (hp !== undefined) { u.hp = hp; u.alive = hp > 0; }
  return u;
}
function foe(state, cls, nth, x, y, hp) {
  const list = state.units.filter((v) => v.cls === cls);
  const u = list[nth];
  if (!u) return null;
  u.x = x; u.y = y;
  const c = tileCenter(x, y); u.px = c.px; u.py = c.py;
  if (hp !== undefined) { u.hp = hp; u.alive = hp > 0; }
  return u;
}

export function stageShot(state, name, api) {
  if (name === 'cover') {
    state.round = 3;
    place(state, 'Bram', 5, 4, 26);
    const sella = place(state, 'Sella', 5, 2, 22);
    place(state, 'Odo', 3, 6, 15);
    place(state, 'Pip', 4, 6, 24);
    const wren = place(state, 'Wren', 3, 4, 21);
    wren.acted = true;
    foe(state, 'husk', 0, 7, 3, 12);
    foe(state, 'husk', 1, 7, 5, 19);
    foe(state, 'spitter', 0, 9, 2, 16);
    foe(state, 'spitter', 1, 10, 6, 9);
    const wraith = foe(state, 'wraith', 0, 6, 4, 9);
    wraith.marked = true;
    foe(state, 'husk', 2, 8, 7, 0);
    foe(state, 'brute', 0, 9, 4, 31);
    state.log = [
      { text: 'Sella’s flare marks the Wraith on the bridge.', color: '#ffb347' },
      { text: 'Bram holds the west bank. The Brute is coming.', color: '#b8f0e2' },
      { text: 'Brazier mends Odo (+4 HP).', color: '#8affb0' },
      { text: 'Husk scattered to ash at the ford!', color: '#ffd9a8' },
    ];
    api.selectUnit(sella);
    state.hover = { x: 7, y: 3 };
    state.cursor = { x: 7, y: 3 };
    api.onHover(state.hover);
  } else if (name === 'move') {
    state.round = 2;
    place(state, 'Bram', 4, 4, 32);
    place(state, 'Sella', 2, 1, 22);
    place(state, 'Odo', 2, 6, 20);
    const pip = place(state, 'Pip', 3, 6, 19);
    place(state, 'Wren', 1, 4, 21);
    foe(state, 'husk', 0, 8, 3, 19);
    foe(state, 'husk', 1, 8, 5, 14);
    foe(state, 'spitter', 0, 10, 2, 16);
    foe(state, 'spitter', 1, 10, 6, 16);
    foe(state, 'wraith', 0, 7, 4, 18);
    foe(state, 'husk', 2, 9, 7, 19);
    foe(state, 'brute', 0, 10, 4, 36);
    state.log = [
      { text: 'Pip slips toward the southern ford.', color: '#b8f0e2' },
      { text: 'Pinewood gives cover; the ford leaves you exposed.', color: '#cfe3dd' },
    ];
    api.selectUnit(pip);
    state.hover = { x: 5, y: 7 };
    state.cursor = { x: 5, y: 7 };
    api.onHover(state.hover);
  } else if (name === 'nova') {
    state.round = 4;
    place(state, 'Bram', 5, 4, 18);
    const bram = state.units.find((v) => v.name === 'Bram');
    bram.braced = true;
    place(state, 'Sella', 3, 2, 22);
    const odo = place(state, 'Odo', 5, 3, 15);
    place(state, 'Pip', 5, 6, 12);
    place(state, 'Wren', 3, 4, 21);
    foe(state, 'husk', 0, 7, 4, 11);
    foe(state, 'husk', 1, 7, 5, 19);
    foe(state, 'spitter', 0, 9, 2, 16);
    foe(state, 'spitter', 1, 10, 6, 0);
    foe(state, 'wraith', 0, 6, 4, 9);
    foe(state, 'husk', 2, 8, 7, 19);
    foe(state, 'brute', 0, 9, 4, 24);
    state.log = [
      { text: 'Odo raises the censer — Ember Nova ready.', color: '#ffb347' },
      { text: 'Bram braces on the bridge approach.', color: '#b8f0e2' },
    ];
    api.selectUnit(odo);
    api.onButton('ability');
    state.hover = { x: 6, y: 4 };
    state.cursor = { x: 6, y: 4 };
    api.onHover(state.hover);
  } else if (name === 'victory') {
    state.round = 6;
    place(state, 'Bram', 7, 4, 14);
    place(state, 'Sella', 6, 2, 22);
    place(state, 'Odo', 6, 6, 8);
    place(state, 'Pip', 8, 5, 0);
    place(state, 'Wren', 5, 4, 17);
    for (const u of state.units) if (u.side === 'enemy') { u.hp = 0; u.alive = false; }
    state.phase = 'won';
    state.banner = '';
    state.bannerT = 0;
    state.log = [
      { text: 'The Ash Brute’s bell cracks and falls silent.', color: '#ffd166' },
      { text: 'Dawn. The lanterns are still lit.', color: '#8affb0' },
    ];
  }
  return unitById(state, 1);
}
