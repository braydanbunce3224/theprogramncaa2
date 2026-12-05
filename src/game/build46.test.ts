import assert from "node:assert/strict";
import { test } from "node:test";
import { lockSchedule, newDynasty, simWeek } from "./engine.ts";
import { nextSeason } from "./develop.ts";
import { listSaves, saveNamed, loadSlot } from "./persist.ts";
import { openDraft } from "./college.ts";
import { takeContractJob } from "./contract.ts";
import { openDreamJob } from "./league.ts";

const mem = new Map<string, string>();
const storage = {
  getItem: (k: string) => mem.get(k) ?? null,
  setItem: (k: string, v: string) => { mem.set(k, v); },
  removeItem: (k: string) => { mem.delete(k); },
  key: (i: number) => [...mem.keys()][i] ?? null,
  get length() { return mem.size; },
};
(globalThis as any).window = { localStorage: storage, sessionStorage: storage };

function rosterCount(state: any) {
  return state.players.filter((p: any) => p.teamId === state.playerTeamId).length;
}

function uniqueDraftPicks(state: any) {
  const picks = (state.draft?.league ?? []).map((p: any) => p.pick);
  const set = new Set(picks);
  return set.size === picks.length && picks.every((n: number) => n >= 1 && n <= 60);
}

test("10-season career with job changes saves, reloads, keeps roster <=13, unique drafts, no errors", () => {
  let s = lockSchedule(newDynasty("sacramento-state", 1001, { careerMode: true, identity: { first: "Test", last: "Coach", age: 40, almaMaterId: "sacramento-state" } }));
  let jobChanges = 0;
  const errors: string[] = [];

  for (let season = 0; season < 10; season++) {
    try {
      // Sim until offseason
      let guard = 0;
      while (s.phase !== "offseason" && guard++ < 80) {
        s = simWeek(s);
      }
      assert.equal(s.phase, "offseason", `reached offseason in season ${season}`);

      // Check draft if present
      if (s.draft) {
        s = openDraft(s);
        assert.ok(uniqueDraftPicks(s), `draft picks unique in season ${s.season}`);
      }

      // Force a job change every 3 seasons if possible
      if (season === 2 || season === 5 || season === 8) {
        const review = s.contractReview;
        if (review?.jobs?.length) {
          const job = review.jobs[0];
          const taken = takeContractJob(s, job.teamId);
          if (taken.ok) {
            s = taken.state;
            jobChanges++;
          }
        } else {
          const dream = openDreamJob(s, season === 2 ? "duke" : season === 5 ? "kansas" : "kentucky");
          if (dream.ok) {
            s = dream.state;
            jobChanges++;
          }
        }
      }

      assert.ok(rosterCount(s) <= 13, `roster ${rosterCount(s)} <= 13 after season ${season}`);

      // Save and reload
      const name = `Test · ${s.teams[s.playerTeamId]?.name ?? "School"} · ${s.season}`;
      const saved = saveNamed(s, name);
      assert.ok(saved.ok, `saved season ${season}`);
      const loaded = loadSlot(saved.id!);
      assert.ok(loaded, `loaded season ${season}`);
      s = loaded!;
      assert.ok(rosterCount(s) <= 13, `roster still <=13 after reload`);

      // Advance to next season
      s = nextSeason(s);
    } catch (e: any) {
      errors.push(`Season ${season}: ${e.message}`);
      break;
    }
  }

  assert.equal(errors.length, 0, `no errors: ${errors.join("; ")}`);
  assert.ok(jobChanges >= 2, `had ${jobChanges} job changes`);
  assert.ok(rosterCount(s) <= 13);
});
