// Unit classes: five lantern-keepers against the Ashen Host.
// Each keeper has one signature ability; each foe behaves differently.
import { tileCenter } from './config.js';

export const CLASSES = {
  warden:    { label: 'Warden',    glyph: 'W', hp: 32, move: 4, rMin: 1, rMax: 1, atk: 11, def: 4, hit: 88, crit: 10,
               ability: 'Brace', abilityText: 'Brace: +4 defence until next round. Ends turn.',
               blurb: 'Spear and tower shield. Holds the bridge.' },
  archer:    { label: 'Archer',    glyph: 'A', hp: 24, move: 5, rMin: 2, rMax: 3, atk: 11, def: 1, hit: 86, crit: 18,
               ability: 'Flare Shot', abilityText: 'Flare Shot: range 2-4, light damage, marks target (+20% to be hit).',
               blurb: 'Longbow and lantern arrows. Deadly from a hill.' },
  adept:     { label: 'Adept',     glyph: 'E', hp: 20, move: 4, rMin: 1, rMax: 2, atk: 12, def: 0, hit: 82, crit: 12,
               ability: 'Ember Nova', abilityText: 'Ember Nova: blasts a cross of tiles at range 2. Friendly fire!',
               blurb: 'Carries live coals in a bronze censer.' },
  skirmisher:{ label: 'Skirmisher',glyph: 'S', hp: 26, move: 6, rMin: 1, rMax: 1, atk: 10, def: 2, hit: 92, crit: 24,
               ability: 'Hit & Run', abilityText: 'Hit & Run: after attacking, may move again. +4 dmg from behind cover.',
               blurb: 'Twin knives, soft boots, no patience.' },
  mender:    { label: 'Mender',    glyph: 'M', hp: 21, move: 5, rMin: 1, rMax: 1, atk: 6, def: 1, hit: 84, crit: 5,
               ability: 'Mend', abilityText: 'Mend: heal an ally within 2 tiles for 12 HP.',
               blurb: 'Stitches keepers and lanterns alike.' },
  husk:      { label: 'Husk',      glyph: 'h', hp: 19, move: 4, rMin: 1, rMax: 1, atk: 8, def: 1, hit: 80, crit: 5,
               ability: '', abilityText: '', blurb: 'Ash packed into a keeper-shaped shell.' },
  spitter:   { label: 'Spitter',   glyph: 'p', hp: 16, move: 4, rMin: 2, rMax: 3, atk: 8, def: 0, hit: 78, crit: 8,
               ability: '', abilityText: '', blurb: 'Lobs burning cinders from the far bank.' },
  wraith:    { label: 'Wraith',    glyph: 'w', hp: 18, move: 6, rMin: 1, rMax: 1, atk: 9, def: 0, hit: 88, crit: 15,
               ability: '', abilityText: '', blurb: 'Drifts over river and crag alike.' },
  brute:     { label: 'Ash Brute', glyph: 'B', hp: 36, move: 3, rMin: 1, rMax: 1, atk: 12, def: 3, hit: 76, crit: 10,
               ability: '', abilityText: '', blurb: 'The Host’s siege engine, wearing a bell.' },
};

let nextId = 1;
function spawn(side, cls, name, x, y) {
  const c = CLASSES[cls];
  const { px, py } = tileCenter(x, y);
  return {
    id: nextId++, side, cls, name, x, y, px, py,
    hp: c.hp, maxHp: c.hp, move: c.move, rMin: c.rMin, rMax: c.rMax,
    atk: c.atk, def: c.def, hit: c.hit, crit: c.crit,
    acted: false, moved: false, braced: false, marked: false,
    cooldown: 0, alive: true, flash: 0, lunge: 0, lungeDir: { x: 1, y: 0 },
    hitAndRun: false, kills: 0,
  };
}

export function startingArmies() {
  nextId = 1;
  return [
    spawn('player', 'warden', 'Bram', 3, 4),
    spawn('player', 'archer', 'Sella', 1, 2),
    spawn('player', 'adept', 'Odo', 1, 6),
    spawn('player', 'skirmisher', 'Pip', 3, 6),
    spawn('player', 'mender', 'Wren', 0, 4),
    spawn('enemy', 'husk', 'Husk', 8, 3),
    spawn('enemy', 'husk', 'Husk', 8, 5),
    spawn('enemy', 'spitter', 'Spitter', 10, 2),
    spawn('enemy', 'spitter', 'Spitter', 10, 6),
    spawn('enemy', 'wraith', 'Wraith', 7, 4),
    spawn('enemy', 'husk', 'Husk', 9, 7),
    spawn('enemy', 'brute', 'Ash Brute', 10, 4),
  ];
}

export const aliveUnits = (state, side) => state.units.filter((u) => u.alive && (!side || u.side === side));
export const unitAt = (state, x, y) => state.units.find((u) => u.alive && u.x === x && u.y === y) || null;
export const unitById = (state, id) => state.units.find((u) => u.id === id) || null;
