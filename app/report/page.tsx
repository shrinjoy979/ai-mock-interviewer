"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { PixelBlob } from "@/components/PixelBlob";
import { FileChip, Icon, PixelMeter, rise, stagger } from "@/components/ui";
import { formatClock, useCountUp } from "@/lib/hooks";
import { buildQuestions, SECTION_LABEL } from "@/lib/questions";
import { buildReport } from "@/lib/report";
import { resumeName, useInterview } from "@/lib/store";
import type { Section } from "@/lib/types";

type Filter = "all" | Section;

function scoreColors(score: number) {
  if (score >= 8) return { bg: "#DDF0E3", fg: "#1F5C38" };
  if (score >= 6) return { bg: "#FBF0CC", fg: "#5C4300" };
  return { bg: "#FBE3DA", fg: "#8A2E0C" };
}

export default function ReportPage() {
  const { resume, settings, transcript, elapsed } = useInterview();
  const questions = useMemo(() => buildQuestions(settings), [settings]);
  const report = useMemo(() => buildReport(questions, transcript, elapsed), [questions, transcript, elapsed]);
  const overall = useCountUp(report.overall);
  const [filter, setFilter] = useState<Filter>("all");
  const [open, setOpen] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const sections = useMemo(() => {
    const counts = new Map<Section, number>();
    report.questions.forEach((q) => counts.set(q.question.section, (counts.get(q.question.section) ?? 0) + 1));
    return [{ id: "all" as Filter, label: "All", count: report.questions.length }, ...[...counts].map(([id, count]) => ({ id: id as Filter, label: SECTION_LABEL[id], count }))];
  }, [report]);

  const visible = report.questions.filter((q) => filter === "all" || q.question.section === filter);
  const answered = report.questions.filter((q) => !q.skipped).length;

  async function share() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard blocked */
    }
  }

  return (
    <div className="page">
      <PixelBlob cols={9} rows={12} seed={17} base="#D9572F" accents={["#5B4CE0"]} style={{ left: 18, top: 120 }} />
      <PixelBlob cols={11} rows={14} seed={29} base="#F2CF6B" accents={["#5B4CE0", "#D98BB8"]} fill={0.6} delay={0.4} style={{ right: 20, top: 640 }} />

      <motion.div className="container" variants={stagger} initial="hidden" animate="show">
        <div className="row between no-print">
          <Link href="/" className="btn btn-ghost"><Icon name="back" size={16} /> New interview</Link>
          <FileChip name={resumeName(resume)} />
        </div>

        <div className="row between" style={{ marginTop: 36, alignItems: "flex-end", gap: 24 }}>
          <div style={{ flex: "1 1 560px" }}>
            <motion.div variants={rise} className="eyebrow" style={{ color: "#C2481F" }}>Mock interview · scorecard</motion.div>
            <motion.h1 variants={rise} className="h1">here&apos;s how you did.</motion.h1>
            <motion.p variants={rise} className="lead" style={{ marginTop: 18 }}>
              {settings.role} · {settings.style} · {formatClock(elapsed)} · {answered} of {questions.length} questions answered.
              Every note comes with a fix you can use next round.
            </motion.p>
          </div>
          <motion.div variants={rise} className="row no-print" style={{ gap: 10 }}>
            <button type="button" className="btn btn-ghost" onClick={share} style={{ minWidth: 104 }}>
              <AnimatePresence mode="wait">
                <motion.span key={String(copied)} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="row" style={{ gap: 8 }}>
                  <Icon name={copied ? "check" : "share"} size={16} /> {copied ? "Copied" : "Share"}
                </motion.span>
              </AnimatePresence>
            </button>
            <button type="button" className="btn btn-dark" onClick={() => window.print()}>
              <Icon name="download" size={16} /> Download PDF
            </button>
          </motion.div>
        </div>

        {/* Overall */}
        <motion.div
          variants={rise}
          className="card card-lg row"
          style={{ marginTop: 32, gap: 28, padding: "26px 30px", background: "var(--yellow)", borderRadius: 20 }}
        >
          <div>
            <div className="label" style={{ color: "#141414" }}>Overall score</div>
            <div className="row" style={{ gap: 6, alignItems: "baseline", marginTop: 6 }}>
              <span style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 72, lineHeight: 1, letterSpacing: "-0.04em", fontVariantNumeric: "tabular-nums" }}>
                {overall}
              </span>
              <span className="mono" style={{ fontSize: 18, fontWeight: 500 }}>/100</span>
            </div>
            <div style={{ marginTop: 10 }}>
              <PixelMeter value={Math.round(report.overall / 10)} />
            </div>
          </div>
          <div style={{ flex: "1 1 420px" }}>
            <p style={{ margin: 0, fontFamily: "var(--font-display)", fontWeight: 500, fontSize: 28, lineHeight: 1.25, letterSpacing: "-0.02em" }}>
              {report.headline}
            </p>
            <div className="row" style={{ gap: 8, marginTop: 14 }}>
              {[`avg answer ${formatClock(report.avgAnswerSeconds)}`, `filler words ${report.fillerWords}`, `weakest: ${report.weakest.toLowerCase()}`].map((t, i) => (
                <motion.span
                  key={t}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.8 + i * 0.1, type: "spring" }}
                  className="mono"
                  style={{ padding: "5px 10px", background: "rgba(255,255,255,.6)", border: "1px solid #141414", borderRadius: 999, fontSize: 12 }}
                >
                  {t}
                </motion.span>
              ))}
            </div>
          </div>
        </motion.div>

        {/* Skills */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 16, marginTop: 24 }}>
          {report.skills.map((s, i) => (
            <motion.div
              key={s.name}
              className="card stack"
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.07, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              whileHover={{ y: -4 }}
              style={{ padding: 18, gap: 10 }}
            >
              <div className="row between">
                <span className="label" style={{ color: "#141414" }}>{s.name}</span>
                <span className="mono" style={{ fontWeight: 700, fontSize: 13 }}>{s.score}/10</span>
              </div>
              <PixelMeter value={s.score} height={12} stretch on={s.score >= 7 ? "#5B4CE0" : "#E0603A"} off="#EFEFEA" />
              <div style={{ fontSize: 14, lineHeight: 1.45, color: "var(--muted-2)" }}>{s.note}</div>
            </motion.div>
          ))}
        </div>

        {/* Question by question */}
        <h2 className="h2" style={{ marginTop: 56 }}>question by question.</h2>
        <div className="row" style={{ gap: 20, marginTop: 20, alignItems: "flex-start" }}>
          <nav aria-label="Filter questions" className="card stack no-print" style={{ flex: "1 1 240px", padding: 14, gap: 4, position: "sticky", top: 24 }}>
            <div className="label" style={{ padding: "4px 8px 8px" }}>Sections</div>
            {sections.map((s) => {
              const on = filter === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setFilter(s.id)}
                  style={{ position: "relative", display: "flex", justifyContent: "space-between", alignItems: "center", height: 44, padding: "0 12px", border: 0, borderRadius: 10, cursor: "pointer", background: "transparent", font: `${on ? 600 : 400} 15px var(--font-body)`, isolation: "isolate" }}
                >
                  {on && <motion.span layoutId="filter-bg" className="pill-bg" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
                  <span style={{ color: on ? "#fff" : "#141414" }}>{s.label}</span>
                  <span className="mono" style={{ fontSize: 12, color: on ? "#fff" : "#141414" }}>{s.count}</span>
                </button>
              );
            })}
            <div style={{ marginTop: 12, padding: 8, borderTop: "1px solid var(--line)", fontSize: 13, color: "var(--muted)" }}>
              Weakest area: <strong style={{ color: "#141414" }}>{report.weakest}</strong>
            </div>
          </nav>

          <motion.div layout className="stack" style={{ flex: "999 1 560px", minWidth: 0, gap: 16 }}>
            <AnimatePresence mode="popLayout">
              {visible.map((q) => {
                const c = q.unreached ? { bg: "#EFEFEA", fg: "#4a4a45" } : scoreColors(q.score);
                const isOpen = open === q.question.id;
                return (
                  <motion.article
                    key={q.question.id}
                    layout
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                    className="card stack"
                    style={{ padding: "20px 22px", gap: 14, boxShadow: "none" }}
                  >
                    <div className="row between">
                      <span className="label">{SECTION_LABEL[q.question.section]} · Q{q.index + 1}</span>
                      <span className="chip" style={{ background: c.bg, color: c.fg, fontSize: 12 }}>{q.unreached ? "Not reached" : q.skipped ? "Skipped" : `${q.score}/10`}</span>
                    </div>
                    <div style={{ fontFamily: "var(--font-display)", fontWeight: 600, fontSize: 21, lineHeight: 1.3, letterSpacing: "-0.01em" }}>{q.question.text}</div>

                    {!q.skipped && (
                      <div className="mono" style={{ padding: "12px 14px", background: "var(--bg)", borderRadius: 10, fontSize: 13, lineHeight: 1.55, color: "var(--muted-2)" }}>
                        YOU SAID: “{isOpen || q.answer.length < 120 ? q.answer : q.answer.slice(0, 110) + "…"}”
                        {q.answer.length >= 120 && (
                          <button type="button" className="link-btn" style={{ marginLeft: 8, fontSize: 12 }} onClick={() => setOpen(isOpen ? null : q.question.id)}>
                            {isOpen ? "Show less" : "Show all"}
                          </button>
                        )}
                      </div>
                    )}

                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }}>
                      {!q.skipped && (
                        <div style={{ padding: "12px 14px", background: "#DDF0E3", borderRadius: 10, fontSize: 14, lineHeight: 1.45, color: "#1F5C38" }}>
                          <div className="mono" style={{ fontSize: 10, fontWeight: 600, letterSpacing: "0.1em" }}>WHAT WORKED</div>
                          <div style={{ marginTop: 4 }}>{q.good}</div>
                        </div>
                      )}
                      <div style={{ padding: "12px 14px", background: "#FBF0CC", borderRadius: 10, fontSize: 14, lineHeight: 1.45, color: "#5C4300" }}>
                        <div className="mono" style={{ fontSize: 10, fontWeight: 600, letterSpacing: "0.1em" }}>FIX</div>
                        <div style={{ marginTop: 4 }}>{q.fix}</div>
                      </div>
                    </div>
                  </motion.article>
                );
              })}
            </AnimatePresence>
          </motion.div>
        </div>

        {/* CTA */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="card card-lg row between no-print"
          style={{ marginTop: 40, gap: 18, padding: "24px 28px", borderRadius: 20 }}
        >
          <div>
            <div style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 30, letterSpacing: "-0.03em" }}>one more round?</div>
            <div style={{ marginTop: 4, fontSize: 15, color: "#4a4a45" }}>
              Pip will focus on {report.weakest.toLowerCase()} and endings, your two weakest spots.
            </div>
          </div>
          <Link href="/setup" className="btn btn-purple btn-lg">
            Practice weak spots <Icon name="arrow" size={16} />
          </Link>
        </motion.div>
      </motion.div>
    </div>
  );
}
