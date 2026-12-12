"use client";

import { motion } from "motion/react";

/*
 * Pip, the interviewer: a pixel face with a headset.
 * Y face · K eyes/mouth · P cheeks · H headset · M mic
 */
const FACE = [
  ".....HHHHHH.....",
  "...HH......HH...",
  "..H...YYYY...H..",
  "..H.YYYYYYYY.H..",
  ".HHYYYYYYYYYYHH.",
  ".HHYYKKYYKKYYHH.",
  ".HHYYKKYYKKYYHH.",
  ".HHYYYYYYYYYYHH.",
  "..HYPPYYYYPPYY..",
  "...HYYKKKKYYY...",
  "....MYYYYYYY....",
  ".....YYYYYY.....",
];
const COLORS: Record<string, string> = { Y: "#F2CF6B", K: "#141414", P: "#E0603A", H: "#5B4CE0", M: "#141414" };

export type PipMood = "idle" | "listening" | "thinking";

interface PipProps {
  cell?: number;
  talking?: boolean;
  mood?: PipMood;
  label?: string;
}

export function Pip({ cell = 16, talking = false, mood = "idle", label = "Pip, your AI interviewer" }: PipProps) {
  return (
    <motion.div
      role="img"
      aria-label={label}
      className="pip"
      data-talking={talking}
      data-mood={mood}
      style={{ gridTemplateColumns: `repeat(16, ${cell}px)` }}
      animate={talking ? { y: [0, -4, 0], rotate: [0, -1.5, 0, 1.5, 0] } : mood === "thinking" ? { rotate: -4, y: 0 } : { y: 0, rotate: 0 }}
      transition={talking ? { duration: 0.9, repeat: Infinity, ease: "easeInOut" } : { type: "spring", stiffness: 200, damping: 14 }}
    >
      {FACE.flatMap((row, y) =>
        row.split("").map((ch, x) => {
          const color = COLORS[ch];
          const cls = ch === "K" && y < 8 ? "cell eye" : ch === "K" && y >= 8 ? "cell mouth" : "cell";
          return (
            <span
              key={`${x}-${y}`}
              className={cls}
              style={{
                width: cell,
                height: cell,
                background: color,
                border: color ? "1px solid rgba(20,20,20,.35)" : undefined,
              }}
            />
          );
        }),
      )}
    </motion.div>
  );
}
