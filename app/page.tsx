"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { PixelBlob } from "@/components/PixelBlob";
import { Icon, Logo, rise, stagger } from "@/components/ui";
import { formatSize } from "@/lib/resumeReview";
import { useInterview } from "@/lib/store";

const ACCEPT = [".pdf", ".doc", ".docx"];
const MAX_BYTES = 5 * 1024 * 1024;
/** Shown on the paid option. Set your real price here. */
const INTERVIEW_PRICE = "[YOUR PRICE]";

type UploadState = "empty" | "parsing" | "ready";
type Choice = "roast" | "improve" | "interview";

const CHOICES: {
  id: Choice;
  title: string;
  body: string;
  icon: "flame" | "sparkle" | "mic";
  tint: string;
  fg: string;
  href: string;
  cta: string;
  paid?: boolean;
}[] = [
  { id: "roast", title: "Roast my resume", body: "Brutally honest feedback, no sugar-coating.", icon: "flame", tint: "#E0603A", fg: "#fff", href: "/roast", cta: "roast it" },
  { id: "improve", title: "Improve my resume", body: "Sharper bullets, better structure, ready to send.", icon: "sparkle", tint: "#F2CF6B", fg: "#141414", href: "/improve", cta: "improve it" },
  { id: "interview", title: "AI interview", body: "Practice a mock interview based on your resume.", icon: "mic", tint: "#5B4CE0", fg: "#fff", href: "/setup", cta: "set up the interview", paid: true },
];

