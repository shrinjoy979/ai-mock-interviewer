"use client";

/*
 * Browser side of the voice loop.
 * - fetchSpeech: Pip's question → /api/tts (ElevenLabs) → playable object URL
 * - AnswerRecorder: records one answer and notices when the speaker goes quiet
 * - transcribe: recorded answer → /api/stt (Deepgram) → text
 */

async function errorFrom(res: Response): Promise<string> {
  try {
    const data = (await res.json()) as { error?: string };
    return data.error ?? `${res.status} ${res.statusText}`;
  } catch {
    return `${res.status} ${res.statusText}`;
  }
}

export async function fetchSpeech(text: string): Promise<string> {
  const res = await fetch("/api/tts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text }),
  });
  if (!res.ok) throw new Error(await errorFrom(res));
  return URL.createObjectURL(await res.blob());
}

export async function transcribe(audio: Blob): Promise<string> {
  const res = await fetch("/api/stt", {
    method: "POST",
    headers: { "Content-Type": audio.type.split(";")[0] || "audio/webm" },
    body: audio,
  });
  if (!res.ok) throw new Error(await errorFrom(res));
  const data = (await res.json()) as { transcript?: string };
  return (data.transcript ?? "").trim();
}

function pickMimeType(): string | undefined {
  if (typeof MediaRecorder === "undefined") return undefined;
  return ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"].find((t) =>
    MediaRecorder.isTypeSupported(t),
  );
}

export function recordingSupported(): boolean {
  return typeof MediaRecorder !== "undefined";
}

interface RecorderOptions {
  /** Called once the speaker has talked and then stayed quiet for `silenceMs`. */
  onSilence: () => void;
  /** Called when the answer hits `maxMs`. */
  onMax: () => void;
  isMuted: () => boolean;
  silenceMs?: number;
  maxMs?: number;
}

/** RMS level (0–1) above which we count the mic as "speaking". */
const SPEECH_LEVEL = 0.02;

export class AnswerRecorder {
  private rec: MediaRecorder;
  private chunks: Blob[] = [];
  private ctx: AudioContext;
  private timer: ReturnType<typeof setInterval>;
  private paused = false;
  private quietSince = performance.now();
  private elapsed = 0;
  private finished = false;
  heardSpeech = false;

  constructor(stream: MediaStream, opts: RecorderOptions) {
    const silenceMs = opts.silenceMs ?? 2800;
    const maxMs = opts.maxMs ?? 3 * 60_000;
    const mimeType = pickMimeType();
    this.rec = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
    this.rec.ondataavailable = (e) => {
      if (e.data.size > 0) this.chunks.push(e.data);
    };
    this.rec.start(250);

    this.ctx = new AudioContext();
    const analyser = this.ctx.createAnalyser();
    analyser.fftSize = 1024;
    this.ctx.createMediaStreamSource(stream).connect(analyser);
    const buf = new Float32Array(analyser.fftSize);

    const TICK = 100;
    this.timer = setInterval(() => {
      if (this.finished) return;
      const now = performance.now();
      if (this.paused || opts.isMuted()) {
        this.quietSince = now;
        return;
      }
      this.elapsed += TICK;
      analyser.getFloatTimeDomainData(buf);
      let sum = 0;
      for (const v of buf) sum += v * v;
      const level = Math.sqrt(sum / buf.length);

      if (level > SPEECH_LEVEL) {
        this.heardSpeech = true;
        this.quietSince = now;
      } else if (this.heardSpeech && now - this.quietSince > silenceMs) {
        this.finished = true;
        opts.onSilence();
      }
      if (!this.finished && this.elapsed >= maxMs) {
        this.finished = true;
        opts.onMax();
      }
    }, TICK);
  }

  pause() {
    this.paused = true;
    if (this.rec.state === "recording") this.rec.pause();
  }

  resume() {
    this.paused = false;
    this.quietSince = performance.now();
    if (this.rec.state === "paused") this.rec.resume();
  }

  private teardown() {
    this.finished = true;
    clearInterval(this.timer);
    this.ctx.close().catch(() => {});
  }

  /** Stops recording and returns the whole answer. */
  stop(): Promise<Blob> {
    this.teardown();
    return new Promise((resolve) => {
      const done = () => resolve(new Blob(this.chunks, { type: this.rec.mimeType || "audio/webm" }));
      if (this.rec.state === "inactive") return done();
      this.rec.onstop = done;
      this.rec.stop();
    });
  }

  /** Stops recording and throws the audio away. */
  cancel() {
    this.teardown();
    if (this.rec.state !== "inactive") this.rec.stop();
    this.chunks = [];
  }
}
