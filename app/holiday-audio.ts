/**
 * Pure Web Audio API festive celesta & sleigh-bell chimes (no external MP3s).
 * Safely no-ops if audio is muted or unavailable.
 */

let ctx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!ctx) ctx = new AudioCtx();
  if (ctx.state === "suspended") {
    ctx.resume().catch(() => {
      /* ignore autoplay restrictions */
    });
  }
  return ctx;
}

function playBellNote(
  audio: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  gainPeak: number,
) {
  const t0 = audio.currentTime + startOffset;
  const osc = audio.createOscillator();
  const overtone = audio.createOscillator();
  const gain = audio.createGain();
  const overGain = audio.createGain();

  osc.type = "sine";
  osc.frequency.setValueAtTime(freq, t0);
  overtone.type = "triangle";
  overtone.frequency.setValueAtTime(freq * 2, t0);

  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(gainPeak, t0 + 0.014);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

  overGain.gain.setValueAtTime(0.0001, t0);
  overGain.gain.exponentialRampToValueAtTime(gainPeak * 0.25, t0 + 0.01);
  overGain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration * 0.45);

  osc.connect(gain);
  overtone.connect(overGain);
  overGain.connect(gain);
  gain.connect(audio.destination);

  osc.start(t0);
  overtone.start(t0);
  osc.stop(t0 + duration + 0.04);
  overtone.stop(t0 + duration + 0.04);
}

export type ChimeKind = "tab" | "open" | "boat" | "unlock" | "snow";

export function playChime(kind: ChimeKind, enabled: boolean) {
  if (!enabled) return;
  const audio = getCtx();
  if (!audio) return;

  switch (kind) {
    case "tab":
      playBellNote(audio, 1046.5, 0, 0.28, 0.045); // C6 soft twinkle
      break;
    case "snow":
      playBellNote(audio, 1318.5, 0, 0.24, 0.04);
      playBellNote(audio, 1567.98, 0.07, 0.3, 0.035);
      break;
    case "open":
      playBellNote(audio, 783.99, 0, 0.35, 0.05); // G5
      playBellNote(audio, 1046.5, 0.08, 0.42, 0.05); // C6
      break;
    case "boat":
      playBellNote(audio, 523.25, 0, 0.45, 0.055); // C5
      playBellNote(audio, 659.25, 0.09, 0.45, 0.055); // E5
      playBellNote(audio, 783.99, 0.18, 0.55, 0.06); // G5
      playBellNote(audio, 1046.5, 0.27, 0.75, 0.055); // C6
      break;
    case "unlock":
      playBellNote(audio, 659.25, 0, 0.36, 0.06); // E5
      playBellNote(audio, 783.99, 0.08, 0.36, 0.06); // G5
      playBellNote(audio, 1046.5, 0.16, 0.42, 0.065); // C6
      playBellNote(audio, 1318.5, 0.25, 0.75, 0.06); // E6
      break;
  }
}

export function playJingleMelody(enabled: boolean) {
  if (!enabled) return;
  const audio = getCtx();
  if (!audio) return;

  // Classic Jingle Bells chorus motif (celesta music-box tempo)
  const E5 = 659.25;
  const G5 = 783.99;
  const C5 = 523.25;
  const D5 = 587.33;
  const F5 = 698.46;

  const notes: [number, number, number][] = [
    [E5, 0.0, 0.22],
    [E5, 0.2, 0.22],
    [E5, 0.4, 0.4],
    [E5, 0.8, 0.22],
    [E5, 1.0, 0.22],
    [E5, 1.2, 0.4],
    [E5, 1.6, 0.22],
    [G5, 1.8, 0.22],
    [C5, 2.0, 0.3],
    [D5, 2.28, 0.18],
    [E5, 2.45, 0.65],
    [F5, 3.05, 0.22],
    [F5, 3.25, 0.22],
    [F5, 3.45, 0.3],
  ];

  for (const [freq, start, dur] of notes) {
    playBellNote(audio, freq, start, dur, 0.055);
  }
}
