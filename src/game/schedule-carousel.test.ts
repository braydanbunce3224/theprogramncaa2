import assert from "node:assert/strict";
import { test } from "node:test";
import { lockSchedule, newDynasty } from "./engine.ts";
import { spinCarousel, skipCarousel, advanceCarousel } from "./carousel.ts";
import { mulberry32 } from "./rng.ts";
import { TEAM_BY_ID } from "./teams.ts";
import { enterOffseason } from "./develop.ts";

test("a 9-team conference plays 16 and every conference stays between 16 and 20", () => {
  const s = lockSchedule(newDynasty("central-connecticut", 3, { careerMode: false }));
  const byConf = new Map<string, Map<string, number>>();
  for (const g of s.schedule) {
    if (g.kind !== "conference" || g.declined) continue;
    for (const id of [g.homeId, g.awayId]) {
      const conf = s.teams[id]?.conference ?? TEAM_BY_ID[id]?.conference;
      if (!conf) continue;
      const row = byConf.get(conf) ?? new Map<string, number>();
      row.set(id, (row.get(id) ?? 0) + 1);
      byConf.set(conf, row);
    }
  }
  const nec = byConf.get("NEC");
  assert.ok(nec && nec.size === 9, "NEC should have 9 teams");
  for (const n of nec!.values()) assert.equal(n, 16, "a 9-team league plays a double round robin of 16");
  for (const [conf, row] of byConf) {
    for (const n of row.values()) {
      assert.ok(n >= 16 && n <= 20, `${conf} plays ${n}, outside 16-20`);
    }
  }
});

test("the carousel recap lists every job that opened", () => {
  let s = lockSchedule(newDynasty("kentucky", 11, { careerMode: false }));
  s = enterOffseason(s);
  const rng = mulberry32(s.seed ^ 0xc0a5);
  s = spinCarousel(s, rng);
  const opened = s.carousel?.openings ?? [];
  assert.ok(s.carousel, "carousel started");
  // Walk the whole session the way the player does.
  let guard = 0;
  while (s.carousel && !s.carousel.done && guard++ < 40) {
    const beat = s.carousel.beats[s.carousel.index];
    if (beat?.yours && beat.decision === "offer") s = skipCarousel(s);
    else if (beat?.recap) s = advanceCarousel(s);
    else s = advanceCarousel(s);
  }
  const recapOpenings = s.carousel?.openings ?? [];
  assert.equal(recapOpenings.length, opened.length, "recap openings should equal jobs that opened");
  assert.equal(new Set(recapOpenings.map((o) => o.teamId)).size, opened.length, "each opening is one school");
  for (const o of recapOpenings) {
    assert.ok(o.school, "every opening names the school");
    assert.ok(o.inName || o.inName === null, "every opening has a coach or is still open");
  }
});
