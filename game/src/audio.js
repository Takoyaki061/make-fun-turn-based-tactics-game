// Tiny WebAudio synth: no audio files, everything is an oscillator blip.
let ctx = null;
export function unlockAudio() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; } }
  if (ctx && ctx.state === 'suspended') ctx.resume();
}
function tone(freq, dur, type = 'sine', gain = 0.08, slide = 0) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t); osc.stop(t + dur);
}
export function playSfx(name) {
  if (!ctx) return;
  if (name === 'select') tone(660, 0.07, 'triangle', 0.05);
  else if (name === 'move') tone(330, 0.12, 'triangle', 0.05, 120);
  else if (name === 'hit') { tone(180, 0.16, 'square', 0.07, -90); tone(90, 0.2, 'sine', 0.09, -40); }
  else if (name === 'crit') { tone(880, 0.2, 'square', 0.06, -500); tone(140, 0.25, 'sine', 0.1, -60); }
  else if (name === 'miss') tone(520, 0.18, 'sine', 0.05, -260);
  else if (name === 'death') tone(300, 0.5, 'sawtooth', 0.06, -240);
  else if (name === 'heal') { tone(523, 0.18, 'sine', 0.06); setTimeout(() => tone(784, 0.22, 'sine', 0.06), 90); }
  else if (name === 'nova') { tone(120, 0.45, 'sawtooth', 0.1, 300); tone(60, 0.5, 'sine', 0.12, -20); }
  else if (name === 'turn') tone(440, 0.14, 'triangle', 0.06, 220);
  else if (name === 'win') [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'triangle', 0.08), i * 140));
  else if (name === 'lose') [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.4, 'triangle', 0.08), i * 170));
}
