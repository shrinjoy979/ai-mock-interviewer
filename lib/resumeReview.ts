import type { Settings } from "./types";

/*
 * Resume roast + improve, mocked.
 * Swap `buildRoast` / `buildImprovements` for a server call that sends the parsed resume text
 * to an LLM and returns the same shapes.
 */

export interface Roast {
  /** 0–10: how much the resume needs work. Higher burns more. */
  heat: number;
  verdict: string;
  items: RoastItem[];
}

export interface RoastItem {
  id: string;
  area: string;
  /** Line quoted from the resume. */
  quote: string;
  roast: string;
  fix: string;
  severity: "mild" | "medium" | "spicy";
}

export interface Improvements {
  summaryBefore: string;
  summaryAfter: string;
  bullets: BulletRewrite[];
  tips: { title: string; body: string }[];
}

export interface BulletRewrite {
  id: string;
  section: string;
  before: string;
  after: string;
  why: string;
}

const lower = (s: string) => s.trim().toLowerCase() || "candidate";

export function buildRoast(settings: Settings): Roast {
  const role = lower(settings.role);
  return {
    heat: 7,
    verdict: `This reads like a job description, not a ${role} who ships. The work is probably good. The resume just won't tell anyone.`,
    items: [
      {
        id: "summary",
        area: "Summary",
        quote: "Passionate, detail-oriented team player with a proven track record of success.",
        roast: "Four buzzwords, zero facts. Every recruiter has read this sentence 3,000 times today and skimmed past it every time.",
        fix: `Lead with what you own and one result: "${settings.role || "Designer"} who rebuilt checkout for a payments app and cut drop-off by [X]%."`,
        severity: "spicy",
      },
      {
        id: "duties",
        area: "Experience",
        quote: "Responsible for designing features across web and mobile.",
        roast: "\"Responsible for\" is what you write when you can't remember what you actually did.",
        fix: "Start every bullet with a strong verb and end it with an outcome: what changed because you were there?",
        severity: "spicy",
      },
      {
        id: "numbers",
        area: "Impact",
        quote: "Improved the onboarding experience for new users.",
        roast: "Improved it how much? For how many people? \"Improved\" with no number is a vibe, not an achievement.",
        fix: "Add a metric, even a rough one: conversion, time saved, users reached, revenue, tickets reduced.",
        severity: "medium",
      },
      {
        id: "skills",
        area: "Skills",
        quote: "Microsoft Word, Google Docs, Email, Zoom, Slack, Teamwork, Communication",
        roast: "Listing Email as a skill is like a chef listing \"forks\". It eats space better spent on what makes you hireable.",
        fix: `Keep 6–10 skills a ${role} hiring manager would search for. Drop the soft skills and prove them in your bullets instead.`,
        severity: "medium",
      },
      {
        id: "length",
        area: "Layout",
        quote: "Page 2 of 2: Hobbies — reading, travel, music",
        roast: "Page two exists mainly to tell us you enjoy music. So does everyone.",
        fix: "Fit it on one page unless you have 10+ years. Cut hobbies unless they relate to the role.",
        severity: "mild",
      },
    ],
  };
}

export function buildImprovements(settings: Settings): Improvements {
  const role = settings.role.trim() || "Product Designer";
  return {
    summaryBefore: "Passionate, detail-oriented team player with a proven track record of success.",
    summaryAfter: `${role} with 4 years in fintech. I own checkout and onboarding end to end, from research to shipped UI, and I've cut checkout drop-off by [X]% working with two engineering squads.`,
    bullets: [
      {
        id: "b1",
        section: "Experience · Current role",
        before: "Responsible for designing features across web and mobile.",
        after: "Designed and shipped 12 features across web and mobile, from discovery through launch, for a product used by [N]k people a month.",
        why: "Swaps a duty for ownership, and adds scope.",
      },
      {
        id: "b2",
        section: "Experience · Current role",
        before: "Improved the onboarding experience for new users.",
        after: "Rebuilt onboarding around a 3-step setup, raising day-7 activation from [X]% to [Y]%.",
        why: "Says what you changed and what it moved.",
      },
      {
        id: "b3",
        section: "Experience · Current role",
        before: "Worked with engineers and PMs on the checkout redesign.",
        after: "Led the checkout redesign with a 4-person squad, cutting drop-off by [X]% in the first quarter after launch.",
        why: "\"Worked with\" hides your role. \"Led\" plus a result shows it.",
      },
      {
        id: "b4",
        section: "Experience · Previous role",
        before: "Helped create a design system.",
        after: "Co-built a 60-component design system adopted by 5 product teams, cutting UI build time by about a third.",
        why: "Size and adoption turn \"helped\" into evidence.",
      },
      {
        id: "b5",
        section: "Projects",
        before: "Did user research for a referral program.",
        after: "Interviewed 10 users about an under-used referral feature, found the reward was confusing, and simplified it to one offer.",
        why: "Tells a short story: problem, action, result.",
      },
    ],
    tips: [
      { title: "One page", body: "Recruiters spend seconds on a first pass. Put your strongest two roles above the fold." },
      { title: "Fill in the brackets", body: "Replace every [X] with your real number. A rough figure beats none." },
      { title: `Mirror the ${role} posting`, body: "Use the exact skill names from the job ad so applicant tracking systems match them." },
      { title: "Consistent tense", body: "Present tense for your current job, past tense for everything else." },
    ],
  };
}

export function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
