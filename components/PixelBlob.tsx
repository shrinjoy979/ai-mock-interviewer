import type { CSSProperties } from "react";

export interface PixelBlobProps {
  cols: number;
  rows: number;
  seed: number;
  base: string;
  accents?: string[];
  /** 0–1: how many cells inside the shape become solid tiles. */
  fill?: number;
  /** Seconds before the first tile pops in. */
  delay?: number;
  style?: CSSProperties;
  /** Hide on screens narrower than 1320px, where it would crowd the headline. */
  wideOnly?: boolean;
}

type Cell = { kind: "tile" | "ghost" | "empty"; ch: string; color?: string; delay: number; twinkle?: boolean };

const CHARS = "tSx%o;:tts";

function rng(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function makeCells({ cols, rows, seed, base, accents = [], fill = 0.9, delay = 0 }: PixelBlobProps): Cell[] {
  const r = rng(seed);
  const cx = (cols - 1) / 2;
  const cy = (rows - 1) / 2;
  const cells: Cell[] = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const dx = (x - cx) / (cols / 2);
      const dy = (y - cy) / (rows / 2);
      const dist = Math.sqrt(dx * dx + dy * dy);
      const d = dist + (r() - 0.5) * 0.35;
      const ch = CHARS[Math.floor(r() * CHARS.length)];
      // Tiles ripple outwards from the centre.
      const cellDelay = delay + dist * 0.55 + r() * 0.15;
      if (d < 0.8 && r() < fill) {
        const accent = accents.length > 0 && r() < 0.08;
        cells.push({
          kind: "tile",
          ch,
          color: accent ? accents[Math.floor(r() * accents.length)] : base,
          delay: cellDelay,
          twinkle: accent,
        });
      } else if (d < 1.05 && r() < 0.45) {
        cells.push({ kind: "ghost", ch, delay: cellDelay + 0.2 });
      } else {
        cells.push({ kind: "empty", ch: "", delay: 0 });
      }
    }
  }
  return cells;
}

/** Decorative cluster of typewriter-style pixel tiles that pops in and drifts. */
export function PixelBlob(props: PixelBlobProps) {
  const cells = makeCells(props);
  return (
    <div
      className={props.wideOnly ? "blob wide-only" : "blob"}
      aria-hidden="true"
      style={{ gridTemplateColumns: `repeat(${props.cols}, 14px)`, animationDelay: `${-props.seed % 9}s`, ...props.style }}
    >
      {cells.map((c, i) =>
        c.kind === "empty" ? (
          <span key={i} className="px" />
        ) : (
          <span
            key={i}
            className={`px ${c.kind}${c.twinkle ? " twinkle" : ""}`}
            style={{ background: c.color, animationDelay: c.twinkle ? `${c.delay}s, ${c.delay + 2}s` : `${c.delay}s` }}
          >
            {c.ch}
          </span>
        ),
      )}
    </div>
  );
}
