// Damage forecasts with named reasons, attack resolution, and abilities.
// Every number the forecast card shows is computed here, once.
import { manhattan } from './config.js';
import { terrainAt, terrainNameAt } from './map.js';
import { unitAt } from './units.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function forecast(state, attacker, defender, opts = {}) {
  const aTerr = terrainAt(attacker.x, attacker.y);
  const dTerr = terrainAt(defender.x, defender.y);
  const reasons = [];
  let hit = attacker.hit + (opts.hitMod || 0);
  if (aTerr.hit) { hit += aTerr.hit; reasons.push(terrainNameAt(attacker.x, attacker.y) + ' +' + aTerr.hit + '% hit'); }
  if (dTerr.cover > 0) { hit -= dTerr.cover; reasons.push(terrainNameAt(defender.x, defender.y) + ' cover -' + dTerr.cover + '%'); }
  if (dTerr.cover < 0) { hit -= dTerr.cover; reasons.push('exposed in the ford +' + (-dTerr.cover) + '%'); }
  if (defender.marked) { hit += 20; reasons.push('flare-marked +20%'); }
  hit = clamp(hit, 30, 98);

  let atk = attacker.atk + aTerr.atk + (opts.atkMod || 0);
  if (attacker.cls === 'skirmisher' && aTerr.cover > 0 && !opts.noAmbush) {
    atk += 4; reasons.push('ambush from cover +4 dmg');
  }
  const def = defender.def + dTerr.def + (defender.braced ? 4 : 0);
  if (defender.braced) reasons.push('braced +4 defence');
  const dmg = Math.max(1, atk - def);
  const critDmg = Math.max(1, Math.round(atk * 1.5) - def);
  const d = manhattan(attacker, defender);
  const canCounter = !opts.noCounter && defender.alive && d >= defender.rMin && d <= defender.rMax;
  let counter = null;
  if (canCounter) {
    const c = forecast(state, defender, attacker, { noCounter: true });
    counter = { hit: c.hit, dmg: c.dmg, lethal: c.dmg >= attacker.hp };
  }
  return {
    hit, dmg, crit: attacker.crit, critDmg, reasons, counter,
    lethal: dmg >= defender.hp, defenderHpAfter: Math.max(0, defender.hp - dmg),
  };
}

export function addFloater(state, x, y, text, color, big = false) {
  state.floaters.push({ x, y, text, color, big, t: 0, life: big ? 1.5 : 1.15 });
}
export function logLine(state, text, color = '#cfe3dd') {
  state.log.unshift({ text, color });
  state.log = state.log.slice(0, 7);
}

function applyDamage(state, source, target, amount, label) {
  target.hp -= amount;
  target.flash = 0.35;
  addFloater(state, target.x, target.y, '-' + amount + (label ? ' ' + label : ''), '#ffd166', amount >= 12);
  if (target.hp <= 0 && target.alive) {
    target.hp = 0; target.alive = false;
    if (source) source.kills++;
    addFloater(state, target.x, target.y, target.side === 'enemy' ? 'ASHES!' : 'FALLEN!', '#ff8a75', true);
    logLine(state, target.name + ' is ' + (target.side === 'enemy' ? 'scattered to ash.' : 'down!'), '#ff9d8a');
    state.sfx.push('death');
  }
}

// Resolves one attack (and a counterattack). Returns a short summary.
export function resolveAttack(state, attacker, defender, opts = {}) {
  const f = forecast(state, attacker, defender, opts);
  attacker.lunge = 0.28;
  attacker.lungeDir = { x: Math.sign(defender.x - attacker.x), y: Math.sign(defender.y - attacker.y) };
  if (manhattan(attacker, defender) > 1) {
    state.projectiles.push({ x0: attacker.x, y0: attacker.y, x1: defender.x, y1: defender.y, t: 0, kind: attacker.cls });
  }
  let summary;
  if (state.rng.chance(f.hit)) {
    const crit = state.rng.chance(f.crit);
    const dmg = crit ? f.critDmg : f.dmg;
    applyDamage(state, attacker, defender, dmg, crit ? 'CRIT' : '');
    state.sfx.push(crit ? 'crit' : 'hit');
    summary = attacker.name + ' hits ' + defender.name + ' for ' + dmg + (crit ? ' (crit!)' : '') + '.';
    if (opts.mark && defender.alive) { defender.marked = true; addFloater(state, defender.x, defender.y, 'MARKED', '#ffb347'); }
  } else {
    const why = f.reasons.find((r) => r.includes('cover')) || 'the shot goes wide';
    addFloater(state, defender.x, defender.y, 'MISS', '#9db8b4', true);
    state.sfx.push('miss');
    summary = attacker.name + ' misses ' + defender.name + ' — ' + why + '.';
  }
  logLine(state, summary, attacker.side === 'player' ? '#b8f0e2' : '#ffc4b8');
  if (defender.alive && f.counter) {
    const cf = forecast(state, defender, attacker, { noCounter: true });
    defender.lunge = 0.28;
    defender.lungeDir = { x: Math.sign(attacker.x - defender.x), y: Math.sign(attacker.y - defender.y) };
    if (state.rng.chance(cf.hit)) {
      applyDamage(state, defender, attacker, cf.dmg, 'counter');
      logLine(state, defender.name + ' counters for ' + cf.dmg + '.', '#ffd9a8');
      state.sfx.push('hit');
    } else {
      addFloater(state, attacker.x, attacker.y, 'MISS', '#9db8b4');
      logLine(state, defender.name + '’s counter misses.', '#9db8b4');
      state.sfx.push('miss');
    }
  }
  checkEnd(state);
  return summary;
}

export function emberNova(state, adept, cx, cy) {
  const tiles = [{ x: cx, y: cy }, { x: cx + 1, y: cy }, { x: cx - 1, y: cy }, { x: cx, y: cy + 1 }, { x: cx, y: cy - 1 }];
  state.blasts.push({ x: cx, y: cy, t: 0 });
  state.sfx.push('nova');
  for (const t of tiles) {
    const u = unitAt(state, t.x, t.y);
    if (!u || u.id === adept.id) continue;
    const dmg = Math.max(1, 9 - u.def);
    applyDamage(state, adept, u, dmg, 'nova');
    logLine(state, 'Ember Nova scorches ' + u.name + ' for ' + dmg + '.', '#ffb347');
  }
  checkEnd(state);
}

export function mendAlly(state, mender, ally) {
  const healed = Math.min(12, ally.maxHp - ally.hp);
  ally.hp += healed;
  addFloater(state, ally.x, ally.y, '+' + healed + ' HP', '#8affb0', true);
  logLine(state, mender.name + ' mends ' + ally.name + ' (+' + healed + ' HP).', '#8affb0');
  state.sfx.push('heal');
}

export function checkEnd(state) {
  if (state.phase === 'won' || state.phase === 'lost') return;
  const foes = state.units.some((u) => u.alive && u.side === 'enemy');
  const keepers = state.units.some((u) => u.alive && u.side === 'player');
  if (!foes) { state.phase = 'won'; state.banner = 'VICTORY'; state.sfx.push('win'); }
  else if (!keepers) { state.phase = 'lost'; state.banner = 'THE LIGHT GOES OUT'; state.sfx.push('lose'); }
}
