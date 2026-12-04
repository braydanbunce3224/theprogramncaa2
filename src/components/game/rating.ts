/** Color an overall by the number itself. Green 70+, gold 60–69, red under 60. */
export function ovrTone(ovr: number) {
  if (ovr >= 70) return "is-hot";
  if (ovr >= 60) return "is-mid";
  return "is-cold";
}

export function ovrTitle(ovr: number) {
  const band = ovr >= 70 ? "Green is 70 or better." : ovr >= 60 ? "Gold is 60 to 69." : "Red is under 60.";
  return `Overall ${ovr}. ${band}`;
}

export const OVR_LEGEND = "Green overall is 70 or better. Gold is 60 to 69. Red is under 60. 69? is a partial look. 69?? is a guess. The marks are confidence, not the color.";

/**
 * How sure the staff is about a roster player's overall.
 * Display only. It is not stored and it does not change the rating.
 * A freshman who has not played is 49. A class year and games played raise it.
 * A portal arrival is a little less certain.
 */
export function scoutConfidence(p: { year?: number; seasonGames?: number; careerGames?: number; portalFrom?: string | null; teamId?: string }, you?: string) {
  if (you && p.teamId === you) return 99;
  const year = Math.max(1, p.year ?? 1);
  const games = Math.max(0, (p.seasonGames ?? 0) + (p.careerGames ?? 0));
  let n = 35 + year * 14 + Math.min(20, Math.floor(games / 2));
  if (p.portalFrom) n -= 10;
  return Math.max(20, Math.min(99, n));
}

/**
 * Plain number at confidence 70+. 71? from 50 to 69. 71?? under 50.
 * Color follows the overall only.
 */
export function ovrMark(ovr: number, confidence: number) {
  const tone = ovrTone(ovr);
  const text = confidence >= 70 ? String(ovr) : confidence >= 50 ? `${ovr}?` : `${ovr}??`;
  const band = ovr >= 70 ? "Green is 70 or better." : ovr >= 60 ? "Gold is 60 to 69." : "Red is under 60.";
  const title = confidence >= 70
    ? `Overall ${ovr}. Scouting confidence ${confidence}. ${band}`
    : `Overall ${ovr}. Scouting confidence ${confidence}, so the rating may be off.`;
  return { text, tone, title, confidence };
}

/**
 * Scouting confidence is separate from the rating.
 * Known players and scouted recruits show the number.
 * A partial look shows 71?. Under 50 confidence shows 71??.
 */
export function scoutRead(r: { scouted?: boolean; stars: number; ovr: number; committedTo?: string | null }, you?: string) {
  const known = Boolean(r.scouted || (you && r.committedTo === you));
  const confidence = known ? 100 : r.stars >= 5 ? 64 : r.stars >= 4 ? 54 : r.stars >= 3 ? 40 : 22;
  if (confidence < 50) {
    return { text: `${r.ovr}??`, tone: "is-unknown", title: "Scouting confidence is under 50." };
  }
  if (confidence < 80) {
    return { text: `${r.ovr}?`, tone: ovrTone(r.ovr), title: `Rough grade ${r.ovr}. Scouting confidence ${confidence}.` };
  }
  return { text: String(r.ovr), tone: ovrTone(r.ovr), title: ovrTitle(r.ovr) };
}
