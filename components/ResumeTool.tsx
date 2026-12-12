"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Pip } from "@/components/Pip";
import { FileChip, Icon } from "@/components/ui";
import { resumeName, useInterview } from "@/lib/store";

/** Back link + current file, shared by the roast and improve pages. */
export function ToolHeader() {
  const { resume } = useInterview();
  return (
    <div className="row between no-print">
      <Link href="/" className="btn btn-ghost"><Icon name="back" size={16} /> Back</Link>
      <FileChip name={resumeName(resume)} />
    </div>
  );
}

/**
 * Fake "Pip is reading" phase. Returns true once done.
 * Replace the timer with the real request when you wire up a backend.
 */
export function useAnalysis(ms = 2400): boolean {
  const [done, setDone] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setDone(true), ms);
    return () => clearTimeout(id);
  }, [ms]);
  return done;
}

/** Sends people without a resume back to the upload page. */
export function useRequireResume() {
  const router = useRouter();
  const { resume } = useInterview();
  const [checked, setChecked] = useState(false);
  useEffect(() => {
    // Give the store one tick to hydrate from sessionStorage.
    const id = setTimeout(() => setChecked(true), 50);
    return () => clearTimeout(id);
  }, []);
  useEffect(() => {
    if (checked && !resume) router.replace("/");
  }, [checked, resume, router]);
}

export function Analyzing({ lines, accent }: { lines: string[]; accent: string }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setI((n) => Math.min(n + 1, lines.length - 1)), 700);
    return () => clearInterval(id);
  }, [lines.length]);
  return (
    <motion.div
      key="analyzing"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -16, transition: { duration: 0.2 } }}
      className="card card-lg stack"
      style={{ alignItems: "center", gap: 18, maxWidth: 520, margin: "48px auto 0", padding: "36px 28px", boxShadow: `6px 6px 0 ${accent}` }}
      role="status"
      aria-live="polite"
    >
      <Pip mood="thinking" />
      <AnimatePresence mode="wait">
        <motion.div
          key={i}
          className="mono"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          style={{ fontSize: 14, color: "var(--muted-2)" }}
        >
          {lines[i]}
        </motion.div>
      </AnimatePresence>
      <span style={{ width: "100%", maxWidth: 280, height: 6, borderRadius: 3, background: "var(--soft)", overflow: "hidden" }}>
        <motion.span
          style={{ display: "block", height: "100%", background: accent }}
          initial={{ width: "0%" }}
          animate={{ width: "100%" }}
          transition={{ duration: (lines.length * 0.7), ease: "easeInOut" }}
        />
      </span>
    </motion.div>
  );
}

export function NextSteps({
  title,
  body,
  primary,
}: {
  title: string;
  body: string;
  primary: { href: string; label: string; icon: "sparkle" | "flame" };
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      className="card card-lg row between no-print"
      style={{ marginTop: 40, gap: 18, padding: "24px 28px", borderRadius: 20 }}
    >
      <div>
        <div style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 30, letterSpacing: "-0.03em" }}>{title}</div>
        <div style={{ marginTop: 4, fontSize: 15, color: "#4a4a45" }}>{body}</div>
      </div>
      <div className="row">
        <Link href={primary.href} className="btn btn-lg btn-ghost">
          <Icon name={primary.icon} size={16} /> {primary.label}
        </Link>
        <Link href="/setup" className="btn btn-purple btn-lg">
          <Icon name="mic" size={16} /> AI interview <Icon name="arrow" size={16} />
        </Link>
      </div>
    </motion.div>
  );
}
