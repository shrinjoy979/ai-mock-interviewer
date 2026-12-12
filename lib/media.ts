"use client";

/**
 * Tiny module-level holder for the user's media streams so the setup page
 * can ask for permission once and the live page can reuse the same tracks.
 */
let mic: MediaStream | null = null;
let camera: MediaStream | null = null;

export type MicResult = { ok: true; stream: MediaStream } | { ok: false; reason: "unsupported" | "denied" };

export function mediaSupported(): boolean {
  return typeof navigator !== "undefined" && !!navigator.mediaDevices?.getUserMedia;
}

export async function requestMic(): Promise<MicResult> {
  if (!mediaSupported()) return { ok: false, reason: "unsupported" };
  if (mic && mic.getAudioTracks().some((t) => t.readyState === "live")) return { ok: true, stream: mic };
  try {
    mic = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    return { ok: true, stream: mic };
  } catch {
    return { ok: false, reason: "denied" };
  }
}

export const getMic = () => mic;

export function setMicMuted(muted: boolean) {
  mic?.getAudioTracks().forEach((t) => (t.enabled = !muted));
}

export async function startCamera(): Promise<MediaStream | null> {
  if (!mediaSupported()) return null;
  try {
    camera = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } });
    return camera;
  } catch {
    return null;
  }
}

export function stopCamera() {
  camera?.getTracks().forEach((t) => t.stop());
  camera = null;
}

export const getCamera = () => camera;

export function stopAll() {
  mic?.getTracks().forEach((t) => t.stop());
  mic = null;
  stopCamera();
}

/** Two short tones so the user can check their speaker volume. */
export function playTestSound() {
  const AC: typeof AudioContext | undefined =
    typeof window === "undefined"
      ? undefined
      : window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return;
  const ctx = new AC();
  [523.25, 783.99].forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const t = ctx.currentTime + i * 0.22;
    osc.type = "sine";
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.25, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.22);
  });
  setTimeout(() => ctx.close(), 800);
}
