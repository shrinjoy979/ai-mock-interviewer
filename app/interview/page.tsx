"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Pip } from "@/components/Pip";
import { Icon, Logo, Waveform } from "@/components/ui";
import { formatClock, useAudioLevel, useStopwatch } from "@/lib/hooks";
import { getCamera, getMic, setMicMuted } from "@/lib/media";
import { buildQuestions } from "@/lib/questions";
import { useInterview } from "@/lib/store";
import { useVoiceInterview } from "@/lib/useVoiceInterview";
import type { Phase } from "@/lib/types";

const STATUS: Record<Phase | "paused", { label: string; bg: string; fg: string; dot: string }> = {
  speaking: { label: "Pip is asking", bg: "#F0EEFF", fg: "#3B2FB0", dot: "#5B4CE0" },
  listening: { label: "Listening", bg: "#DDF0E3", fg: "#1F5C38", dot: "#2E7D4F" },
  thinking: { label: "Thinking…", bg: "#FBF0CC", fg: "#6B4E00", dot: "#C99A1A" },
  done: { label: "Finished", bg: "#EFEFEA", fg: "#141414", dot: "#141414" },
  paused: { label: "Paused", bg: "#EFEFEA", fg: "#4a4a45", dot: "#8a8a85" },
};

export default function InterviewPage() {
  const router = useRouter();
  const { settings, saveResult } = useInterview();
  const questions = useMemo(() => buildQuestions(settings), [settings]);

  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(false);
  const [cc, setCc] = useState(true);
  const [tab, setTab] = useState<"transcript" | "notes">("transcript");

  const [mic] = useState(getMic);
  const {
    index, question, phase, pipText, youText, transcript, recording, transcribing, notice, dismissNotice,
    doneAnswering, repeat, skip, end,
  } = useVoiceInterview(questions, { paused, muted, mic });
  const elapsed = useStopwatch(!paused && phase !== "done");
  const micLevel = useAudioLevel(mic, phase === "listening" && !muted && !paused);
  const hasMic = !!mic;

  const videoRef = useRef<HTMLVideoElement>(null);
  const transcriptRef = useRef<HTMLDivElement>(null);
  const camera = typeof window !== "undefined" ? getCamera() : null;

  useEffect(() => {
    if (videoRef.current && camera) videoRef.current.srcObject = camera;
  }, [camera]);

  useEffect(() => setMicMuted(muted), [muted]);

  useEffect(() => {
    transcriptRef.current?.scrollTo({ top: transcriptRef.current.scrollHeight, behavior: "smooth" });
  }, [transcript.length]);

  function finish() {
    end();
    saveResult(transcript, elapsed);
    router.push("/report");
  }

  const status = paused
    ? STATUS.paused
    : transcribing
      ? { ...STATUS.thinking, label: "Transcribing…" }
      : phase === "listening" && recording
        ? { ...STATUS.listening, label: "Recording" }
        : STATUS[phase];
  const talking = phase === "speaking" && !paused;

  return (
    <div style={{ minHeight: "100vh", background: "var(--bg)", display: "flex", flexDirection: "column" }}>
      <header className="row" style={{ gap: 14, padding: "14px 24px", background: "#fff", borderBottom: "1.5px solid var(--line)" }}>
        <Logo />
        <span className="chip" style={{ background: paused ? "#EFEFEA" : "#FBE3DA", color: paused ? "#4a4a45" : "#A3360F", padding: "5px 10px" }}>
          {!paused && <span className="live-dot" />}
          {paused ? "Paused" : "Live"} · {formatClock(elapsed)}
        </span>
        <span className="mono" style={{ fontSize: 13, color: "#4a4a45" }}>
          {settings.role} · {settings.style} · {settings.length} min
        </span>
        <span style={{ flex: 1 }} />
        <button type="button" className="btn btn-danger" onClick={finish}>
          <Icon name="close" size={16} stroke={2.2} /> End interview
        </button>
      </header>

      <div className="row" style={{ flex: 1, gap: 20, padding: "20px 24px 24px", alignItems: "stretch" }}>
        {/* Stage */}
        <section
          className="stack"
          style={{
            flex: "999 1 640px", minWidth: 0, position: "relative", alignItems: "center", gap: 18, padding: 22,
            background: "#FAFAF8", backgroundImage: "radial-gradient(#dededa 1px, transparent 1px)", backgroundSize: "22px 22px",
            border: "2px solid var(--ink)", borderRadius: 20, minHeight: 640,
          }}
        >
          <div className="row between" style={{ alignSelf: "stretch" }}>
            <div className="row" style={{ gap: 12 }}>
              <span className="mono" style={{ fontSize: 12, letterSpacing: "0.1em" }}>
                QUESTION {Math.min(index + 1, questions.length)} OF {questions.length}
              </span>
              <span aria-hidden="true" style={{ display: "flex", gap: 4 }}>
                {questions.map((q, i) => (
                  <motion.span
                    key={q.id}
                    animate={{
                      backgroundColor: i < index || phase === "done" ? "#5B4CE0" : i === index ? "#F2CF6B" : "#ffffff",
                      scale: i === index && phase !== "done" ? 1.2 : 1,
                    }}
                    style={{ width: 12, height: 12, border: "1px solid #141414" }}
                  />
                ))}
              </span>
            </div>
            <motion.span layout className="chip" style={{ background: status.bg, color: status.fg }}>
              <span style={{ width: 7, height: 7, borderRadius: "50%", background: status.dot }} />
              <AnimatePresence mode="wait">
                <motion.span key={status.label} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}>
                  {status.label}
                </motion.span>
              </AnimatePresence>
            </motion.span>
          </div>

          {/* Pip with a listening ring */}
          <div style={{ position: "relative", marginTop: 8 }}>
            <AnimatePresence>
              {phase === "listening" && !paused && (
                <motion.span
                  key="ring"
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: [0.5, 0], scale: [1, 1.25] }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 1.6, repeat: Infinity, ease: "easeOut" }}
                  style={{ position: "absolute", inset: 0, borderRadius: "50%", border: "3px solid #5B4CE0" }}
                />
              )}
            </AnimatePresence>
            <div style={{ padding: 24, borderRadius: "50%", background: "rgba(91,76,224,.07)" }}>
              <Pip cell={18} talking={talking} mood={phase === "thinking" ? "thinking" : phase === "listening" ? "listening" : "idle"} />
            </div>
          </div>

          <Waveform
            active={!paused && (phase === "speaking" || phase === "listening")}
            level={phase === "listening" && hasMic ? micLevel : undefined}
            color={phase === "listening" ? "#2E7D4F" : "#5B4CE0"}
          />

          <div style={{ maxWidth: 720, textAlign: "center", minHeight: 96 }}>
            <div className="mono" style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.1em", color: "var(--purple)" }}>PIP ASKS</div>
            <AnimatePresence mode="wait">
              <motion.p
                key={index}
                initial={{ opacity: 0, y: 10, filter: "blur(4px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={{ opacity: 0, y: -10 }}
                aria-live="polite"
                style={{ margin: "8px 0 0", fontFamily: "var(--font-display)", fontWeight: 600, fontSize: 26, lineHeight: 1.25, letterSpacing: "-0.02em" }}
              >
                {pipText}
                {talking && <span className="caret" />}
              </motion.p>
            </AnimatePresence>
          </div>

          <AnimatePresence mode="wait">
            {cc && recording && !paused && (
              <motion.p
                key="rec"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                style={{ margin: 0, maxWidth: 640, textAlign: "center", fontSize: 15, lineHeight: 1.5, color: "var(--muted)" }}
              >
                <span className="mono" style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.1em", color: "var(--green)", marginRight: 8 }}>● REC</span>
                {muted ? "You're muted. Unmute to answer." : "Answer out loud. Pause for a few seconds, or press Done, when you've finished."}
              </motion.p>
            )}
            {cc && transcribing && (
              <motion.p
                key="stt"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="mono"
                style={{ margin: 0, fontSize: 13, color: "var(--muted)" }}
              >
                Transcribing your answer…
              </motion.p>
            )}
          </AnimatePresence>

          <AnimatePresence>
            {cc && youText && (
              <motion.p
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                style={{ margin: 0, maxWidth: 640, textAlign: "center", fontSize: 17, lineHeight: 1.5, color: "var(--muted)" }}
              >
                <span className="mono" style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.1em", color: "var(--purple)", marginRight: 8 }}>YOU</span>
                {youText}
                {phase === "listening" && <span className="caret" />}
              </motion.p>
            )}
          </AnimatePresence>

          <div style={{ flex: 1 }} />

          {notice && (
            <div role="alert" className="row" style={{ gap: 10, maxWidth: 640, padding: "10px 14px", borderRadius: 12, background: "#FBE3DA", color: "#8A2E0C", fontSize: 14, lineHeight: 1.45 }}>
              <span style={{ flex: "1 1 300px" }}>{notice}</span>
              <button type="button" className="link-btn" style={{ color: "#8A2E0C", fontSize: 13 }} onClick={dismissNotice}>Dismiss</button>
            </div>
          )}

          <div className="row" style={{ justifyContent: "center", gap: 10 }}>
            <AnimatePresence>
              {recording && (
                <motion.button
                  type="button"
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  whileTap={{ scale: 0.95 }}
                  className="btn btn-dark"
                  style={{ minHeight: 48 }}
                  onClick={doneAnswering}
                  disabled={paused}
                >
                  <Icon name="check" size={16} stroke={2.5} /> Done answering
                </motion.button>
              )}
            </AnimatePresence>
            <motion.button
              type="button"
              whileTap={{ scale: 0.9 }}
              className="btn btn-icon btn-soft"
              aria-label={muted ? "Unmute microphone" : "Mute microphone"}
              aria-pressed={muted}
              onClick={() => setMuted((m) => !m)}
              style={muted ? { background: "var(--orange)", borderColor: "var(--orange)", color: "#fff", minHeight: 48 } : { minHeight: 48 }}
            >
              <Icon name="mic" size={20} />
            </motion.button>
            <motion.button type="button" whileTap={{ scale: 0.9 }} className="btn btn-icon btn-soft" aria-label="Captions" aria-pressed={cc} onClick={() => setCc((c) => !c)}
              style={cc ? { background: "var(--ink)", borderColor: "var(--ink)", color: "#fff", minHeight: 48 } : { minHeight: 48 }}>
              CC
            </motion.button>
            <motion.button type="button" whileTap={{ scale: 0.95 }} className="btn btn-soft" style={{ minHeight: 48 }} onClick={() => setPaused((p) => !p)} disabled={phase === "done"}>
              <Icon name={paused ? "play" : "pause"} size={16} /> {paused ? "Resume" : "Pause"}
            </motion.button>
            <motion.button type="button" whileTap={{ scale: 0.95 }} className="btn btn-soft" style={{ minHeight: 48 }} onClick={repeat} disabled={phase === "done" || paused}>
              <Icon name="repeat" size={16} /> Repeat question
            </motion.button>
            <motion.button type="button" whileTap={{ scale: 0.95 }} className="btn btn-soft" style={{ minHeight: 48 }} onClick={skip} disabled={phase === "done" || phase === "thinking" || paused}>
              <Icon name="skip" size={16} /> Skip
            </motion.button>
          </div>

          {/* Self view */}
          <motion.div
            drag
            dragMomentum={false}
            whileDrag={{ scale: 1.04, cursor: "grabbing" }}
            title="Drag to move"
            style={{ position: "absolute", right: 22, bottom: 90, width: 176, height: 118, background: "#EDEDE8", border: "1.5px solid #141414", borderRadius: 12, display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", cursor: "grab" }}
          >
            {camera ? (
              <video ref={videoRef} autoPlay muted playsInline style={{ width: "100%", height: "100%", objectFit: "cover", transform: "scaleX(-1)" }} />
            ) : (
              <motion.span
                animate={phase === "listening" && !paused ? { boxShadow: ["0 0 0 0 rgba(91,76,224,.5)", "0 0 0 10px rgba(91,76,224,0)"] } : {}}
                transition={{ duration: 1.2, repeat: Infinity }}
                style={{ width: 52, height: 52, borderRadius: "50%", background: "var(--purple)", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 600 }}
              >
                YOU
              </motion.span>
            )}
            <span className="mono" style={{ position: "absolute", left: 8, bottom: 8, padding: "2px 7px", background: "#141414", color: "#fff", borderRadius: 5, fontSize: 10, fontWeight: 700 }}>
              {muted ? "MUTED" : "YOU"}
            </span>
          </motion.div>

          {/* Finished overlay */}
          <AnimatePresence>
            {phase === "done" && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                style={{ position: "absolute", inset: 0, borderRadius: 18, background: "rgba(245,245,242,.88)", backdropFilter: "blur(3px)", display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}
              >
                <motion.div
                  className="card card-lg stack"
                  initial={{ scale: 0.8, y: 30, rotate: -2 }}
                  animate={{ scale: 1, y: 0, rotate: 0 }}
                  transition={{ type: "spring", stiffness: 260, damping: 18 }}
                  style={{ padding: 32, maxWidth: 440, alignItems: "center", textAlign: "center", gap: 14, background: "var(--yellow)" }}
                >
                  <div className="h2">that&apos;s a wrap.</div>
                  <p style={{ margin: 0, fontSize: 16, lineHeight: 1.5 }}>
                    {questions.length} questions in {formatClock(elapsed)}. Pip is putting your scorecard together.
                  </p>
                  <button type="button" className="btn btn-dark btn-lg" onClick={finish}>
                    See my scorecard <Icon name="arrow" size={16} />
                  </button>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </section>

        {/* Sidebar */}
        <aside className="stack" style={{ flex: "1 1 340px", minWidth: 0, gap: 16 }}>
          <AnimatePresence mode="wait">
            <motion.div
              key={question?.id}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="card"
              style={{ background: "var(--purple-soft)", boxShadow: "4px 4px 0 #5B4CE0", padding: "16px 18px" }}
            >
              <div className="mono" style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.1em", color: "var(--purple)" }}>
                {question?.resumeRef ? "FROM YOUR RESUME" : "WHAT PIP IS LISTENING FOR"}
              </div>
              <p className="mono" style={{ margin: "8px 0 0", fontSize: 13, lineHeight: 1.55 }}>
                {question?.resumeRef ? `“${question.resumeRef}”` : "A clear situation, what you did, and a result you can measure."}
              </p>
            </motion.div>
          </AnimatePresence>

          <div className="card stack" style={{ flex: 1, padding: 10, minHeight: 480, boxShadow: "none" }}>
            <div role="tablist" style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 6 }}>
              {(["transcript", "notes"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  role="tab"
                  aria-selected={tab === t}
                  onClick={() => setTab(t)}
                  className="pill"
                  style={{ background: "transparent", fontWeight: 600, fontSize: 14, height: 42 }}
                >
                  {tab === t && <motion.span layoutId="tab-bg" className="pill-bg" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
                  <span style={{ color: tab === t ? "#fff" : "#141414", transition: "color .2s" }}>{t === "transcript" ? "Transcript" : "Live notes"}</span>
                </button>
              ))}
            </div>

            {tab === "transcript" ? (
              <div ref={transcriptRef} className="stack" style={{ gap: 14, padding: "14px 10px 4px", fontSize: 14, lineHeight: 1.5, overflowY: "auto", maxHeight: 520 }}>
                {transcript.length === 0 && <p style={{ color: "var(--muted)", margin: 0 }}>The conversation will appear here.</p>}
                <AnimatePresence initial={false}>
                  {transcript.map((l, i) => (
                    <motion.div key={i} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
                      <div className="mono" style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.1em", color: l.who === "pip" ? "var(--purple)" : "var(--muted)" }}>
                        {l.who === "pip" ? "PIP" : "YOU"}
                      </div>
                      <div style={{ marginTop: 3, fontStyle: l.skipped ? "italic" : "normal", color: l.skipped ? "var(--muted)" : undefined }}>{l.text}</div>
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            ) : (
              <motion.div initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.07 } } }} className="stack" style={{ gap: 10, padding: "14px 10px" }}>
                {[
                  { tag: "Strong", text: "Specific problem framing: you named the exact step where users dropped.", bg: "#DDF0E3", fg: "#1F5C38" },
                  { tag: "Watch", text: "Aim for under 2 minutes per answer.", bg: "#FBF0CC", fg: "#6B4E00" },
                  { tag: "Missing", text: "No number yet for your results. Pip may ask a follow-up.", bg: "#FBE3DA", fg: "#8A2E0C" },
                  { tag: "Filler words", text: `“so” and “like” · ${Math.max(0, transcript.filter((l) => l.who === "you").length * 2)} so far`, bg: "#EFEFEA", fg: "#141414" },
                ].map((n) => (
                  <motion.div key={n.tag} variants={{ hidden: { opacity: 0, x: 16 }, show: { opacity: 1, x: 0 } }} style={{ padding: "12px 14px", borderRadius: 12, background: n.bg, color: n.fg }}>
                    <div className="mono" style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.1em", textTransform: "uppercase" }}>{n.tag}</div>
                    <div style={{ marginTop: 4, fontSize: 14, lineHeight: 1.45 }}>{n.text}</div>
                  </motion.div>
                ))}
              </motion.div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
