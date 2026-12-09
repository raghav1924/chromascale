"use client";

/**
 * Adapted from RenderJoy (https://github.com/raghav1924/RenderJoy)
 * Zero-asset Web Audio API synthesizer and navigator.vibrate feedback helper.
 */

export type SoundEffect = "click" | "select" | "toggleOn" | "toggleOff" | "success";

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctx();
  }
  if (sharedAudioCtx.state === "suspended") {
    void sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

export function playRenderJoySound(effect: SoundEffect, enabled = true): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  const profiles: Record<SoundEffect, { freq: number; endFreq: number; dur: number; vol: number }> = {
    click: { freq: 520, endFreq: 280, dur: 0.045, vol: 0.06 },
    select: { freq: 640, endFreq: 780, dur: 0.055, vol: 0.05 },
    toggleOn: { freq: 440, endFreq: 660, dur: 0.07, vol: 0.06 },
    toggleOff: { freq: 540, endFreq: 360, dur: 0.07, vol: 0.05 },
    success: { freq: 587, endFreq: 880, dur: 0.11, vol: 0.07 },
  };

  const p = profiles[effect];
  osc.type = "sine";
  osc.frequency.setValueAtTime(p.freq, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(40, p.endFreq), now + p.dur);

  gain.gain.setValueAtTime(p.vol, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + p.dur);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + p.dur + 0.01);

  if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
    navigator.vibrate(8);
  }
}
