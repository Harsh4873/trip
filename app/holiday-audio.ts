/**
 * Pure Web Audio API festive celesta, sleigh-bell shaker & holiday melody.
 * Zero external MP3s; safely no-ops if muted or unavailable.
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
  gain.gain.exponentialRampToValueAtTime(gainPeak, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);

  overGain.gain.setValueAtTime(0.0001, t0);
  overGain.gain.exponentialRampToValueAtTime(gainPeak * 0.34, t0 + 0.008);
  overGain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration * 0.5);

  osc.connect(gain);
  overtone.connect(overGain);
  overGain.connect(gain);
  gain.connect(audio.destination);

  osc.start(t0);
  overtone.start(t0);
  osc.stop(t0 + duration + 0.04);
  overtone.stop(t0 + duration + 0.04);
}

/** Crisp sleigh-bell shimmer using band-passed noise burst */
function playSleighShimmer(audio: AudioContext, startOffset = 0, gainPeak = 0.07) {
  const t0 = audio.currentTime + startOffset;
  const sampleCount = Math.floor(audio.sampleRate * 0.14);
  const buffer = audio.createBuffer(1, sampleCount, audio.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < sampleCount; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / sampleCount, 1.8);
  }
  const src = audio.createBufferSource();
  src.buffer = buffer;

  const filter = audio.createBiquadFilter();
  filter.type = "bandpass";
  filter.frequency.setValueAtTime(6400, t0);
  filter.Q.setValueAtTime(4.2, t0);

  const gain = audio.createGain();
  gain.gain.setValueAtTime(gainPeak, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.14);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(audio.destination);
  src.start(t0);
}

export type ChimeKind = "tab" | "open" | "boat" | "unlock" | "snow" | "blizzard";

export function playChime(kind: ChimeKind, enabled: boolean) {
  if (!enabled) return;
  const audio = getCtx();
  if (!audio) return;

  switch (kind) {
    case "tab":
      playSleighShimmer(audio, 0, 0.065);
      playBellNote(audio, 1046.5, 0, 0.28, 0.11); // C6
      playBellNote(audio, 1318.5, 0.06, 0.34, 0.09); // E6 sparkle
      break;
    case "snow":
      playSleighShimmer(audio, 0, 0.075);
      playBellNote(audio, 1318.5, 0, 0.26, 0.11);
      playBellNote(audio, 1567.98, 0.07, 0.34, 0.1);
      break;
    case "blizzard":
      playSleighShimmer(audio, 0, 0.09);
      playSleighShimmer(audio, 0.18, 0.08);
      playSleighShimmer(audio, 0.36, 0.07);
      playBellNote(audio, 783.99, 0.0, 0.42, 0.12); // G5
      playBellNote(audio, 1046.5, 0.08, 0.44, 0.12); // C6
      playBellNote(audio, 1318.5, 0.16, 0.48, 0.12); // E6
      playBellNote(audio, 1567.98, 0.25, 0.65, 0.13); // G6
      playBellNote(audio, 2093.0, 0.35, 0.78, 0.09); // C7 twinkle
      break;
    case "open":
      playBellNote(audio, 783.99, 0, 0.35, 0.12); // G5
      playBellNote(audio, 1046.5, 0.08, 0.44, 0.12); // C6
      break;
    case "boat":
      playSleighShimmer(audio, 0, 0.06);
      playBellNote(audio, 523.25, 0, 0.48, 0.13); // C5
      playBellNote(audio, 659.25, 0.09, 0.48, 0.13); // E5
      playBellNote(audio, 783.99, 0.18, 0.56, 0.14); // G5
      playBellNote(audio, 1046.5, 0.27, 0.78, 0.13); // C6
      break;
    case "unlock":
      playSleighShimmer(audio, 0, 0.08);
      playSleighShimmer(audio, 0.22, 0.075);
      playBellNote(audio, 659.25, 0, 0.38, 0.14); // E5
      playBellNote(audio, 783.99, 0.08, 0.38, 0.14); // G5
      playBellNote(audio, 1046.5, 0.16, 0.44, 0.15); // C6
      playBellNote(audio, 1318.5, 0.25, 0.78, 0.14); // E6
      break;
  }
}

export function playJingleMelody(enabled: boolean) {
  if (!enabled) return;
  const audio = getCtx();
  if (!audio) return;

  // Classic Jingle Bells chorus motif (celesta music-box + sleigh bells)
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
    [F5, 3.72, 0.18],
    [F5, 3.9, 0.22],
    [E5, 4.1, 0.22],
    [E5, 4.3, 0.22],
    [E5, 4.5, 0.18],
    [E5, 4.68, 0.22],
    [D5, 4.88, 0.22],
    [D5, 5.08, 0.22],
    [E5, 5.28, 0.22],
    [D5, 5.48, 0.4],
    [G5, 5.88, 0.72],
  ];

  for (let beat = 0; beat < 6.0; beat += 0.4) {
    playSleighShimmer(audio, beat, 0.045);
  }
  for (const [freq, start, dur] of notes) {
    playBellNote(audio, freq, start, dur, 0.125);
  }
}
