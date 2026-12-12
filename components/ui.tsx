"use client";

import Link from "next/link";
import { motion, useInView } from "motion/react";
import { useId, useRef } from "react";
import type { CSSProperties, ReactNode } from "react";

/* ---------- Logo ---------- */
export function Logo() {
  const colors = ["#F2CF6B", "#E0603A", "#F2CF6B", "#5B4CE0", "#F2CF6B", "#F2CF6B"];
  return (
    <Link href="/" style={{ display: "flex", alignItems: "center", gap: 10, textDecoration: "none" }}>
      <motion.span
        aria-hidden="true"
        style={{ display: "grid", gridTemplateColumns: "repeat(3, 9px)", gap: 2 }}
        whileHover="hover"
      >
        {colors.map((c, i) => (
          <motion.span
            key={i}
            variants={{ hover: { rotate: 90, transition: { delay: i * 0.04 } } }}
            style={{ width: 9, height: 9, background: c, border: "1px solid #141414" }}
          />
        ))}
      </motion.span>
      <span style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontSize: 22, letterSpacing: "-0.03em" }}>
        hotseat
      </span>
    </Link>
  );
}

/* ---------- Segmented pills with a sliding highlight ---------- */
interface PillsProps<T extends string | number> {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}

export function Pills<T extends string | number>({ label, options, value, onChange }: PillsProps<T>) {
  const id = useId();
  return (
    <div>
      <div id={id} style={{ fontSize: 14, color: "var(--muted-2)", marginBottom: 8 }}>
        {label}
      </div>
      <div
        role="radiogroup"
        aria-labelledby={id}
        className="pills"
        style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
      >
        {options.map((o) => {
          const on = o.value === value;
          return (
            <button
              key={String(o.value)}
              type="button"
              role="radio"
              aria-checked={on}
              className="pill"
              onClick={() => onChange(o.value)}
            >
              {on && (
                <motion.span
                  layoutId={`pill-${id}`}
                  className="pill-bg"
                  transition={{ type: "spring", stiffness: 420, damping: 34 }}
                />
              )}
              {o.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ---------- Pixel meter (score bar made of tiles) ---------- */
interface MeterProps {
  value: number;
  total?: number;
  size?: number;
  height?: number;
  on?: string;
  off?: string;
  stretch?: boolean;
}

export function PixelMeter({ value, total = 10, size = 18, height, on = "#E0603A", off = "#fff", stretch }: MeterProps) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  return (
    <div ref={ref} aria-hidden="true" style={{ display: "flex", gap: stretch ? 3 : 4 }}>
      {Array.from({ length: total }, (_, i) => (
        <motion.span
          key={i}
          initial={{ scaleY: 0.2, opacity: 0 }}
          animate={inView ? { scaleY: 1, opacity: 1, backgroundColor: i < value ? on : off } : {}}
          transition={{ delay: i * 0.06, type: "spring", stiffness: 500, damping: 22 }}
          style={{
            flex: stretch ? 1 : `0 0 ${size}px`,
            height: height ?? size,
            border: "1px solid #141414",
            backgroundColor: off,
          }}
        />
      ))}
    </div>
  );
}

/* ---------- Waveform ---------- */
interface WaveProps {
  bars?: number;
  /** 0–1 live level; when undefined the bars animate on their own. */
  level?: number;
  active: boolean;
  color?: string;
}

export function Waveform({ bars = 36, level, active, color = "#5B4CE0" }: WaveProps) {
  const auto = active && level === undefined;
  return (
    <div className={`wave${auto ? " auto" : ""}`} aria-hidden="true">
      {Array.from({ length: bars }, (_, i) => {
        const shape = 0.35 + 0.65 * Math.abs(Math.sin(i * 0.55) * Math.cos(i * 0.21));
        const style: CSSProperties = {
          background: active ? color : "#c9c9c3",
          animationDelay: `${(i % 9) * -0.11}s`,
          animationDuration: `${0.6 + (i % 5) * 0.12}s`,
        };
        if (!auto) style.transform = `scaleY(${active && level !== undefined ? Math.max(0.12, level * shape * 1.6) : 0.12})`;
        return <span key={i} style={style} />;
      })}
    </div>
  );
}

/* ---------- Stagger helpers ---------- */
export const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08, delayChildren: 0.05 } },
};
export const rise = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { duration: 0.55, ease: [0.16, 1, 0.3, 1] as const } },
};

/* ---------- Icons (stroke SVG) ---------- */
type IconName =
  | "upload" | "arrow" | "back" | "history" | "chevron" | "check" | "mic" | "speaker" | "camera"
  | "close" | "pause" | "play" | "download" | "repeat" | "skip" | "share"
  | "flame" | "sparkle" | "lock" | "arrowUpRight" | "copy";

const PATHS: Record<IconName, ReactNode> = {
  upload: (<><path d="M12 15V3" /><path d="m7 8 5-5 5 5" /><path d="M5 15v4a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4" /></>),
  arrow: (<><path d="M5 12h14" /><path d="m13 6 6 6-6 6" /></>),
  back: <path d="m15 18-6-6 6-6" />,
  history: (<><path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5" /><path d="M12 7v5l3 2" /></>),
  chevron: <path d="m6 9 6 6 6-6" />,
  check: <path d="m5 12 5 5L20 7" />,
  mic: (<><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0" /><path d="M12 18v3" /></>),
  speaker: (<><path d="M11 5 6 9H2v6h4l5 4z" /><path d="M15.5 8.5a5 5 0 0 1 0 7" /><path d="M19 5a10 10 0 0 1 0 14" /></>),
  camera: (<><rect x="2" y="6" width="14" height="12" rx="2" /><path d="m16 10 6-3v10l-6-3z" /></>),
  close: (<><path d="M18 6 6 18" /><path d="m6 6 12 12" /></>),
  pause: (<><path d="M8 5v14" /><path d="M16 5v14" /></>),
  play: <path d="M7 4l13 8-13 8z" />,
  download: (<><path d="M12 3v12" /><path d="m7 10 5 5 5-5" /><path d="M5 21h14" /></>),
  repeat: (<><path d="M17 2l4 4-4 4" /><path d="M3 11V9a3 3 0 0 1 3-3h15" /><path d="M7 22l-4-4 4-4" /><path d="M21 13v2a3 3 0 0 1-3 3H3" /></>),
  skip: (<><path d="m5 4 10 8-10 8z" /><path d="M19 5v14" /></>),
  share: (<><path d="M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7" /><path d="m16 6-4-4-4 4" /><path d="M12 2v13" /></>),
  flame: <path d="M12 3c.5 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2.2 1.2-3.6 2.4-4.6.3 1.5 1 2.4 2 2.6-.6-2.8-.2-5.6.6-8z" />,
  sparkle: (<><path d="M12 3v4" /><path d="M12 17v4" /><path d="M3 12h4" /><path d="M17 12h4" /><path d="m5.6 5.6 2.8 2.8" /><path d="m15.6 15.6 2.8 2.8" /><path d="m5.6 18.4 2.8-2.8" /><path d="m15.6 8.4 2.8-2.8" /></>),
  lock: (<><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></>),
  arrowUpRight: (<><path d="M7 17 17 7" /><path d="M8 7h9v9" /></>),
  copy: (<><rect x="9" y="9" width="12" height="12" rx="2" /><path d="M5 15V5a2 2 0 0 1 2-2h10" /></>),
};

export function Icon({ name, size = 18, stroke = 2 }: { name: IconName; size?: number; stroke?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {PATHS[name]}
    </svg>
  );
}

/* ---------- Page wrapper ---------- */
export function FileChip({ name }: { name: string }) {
  const ext = name.split(".").pop()?.toUpperCase() ?? "PDF";
  return (
    <span className="file-chip">
      <span className="tag">{ext}</span>
      {name}
    </span>
  );
}
