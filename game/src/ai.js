// Enemy planning: each foe picks the tile + target that scores best —
// damage dealt, a kill, cover to stand in, and not ending next to Bram.
import { manhattan } from './config.js';
import { terrainAt } from './map.js';
import { moveRange, targetsInRange } from './pathfinding.js';
import { forecast } from './combat.js';
import { aliveUnits } from './units.js';

export function planEnemyMove(state, foe) {
  const range = moveRange(state, foe);
  const keepers = aliveUnits(state, 'player');
  let best = null;
  for (const node of range.values()) {
    const terr = terrainAt(node.x, node.y);
    const targets = targetsInRange(state, foe, 'player', node.x, node.y);
    let score = -node.cost * 0.4 + terr.cover * 0.08 + terr.def * 1.2 + terr.atk * 1.5;
    // Drift toward the nearest keeper when nothing is in reach.
    const nearest = Math.min(...keepers.map((k) => Math.abs(k.x - node.x) + Math.abs(k.y - node.y)));
    score -= nearest * 1.6;
    // The brute lumbers for the bridge; spitters keep their distance.
    if (foe.cls === 'spitter') score -= Math.max(0, 3 - nearest) * 4;
    let target = null;
    for (const t of targets) {
      const ghost = { ...foe, x: node.x, y: node.y };
      const f = forecast(state, ghost, t);
      let s = f.dmg * (f.hit / 100) * 3;
      if (f.lethal) s += 40;
      if (t.cls === 'mender') s += 8;
      if (t.cls === 'adept' || t.cls === 'archer') s += 4;
      if (f.counter) s -= f.counter.dmg * (f.counter.hit / 100) * 1.6;
      if (!target || s > target.score) target = { unit: t, score: s };
    }
    if (target) score += target.score;
    if (!best || score > best.score) best = { x: node.x, y: node.y, target: target ? target.unit : null, score };
  }
  return best;
}

export function nearestKeeper(state, foe) {
  return aliveUnits(state, 'player').sort((a, b) => manhattan(foe, a) - manhattan(foe, b))[0] || null;
}
