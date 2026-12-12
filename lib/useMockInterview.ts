"use client";

import { useCallback, useEffect, useReducer } from "react";
import type { Phase, Question, TranscriptLine } from "./types";

/**
 * Simulated interview loop: Pip "speaks" a question (typed out), the candidate
 * "answers" (the scripted sample answer is typed out as a live caption), Pip
 * "thinks", then moves on.
 *
 * To make it real, keep this hook's return shape and replace the timers with
 * events from your voice stack (e.g. LiveKit room + STT for `you` text, LLM +
 * TTS for `pip` text). The UI only reads the values returned here.
 */

interface State {
  index: number;
  phase: Phase;
  chars: number;
  transcript: TranscriptLine[];
}

type Action =
  | { type: "tick"; step: number }
  | { type: "finishSpeaking"; text: string }
  | { type: "finishAnswer"; text: string; skipped?: boolean }
  | { type: "next"; total: number }
  | { type: "repeat" }
  | { type: "end" };

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "tick":
      return { ...state, chars: state.chars + action.step };
    case "finishSpeaking":
      return {
        ...state,
        phase: "listening",
        chars: 0,
        transcript: [...state.transcript, { who: "pip", text: action.text, questionIndex: state.index }],
      };
    case "finishAnswer":
      return {
        ...state,
        phase: "thinking",
        chars: 0,
        transcript: [
          ...state.transcript,
          { who: "you", text: action.text, questionIndex: state.index, skipped: action.skipped },
        ],
      };
    case "next":
      return state.index + 1 >= action.total
        ? { ...state, phase: "done" }
        : { ...state, index: state.index + 1, phase: "speaking", chars: 0 };
    case "repeat":
      return { ...state, phase: "speaking", chars: 0 };
    case "end":
      return { ...state, phase: "done" };
  }
}

const SPEAK_MS = 28;
const ANSWER_MS = 34;
const THINK_MS = 1300;

export function useMockInterview(questions: Question[], paused: boolean) {
  const [state, dispatch] = useReducer(reducer, { index: 0, phase: "speaking", chars: 0, transcript: [] });
  const q = questions[state.index];

  useEffect(() => {
    if (paused || !q || state.phase === "done") return;

    if (state.phase === "speaking") {
      if (state.chars < q.text.length) {
        const id = setTimeout(() => dispatch({ type: "tick", step: 2 }), SPEAK_MS);
        return () => clearTimeout(id);
      }
      const id = setTimeout(() => dispatch({ type: "finishSpeaking", text: q.text }), 600);
      return () => clearTimeout(id);
    }

    if (state.phase === "listening") {
      if (state.chars < q.sampleAnswer.length) {
        const id = setTimeout(() => dispatch({ type: "tick", step: 2 }), ANSWER_MS);
        return () => clearTimeout(id);
      }
      const id = setTimeout(() => dispatch({ type: "finishAnswer", text: q.sampleAnswer }), 500);
      return () => clearTimeout(id);
    }

    if (state.phase === "thinking") {
      const id = setTimeout(() => dispatch({ type: "next", total: questions.length }), THINK_MS);
      return () => clearTimeout(id);
    }
  }, [state.phase, state.chars, paused, q, questions.length]);

  const repeat = useCallback(() => dispatch({ type: "repeat" }), []);
  const skip = useCallback(() => {
    if (state.phase !== "speaking" && state.phase !== "listening") return;
    if (state.phase === "speaking") dispatch({ type: "finishSpeaking", text: q.text });
    dispatch({ type: "finishAnswer", text: "(skipped)", skipped: true });
  }, [state.phase, q]);
  const end = useCallback(() => dispatch({ type: "end" }), []);

  return {
    index: state.index,
    question: q,
    phase: state.phase,
    pipText: state.phase === "speaking" ? q?.text.slice(0, state.chars) ?? "" : q?.text ?? "",
    youText: state.phase === "listening" ? q?.sampleAnswer.slice(0, state.chars) ?? "" : "",
    transcript: state.transcript,
    repeat,
    skip,
    end,
  };
}
