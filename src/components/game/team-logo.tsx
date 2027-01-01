import { memo, useMemo } from "react";
import { teamOf } from "@/game/teams";
import { shownSchoolField } from "@/game/era-labels";

type Props = { teamId: string; size?: number; era?: number | null; className?: string };

const SHAPES = ["shield", "circle", "diamond", "pennant", "hex", "badge", "crest"] as const;

// Simple geometric mascot marks, drawn for a 24x24 crest.
const GLYPHS: Record<string, string> = {
  hill: "M3 18 L8 8 L12 14 L16 6 L21 18",
  vale: "M3 16 Q12 8 21 16",
  stallion: "M6 18 L8 10 L12 14 L16 8 L18 18 M10 12 L14 10",
  wheat: "M12 18 V8 M9 12 L12 8 L15 12 M9 15 L12 11 L15 15",
  wolf: "M7 8 L12 16 L17 8 M9 18 H15",
  bear: "M8 10 Q12 4 16 10 V18 H8 Z",
  eagle: "M4 14 Q12 6 20 14 M12 8 V18",
  lion: "M8 16 Q12 6 16 16 M10 12 H14",
  tiger: "M8 8 L12 16 L16 8 M9 12 H15",
  bull: "M6 10 Q8 6 10 10 M14 10 Q16 6 18 10 M8 16 H16",
  hawk: "M5 15 Q12 5 19 15 M12 9 V18",
  fox: "M8 6 L12 16 L16 6 M10 12 H14",
  cat: "M8 8 L10 14 L12 8 L14 14 L16 8",
  oak: "M12 18 V10 M7 12 Q12 4 17 12",
  pine: "M12 18 V6 L8 12 L12 6 L16 12",
  cedar: "M12 18 V6 M8 10 L12 6 L16 10 M8 14 L12 10 L16 14",
  star: "M12 4 L14 10 L20 10 L15 14 L17 20 L12 16 L7 20 L9 14 L4 10 L10 10 Z",
  bolt: "M13 4 L8 13 H12 L11 20 L16 11 H12 Z",
  flame: "M12 4 Q16 10 14 16 Q12 20 10 16 Q8 10 12 4",
  wave: "M3 14 Q7 10 11 14 T19 14",
  crown: "M4 16 L8 8 L12 14 L16 8 L20 16 Z",
  anchor: "M12 4 V18 M8 16 Q12 20 16 16",
  arrow: "M12 18 V6 M8 10 L12 6 L16 10",
  key: "M10 8 A3 3 0 1 1 10 14 L18 14",
  gold: "M12 4 L16 12 L12 20 L8 12 Z",
  cross: "M12 4 V20 M6 12 H18",
  salt: "M12 6 V18 M8 10 H16 M8 14 H16",
  gulf: "M3 12 Q12 20 21 12",
  reef: "M4 16 Q8 10 12 16 T20 16",
  harbor: "M6 16 Q12 8 18 16 M12 8 V18",
  canyon: "M4 18 L8 8 L12 16 L16 6 L20 18",
  peak: "M4 18 L12 6 L20 18",
  spire: "M12 18 V4 L9 8 L12 4 L15 8",
  tower: "M9 18 V8 H15 V18 M10 12 H14",
  bridge: "M4 14 Q12 6 20 14 M8 14 V18 M16 14 V18",
  lock: "M10 10 V8 A2 2 0 0 1 14 8 V10 M8 10 H16 V18 H8 Z",
  quarry: "M6 18 L10 10 L14 18 M12 8 L16 16",
  wharf: "M4 16 H20 M8 16 V10 M16 16 V10 M12 16 V8",
  grove: "M8 18 V12 M12 18 V8 M16 18 V12 M6 14 Q8 8 10 14 M10 12 Q12 6 14 12",
  ash: "M12 18 V8 M9 12 L12 8 L15 12",
  strand: "M4 12 Q8 8 12 12 T20 12 M4 16 Q8 12 12 16 T20 16",
  oxbow: "M4 14 Q12 6 20 14 Q12 22 4 14",
  shelf: "M4 10 H20 M4 14 H16 M4 18 H12",
  trench: "M4 8 L8 16 L12 8 L16 16 L20 8",
  fold: "M4 10 L12 18 L20 10",
  flat: "M4 14 H20 M4 18 H20",
  drift: "M4 12 Q12 6 20 12 Q12 18 4 12",
  surge: "M3 16 Q8 8 12 14 Q16 8 21 16",
  lea: "M6 16 Q12 6 18 16",
  grain: "M12 18 V6 M9 10 L12 6 L15 10 M9 14 L12 10 L15 14",
  branch: "M6 16 Q12 8 18 12 M12 12 V18",
  scarp: "M4 16 L10 8 L14 14 L20 6",
  gold: "M12 4 L16 12 L12 20 L8 12 Z",
  cross: "M12 4 V20 M6 12 H18",
  hearth: "M8 18 V12 Q12 6 16 12 V18",
  chord: "M4 16 Q12 8 20 16",
};

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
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
  return (((n >> 16) & 255) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 < 80;
}
function glyphFor(mascot: string): string {
  const m = mascot.toLowerCase();
  for (const [key, path] of Object.entries(GLYPHS)) if (m.includes(key)) return path;
  return GLYPHS.star!;
}
function shapePath(shape: string): string {
  switch (shape) {
    case "circle": return "M12 1.5 A10.5 10.5 0 1 1 11.9 1.5 Z";
    case "diamond": return "M12 1.5 L22.5 12 L12 22.5 L1.5 12 Z";
    case "pennant": return "M3 2 H20 L16 12 L20 22 H3 Z";
    case "hex": return "M12 1.5 L21 7 L21 17 L12 22.5 L3 17 L3 7 Z";
    case "badge": return "M12 1.5 L21 6 L19 18 L12 22.5 L5 18 L3 6 Z";
    case "crest": return "M5 2 H19 L21 10 L12 22.5 L3 10 Z";
    default: return "M12 1.5 L21 6 V15 Q12 22.5 3 15 V6 Z";
  }
}

