"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { PixelBlob } from "@/components/PixelBlob";
import { FileChip, Icon, Logo, rise, stagger } from "@/components/ui";
import { useInterview } from "@/lib/store";

const ACCEPT = [".pdf", ".doc", ".docx"];
const MAX_BYTES = 5 * 1024 * 1024;

type UploadState = "empty" | "parsing" | "ready";

export default function UploadPage() {
  const router = useRouter();
  const { resume, setResume, settings, updateSettings } = useInterview();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<UploadState>(resume ? "ready" : "empty");
  const [historyOpen, setHistoryOpen] = useState(false);

  // The store hydrates from sessionStorage after mount.
  useEffect(() => {
    if (resume) setStatus((s) => (s === "empty" ? "ready" : s));
  }, [resume]);

  function accept(file: File | undefined) {
    if (!file) return;
    const ext = "." + (file.name.split(".").pop() ?? "").toLowerCase();
    if (!ACCEPT.includes(ext)) return setError("That file type isn't supported. Use PDF, DOC or DOCX.");
    if (file.size > MAX_BYTES) return setError("That file is over 5 MB. Try a smaller export.");
    setError(null);
    setResume({ name: file.name, size: file.size });
    setStatus("parsing");
    // Replace with a real upload + parse call to your backend.
    setTimeout(() => setStatus("ready"), 1400);
  }

  const canContinue = status === "ready" && settings.role.trim().length > 0;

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
            <Icon name="history" /> Past interviews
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
                No past interviews yet. Your scorecards will show up here.
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        <div className="row" style={{ gap: 20, fontSize: 15 }}>
          <a href="#pricing" style={{ textDecoration: "none" }}>Pricing</a>
          <a href="#signin" style={{ textDecoration: "none", fontWeight: 600 }}>Sign in</a>
        </div>
      </nav>

      <motion.main className="narrow" variants={stagger} initial="hidden" animate="show" style={{ paddingTop: 120, textAlign: "center" }}>
        <motion.div variants={rise} className="eyebrow" style={{ color: "#C2481F" }}>AI mock interviewer</motion.div>
        <motion.h1 variants={rise} className="h1" style={{ fontSize: "clamp(52px, 8vw, 104px)" }}>
          ready for the hot&nbsp;seat?
        </motion.h1>
        <motion.p variants={rise} className="lead" style={{ margin: "26px auto 0", fontSize: 19 }}>
          Upload your resume and pick a role. Pip, your AI interviewer, runs a real voice interview built from your
          experience, then tells you exactly what to fix.
        </motion.p>

        <motion.div variants={rise} className="card card-lg" style={{ margin: "44px auto 0", maxWidth: 760, padding: 18, textAlign: "left" }}>
          <input
            ref={inputRef}
            type="file"
            accept={ACCEPT.join(",")}
            className="sr-only"
            onChange={(e) => accept(e.target.files?.[0])}
          />
          <motion.button
            type="button"
            onClick={() => inputRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => { e.preventDefault(); setDragging(false); accept(e.dataTransfer.files?.[0]); }}
            animate={error ? { x: [0, -8, 8, -5, 5, 0] } : dragging ? { scale: 1.015 } : { scale: 1, x: 0 }}
            transition={{ duration: 0.4 }}
            style={{
              width: "100%", display: "flex", flexDirection: "column", alignItems: "center", gap: 10,
              padding: "34px 20px", borderRadius: 14, cursor: "pointer",
              background: dragging ? "#F0EEFF" : "#FAFAF8",
              border: `2px dashed ${dragging ? "#5B4CE0" : error ? "#E0603A" : "#8a8a85"}`,
              transition: "background .2s, border-color .2s",
            }}
          >
            <motion.span
              className="card"
              animate={dragging ? { y: -6, rotate: -6 } : status === "parsing" ? { y: [0, -6, 0] } : { y: 0, rotate: 0 }}
              transition={status === "parsing" ? { repeat: Infinity, duration: 0.8 } : { type: "spring", stiffness: 300, damping: 15 }}
              style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 60, height: 60, borderRadius: 14 }}
            >
              <Icon name={status === "ready" ? "check" : "upload"} size={24} />
            </motion.span>

            <AnimatePresence mode="wait">
              {status === "empty" ? (
                <motion.span key="empty" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="stack" style={{ alignItems: "center", gap: 6 }}>
                  <span style={{ fontFamily: "var(--font-display)", fontWeight: 600, fontSize: 24, letterSpacing: "-0.02em" }}>
                    {dragging ? "Drop it here" : "Drag & drop your resume"}
                  </span>
                  <span style={{ fontSize: 16, color: "var(--muted)" }}>or <u>browse your files</u></span>
                </motion.span>
              ) : (
                <motion.span key="file" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }} className="stack" style={{ alignItems: "center", gap: 10, width: "100%", maxWidth: 360 }}>
                  <FileChip name={resume?.name ?? "resume.pdf"} />
                  <span style={{ width: "100%", height: 6, borderRadius: 3, background: "var(--soft)", overflow: "hidden" }}>
                    <motion.span
                      style={{ display: "block", height: "100%", background: status === "ready" ? "var(--green)" : "var(--purple)" }}
                      initial={{ width: "0%" }}
                      animate={{ width: status === "ready" ? "100%" : "70%" }}
                      transition={{ duration: status === "ready" ? 0.3 : 1.2, ease: "easeOut" }}
                    />
                  </span>
                  <span style={{ fontSize: 14, fontWeight: 600, color: status === "ready" ? "var(--green)" : "var(--muted)" }}>
                    {status === "ready" ? "Resume ready · click to replace" : "Reading your experience…"}
                  </span>
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>

          <AnimatePresence>
            {error && (
              <motion.p role="alert" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} style={{ margin: "10px 0 0", color: "var(--orange-ink)", fontSize: 14 }}>
                {error}
              </motion.p>
            )}
          </AnimatePresence>

          <div className="row" style={{ marginTop: 16, alignItems: "stretch" }}>
            <label className="field">
              <span className="label">Role you&apos;re practicing for</span>
              <input className="input" value={settings.role} onChange={(e) => updateSettings({ role: e.target.value })} placeholder="e.g. Product Designer" />
            </label>
            <label className="field">
              <span className="label">Company (optional)</span>
              <input className="input soft" value={settings.company} onChange={(e) => updateSettings({ company: e.target.value })} placeholder="e.g. a fintech startup" />
            </label>
          </div>

          <div className="row between" style={{ marginTop: 16 }}>
            <span className="mono" style={{ fontSize: 13, color: "var(--muted)" }}>PDF · DOC · DOCX · max 5 MB</span>
            <div className="row">
              {status === "empty" && (
                <button type="button" className="link-btn" onClick={() => { setResume({ name: "Sample_Resume.pdf", size: 120_000 }); setStatus("ready"); }}>
                  Try a sample resume
                </button>
              )}
              <motion.button
                type="button"
                className={`btn ${canContinue ? "btn-dark" : "btn-muted"}`}
                disabled={!canContinue}
                onClick={() => router.push("/setup")}
                animate={canContinue ? { scale: [1, 1.06, 1] } : { scale: 1 }}
                transition={{ duration: 0.4 }}
                style={{ minHeight: 48, padding: "0 22px", fontSize: 16 }}
              >
                Continue <Icon name="arrow" size={16} />
              </motion.button>
            </div>
          </div>
        </motion.div>

        <motion.div
          variants={stagger}
          style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 16, margin: "40px auto 0", maxWidth: 760, textAlign: "left" }}
        >
          {[
            { n: "01", t: "upload", d: "Pip reads your resume and picks what to dig into.", c: "#C2481F", bg: "#fff" },
            { n: "02", t: "talk it out", d: "A live voice call with follow-ups, like the real thing.", c: "#5B4CE0", bg: "#fff" },
            { n: "03", t: "get your scorecard", d: "A score for every answer, and a fix for each one.", c: "#141414", bg: "#F2CF6B" },
          ].map((s) => (
            <motion.div key={s.n} variants={rise} whileHover={{ y: -4, rotate: -0.6 }} className="card" style={{ padding: 18, background: s.bg }}>
              <div className="mono" style={{ fontWeight: 700, fontSize: 12, color: s.c }}>{s.n}</div>
              <div style={{ marginTop: 6, fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 19, letterSpacing: "-0.02em" }}>{s.t}</div>
              <div style={{ marginTop: 4, fontSize: 14, lineHeight: 1.45, color: "#3d3d3a" }}>{s.d}</div>
            </motion.div>
          ))}
        </motion.div>
      </motion.main>
    </div>
  );
}
