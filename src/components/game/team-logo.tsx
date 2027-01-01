import { memo, useMemo } from "react";
import { teamOf } from "@/game/teams";
import { shownSchoolField } from "@/game/era-labels";

type Props = {
  teamId: string;
  size?: number;
  era?: number | null;
  className?: string;
};

const SHAPES = ["shield", "circle", "diamond", "pennant", "hex", "block", "badge", "crest"] as const;

const GLYPHS: Record<string, string> = {
  oak: "M12 22 V14 M8 14 Q12 6 16 14",
  tree: "M12 22 V12 M7 12 Q12 4 17 12",
  spire: "M12 22 V6 L9 10 L12 6 L15 10",
  tower: "M9 22 V10 H15 V22 M10 14 H14",
  peak: "M4 20 L12 6 L20 20 Z",
  mountain: "M3 20 L9 10 L12 16 L16 8 L21 20 Z",
  wave: "M4 14 Q8 10 12 14 T20 14",
  star: "M12 4 L14 10 L20 10 L15 14 L17 20 L12 16 L7 20 L9 14 L4 10 L10 10 Z",
  bolt: "M13 3 L8 13 H12 L11 21 L16 11 H12 Z",
  flame: "M12 4 Q16 10 14 16 Q12 20 10 16 Q8 10 12 4",
  wing: "M4 16 Q12 6 20 16",
  anchor: "M12 4 V20 M8 18 Q12 22 16 18 M8 10 H16",
  crown: "M4 16 L8 8 L12 14 L16 8 L20 16 Z",
  arrow: "M12 20 V6 M8 10 L12 6 L16 10",
  shield: "M12 4 L18 8 V14 Q12 20 6 14 V8 Z",
  paw: "M12 16 Q16 12 16 18 Q12 22 8 18 Q8 12 12 16 M9 8 Q10 6 11 8 M15 8 Q14 6 13 8",
  horn: "M8 18 Q12 6 16 18",
  key: "M10 8 A4 4 0 1 1 10 16 L18 16 L18 12",
  lion: "M8 16 Q12 8 16 16 M10 12 H14",
  eagle: "M4 14 Q12 6 20 14 M12 8 V18",
  wolf: "M8 8 L12 16 L16 8 M10 18 H14",
  bear: "M9 8 Q12 4 15 8 V18 H9 Z",
};

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function lighten(hex: string, amt: number): string {
  const n = parseInt(hex.replace("#", ""), 16);
  const r = Math.min(255, ((n >> 16) & 255) + amt);
  const g = Math.min(255, ((n >> 8) & 255) + amt);
  const b = Math.min(255, (n & 255) + amt);
  return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, "0")}`;
}

function isDark(hex: string): boolean {
  const n = parseInt(hex.replace("#", ""), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return (r * 299 + g * 587 + b * 114) / 1000 < 80;
}

function glyphFor(mascot: string, h: number): string | null {
  const m = mascot.toLowerCase();
  for (const [key, path] of Object.entries(GLYPHS)) {
    if (m.includes(key)) return path;
  }
  return h % 3 === 0 ? null : null;
}

function shapePath(shape: string): string {
  switch (shape) {
    case "circle": return "M12 2 A10 10 0 1 1 11.9 2 Z";
    case "diamond": return "M12 2 L22 12 L12 22 L2 12 Z";
    case "pennant": return "M4 2 H20 L16 12 L20 22 H4 Z";
    case "hex": return "M12 2 L20 7 L20 17 L12 22 L4 17 L4 7 Z";
    case "block": return "M4 4 H20 V20 H4 Z";
    case "badge": return "M12 2 L20 6 L18 18 L12 22 L6 18 L4 6 Z";
    case "crest": return "M6 2 H18 L20 10 L12 22 L4 10 Z";
    default: return "M12 2 L20 6 V14 Q12 22 4 14 V6 Z";
  }
}

function buildLogo(teamId: string, size: number, era?: number | null) {
  const team = teamOf(teamId);
  const name = shownSchoolField(teamId, "name") ?? team.name;
  const mascot = shownSchoolField(teamId, "mascot") ?? team.mascot;
  const abbr = shownSchoolField(teamId, "abbr") ?? team.abbr;
  const h = hash(teamId);
  const shape = SHAPES[h % SHAPES.length]!;
  const primary = team.color || "#1a3a6b";
  const secondary = lighten(primary, 90);
  const outline = isDark(primary) ? "#e8eef8" : primary;
  const initial = (abbr || name).slice(0, size < 24 ? 1 : 3).toUpperCase();
  const glyph = size >= 24 ? glyphFor(mascot, h) : null;
  const useGlyph = glyph && h % 2 === 0;
  return { name, mascot, abbr, shape, primary, secondary, outline, initial, glyph: useGlyph ? glyph : null };
}

export const TeamLogo = memo(function TeamLogo({ teamId, size = 32, era, className }: Props) {
  const logo = useMemo(() => buildLogo(teamId, size, era), [teamId, size, era]);
  if (!teamId) return null;
  const fontSize = size < 24 ? size * 0.5 : size * 0.32;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      role="img"
      aria-label={`${logo.name} ${logo.mascot} logo`}
      className={className}
      style={{ flexShrink: 0, display: "inline-block", verticalAlign: "middle" }}
    >
      <path d={shapePath(logo.shape)} fill={logo.primary} stroke={logo.outline} strokeWidth="0.8" />
      {logo.glyph ? (
        <path d={logo.glyph} fill="none" stroke={logo.secondary} strokeWidth="1.2" strokeLinecap="round" />
      ) : (
        <text
          x="12"
          y="13"
          textAnchor="middle"
          dominantBaseline="middle"
          fill={logo.secondary}
          fontSize={fontSize / (size / 24)}
          fontWeight="700"
          fontFamily="system-ui, sans-serif"
        >
          {logo.initial}
        </text>
      )}
    </svg>
  );
});