function buildLogo(teamId: string, size: number) {
  const team = teamOf(teamId);
  const name = shownSchoolField(teamId, "name") ?? team.name;
  const mascot = shownSchoolField(teamId, "mascot") ?? team.mascot;
  const abbr = shownSchoolField(teamId, "abbr") ?? team.abbr;
  const h = hash(teamId);
  const shape = SHAPES[h % SHAPES.length]!;
  const primary = team.color || "#1a3a6b";
  const secondary = lighten(primary, 110);
  const outline = isDark(primary) ? "#e8eef8" : primary;
  const initial = (abbr || name).slice(0, size < 22 ? 1 : 3).toUpperCase();
  return { name, mascot, abbr, shape, primary, secondary, outline, initial, glyph: glyphFor(mascot) };
}

export const TeamLogo = memo(function TeamLogo({ teamId, size = 32, className }: Props) {
  const logo = useMemo(() => buildLogo(teamId, size), [teamId, size]);
  if (!teamId) return null;
  const showGlyph = size >= 28;
  const fontSize = size < 22 ? 8 : showGlyph ? 4.2 : 6;
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" role="img" aria-label={`${logo.name} ${logo.mascot} logo`} className={className} style={{ flexShrink: 0, display: "inline-block", verticalAlign: "middle" }}>
      <path d={shapePath(logo.shape)} fill={logo.primary} stroke={logo.outline} strokeWidth="0.7" />
      {showGlyph && <path d={logo.glyph} fill="none" stroke={logo.secondary} strokeWidth="1.1" strokeLinecap="round" strokeLinejoin="round" transform="translate(0 -1) scale(0.7) translate(5 4)" />}
      <text x="12" y={showGlyph ? 19 : 13} textAnchor="middle" dominantBaseline="middle" fill={logo.secondary} fontSize={fontSize} fontWeight="800" fontFamily="system-ui, sans-serif" letterSpacing="0.4">
        {logo.initial}
      </text>
    </svg>
  );
});
