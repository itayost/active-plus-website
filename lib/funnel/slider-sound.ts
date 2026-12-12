/**
 * The sliders' sound (owner, 2026-12-04: "ממש עם צלילים, חווייתי"): a short soft tick per
 * step whose pitch rises with the value, and a two-note chime when the BMI first shows.
 * Made in code with Web Audio; a browser without it, or one that refuses, stays silent.
 */

let ctx: AudioContext | null = null;
let lastTick = 0;
let unlocked = false;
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

/**
 * Opens the sound inside a real tap (owner, 2026-12-04: "תעשה שיש צליל"). Phones only let a
 * page start sound from a tap, and dragging a ruler is a scroll, which does not count: the
 * questionnaire calls this on every tap, so by the height and weight screen the sound is
 * already open. A silent one-sample buffer is what unlocks iPhone Safari.
 */
export function unlockAudio(): void {
  const c = audio();
  if (!c || unlocked) return;
  try {
    const buffer = c.createBuffer(1, 1, 22050);
    const source = c.createBufferSource();
    source.buffer = buffer;
    source.connect(c.destination);
    source.start(0);
    unlocked = true;
  } catch {
    // A browser that refuses stays silent; the screen works without sound.
  }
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

/**
 * An answer picked (owner, 2026-12-12: "שיהיה תחושה טובה"): one soft, round note, a little
 * higher when the answer is ticked on than when it is ticked off.
 */
export function playPick(on = true): void {
  tone(on ? 784 : 587, 0, 0.12, 0.06);
  tone(on ? 1568 : 1175, 0, 0.06, 0.015);
}

/** Moving on to the next screen: two quick soft notes going up. */
export function playNext(): void {
  tone(523, 0, 0.1, 0.05);
  tone(784, 0.07, 0.16, 0.05);
}
