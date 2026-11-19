/** Historical school names for Eras. Modern careers keep the active name pack. */

import raw from "./packs/real-schools.json" with { type: "json" };

type Row = { name?: string; mascot?: string; abbr?: string };
type Rename = { before: number; name: string; abbr?: string; mascot?: string };

const REAL = ((raw as { teams?: Record<string, Row> }).teams ?? {}) as Record<string, Row>;

/** First matching rule wins. `before` is the season the new name takes over. */
const RENAMES: Record<string, Rename[]> = {
  utep: [{ before: 1967, name: "Texas Western", abbr: "TWC" }],
  unlv: [{ before: 1969, name: "Nevada Southern", abbr: "NSU" }],
  ucf: [
    { before: 1978, name: "Florida Tech", abbr: "FTU" },
    { before: 2005, name: "Central Florida", abbr: "UCF" },
  ],
  "north-texas": [{ before: 1988, name: "North Texas State", abbr: "NTSU" }],
  "detroit-mercy": [{ before: 1990, name: "Detroit", abbr: "DET" }],
  memphis: [{ before: 1994, name: "Memphis State", abbr: "MSU" }],
  louisiana: [
    { before: 1999, name: "Southwestern Louisiana", abbr: "USL" },
    { before: 2017, name: "Louisiana-Lafayette", abbr: "ULL" },
  ],
  ulm: [
    { before: 1999, name: "Northeast Louisiana", abbr: "NLU", mascot: "Indians" },
    { before: 2006, name: "Louisiana-Monroe", abbr: "ULM", mascot: "Indians" },
  ],
  "texas-state": [{ before: 2003, name: "Southwest Texas State", abbr: "SWT" }],
  "missouri-state": [{ before: 2005, name: "Southwest Missouri State", abbr: "SMS" }],
  troy: [{ before: 2005, name: "Troy State", abbr: "TROY" }],
  "utah-valley": [{ before: 2008, name: "Utah Valley State", abbr: "UVSC" }],
  "north-dakota": [{ before: 2012, name: "North Dakota", abbr: "UND", mascot: "Fighting Sioux" }],
  "little-rock": [{ before: 2015, name: "Arkansas-Little Rock", abbr: "UALR" }],
  utrgv: [{ before: 2015, name: "UT-Pan American", abbr: "UTPA", mascot: "Broncs" }],
  mcneese: [{ before: 2015, name: "McNeese State", abbr: "MCNS" }],
  "middle-tennessee": [{ before: 2015, name: "Middle Tennessee State", abbr: "MTSU" }],
  "purdue-fort-wayne": [{ before: 2018, name: "IPFW", abbr: "IPFW" }],
  nicholls: [{ before: 2018, name: "Nicholls State", abbr: "NICH" }],
  "kansas-city": [{ before: 2019, name: "UMKC", abbr: "UMKC", mascot: "Kangaroos" }],
  liu: [{ before: 2019, name: "LIU Brooklyn", abbr: "LIU", mascot: "Blackbirds" }],
  "houston-christian": [{ before: 2022, name: "Houston Baptist", abbr: "HBU" }],
  "utah-tech": [{ before: 2022, name: "Dixie State", abbr: "DSU" }],
  "sam-houston": [{ before: 2023, name: "Sam Houston State", abbr: "SHSU" }],
  "iu-indy": [{ before: 2024, name: "IUPUI", abbr: "IUPUI" }],
  "east-texas-am": [{ before: 2025, name: "Texas A&M-Commerce", abbr: "TAMC" }],
};

let labelYear: number | null = null;

/** Turn historical names on for an era year. Null keeps the modern name pack. */
export function syncEraLabels(year: number | null) {
  labelYear = year != null && Number.isFinite(year) ? year : null;
}

export function eraLabelsOn(): boolean {
  return labelYear != null;
}

export function eraLabelYear(): number | null {
  return labelYear;
}

function historicRow(id: string, year: number): Row | null {
  const real = REAL[id];
  if (!real?.name) return null;
  const rules = RENAMES[id];
  if (rules) {
    for (const rule of rules) {
      if (year < rule.before) {
        return {
          name: rule.name,
          mascot: rule.mascot ?? real.mascot,
          abbr: rule.abbr ?? real.abbr,
        };
      }
    }
  }
  return real;
}

/** Null means "use whatever name is painted on the school." */
export function shownSchoolField(id: string, field: "name" | "mascot" | "abbr"): string | null {
  if (labelYear == null) return null;
  const row = historicRow(id, labelYear);
  const value = row?.[field];
  return value && value.trim() ? value.trim() : null;
}
