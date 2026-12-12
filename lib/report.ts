import type { Question, Section, TranscriptLine } from "./types";

export interface QuestionFeedback {
  question: Question;
  index: number;
  answer: string;
  skipped: boolean;
  /** Interview ended before this question was asked. */
  unreached: boolean;
  score: number;
  good: string;
  fix: string;
}

export interface Skill {
  name: string;
  score: number;
  note: string;
}

export interface Report {
  overall: number;
  headline: string;
  skills: Skill[];
  questions: QuestionFeedback[];
  avgAnswerSeconds: number;
  fillerWords: number;
  weakest: string;
}

/*
 * Mock scoring. In production, send the transcript to your backend and let an
 * LLM grade each answer against a rubric; keep this return shape.
 */
const FEEDBACK: Record<Section, { good: string; fix: string }[]> = {
  intro: [
    {
      good: "Clear, confident opener: role, scope and team in two sentences.",
      fix: "Add one result you're known for so the interviewer has a hook to follow up on.",
    },
  ],
  behavioral: [
    {
      good: "Strong setup: who, what project, and why it mattered.",
      fix: "Land the result with a number: “we tested both; the new form lifted completion by [X]%.”",
    },
    {
      good: "Honest about what went wrong, without blaming anyone.",
      fix: "Say what you'd do differently next time. Interviewers listen for the lesson.",
    },
    {
      good: "Good pace and a clear sequence of events.",
      fix: "Use STAR: situation, task, action, result, in under two minutes.",
    },
  ],
  portfolio: [
    {
      good: "Named the exact step where users dropped. Very concrete.",
      fix: "Size the problem: how many users, and how much drop-off before and after.",
    },
    {
      good: "Clear process from research to rollout.",
      fix: "Spend less time on process and more on the one decision that changed the outcome.",
    },
  ],
  technical: [
    {
      good: "Structured: you split the problem before jumping to a solution.",
      fix: "State your assumptions out loud, then check them with the interviewer.",
    },
    {
      good: "Started by checking whether the data was real. Good instinct.",
      fix: "Finish with what you'd do once you found the cause, not just how you'd find it.",
    },
  ],
  wrapup: [
    {
      good: "Two sharp questions that show how you like to work.",
      fix: "Optional: ask what the team wishes it had more of. It shows you're thinking about fit.",
    },
  ],
};

const SCORES = [8, 8, 6, 7, 5, 8, 6, 9, 7, 6, 8, 9];

export function buildReport(questions: Question[], transcript: TranscriptLine[], elapsed: number): Report {
  const counters: Partial<Record<Section, number>> = {};

  const items: QuestionFeedback[] = questions.map((question, index) => {
    const answerLine = transcript.find((l) => l.who === "you" && l.questionIndex === index);
    const unreached = !answerLine;
    const skipped = unreached || !!answerLine.skipped;
    const pool = FEEDBACK[question.section];
    const n = counters[question.section] ?? 0;
    counters[question.section] = n + 1;
    const fb = pool[n % pool.length];
    return {
      question,
      index,
      answer: answerLine && !answerLine.skipped ? answerLine.text : "",
      skipped,
      unreached,
      score: skipped ? 0 : SCORES[index % SCORES.length],
      good: skipped ? "—" : fb.good,
      fix: unreached
        ? "The interview ended before Pip asked this. It'll come up in your next round."
        : skipped
          ? "You skipped this one. Try it again in your next round."
          : fb.fix,
    };
  });

  const answered = items.filter((i) => !i.skipped);
  const avg = answered.length ? answered.reduce((s, i) => s + i.score, 0) / answered.length : 0;
  const coverage = answered.length / Math.max(1, items.length);
  const overall = Math.round(avg * 10 * (0.6 + 0.4 * coverage));

  const skills: Skill[] = [
    { name: "Communication", score: 8, note: "Clear and well paced. You rarely lost the thread." },
    { name: "Structure", score: 6, note: "Good setups, but half your answers skip the result." },
    { name: "Specificity", score: 5, note: "Use real numbers. “A lot” and “better” came up often." },
    { name: "Role fit", score: 8, note: "Strong product sense for the level you picked." },
    { name: "Confidence", score: 7, note: "Steady voice. Longer pauses on the tougher questions." },
  ];

  return {
    overall,
    headline:
      overall >= 80
        ? "Sharp and specific. You're close to ready: polish the endings and go."
        : overall >= 60
          ? "Great stories, soft landings. You set up context well, then stop before saying what changed."
          : "Lots to build on. Pick fewer, stronger stories and finish each with a result.",
    skills,
    questions: items,
    avgAnswerSeconds: answered.length ? Math.round(elapsed / Math.max(1, answered.length)) : 0,
    fillerWords: answered.length * 3,
    weakest: skills.reduce((a, b) => (b.score < a.score ? b : a)).name,
  };
}