export default function UploadPage() {
  const router = useRouter();
  const { resume, setResume } = useInterview();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<UploadState>(resume ? "ready" : "empty");
  const [historyOpen, setHistoryOpen] = useState(false);
  const [choice, setChoice] = useState<Choice | null>(null);
  const parseTimer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // The store hydrates from sessionStorage after mount.
  useEffect(() => {
    if (resume) setStatus((s) => (s === "empty" ? "ready" : s));
  }, [resume]);

  useEffect(() => () => clearTimeout(parseTimer.current), []);

  function accept(file: File | undefined) {
    if (!file) return;
    const ext = "." + (file.name.split(".").pop() ?? "").toLowerCase();
    if (!ACCEPT.includes(ext)) return setError("That file type isn't supported. Use PDF, DOC or DOCX.");
    if (file.size > MAX_BYTES) return setError("That file is over 5 MB. Try a smaller export.");
    setError(null);
    setResume({ name: file.name, size: file.size });
    setStatus("parsing");
    // Replace with a real upload + parse call to your backend.
    clearTimeout(parseTimer.current);
    parseTimer.current = setTimeout(() => setStatus("ready"), 1400);
  }

  function remove() {
    clearTimeout(parseTimer.current);
    setResume(null);
    setStatus("empty");
    setChoice(null);
    setError(null);
    if (inputRef.current) inputRef.current.value = "";
  }

  const dropHandlers = {
    onDragOver: (e: React.DragEvent) => { e.preventDefault(); setDragging(true); },
    onDragLeave: () => setDragging(false),
    onDrop: (e: React.DragEvent) => { e.preventDefault(); setDragging(false); accept(e.dataTransfer.files?.[0]); },
  };

  const hasFile = status !== "empty" && !!resume;
  const selected = CHOICES.find((c) => c.id === choice);
  const canContinue = status === "ready" && !!selected;

  return (
    <div className="page" style={{ minHeight: "100vh" }}>
      <PixelBlob cols={18} rows={13} seed={7} base="#D9572F" accents={["#5B4CE0", "#D98BB8"]} fill={0.95} style={{ left: 36, top: 120 }} />
      <PixelBlob cols={24} rows={22} seed={21} base="#F2CF6B" accents={["#5B4CE0", "#D98BB8"]} fill={0.55} delay={0.3} wideOnly style={{ right: 16, top: 90 }} />
      <PixelBlob cols={4} rows={16} seed={5} base="#5B4CE0" accents={["#141414", "#D98BB8"]} style={{ left: 14, top: 640 }} />
      <PixelBlob cols={34} rows={9} seed={33} base="#E4E4DF" accents={["#5B4CE0", "#D98BB8"]} fill={0.8} delay={0.5} style={{ left: "50%", marginLeft: -60, bottom: -40 }} />
      <PixelBlob cols={12} rows={8} seed={12} base="#F2CF6B" accents={["#E0603A"]} fill={0.7} delay={0.6} style={{ right: 120, top: 700 }} />

      <nav className="row between" style={{ position: "relative", maxWidth: 1200, margin: "0 auto", zIndex: 2 }}>
        <Logo />
        <div style={{ position: "relative" }}>
          <button
            type="button"
            className="btn card"
            style={{ minHeight: 48, padding: "0 20px", fontWeight: 500 }}
            aria-expanded={historyOpen}
            onClick={() => setHistoryOpen((o) => !o)}
          >
            <Icon name="history" /> History
            <motion.span animate={{ rotate: historyOpen ? 180 : 0 }} style={{ display: "flex" }}>
              <Icon name="chevron" size={14} />
            </motion.span>
          </button>
          <AnimatePresence>
            {historyOpen && (
              <motion.div
                className="card"
                initial={{ opacity: 0, y: -8, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -8, scale: 0.96 }}
                transition={{ duration: 0.18 }}
                style={{ position: "absolute", top: 58, left: "50%", x: "-50%", width: 280, padding: 16, fontSize: 14, color: "var(--muted)", textAlign: "center" }}
              >
                Nothing here yet. Your roasts, rewrites and scorecards will show up here.
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <div className="row" style={{ gap: 20, fontSize: 15 }}>
          <a href="#pricing" style={{ textDecoration: "none" }}>Pricing</a>
          <a href="#signin" style={{ textDecoration: "none", fontWeight: 600 }}>Sign in</a>
        </div>
      </nav>

      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT.join(",")}
        className="sr-only"
        onChange={(e) => accept(e.target.files?.[0])}
      />

      <AnimatePresence mode="wait">
        {!hasFile ? (
          /* ---------- Before upload ---------- */
          <motion.main
            key="upload"
            className="narrow"
            variants={stagger}
            initial="hidden"
            animate="show"
            exit={{ opacity: 0, y: -16, transition: { duration: 0.2 } }}
            style={{ paddingTop: 120, textAlign: "center" }}
          >
            <motion.div variants={rise} className="eyebrow" style={{ color: "#C2481F" }}>AI resume coach</motion.div>
            <motion.h1 variants={rise} className="h1" style={{ fontSize: "clamp(52px, 8vw, 104px)" }}>
              ready for the hot&nbsp;seat?
            </motion.h1>
            <motion.p variants={rise} className="lead" style={{ margin: "26px auto 0", fontSize: 19 }}>
              Upload your resume. Get it roasted, get it rewritten, or practise a real voice interview with Pip, built
              from your experience.
            </motion.p>

            <motion.div variants={rise} className="card card-lg" style={{ margin: "44px auto 0", maxWidth: 760, padding: 18, textAlign: "left" }}>
              <motion.button
                type="button"
                onClick={() => inputRef.current?.click()}
                {...dropHandlers}
                animate={error ? { x: [0, -8, 8, -5, 5, 0] } : dragging ? { scale: 1.015 } : { scale: 1, x: 0 }}
                transition={{ duration: 0.4 }}
                style={{
                  width: "100%", display: "flex", flexDirection: "column", alignItems: "center", gap: 10,
                  padding: "44px 20px", borderRadius: 14, cursor: "pointer",
                  background: dragging ? "#F0EEFF" : "#FAFAF8",
                  border: `2px dashed ${dragging ? "#5B4CE0" : error ? "#E0603A" : "#8a8a85"}`,
                  transition: "background .2s, border-color .2s",
                }}
              >
                <motion.span
                  className="card"
                  animate={dragging ? { y: -6, rotate: -6 } : { y: 0, rotate: 0 }}
                  transition={{ type: "spring", stiffness: 300, damping: 15 }}
                  style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 60, height: 60, borderRadius: 14 }}
                >
                  <Icon name="upload" size={24} />
                </motion.span>
                <span style={{ fontFamily: "var(--font-display)", fontWeight: 600, fontSize: 24, letterSpacing: "-0.02em" }}>
                  {dragging ? "Drop it here" : "Drag & drop your resume"}
                </span>
                <span style={{ fontSize: 16, color: "var(--muted)" }}>or <u>browse your files</u></span>
              </motion.button>

              <ErrorLine error={error} />

              <div className="row between" style={{ marginTop: 16 }}>
                <span className="mono" style={{ fontSize: 13, color: "var(--muted)" }}>PDF · DOC · DOCX · max 5 MB</span>
                <button type="button" className="link-btn" onClick={() => { setResume({ name: "Sample_Resume.pdf", size: 120_000 }); setStatus("ready"); }}>
                  Try a sample resume
                </button>
              </div>
            </motion.div>
          </motion.main>
        ) : (
          /* ---------- After upload: pick what to do ---------- */
          <motion.main
            key="story"
            className="narrow"
            variants={stagger}
            initial="hidden"
            animate="show"
            exit={{ opacity: 0, y: 16, transition: { duration: 0.2 } }}
            style={{ paddingTop: 110, textAlign: "center" }}
          >
            <motion.h1 variants={rise} className="h1" style={{ fontSize: "clamp(48px, 6.6vw, 86px)" }}>
              what&rsquo;s your story?
            </motion.h1>

            <motion.div variants={rise} className="card card-lg" style={{ margin: "40px auto 0", maxWidth: 700, padding: 16, textAlign: "left" }}>
              {/* Drop zone holding the current file */}
              <motion.div
                {...dropHandlers}
                animate={error ? { x: [0, -8, 8, -5, 5, 0] } : dragging ? { scale: 1.01 } : { scale: 1, x: 0 }}
                transition={{ duration: 0.4 }}
                style={{
                  display: "flex", flexDirection: "column", alignItems: "center", gap: 14,
                  padding: "36px 20px 28px", borderRadius: 14,
                  background: dragging ? "#F0EEFF" : "#FAFAF8",
                  border: `1.5px dashed ${dragging ? "#5B4CE0" : error ? "#E0603A" : "#8a8a85"}`,
                  transition: "background .2s, border-color .2s",
                }}
              >
                <AnimatePresence mode="popLayout">
                  <motion.div
                    key={resume?.name}
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.95 }}
                    transition={{ type: "spring", stiffness: 380, damping: 28 }}
                    className="card"
                    style={{ display: "flex", alignItems: "center", gap: 14, width: "100%", maxWidth: 480, padding: "12px 12px 12px 14px", borderRadius: 14 }}
                  >
                    <span
                      className="mono"
                      style={{ flex: "0 0 auto", display: "flex", alignItems: "flex-end", justifyContent: "center", width: 44, height: 48, paddingBottom: 7, borderRadius: 8, background: "#E0603A", color: "#fff", fontSize: 9, fontWeight: 600 }}
                    >
                      {(resume?.name.split(".").pop() ?? "pdf").toUpperCase()}
                    </span>
                    <span style={{ flex: 1, minWidth: 0 }}>
                      <span style={{ display: "block", fontWeight: 500, fontSize: 16, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {resume?.name}
                      </span>
                      <span className="mono" style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 3, fontSize: 12, color: "var(--muted)" }}>
                        {formatSize(resume?.size ?? 0)} ·{" "}
                        {status === "ready" ? (
                          <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} style={{ color: "var(--green)" }}>ready</motion.span>
                        ) : (
                          <>
                            reading
                            <span style={{ width: 60, height: 4, borderRadius: 2, background: "var(--soft)", overflow: "hidden" }}>
                              <motion.span
                                style={{ display: "block", height: "100%", background: "var(--purple)" }}
                                initial={{ width: "0%" }}
                                animate={{ width: "85%" }}
                                transition={{ duration: 1.3, ease: "easeOut" }}
                              />
                            </span>
                          </>
                        )}
                      </span>
                    </span>
                    <button
                      type="button"
                      className="btn btn-soft btn-icon"
                      aria-label={`Remove ${resume?.name}`}
                      onClick={remove}
                      style={{ width: 44, minHeight: 44 }}
                    >
                      <Icon name="close" size={16} />
                    </button>
                  </motion.div>
                </AnimatePresence>
                <span style={{ fontSize: 14, color: "var(--muted)" }}>
                  {dragging ? "Drop to replace it" : (
                    <>Drop another file to replace it, or <button type="button" className="link-btn" onClick={() => inputRef.current?.click()}>browse</button></>
                  )}
                </span>
              </motion.div>

              <ErrorLine error={error} />

              {/* Choices */}
              <div
                role="radiogroup"
                aria-label="What do you want to do with your resume?"
                style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 12, marginTop: 14 }}
              >
                {CHOICES.map((c) => {
                  const on = choice === c.id;
                  return (
                    <motion.button
                      key={c.id}
                      type="button"
                      role="radio"
                      aria-checked={on}
                      onClick={() => setChoice(c.id)}
                      onDoubleClick={() => status === "ready" && router.push(c.href)}
                      initial={{ opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: on ? -3 : 0 }}
                      transition={{ type: "spring", stiffness: 420, damping: 30 }}
                      whileHover={{ y: -3 }}
                      whileTap={{ scale: 0.98 }}
                      style={{
                        display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 6, textAlign: "left",
                        padding: "16px 16px 18px", borderRadius: 14, cursor: "pointer",
                        border: "2px solid #141414",
                        background: on ? "#fff" : "#F5F5F2",
                        boxShadow: on ? `4px 5px 0 ${c.tint}` : "none",
                        transition: "background .15s, box-shadow .2s",
                      }}
                    >
                      <span className="row between" style={{ width: "100%", marginBottom: 6 }}>
                        <span style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 36, height: 36, borderRadius: 9, background: c.tint, color: c.fg, border: "1.5px solid #141414" }}>
                          <Icon name={c.icon} size={17} />
                        </span>
                        {c.paid && (
                          <span className="chip" style={{ padding: "4px 10px", fontSize: 10, background: "#5B4CE0", color: "#fff" }}>
                            <Icon name="lock" size={11} stroke={2.5} /> Paid
                          </span>
                        )}
                        {on && !c.paid && (
                          <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} style={{ display: "flex", color: "var(--green)" }}>
                            <Icon name="check" size={18} stroke={3} />
                          </motion.span>
                        )}
                      </span>
                      <span style={{ fontWeight: 600, fontSize: 18, letterSpacing: "-0.01em" }}>{c.title}</span>
                      <span style={{ fontSize: 14, lineHeight: 1.45, color: "var(--muted-2)" }}>{c.body}</span>
                      {c.paid && (
                        <span className="mono" style={{ marginTop: 4, fontSize: 12, lineHeight: 1.45, color: "var(--muted-2)" }}>
                          {INTERVIEW_PRICE} · roast &amp; improve are free
                        </span>
                      )}
                    </motion.button>
                  );
                })}
              </div>

              {/* Footer */}
              <div className="row between" style={{ marginTop: 14, padding: "4px 4px 2px 8px" }}>
                <AnimatePresence mode="wait">
                  <motion.span
                    key={status !== "ready" ? "wait" : choice ?? "none"}
                    className="mono"
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    style={{ fontSize: 13, color: "var(--muted)" }}
                  >
                    {status !== "ready" ? "reading your resume…" : selected ? `next: ${selected.cta}` : "pick one to continue"}
                  </motion.span>
                </AnimatePresence>
                <motion.button
                  type="button"
                  className={`btn btn-icon ${canContinue ? "btn-dark" : "btn-muted"}`}
                  aria-label={selected ? `Continue: ${selected.title}` : "Continue"}
                  disabled={!canContinue}
                  onClick={() => selected && router.push(selected.href)}
                  animate={canContinue ? { scale: [1, 1.12, 1] } : { scale: 1 }}
                  transition={{ duration: 0.35 }}
                  style={{ width: 52, minHeight: 52 }}
                >
                  <Icon name="arrowUpRight" size={18} />
                </motion.button>
              </div>
            </motion.div>
          </motion.main>
        )}
      </AnimatePresence>
    </div>
  );
}

function ErrorLine({ error }: { error: string | null }) {
  return (
    <AnimatePresence>
      {error && (
        <motion.p role="alert" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} style={{ margin: "10px 0 0", color: "var(--orange-ink)", fontSize: 14 }}>
          {error}
        </motion.p>
      )}
    </AnimatePresence>
  );
}
