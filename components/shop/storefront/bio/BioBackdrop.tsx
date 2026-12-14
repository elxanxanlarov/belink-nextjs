import type { CSSProperties } from "react";
import Image from "next/image";
import { themeIcon } from "@/data/bioThemes";
import type { BioEffect, BioMotif } from "@/types";

// Stikerlərin yerləşməsi kənarlara yaxındır ki, mərkəzdəki profil və linklər açıq qalsın.
const SLOTS = [
  { x: -6, y: 4, s: 96, r: -12, d: 7.5, delay: 0 },
  { x: 79, y: 2, s: 82, r: 14, d: 8.5, delay: -2 },
  { x: 86, y: 31, s: 64, r: -8, d: 6.5, delay: -4 },
  { x: -8, y: 41, s: 74, r: 10, d: 9, delay: -1 },
  { x: 82, y: 62, s: 90, r: -14, d: 7, delay: -3 },
  { x: -5, y: 77, s: 86, r: 8, d: 8, delay: -5 },
  { x: 66, y: 88, s: 62, r: 12, d: 6, delay: -2.5 },
  { x: 24, y: 92, s: 54, r: -6, d: 7, delay: -6 },
];

// Hissəciklər üçün sabit (hidrasiyada eyni qalan) psevdo-təsadüfi dəyərlər.
const SEEDS = Array.from({ length: 22 }, (_, i) => ({
  x: (i * 37 + 11) % 100,
  y: (i * 53 + 7) % 92,
  sz: 10 + ((i * 7) % 12),
  sway: (i % 2 ? 1 : -1) * (24 + ((i * 11) % 46)),
  phase: (i * 1.73) % 1,
}));

const TIMING: Record<BioEffect, [min: number, spread: number]> = {
  petals: [11, 8],
  leaves: [12, 8],
  hearts: [9, 7],
  bubbles: [10, 7],
  stars: [2.6, 3],
  sparkles: [2.4, 2.6],
  pixels: [1.8, 2.4],
  streaks: [2.4, 2.6],
};

const PARTICLE_CLASS: Record<BioEffect, string> = {
  petals: "bio-p-petal",
  leaves: "bio-p-leaf",
  hearts: "bio-p-heart",
  bubbles: "bio-p-bubble",
  stars: "bio-p-star",
  sparkles: "bio-p-sparkle",
  pixels: "bio-p-pixel",
  streaks: "bio-p-streak",
};

const GLYPH: Partial<Record<BioEffect, string>> = { hearts: "♥", sparkles: "✦" };

interface BioBackdropProps {
  motif: BioMotif;
  /** Tam səhifədə fon ekrana bərkidilir; kartlarda konteynerin içində qalır. */
  fixed?: boolean;
  /** Kiçik önbaxış: daha az stiker və hissəcik. */
  mini?: boolean;
}

/** Temanın animasiyalı fonu: işıq kürələri, əlavə qat, hissəciklər və 3D stikerlər. */
export default function BioBackdrop({ motif, fixed = false, mini = false }: BioBackdropProps) {
  const slots = mini ? SLOTS.slice(0, 6) : SLOTS;
  const perEffect = Math.ceil((mini ? 7 : 20) / motif.effects.length);

  return (
    <div aria-hidden="true" className={`bio-backdrop ${fixed ? "is-fixed" : ""} ${mini ? "is-mini" : ""}`}>
      <div className="bio-orb" style={{ width: "70%", aspectRatio: "1", left: "-20%", top: "-12%" }} />
      <div
        className="bio-orb"
        style={{ width: "60%", aspectRatio: "1", right: "-18%", bottom: "4%", animationDelay: "-8s" }}
      />

      {motif.overlay === "grid" && <div className="bio-grid" />}
      {motif.overlay === "veins" && <div className="bio-veins" />}
      {motif.overlay === "moon" && <div className="bio-moon" />}

      {motif.effects.flatMap((effect, e) =>
        SEEDS.slice(e * 3, e * 3 + perEffect).map((seed, i) => {
          const [min, spread] = TIMING[effect];
          const duration = min + seed.phase * spread;
          const style = {
            "--x": `${seed.x}%`,
            "--y": `${seed.y}%`,
            "--sz": `${seed.sz}px`,
            "--sway": `${seed.sway}px`,
            "--d": `${duration.toFixed(2)}s`,
            "--delay": `${(-duration * ((i * 0.37 + seed.phase) % 1)).toFixed(2)}s`,
          } as CSSProperties;
          return (
            <span key={`${effect}-${i}`} className={`bio-p ${PARTICLE_CLASS[effect]}`} style={style}>
              {GLYPH[effect]}
            </span>
          );
        })
      )}

      {slots.map((slot, i) => {
        const sticker = motif.stickers[i % motif.stickers.length];
        const style = {
          left: `${slot.x}%`,
          top: `${slot.y}%`,
          "--s": `${slot.s}px`,
          "--r": `${slot.r}deg`,
          "--d": `${slot.d}s`,
          "--delay": `${slot.delay}s`,
        } as CSSProperties;
        return (
          <Image
            key={i}
            src={themeIcon(sticker)}
            alt=""
            width={256}
            height={256}
            draggable={false}
            className={`bio-sticker ${motif.flutter && sticker === "butterfly" ? "is-flutter" : ""}`}
            style={style}
          />
        );
      })}
    </div>
  );
}
