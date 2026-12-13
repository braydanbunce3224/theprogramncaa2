import { lockSchedule, newDynasty, simGame, goOffseason, startNextSeason } from "./engine.ts";

let s = lockSchedule(newDynasty("kentucky", 100, { careerMode: false }));
const issues: string[] = [];
const records: string[] = [];
let size = 0;

for (let season = 0; season < 100; season++) {
  const startSeason = s.season;
  const t0 = Date.now();
  let guard = 0;
  while ((s.phase === "regular" || s.phase === "conference" || s.phase === "ncaa" || s.phase === "nit" || s.phase === "selection") && guard++ < 80) {
    try { s = simGame(s); }
    catch (e) { issues.push(`S${startSeason} sim: ${e}`); break; }
  }
  if (s.phase !== "offseason") {
    try { s = goOffseason(s); }
    catch (e) { issues.push(`S${startSeason} off: ${e}`); }
  }
  if (s.contractReview && !s.contractReview.resolved) {
    s = { ...s, contractReview: { ...s.contractReview, resolved: true } };
  }
  const you = s.teams[s.playerTeamId];
  const rec = `${you?.wins ?? 0}-${you?.losses ?? 0}`;
  records.push(rec);
  size = JSON.stringify(s).length;
  process.stdout.write(`S${startSeason} ${rec} ${(size/1024).toFixed(0)}KB ${((Date.now()-t0)/1000).toFixed(1)}s\n`);
  try { s = startNextSeason(s); }
  catch (e) { issues.push(`S${startSeason} next: ${e}`); break; }
  if (s.season === startSeason) { issues.push(`S${startSeason} stuck`); break; }
  s = lockSchedule(s);
}
console.log("==== DONE ====");
console.log("seasons:", records.length, "issues:", issues.length);
issues.slice(0, 10).forEach(i => console.log(" -", i));
console.log("final size:", (size/1024).toFixed(0), "KB");
console.log("records:", records.join(", "));
