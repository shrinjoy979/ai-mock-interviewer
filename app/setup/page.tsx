"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { PixelBlob } from "@/components/PixelBlob";
import { Pip } from "@/components/Pip";
import { Icon, Pills, rise, stagger } from "@/components/ui";
import { useAudioLevel } from "@/lib/hooks";
import { getCamera, playTestSound, requestMic, startCamera, stopCamera } from "@/lib/media";
import { questionCount } from "@/lib/questions";
import { resumeName, useInterview } from "@/lib/store";
import type { InterviewLength, InterviewType, InterviewerStyle } from "@/lib/types";

type MicStatus = "idle" | "asking" | "ok" | "denied" | "unsupported" | "demo";

export default function SetupPage() {
  const router = useRouter();
  const { resume, settings, updateSettings } = useInterview();
  const [mic, setMic] = useState<MicStatus>("idle");
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [camOn, setCamOn] = useState(false);
  const [playing, setPlaying] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const level = useAudioLevel(stream, mic === "ok");

  async function allowMic() {
    setMic("asking");
    const res = await requestMic();
    if (res.ok) {
      setStream(res.stream);
      setMic("ok");
    } else setMic(res.reason);
  }

  async function toggleCamera() {
    if (camOn) {
      stopCamera();
      setCamOn(false);
      return;
    }
    const s = await startCamera();
    setCamOn(!!s);
  }

  useEffect(() => {
    if (camOn && videoRef.current) videoRef.current.srcObject = getCamera();
  }, [camOn]);

  function testSound() {
    playTestSound();
    setPlaying(true);
    setTimeout(() => setPlaying(false), 700);
  }

  const ready = mic === "ok" || mic === "demo";
  const count = questionCount(settings.length);
  const micBorder = ready ? "var(--ink)" : "var(--orange)";

  return (
    <div className="page">
      <PixelBlob cols={14} rows={11} seed={44} base="#F2CF6B" accents={["#5B4CE0", "#D98BB8"]} fill={0.6} style={{ right: 30, top: 110 }} />
      <PixelBlob cols={7} rows={12} seed={9} base="#F2CF6B" accents={["#141414"]} fill={0.85} delay={0.4} style={{ left: 10, bottom: 60 }} />

      <motion.div className="container" variants={stagger} initial="hidden" animate="show">
        <div className="row between">
          <Link href="/" className="btn btn-ghost"><Icon name="back" size={16} /> Back</Link>
          <span className="chip" style={{ background: "var(--purple)", color: "#fff", padding: "8px 16px" }}>
            <Icon name="check" size={14} stroke={3} /> 1 interview credit
          </span>
        </div>

        <motion.div variants={rise} className="eyebrow" style={{ marginTop: 36, color: "var(--purple)" }}>Mock interview · setup</motion.div>
        <motion.h1 variants={rise} className="h1" style={{ maxWidth: 820 }}>quick check before we start.</motion.h1>
        <motion.p variants={rise} className="lead">
          Pip will talk with you out loud and ask questions based on {resumeName(resume)}. Make sure it can hear you.
        </motion.p>

        <div className="row" style={{ gap: 24, marginTop: 36, alignItems: "flex-start" }}>
          <motion.div variants={stagger} className="stack" style={{ flex: "999 1 560px", minWidth: 0, gap: 16 }}>
            {/* Microphone */}
            <motion.div
              variants={rise}
              className="card row"
              style={{
                padding: "18px 20px",
                gap: 16,
                borderColor: micBorder,
                boxShadow: `3px 4px 0 ${ready ? "#141414" : "#E0603A"}`,
                transition: "border-color .3s, box-shadow .3s",
              }}
            >
              <motion.span
                animate={{ backgroundColor: ready ? "#DDF0E3" : "#141414", color: ready ? "#1F5C38" : "#ffffff" }}
                style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 44, height: 44, borderRadius: 10 }}
              >
                <Icon name="mic" size={20} />
              </motion.span>
              <div style={{ flex: "1 1 220px", minWidth: 0 }}>
                <div className="row" style={{ gap: 8, fontWeight: 600, fontSize: 17 }}>
                  Microphone <span className="mono" style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.08em", color: "var(--orange-ink)" }}>REQUIRED</span>
                </div>
                <AnimatePresence mode="wait">
                  <motion.div key={mic} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} style={{ marginTop: 2, fontSize: 14, color: ready ? "var(--green)" : mic === "denied" || mic === "unsupported" ? "var(--orange-ink)" : "var(--muted)", fontWeight: ready ? 500 : 400 }}>
                    {mic === "ok" && "Working. Say something to see the level move."}
                    {mic === "demo" && "Demo mode: Pip will simulate your answers."}
                    {mic === "idle" && "Pip needs to hear your answers. Your browser will ask for permission."}
                    {mic === "asking" && "Waiting for your browser's permission…"}
                    {mic === "denied" && "Access was blocked. Allow the mic in your browser's address bar, then try again."}
                    {mic === "unsupported" && "This browser can't share a mic here. Use HTTPS or localhost."}
                  </motion.div>
                </AnimatePresence>
              </div>
              {mic === "ok" ? (
                <div role="img" aria-label="Microphone input level" style={{ display: "flex", alignItems: "flex-end", gap: 3, height: 28 }}>
                  {Array.from({ length: 12 }, (_, i) => (
                    <motion.span
                      key={i}
                      animate={{ height: 5 + (i + 1) * 2, backgroundColor: level * 14 > i ? "#2E7D4F" : "#d4d4ce" }}
                      transition={{ duration: 0.08 }}
                      style={{ width: 4, borderRadius: 2 }}
                    />
                  ))}
                </div>
              ) : mic !== "demo" ? (
                <button type="button" className="btn btn-dark" onClick={allowMic} disabled={mic === "asking"}>
                  {mic === "denied" ? "Try again" : "Allow microphone"}
                </button>
              ) : null}
            </motion.div>

            {/* Speakers */}
            <motion.div variants={rise} className="card row" style={{ padding: "18px 20px", gap: 16 }}>
              <motion.span
                animate={playing ? { scale: [1, 1.15, 1, 1.15, 1] } : { scale: 1 }}
                transition={{ duration: 0.6 }}
                style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 44, height: 44, borderRadius: 10, background: "var(--soft)" }}
              >
                <Icon name="speaker" size={20} />
              </motion.span>
              <div style={{ flex: "1 1 220px" }}>
                <div style={{ fontWeight: 600, fontSize: 17 }}>Speakers or headphones</div>
                <div style={{ marginTop: 2, fontSize: 14, color: "var(--muted)" }}>Play a quick sound to check your volume.</div>
              </div>
              <button type="button" className="btn btn-ghost" onClick={testSound}>Play test sound</button>
            </motion.div>

            {/* Camera */}
            <motion.div variants={rise} className="card" style={{ padding: "18px 20px" }}>
              <div className="row" style={{ gap: 16 }}>
                <span style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 44, height: 44, borderRadius: 10, background: "var(--soft)" }}>
                  <Icon name="camera" size={20} />
                </span>
                <div style={{ flex: "1 1 220px" }}>
                  <div className="row" style={{ gap: 8, fontWeight: 600, fontSize: 17 }}>
                    Camera <span className="mono" style={{ fontSize: 10, letterSpacing: "0.08em", color: "var(--muted)" }}>OPTIONAL</span>
                  </div>
                  <div style={{ marginTop: 2, fontSize: 14, color: "var(--muted)" }}>Only you see your video. It helps you practise eye contact.</div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={camOn}
                  aria-label="Camera"
                  onClick={toggleCamera}
                  style={{ position: "relative", width: 60, height: 34, borderRadius: 999, cursor: "pointer", padding: 0, border: "1.5px solid #141414", background: camOn ? "var(--purple)" : "var(--soft)", transition: "background .2s" }}
                >
                  <motion.span
                    layout
                    transition={{ type: "spring", stiffness: 600, damping: 30 }}
                    style={{ position: "absolute", top: 3, left: camOn ? 29 : 3, width: 25, height: 25, borderRadius: "50%", background: "#fff", border: "1.5px solid #141414" }}
                  />
                </button>
              </div>
              <AnimatePresence>
                {camOn && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} style={{ overflow: "hidden" }}>
                    <video ref={videoRef} autoPlay muted playsInline style={{ marginTop: 14, width: 240, aspectRatio: "4 / 3", objectFit: "cover", borderRadius: 12, border: "1.5px solid #141414", transform: "scaleX(-1)", background: "#EDEDE8" }} />
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>

            {/* Settings */}
            <motion.div variants={rise} className="card stack" style={{ padding: 22, gap: 18 }}>
              <div className="label">Interview settings</div>
              <div className="row" style={{ gap: 14, alignItems: "stretch" }}>
                <label className="field">
                  Role you&apos;re interviewing for
                  <input className="input" value={settings.role} onChange={(e) => updateSettings({ role: e.target.value })} />
                </label>
                <label className="field" style={{ flex: "1 1 200px" }}>
                  Company <span style={{ color: "var(--muted)" }}>(optional)</span>
                  <input className="input soft" value={settings.company} onChange={(e) => updateSettings({ company: e.target.value })} placeholder="e.g. a fintech startup" />
                </label>
                <label className="field" style={{ flex: "1 1 200px" }}>
                  Seniority
                  <input className="input" value={settings.seniority} onChange={(e) => updateSettings({ seniority: e.target.value })} />
                </label>
              </div>
              <Pills<InterviewType>
                label="Interview type"
                value={settings.type}
                onChange={(type) => updateSettings({ type })}
                options={[
                  { value: "behavioral", label: "Behavioral" },
                  { value: "portfolio", label: "Portfolio" },
                  { value: "technical", label: "Problem solving" },
                  { value: "mixed", label: "Mixed" },
                ]}
              />
              <div className="row" style={{ gap: 18, alignItems: "flex-start" }}>
                <div style={{ flex: "1 1 240px" }}>
                  <Pills<InterviewLength>
                    label="Length"
                    value={settings.length}
                    onChange={(length) => updateSettings({ length })}
                    options={[{ value: 15, label: "15 min" }, { value: 30, label: "30 min" }, { value: 45, label: "45 min" }]}
                  />
                </div>
                <div style={{ flex: "1 1 240px" }}>
                  <Pills<InterviewerStyle>
                    label="Interviewer style"
                    value={settings.style}
                    onChange={(style) => updateSettings({ style })}
                    options={[{ value: "friendly", label: "Friendly" }, { value: "realistic", label: "Realistic" }, { value: "tough", label: "Tough" }]}
                  />
                </div>
              </div>
            </motion.div>
          </motion.div>

          {/* Interviewer card */}
          <motion.aside
            variants={rise}
            className="card stack"
            style={{ flex: "1 1 340px", minWidth: 0, borderRadius: 20, boxShadow: "6px 6px 0 #5B4CE0", padding: "28px 24px", alignItems: "center", gap: 18, position: "sticky", top: 24 }}
          >
            <Pip talking={playing} mood={mic === "ok" && level > 0.15 ? "listening" : "idle"} />
            <div style={{ textAlign: "center" }}>
              <div style={{ fontFamily: "var(--font-display)", fontWeight: 700, fontSize: 26, letterSpacing: "-0.02em" }}>Pip</div>
              <div style={{ fontSize: 14, color: "var(--muted)" }}>
                your interviewer ·{" "}
                <AnimatePresence mode="wait">
                  <motion.span key={settings.style} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} style={{ display: "inline-block" }}>
                    {settings.style}
                  </motion.span>
                </AnimatePresence>
              </div>
            </div>
            <ol style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: 12, width: "100%", fontSize: 15, lineHeight: 1.45 }}>
              <li style={{ display: "flex", gap: 12 }}>
                <span className="mono" style={{ fontWeight: 700, fontSize: 12, lineHeight: "22px", color: "var(--purple)" }}>01</span>
                <span>
                  About{" "}
                  <motion.strong key={count} initial={{ scale: 1.6, color: "#5B4CE0" }} animate={{ scale: 1, color: "#141414" }} style={{ display: "inline-block" }}>
                    {count}
                  </motion.strong>{" "}
                  questions over {settings.length} min, drawn from your resume
                </span>
              </li>
              <li style={{ display: "flex", gap: 12 }}>
                <span className="mono" style={{ fontWeight: 700, fontSize: 12, lineHeight: "22px", color: "var(--purple)" }}>02</span>
                <span>Answer out loud, just like a real call. Pause anytime.</span>
              </li>
              <li style={{ display: "flex", gap: 12 }}>
                <span className="mono" style={{ fontWeight: 700, fontSize: 12, lineHeight: "22px", color: "var(--purple)" }}>03</span>
                <span>Get a scorecard and feedback on every answer at the end</span>
              </li>
            </ol>
            <button
              type="button"
              className={`btn btn-lg ${ready ? "btn-dark" : "btn-muted"}`}
              disabled={!ready}
              style={{ width: "100%" }}
              onClick={() => router.push("/interview")}
            >
              {ready ? (<>Start interview <Icon name="arrow" size={16} /></>) : "Allow your mic to start"}
            </button>
            {!ready && (
              <button type="button" className="link-btn" style={{ fontSize: 13 }} onClick={() => setMic("demo")}>
                No mic? Continue in demo mode
              </button>
            )}
            <div style={{ fontSize: 12, color: "#5f5f5a", textAlign: "center" }}>Audio is only used to run and score this interview.</div>
          </motion.aside>
        </div>
      </motion.div>
    </div>
  );
}
