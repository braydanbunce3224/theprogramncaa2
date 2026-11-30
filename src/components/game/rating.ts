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

export const OVR_LEGEND = "Green overall is 70 or better. Gold is 60 to 69. Red is under 60. A ~ mark or a ? is how sure the scouting is, not the color.";

/**
 * Scouting confidence is separate from the rating.
 * Known players and scouted recruits show the number.
 * A partial look shows ~71. Under 50 confidence shows ?.
 */
export function scoutRead(r: { scouted?: boolean; stars: number; ovr: number; committedTo?: string | null }, you?: string) {
  const known = Boolean(r.scouted || (you && r.committedTo === you));
  const confidence = known ? 100 : r.stars >= 5 ? 64 : r.stars >= 4 ? 54 : r.stars >= 3 ? 40 : 22;
  if (confidence < 50) {
    return { text: "?", tone: "is-unknown", title: "Scouting confidence is under 50." };
  }
  if (confidence < 80) {
    return { text: `~${r.ovr}`, tone: ovrTone(r.ovr), title: `Rough grade ${r.ovr}. Scouting confidence ${confidence}.` };
  }
  return { text: String(r.ovr), tone: ovrTone(r.ovr), title: ovrTitle(r.ovr) };
}
