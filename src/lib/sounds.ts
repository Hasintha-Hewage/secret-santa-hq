"use client";

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  freq: number,
  duration: number,
  startOffset = 0,
  type: OscillatorType = "sine",
  gainPeak = 0.08
) {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export type SoundEffect =
  | "click"
  | "jingle"
  | "unwrap"
  | "shuffleTick"
  | "fanfare"
  | "pop"
  | "success";

export function playHolidaySound(effect: SoundEffect, enabled: boolean): void {
  if (!enabled) return;
  try {
    switch (effect) {
      case "click":
        playTone(660, 0.06, 0, "triangle", 0.045);
        break;
      case "pop":
        playTone(420, 0.06, 0, "sine", 0.06);
        playTone(760, 0.09, 0.04, "sine", 0.06);
        break;
      case "shuffleTick":
        playTone(520 + Math.random() * 260, 0.045, 0, "triangle", 0.04);
        break;
      case "jingle":
        // Classic Jingle Bells 3-note chime (E5 - E5 - E5)
        playTone(659.25, 0.14, 0, "triangle", 0.07);
        playTone(659.25, 0.14, 0.14, "triangle", 0.07);
        playTone(659.25, 0.28, 0.28, "triangle", 0.08);
        break;
      case "success":
        playTone(523.25, 0.14, 0, "triangle", 0.07);
        playTone(659.25, 0.14, 0.1, "triangle", 0.07);
        playTone(783.99, 0.26, 0.2, "triangle", 0.08);
        break;
      case "unwrap":
        // Magical sparkle upward arpeggio
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((freq, idx) => {
          playTone(freq, 0.22, idx * 0.065, "sine", 0.07);
        });
        break;
      case "fanfare":
        // Grand Reveal holiday fanfare chord cascade
        [392.0, 523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
          playTone(freq, 0.35, idx * 0.08, "triangle", 0.075);
        });
        playTone(1046.5, 0.55, 0.42, "sine", 0.08);
        playTone(1318.5, 0.55, 0.46, "sine", 0.06);
        break;
    }
  } catch {
    // Ignore audio context autoplay errors
  }
}
