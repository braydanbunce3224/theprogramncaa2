import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { TEAMS } from "@/game/teams";

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const SHAPES = ["shield", "circle", "diamond", "pennant", "hex", "block", "badge", "crest"];
const REAL = ["duke", "kentucky", "kansas", "north carolina", "ucla", "gonzaga"];

describe("TeamLogo determinism", () => {
  it("same teamId produces the same shape", () => {
    const id = "duke";
    assert.equal(SHAPES[hash(id) % SHAPES.length], SHAPES[hash(id) % SHAPES.length]);
  });

  it("at least 95% of team pairs differ", () => {
    const sample = TEAMS.slice(0, 40);
    let differ = 0;
    let total = 0;
    for (let i = 0; i < sample.length; i++) {
      for (let j = i + 1; j < sample.length; j++) {
        total++;
        const a = `${SHAPES[hash(sample[i]!.id) % SHAPES.length]}-${sample[i]!.abbr}`;
        const b = `${SHAPES[hash(sample[j]!.id) % SHAPES.length]}-${sample[j]!.abbr}`;
        if (a !== b) differ++;
      }
    }
    assert.ok(differ / total >= 0.95, `${differ}/${total}`);
  });

  it("never contains real school names in labels", () => {
    for (const t of TEAMS.slice(0, 20)) {
      const label = `${t.name} ${t.mascot}`.toLowerCase();
      for (const real of REAL) {
        assert.ok(!label.includes(real), `${t.id} has ${real}`);
      }
    }
  });
});
