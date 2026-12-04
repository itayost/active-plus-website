/**
 * The sliders' sound (owner, 2026-12-04: "ממש עם צלילים, חווייתי"): a short soft tick per
 * step whose pitch rises with the value, and a two-note chime when the BMI first shows.
 * Made in code with Web Audio; a browser without it, or one that refuses, stays silent.
 */

let ctx: AudioContext | null = null;
let lastTick = 0;
const TICK_GAP_MS = 28;

function audio(): AudioContext | null {
  try {
    if (!ctx) {
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      ctx = new Ctor();
    }
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(freq: number, startIn: number, length: number, peak: number, type: OscillatorType = "sine"): void {
  const c = audio();
  if (!c) return;
  const t = c.currentTime + startIn;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(peak, t + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(gain).connect(c.destination);
  osc.start(t);
  osc.stop(t + length + 0.02);
}

/** One tick; `share` is where the value sits in its range, 0..1. */
export function playTick(share: number): void {
  const now = Date.now();
  if (now - lastTick < TICK_GAP_MS) return;
  lastTick = now;
  // A soft wooden click: very short, quiet, its pitch rising only a little along the ruler.
  tone(1150 + share * 350, 0, 0.022, 0.045, "sine");
  tone(380, 0, 0.018, 0.03, "triangle");
}

/** The BMI is shown: two soft rising notes. */
export function playChime(): void {
  tone(659, 0, 0.22, 0.08);
  tone(988, 0.11, 0.3, 0.07);
}
