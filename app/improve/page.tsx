"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { PixelBlob } from "@/components/PixelBlob";
import { Analyzing, NextSteps, ToolHeader, useAnalysis, useRequireResume } from "@/components/ResumeTool";
import { Icon, rise, stagger } from "@/components/ui";
import { buildImprovements } from "@/lib/resumeReview";
import { useInterview } from "@/lib/store";

export default function ImprovePage() {
  useRequireResume();
  const { settings } = useInterview();
  const data = useMemo(() => buildImprovements(settings), [settings]);
  const done = useAnalysis(2800);
  // Rewrites start accepted; untick any you want to keep as written.
  const [rejected, setRejected] = useState<Set<string>>(new Set());
  const [copied, setCopied] = useState(false);

  const acceptedCount = data.bullets.length - rejected.size;

  function toggle(id: string) {
    setRejected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function copyAll() {
    const text = [
      "SUMMARY",
      data.summaryAfter,
      "",
      "EXPERIENCE",
      ...data.bullets.map((b) => `• ${rejected.has(b.id) ? b.before : b.after}`),
    ].join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard blocked: nothing to do */
    }
  }

  return (
    <div className="page">
      <PixelBlob cols={14} rows={11} seed={44} base="#F2CF6B" accents={["#5B4CE0", "#D98BB8"]} fill={0.6} wideOnly style={{ right: 30, top: 110 }} />
      <PixelBlob cols={7} rows={12} seed={9} base="#5B4CE0" accents={["#141414"]} fill={0.85} delay={0.4} style={{ left: 10, bottom: 60 }} />

      <motion.div className="container" variants={stagger} initial="hidden" animate="show">
        <ToolHeader />

        <motion.div variants={rise} className="eyebrow" style={{ marginTop: 36, color: "#8A6A00" }}>Resume rewrite</motion.div>
        <motion.h1 variants={rise} className="h1" style={{ maxWidth: 860 }}>sharper, in one pass.</motion.h1>
        <motion.p variants={rise} className="lead">
          Pip rewrote your weakest lines for a {settings.role || "your target"} role. Keep the ones you like, then copy them
          into your resume. Fill in every <span className="mono">[X]</span> with your real numbers.
        </motion.p>

        <AnimatePresence mode="wait">
          {!done ? (
            <Analyzing
              key="loading"
              accent="#F2CF6B"
              lines={["reading your experience…", "finding vague bullets…", "adding verbs and outcomes…", "tidying the structure…"]}
            />
          ) : (
            <motion.div key="result" variants={stagger} initial="hidden" animate="show" style={{ marginTop: 36 }}>
              {/* Toolbar */}
              <motion.div variants={rise} className="row between no-print" style={{ marginBottom: 18 }}>
                <span className="mono" style={{ fontSize: 13, color: "var(--muted)" }}>
                  {acceptedCount}/{data.bullets.length} rewrites kept
                </span>
                <div className="row">
                  <button type="button" className="btn btn-ghost" onClick={() => window.print()}>
                    <Icon name="download" size={16} /> Save as PDF
                  </button>
                  <button type="button" className="btn btn-dark" onClick={copyAll}>
                    <Icon name={copied ? "check" : "copy"} size={16} /> {copied ? "Copied" : "Copy all"}
                  </button>
                </div>
              </motion.div>

              {/* Summary */}
              <motion.section variants={rise} className="card card-lg stack" style={{ padding: "24px 26px", gap: 14, boxShadow: "6px 6px 0 #F2CF6B" }}>
                <div className="label">Summary</div>
                <div className="mono" style={{ fontSize: 13, lineHeight: 1.55, color: "var(--muted)", textDecoration: "line-through" }}>
                  {data.summaryBefore}
                </div>
                <div style={{ fontFamily: "var(--font-display)", fontWeight: 600, fontSize: 22, lineHeight: 1.35, letterSpacing: "-0.015em" }}>
                  {data.summaryAfter}
                </div>
              </motion.section>

              {/* Bullets */}
              <div className="stack" style={{ gap: 14, marginTop: 24 }}>
                {data.bullets.map((b) => {
                  const keep = !rejected.has(b.id);
                  return (
                    <motion.article key={b.id} variants={rise} className="card stack" style={{ padding: "18px 22px", gap: 12, boxShadow: "none" }}>
                      <div className="row between">
                        <span className="label">{b.section}</span>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={keep}
                          aria-label={`Use the rewrite for: ${b.before}`}
                          onClick={() => toggle(b.id)}
                          className={`btn ${keep ? "btn-dark" : "btn-ghost"}`}
                          style={{ minHeight: 36, padding: "0 12px", fontSize: 13 }}
                        >
                          <Icon name={keep ? "check" : "repeat"} size={14} stroke={keep ? 3 : 2} /> {keep ? "Using rewrite" : "Keeping original"}
                        </button>
                      </div>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 12 }}>
                        <div style={{ padding: "12px 14px", background: keep ? "var(--bg)" : "#fff", border: keep ? "1.5px solid transparent" : "1.5px solid #141414", borderRadius: 10, fontSize: 14, lineHeight: 1.5, color: keep ? "var(--muted)" : "var(--ink)", transition: "all .2s" }}>
                          <div className="mono" style={{ fontSize: 10, fontWeight: 600, letterSpacing: "0.1em" }}>BEFORE</div>
                          <div style={{ marginTop: 4, textDecoration: keep ? "line-through" : "none" }}>{b.before}</div>
                        </div>
                        <div style={{ padding: "12px 14px", background: keep ? "#DDF0E3" : "var(--bg)", border: keep ? "1.5px solid #1F5C38" : "1.5px solid transparent", borderRadius: 10, fontSize: 14, lineHeight: 1.5, color: keep ? "#1F5C38" : "var(--muted)", transition: "all .2s" }}>
                          <div className="mono" style={{ fontSize: 10, fontWeight: 600, letterSpacing: "0.1em" }}>AFTER</div>
                          <div style={{ marginTop: 4, fontWeight: keep ? 500 : 400 }}>{b.after}</div>
                        </div>
                      </div>
                      <div style={{ fontSize: 13, color: "var(--muted)" }}>
                        <strong style={{ color: "var(--ink)" }}>Why:</strong> {b.why}
                      </div>
                    </motion.article>
                  );
                })}
              </div>

              {/* Structure tips */}
              <motion.section variants={rise} style={{ marginTop: 32 }}>
                <div className="label">Structure</div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14, marginTop: 10 }}>
                  {data.tips.map((t, i) => (
                    <motion.div key={t.title} whileHover={{ y: -4, rotate: -0.6 }} className="card" style={{ padding: 18, background: i === 0 ? "#F2CF6B" : "#fff" }}>
                      <div className="mono" style={{ fontWeight: 700, fontSize: 12, color: "#5B4CE0" }}>{String(i + 1).padStart(2, "0")}</div>
                      <div style={{ marginTop: 6, fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 18, letterSpacing: "-0.02em" }}>{t.title}</div>
                      <div style={{ marginTop: 4, fontSize: 14, lineHeight: 1.45, color: "#3d3d3a" }}>{t.body}</div>
                    </motion.div>
                  ))}
                </div>
              </motion.section>

              <NextSteps
                title="resume ready. are you?"
                body="Practise talking through these wins out loud before the real thing."
                primary={{ href: "/roast", label: "Roast it again", icon: "flame" }}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
