"use client";

import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { AnswerRecorder, fetchSpeech, recordingSupported, transcribe } from "./voice";
import type { Phase, Question, TranscriptLine } from "./types";

/**
 * The interview loop.
 *
 * speaking  → Pip's question is spoken with ElevenLabs (/api/tts). The text appears in step with the audio.
 * listening → the candidate's answer is recorded from the mic. It ends after a few seconds of quiet,
 *             or when they press "Done answering".
 * thinking  → the answer is transcribed with Deepgram (/api/stt), then Pip moves on.
 *
 * Fallbacks: if the voice can't load, questions are typed out instead. With no mic (demo mode),
 * the scripted sample answer is typed out as the candidate's reply.
 */

interface State {
  index: number;
  phase: Phase;
  /** Characters of the current line shown so far. */
  chars: number;
  transcript: TranscriptLine[];
  /** An answer is being transcribed. */
  pending: boolean;
  /** Bumped by "repeat" so the same question is spoken again. */
  nonce: number;
}

type Action =
  | { type: "chars"; chars: number }
  | { type: "tick"; step: number }
  | { type: "finishSpeaking"; text: string }
  | { type: "stopListening" }
  | { type: "answer"; text: string; skipped?: boolean }
  | { type: "next"; total: number }
  | { type: "repeat" }
  | { type: "end" };

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "chars":
      return { ...state, chars: Math.max(state.chars, action.chars) };
    case "tick":
      return { ...state, chars: state.chars + action.step };
    case "finishSpeaking":
      return {
        ...state,
        phase: "listening",
        chars: 0,
        transcript: [...state.transcript, { who: "pip", text: action.text, questionIndex: state.index }],
      };
    case "stopListening":
      return { ...state, phase: "thinking", chars: 0, pending: true };
    case "answer":
      return {
        ...state,
        pending: false,
        transcript: [
          ...state.transcript,
          { who: "you", text: action.text, questionIndex: state.index, skipped: action.skipped },
        ],
      };
    case "next":
      return state.index + 1 >= action.total
        ? { ...state, phase: "done", pending: false }
        : { ...state, index: state.index + 1, phase: "speaking", chars: 0, pending: false };
    case "repeat":
      return { ...state, phase: "speaking", chars: 0, pending: false, nonce: state.nonce + 1 };
    case "end":
      return { ...state, phase: "done" };
  }
}

const SPEAK_MS = 28;
const ANSWER_MS = 34;
const THINK_MS = 900;
const SILENCE_MS = 2800;

interface Options {
  paused: boolean;
  muted: boolean;
  /** Live mic stream, or null for demo mode. */
  mic: MediaStream | null;
}

