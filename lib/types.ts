export type InterviewType = "behavioral" | "portfolio" | "technical" | "mixed";
export type InterviewerStyle = "friendly" | "realistic" | "tough";
export type InterviewLength = 15 | 30 | 45;
export type Section = "intro" | "behavioral" | "portfolio" | "technical" | "wrapup";

export interface ResumeFile {
  name: string;
  size: number;
}

export interface Settings {
  role: string;
  company: string;
  seniority: string;
  type: InterviewType;
  length: InterviewLength;
  style: InterviewerStyle;
}

export interface Question {
  id: string;
  section: Section;
  text: string;
  /** Scripted answer used by the mock engine to simulate the candidate. */
  sampleAnswer: string;
  /** Line from the resume the question is based on (shown in the sidebar). */
  resumeRef?: string;
}

export interface TranscriptLine {
  who: "pip" | "you";
  text: string;
  questionIndex: number;
  skipped?: boolean;
}

export type Phase = "speaking" | "listening" | "thinking" | "done";
