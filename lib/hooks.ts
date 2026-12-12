"use client";

import { useEffect, useRef, useState } from "react";
import { animate } from "motion/react";

/** Live 0–1 loudness of a microphone stream, updated every animation frame. */
export function useAudioLevel(stream: MediaStream | null, enabled = true): number {
  const [level, setLevel] = useState(0);

  useEffect(() => {
    if (!stream || !enabled) {
      setLevel(0);
      return;
    }
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    const source = ctx.createMediaStreamSource(stream);
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 512;
    source.connect(analyser);
    const data = new Uint8Array(analyser.fftSize);
    let raf = 0;
    let smooth = 0;

    const tick = () => {
      analyser.getByteTimeDomainData(data);
      let sum = 0;
      for (let i = 0; i < data.length; i++) {
        const v = (data[i] - 128) / 128;
        sum += v * v;
      }
      const rms = Math.min(1, Math.sqrt(sum / data.length) * 4);
      smooth = smooth * 0.75 + rms * 0.25;
      setLevel(smooth);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      source.disconnect();
      ctx.close();
    };
  }, [stream, enabled]);

  return level;
}

/** Counts from 0 up to `target` once, when `start` becomes true. */
export function useCountUp(target: number, start = true, duration = 1.4): number {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (!start) return;
    const controls = animate(0, target, {
      duration,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => setValue(Math.round(v)),
    });
    return () => controls.stop();
  }, [target, start, duration]);
  return value;
}

/** Seconds elapsed while `running` is true. */
export function useStopwatch(running: boolean): number {
  const [seconds, setSeconds] = useState(0);
  const ref = useRef(running);
  ref.current = running;
  useEffect(() => {
    const id = setInterval(() => {
      if (ref.current) setSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(id);
  }, []);
  return seconds;
}

export function formatClock(total: number): string {
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}