export function useVoiceInterview(questions: Question[], { paused, muted, mic }: Options) {
  const [state, dispatch] = useReducer(reducer, {
    index: 0, phase: "speaking", chars: 0, transcript: [], pending: false, nonce: 0,
  });
  const q = questions[state.index];

  const [voiceOff, setVoiceOff] = useState(false);
  const [recording, setRecording] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const speechCache = useRef(new Map<string, Promise<string>>());
  const spokenKey = useRef("");
  const recorderRef = useRef<AnswerRecorder | null>(null);
  const answerKey = useRef("");
  const pausedRef = useRef(paused);
  const mutedRef = useRef(muted);
  pausedRef.current = paused;
  mutedRef.current = muted;

  const key = `${state.index}:${state.nonce}`;

  /* ---------- helpers ---------- */

  const speech = useCallback((text: string) => {
    let p = speechCache.current.get(text);
    if (!p) {
      p = fetchSpeech(text);
      speechCache.current.set(text, p);
      p.catch(() => speechCache.current.delete(text));
    }
    return p;
  }, []);

  const stopAudio = useCallback(() => {
    const a = audioRef.current;
    if (!a) return;
    a.onended = null;
    a.ontimeupdate = null;
    a.pause();
  }, []);

  const cancelRecording = useCallback(() => {
    recorderRef.current?.cancel();
    recorderRef.current = null;
    setRecording(false);
  }, []);

  /** Ends the current answer and sends it to Deepgram. */
  const finishAnswer = useCallback(async () => {
    const rec = recorderRef.current;
    if (!rec) return;
    recorderRef.current = null;
    setRecording(false);
    dispatch({ type: "stopListening" });
    const audio = await rec.stop();
    if (audio.size < 1500) {
      dispatch({ type: "answer", text: "(no answer heard)", skipped: true });
      return;
    }
    try {
      const text = await transcribe(audio);
      dispatch(text ? { type: "answer", text } : { type: "answer", text: "(no answer heard)", skipped: true });
    } catch (err) {
      setNotice(`Couldn't transcribe that answer. ${(err as Error).message}`);
      dispatch({ type: "answer", text: "(couldn't transcribe this answer)", skipped: true });
    }
  }, []);
  const finishRef = useRef(finishAnswer);
  finishRef.current = finishAnswer;

  /* ---------- speaking: ElevenLabs ---------- */

  useEffect(() => {
    if (state.phase !== "speaking" || !q || voiceOff) return;
    const audio = (audioRef.current ??= new Audio());

    if (paused) {
      audio.pause();
      return;
    }
    if (spokenKey.current === key) {
      // Resume after a pause.
      if (audio.src && audio.paused && !audio.ended) audio.play().catch(() => {});
      return;
    }

    spokenKey.current = key;
    const text = q.text;
    speech(text)
      .then(async (url) => {
        if (spokenKey.current !== key) return; // moved on while loading
        audio.onended = () => {
          if (spokenKey.current === key) dispatch({ type: "finishSpeaking", text });
        };
        audio.ontimeupdate = () => {
          if (audio.duration > 0) dispatch({ type: "chars", chars: Math.ceil((audio.currentTime / audio.duration) * text.length) });
        };
        audio.src = url;
        audio.currentTime = 0;
        if (!pausedRef.current) await audio.play();
      })
      .catch((err: Error) => {
        if (spokenKey.current !== key) return;
        spokenKey.current = "";
        setVoiceOff(true);
        setNotice(
          err.name === "NotAllowedError"
            ? "Your browser blocked Pip's audio. Questions will be shown as text."
            : `Pip's voice is unavailable, so questions are shown as text. ${err.message}`,
        );
      });

    // Load the next question while this one plays.
    const nextQ = questions[state.index + 1];
    if (nextQ) speech(nextQ.text).catch(() => {});
  }, [state.phase, state.index, key, q, paused, voiceOff, speech, questions]);

  /* ---------- speaking fallback: typed text ---------- */

  useEffect(() => {
    if (state.phase !== "speaking" || !q || !voiceOff || paused) return;
    if (state.chars < q.text.length) {
      const id = setTimeout(() => dispatch({ type: "tick", step: 2 }), SPEAK_MS);
      return () => clearTimeout(id);
    }
    const id = setTimeout(() => dispatch({ type: "finishSpeaking", text: q.text }), 600);
    return () => clearTimeout(id);
  }, [state.phase, state.chars, q, voiceOff, paused]);

  /* ---------- listening: record the answer ---------- */

  useEffect(() => {
    if (state.phase !== "listening" || !q || !mic || !recordingSupported()) return;
    if (answerKey.current !== key) {
      answerKey.current = key;
      recorderRef.current?.cancel();
      try {
        recorderRef.current = new AnswerRecorder(mic, {
          onSilence: () => finishRef.current(),
          onMax: () => finishRef.current(),
          isMuted: () => mutedRef.current,
          silenceMs: SILENCE_MS,
        });
        setRecording(true);
      } catch (err) {
        setNotice(`Couldn't record from your mic. ${(err as Error).message}`);
        dispatch({ type: "stopListening" });
        dispatch({ type: "answer", text: "(couldn't record this answer)", skipped: true });
        return;
      }
    }
    if (paused) recorderRef.current?.pause();
    else recorderRef.current?.resume();
  }, [state.phase, key, q, mic, paused]);

  /* ---------- listening fallback: demo mode types the sample answer ---------- */

  const demo = !mic || !recordingSupported();
  useEffect(() => {
    if (state.phase !== "listening" || !q || !demo || paused) return;
    if (state.chars < q.sampleAnswer.length) {
      const id = setTimeout(() => dispatch({ type: "tick", step: 2 }), ANSWER_MS);
      return () => clearTimeout(id);
    }
    const id = setTimeout(() => {
      dispatch({ type: "stopListening" });
      dispatch({ type: "answer", text: q.sampleAnswer });
    }, 500);
    return () => clearTimeout(id);
  }, [state.phase, state.chars, q, demo, paused]);

  /* ---------- thinking: move on once the answer is in ---------- */

  useEffect(() => {
    if (state.phase !== "thinking" || state.pending || paused) return;
    const id = setTimeout(() => dispatch({ type: "next", total: questions.length }), THINK_MS);
    return () => clearTimeout(id);
  }, [state.phase, state.pending, paused, questions.length]);

  /* ---------- cleanup ---------- */

  // Audio blobs stay cached for the page's lifetime (a few hundred KB) so "repeat" is instant.
  // They aren't revoked here: React's dev double-mount would revoke a URL that is still playing.
  useEffect(() => {
    return () => {
      stopAudio();
      recorderRef.current?.cancel();
      recorderRef.current = null;
    };
  }, [stopAudio]);

  /* ---------- controls ---------- */

  const repeat = useCallback(() => {
    stopAudio();
    cancelRecording();
    dispatch({ type: "repeat" });
  }, [stopAudio, cancelRecording]);

  const skip = useCallback(() => {
    if (!q) return;
    if (state.phase === "speaking") {
      stopAudio();
      dispatch({ type: "finishSpeaking", text: q.text });
    } else if (state.phase !== "listening") return;
    cancelRecording();
    dispatch({ type: "stopListening" });
    dispatch({ type: "answer", text: "(skipped)", skipped: true });
  }, [state.phase, q, stopAudio, cancelRecording]);

  const end = useCallback(() => {
    stopAudio();
    cancelRecording();
    dispatch({ type: "end" });
  }, [stopAudio, cancelRecording]);

  const lastYou = [...state.transcript].reverse().find((l) => l.who === "you" && l.questionIndex === state.index);

  return {
    index: state.index,
    question: q,
    phase: state.phase,
    pipText: state.phase === "speaking" ? q?.text.slice(0, state.chars) ?? "" : q?.text ?? "",
    /** Live caption: the typed demo answer, or the transcribed answer once it's in. */
    youText:
      state.phase === "listening" && demo
        ? q?.sampleAnswer.slice(0, state.chars) ?? ""
        : state.phase === "thinking" && lastYou && !lastYou.skipped
          ? lastYou.text
          : "",
    transcript: state.transcript,
    /** The mic is recording an answer. */
    recording,
    /** An answer is being transcribed. */
    transcribing: state.pending && !demo,
    /** Real voice is in use (not the typed fallback). */
    voiceOn: !voiceOff,
    notice,
    dismissNotice: () => setNotice(null),
    /** Ends the current answer now instead of waiting for silence. */
    doneAnswering: finishAnswer,
    repeat,
    skip,
    end,
  };
}
