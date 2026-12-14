/**
 * Notification chimes generated with the Web Audio API (no audio files to download).
 * Browsers only allow sound after the user has interacted with the page once,
 * so `unlockAudio` is called on the first click/tap/keypress.
 */
let ctx: AudioContext | null = null;

function getContext() {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
  }
  return ctx;
}

export function unlockAudio() {
  const c = getContext();
  if (c && c.state === "suspended") c.resume().catch(() => {});
}

function tone(c: AudioContext, freq: number, start: number, duration: number, volume: number) {
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(freq, start);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain).connect(c.destination);
  osc.start(start);
  osc.stop(start + duration + 0.05);
}

/** Orders get a bright three-note chime; messages a softer two-note one. */
export function playNotificationSound(kind: "order" | "message" | "custom" | string = "order") {
  const c = getContext();
  if (!c) return;
  if (c.state === "suspended") c.resume().catch(() => {});
  const t = c.currentTime + 0.02;
  const notes = kind === "message" ? [659.25, 880] : [523.25, 659.25, 1046.5]; // E5-A5 | C5-E5-C6
  notes.forEach((f, i) => tone(c, f, t + i * 0.14, 0.5, 0.18));
}
