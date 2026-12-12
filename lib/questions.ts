import type { Question, Section, Settings } from "./types";

type Seed = Omit<Question, "id" | "section">;

const INTRO: Seed = {
  text: "Hi, I'm Pip. Thanks for making time today. To start, walk me through your current role.",
  sampleAnswer:
    "Sure. I'm a {role} on a payments team. For the last three years I've owned checkout and onboarding, working closely with two engineering squads.",
};

const WRAPUP: Seed = {
  text: "That's everything from me. Do you have any questions for us?",
  sampleAnswer:
    "Yes, two. How do you measure success for this role in the first 90 days? And who owns the roadmap day to day?",
};

const BANK: Record<Exclude<Section, "intro" | "wrapup">, Seed[]> = {
  behavioral: [
    {
      text: "Tell me about a time you disagreed with a teammate on a decision. How did it end?",
      sampleAnswer:
        "On the checkout redesign, our lead engineer wanted to keep the old address form. We ran a quick test of both versions, the new one lifted completion, so we shipped it together.",
      resumeRef: "Led the checkout redesign with a 4-person squad, cutting drop-off by [X]%.",
    },
    {
      text: "Describe a project that didn't go the way you planned. What did you do?",
      sampleAnswer:
        "We launched a referral feature that barely got used. I interviewed ten users, learned the reward was confusing, and we simplified it to one clear offer.",
      resumeRef: "Shipped a referral program across web and mobile.",
    },
    {
      text: "Tell me about a time you had to deliver with very little time.",
      sampleAnswer:
        "A partner launch moved up by two weeks. I cut the scope to the one flow that mattered, paired with engineering daily, and we hit the date.",
    },
    {
      text: "How do you handle feedback you don't agree with?",
      sampleAnswer:
        "I ask what problem they're seeing first. Usually the concern is right even when the suggestion isn't, so I solve for the concern.",
    },
    {
      text: "Tell me about a time you led without formal authority.",
      sampleAnswer:
        "I started a weekly design crit across three teams. Nobody asked for it, but within a month the PMs were bringing their own work.",
    },
  ],
  portfolio: [
    {
      text: "Your resume mentions a checkout redesign. What was the biggest problem you were solving?",
      sampleAnswer:
        "People were dropping off at the address step. We cut it to one screen with autocomplete and saved addresses.",
      resumeRef: "Led the checkout redesign with a 4-person squad, cutting drop-off by [X]%.",
    },
    {
      text: "Walk me through a project you're proud of, from start to finish.",
      sampleAnswer:
        "Onboarding. We started with funnel data, ran five user interviews, prototyped three directions and tested the winner with 5% of traffic.",
      resumeRef: "Redesigned onboarding for [N] new users a month.",
    },
    {
      text: "How did you measure whether that project worked?",
      sampleAnswer:
        "We tracked activation within seven days as the main metric, and support tickets about setup as a guardrail.",
    },
  ],
  technical: [
    {
      text: "How would you design onboarding for a product with three very different user types?",
      sampleAnswer:
        "I'd ask one question up front to split them, then give each a short path to their first win, and keep the shared parts identical.",
    },
    {
      text: "A key metric suddenly drops by twenty percent. What do you look at first?",
      sampleAnswer:
        "First whether it's real: tracking changes, a release, a single platform. Then I'd segment by platform, country and new versus returning users.",
    },
    {
      text: "How do you decide what goes into a first version?",
      sampleAnswer:
        "I write down the one thing users must be able to do, and cut anything that doesn't serve it. Then we add back only what testing proves we need.",
    },
  ],
};

const MIX_ORDER: Array<keyof typeof BANK> = ["portfolio", "behavioral", "technical"];

export function questionCount(length: Settings["length"]): number {
  return length === 15 ? 5 : length === 30 ? 8 : 12;
}

function fill(seed: Seed, settings: Settings): Seed {
  const role = settings.role.trim() || "candidate";
  const r = (s: string) => s.replaceAll("{role}", role.toLowerCase());
  return { ...seed, text: r(seed.text), sampleAnswer: r(seed.sampleAnswer) };
}

/** Builds the question list for one interview from the chosen settings. */
export function buildQuestions(settings: Settings): Question[] {
  const total = questionCount(settings.length);
  const middle = total - 2;
  const picked: Array<{ section: Section; seed: Seed }> = [];
  const used: Record<string, number> = {};

  for (let i = 0; i < middle; i++) {
    const section = settings.type === "mixed" ? MIX_ORDER[i % MIX_ORDER.length] : settings.type;
    const pool = BANK[section];
    const n = used[section] ?? 0;
    used[section] = n + 1;
    picked.push({ section, seed: pool[n % pool.length] });
  }

  return [
    { section: "intro" as Section, seed: INTRO },
    ...picked,
    { section: "wrapup" as Section, seed: WRAPUP },
  ].map(({ section, seed }, i) => ({ id: `q${i + 1}`, section, ...fill(seed, settings) }));
}

export const SECTION_LABEL: Record<Section, string> = {
  intro: "Intro",
  behavioral: "Behavioral",
  portfolio: "Portfolio",
  technical: "Problem solving",
  wrapup: "Wrap-up",
};
