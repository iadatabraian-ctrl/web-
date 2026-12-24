// Sonidos de la cápsula, generados en el momento (no hay archivos de audio).
let ac: AudioContext | null = null, bus: GainNode | null = null, loopT = 0;
const KEY = "near_cap_mute";
export const muted = () => { try { return localStorage.getItem(KEY) === "1"; } catch { return false; } };
export function setMuted(m: boolean) { try { localStorage.setItem(KEY, m ? "1" : "0"); } catch { } if (bus && ac) bus.gain.setTargetAtTime(m ? 0 : .5, ac.currentTime, .05); }
export function unlock() {
  try {
    if (!ac) {
      ac = new AudioContext(); bus = ac.createGain(); bus.gain.value = muted() ? 0 : .5; const dl = ac.createDelay(1); dl.delayTime.value = .29; const fb = ac.createGain(); fb.gain.value = .3; const lp = ac.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 2400;
      bus.connect(ac.destination); bus.connect(dl); dl.connect(lp); lp.connect(fb); fb.connect(dl); lp.connect(ac.destination);
    }
    void ac.resume();
  } catch { ac = null; }
}
function note(f: number, at: number, v = .16, d = 1.6) {
  if (!ac || !bus) return; const t = ac.currentTime + at;
  for (const [m, g, dd] of [[1, 1, d], [2.005, .32, d * .6], [4.02, .1, d * .25]]) { const o = ac.createOscillator(), e = ac.createGain(); o.frequency.value = f * m; e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(v * g, t + .006); e.gain.exponentialRampToValueAtTime(.0001, t + dd); o.connect(e); e.connect(bus); o.start(t); o.stop(t + dd + .05); }
}
function noise(at: number, d: number, f: number, q: number, v: number, to = f) {
  if (!ac || !bus) return; const t = ac.currentTime + at, n = Math.floor(ac.sampleRate * d), b = ac.createBuffer(1, n, ac.sampleRate), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * (.6 + .4 * Math.sin(i / 90));
  const s = ac.createBufferSource(); s.buffer = b; const bp = ac.createBiquadFilter(); bp.type = "bandpass"; bp.Q.value = q; bp.frequency.setValueAtTime(f, t); bp.frequency.linearRampToValueAtTime(to, t + d); const e = ac.createGain(); e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(v, t + d * .2); e.gain.linearRampToValueAtTime(0, t + d); s.connect(bp); bp.connect(e); e.connect(bus); s.start(t);
}
const N = (s: number) => 440 * Math.pow(2, (s - 69) / 12);
export const sfx = {
  hop: () => { note(N(76), 0, .05, .25); note(N(81), .09, .05, .3); },
  toss: () => noise(0, .55, 500, 1.2, .16, 2400),
  land: () => { noise(0, .18, 900, .8, .2); note(N(60), 0, .1, .5); },
  seal: () => { noise(0, .07, 1900, 1.5, .8); noise(.05, .12, 700, 1, .5); note(N(52), 0, .16, .3); },
  open: () => { noise(.1, .5, 1500, .7, .24, 3200); noise(.75, .7, 1100, .7, .18, 2600); [67, 71, 74, 79, 83, 86].forEach((s, i) => note(N(s), .28 + i * .085, .09, 1.8)); },
  tap: () => note(N(84), 0, .05, .2),
};
// Cajita de música suave mientras se lee.
export function music(on: boolean) {
  clearTimeout(loopT); if (!on || !ac) return;
  const bars = [[60, 67, 72, 76, 79, 76], [57, 64, 69, 72, 76, 72], [53, 60, 69, 72, 77, 72], [55, 62, 71, 74, 79, 74]], mel = [[84, 0], [83, 2], [79, 4], [76, 6], [77, 9], [79, 12], [81, 14], [79, 15], [83, 18], [86, 20], [84, 22]];
  const B = .36; const play = () => { bars.forEach((b, i) => b.forEach((n, j) => note(N(n), (i * 6 + j) * B, .04, 1.7))); mel.forEach(([n, p]) => note(N(n), p * B, .062, 2.1)); loopT = window.setTimeout(play, 24 * B * 1000); }; loopT = window.setTimeout(play, 1100);
}
export function stopAll() { clearTimeout(loopT); if (ac) { const a = ac; ac = null; bus = null; void a.close().catch(() => { }); } }
