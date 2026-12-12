"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { PixelBlob } from "@/components/PixelBlob";
import { Analyzing, NextSteps, ToolHeader, useAnalysis, useRequireResume } from "@/components/ResumeTool";
import { Icon, PixelMeter, rise, stagger } from "@/components/ui";
import { useCountUp } from "@/lib/hooks";
import { buildRoast, type RoastItem } from "@/lib/resumeReview";
import { useInterview } from "@/lib/store";

const SEVERITY: Record<RoastItem["severity"], { label: string; bg: string; fg: string }> = {
  spicy: { label: "Spicy", bg: "#FBE3DA", fg: "#8A2E0C" },
  medium: { label: "Medium", bg: "#FBF0CC", fg: "#5C4300" },
  mild: { label: "Mild", bg: "#EFEFEA", fg: "#3d3d3a" },
};

export default function RoastPage() {
  useRequireResume();
  const { settings } = useInterview();
  const roast = useMemo(() => buildRoast(settings), [settings]);
  const done = useAnalysis(2800);
  const heat = useCountUp(roast.heat, done, 1);
  const [fixed, setFixed] = useState<Set<string>>(new Set());

  function toggle(id: string) {
    setFixed((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <div className="page">
      <PixelBlob cols={14} rows={11} seed={7} base="#D9572F" accents={["#5B4CE0", "#D98BB8"]} fill={0.9} wideOnly style={{ right: 30, top: 110 }} />
      <PixelBlob cols={7} rows={12} seed={9} base="#F2CF6B" accents={["#141414"]} fill={0.85} delay={0.4} style={{ left: 10, bottom: 60 }} />

      <motion.div className="container" variants={stagger} initial="hidden" animate="show">
        <ToolHeader />

        <motion.div variants={rise} className="eyebrow" style={{ marginTop: 36, color: "#C2481F" }}>Resume roast</motion.div>
        <motion.h1 variants={rise} className="h1" style={{ maxWidth: 820 }}>no sugar-coating.</motion.h1>
        <motion.p variants={rise} className="lead">
          Pip read your resume the way a tired recruiter would. Here&apos;s what it thought, and how to fix each one.
        </motion.p>

        <AnimatePresence mode="wait">
          {!done ? (
            <Analyzing
              key="loading"
              accent="#E0603A"
              lines={["skimming page one…", "counting buzzwords…", "looking for numbers…", "sharpening the knives…"]}
            />
          ) : (
            <motion.div key="result" variants={stagger} initial="hidden" animate="show" style={{ marginTop: 36 }}>
              {/* Verdict */}
              <motion.div variants={rise} className="card card-lg row" style={{ gap: 28, padding: "26px 28px", boxShadow: "6px 6px 0 #E0603A", alignItems: "center" }}>
                <div style={{ flex: "0 0 auto" }}>
                  <div className="label">Heat level</div>
                  <div style={{ display: "flex", alignItems: "baseline", gap: 6, marginTop: 4 }}>
                    <span style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 72, lineHeight: 1, letterSpacing: "-0.05em", color: "#C2481F" }}>{heat}</span>
                    <span className="mono" style={{ fontSize: 16, color: "var(--muted)" }}>/10</span>
                  </div>
                  <div style={{ marginTop: 10 }}><PixelMeter value={roast.heat} on="#E0603A" size={16} /></div>
                </div>
                <div style={{ flex: "1 1 320px" }}>
                  <div className="label">The verdict</div>
                  <p style={{ margin: "8px 0 0", fontFamily: "var(--font-display)", fontWeight: 600, fontSize: 24, lineHeight: 1.3, letterSpacing: "-0.015em" }}>
                    {roast.verdict}
                  </p>
                  <div className="mono" style={{ marginTop: 12, fontSize: 13, color: "var(--muted)" }}>
                    {fixed.size}/{roast.items.length} fixed · tick each one off as you go
                  </div>
                </div>
              </motion.div>

              {/* Burns */}
              <div className="stack" style={{ gap: 16, marginTop: 28 }}>
                {roast.items.map((item, i) => {
                  const sev = SEVERITY[item.severity];
                  const isFixed = fixed.has(item.id);
                  return (
                    <motion.article
                      key={item.id}
                      variants={rise}
                      className="card stack"
                      style={{ padding: "20px 22px", gap: 14, boxShadow: "none", opacity: isFixed ? 0.6 : 1, transition: "opacity .25s" }}
                    >
                      <div className="row between">
                        <span className="label">{String(i + 1).padStart(2, "0")} · {item.area}</span>
                        <span className="chip" style={{ background: sev.bg, color: sev.fg }}>
                          <Icon name="flame" size={12} /> {sev.label}
                        </span>
                      </div>
                      <div className="mono" style={{ padding: "12px 14px", background: "var(--bg)", borderRadius: 10, fontSize: 13, lineHeight: 1.55, color: "var(--muted-2)", textDecoration: isFixed ? "line-through" : "none" }}>
                        YOU WROTE: “{item.quote}”
                      </div>
                      <div style={{ fontFamily: "var(--font-display)", fontWeight: 600, fontSize: 20, lineHeight: 1.35, letterSpacing: "-0.01em" }}>
                        {item.roast}
                      </div>
                      <div className="row" style={{ alignItems: "stretch", gap: 12 }}>
                        <div style={{ flex: "1 1 320px", padding: "12px 14px", background: "#FBF0CC", borderRadius: 10, fontSize: 14, lineHeight: 1.45, color: "#5C4300" }}>
                          <div className="mono" style={{ fontSize: 10, fontWeight: 600, letterSpacing: "0.1em" }}>FIX</div>
                          <div style={{ marginTop: 4 }}>{item.fix}</div>
                        </div>
                        <button
                          type="button"
                          className={`btn ${isFixed ? "btn-dark" : "btn-ghost"}`}
                          aria-pressed={isFixed}
                          onClick={() => toggle(item.id)}
                          style={{ alignSelf: "center" }}
                        >
                          <Icon name="check" size={16} stroke={isFixed ? 3 : 2} /> {isFixed ? "Fixed" : "Mark fixed"}
                        </button>
                      </div>
                    </motion.article>
                  );
                })}
              </div>

              <NextSteps
                title="had enough heat?"
                body="Let Pip rewrite the weak lines for you, or test yourself in a mock interview."
                primary={{ href: "/improve", label: "Improve my resume", icon: "sparkle" }}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
