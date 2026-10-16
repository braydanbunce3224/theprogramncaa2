import assert from "node:assert/strict";
import { test } from "node:test";
import { lockSchedule, newDynasty, signGate, recruitStage, interestIn } from "./engine.ts";
import { signParts, leanMathLine } from "./recruit-depth.ts";
import { hydrateState, setPlayerMpg } from "./develop.ts";
import { activeFive, intentionalFoulText, isFoulTrouble } from "./plays.ts";
import type { Player, Recruit } from "./types.ts";

test("a blank alma mater stays blank", () => {
  const born = newDynasty("gonzaga", 7, {
    careerMode: false,
    identity: { first: "Ada", last: "Lane", age: 36, almaMaterId: null },
  });
  assert.equal(born.identity.almaMaterId, null);
  const back = hydrateState({ ...born, identity: { ...born.identity, almaMaterId: "" } });
  assert.equal(back.identity.almaMaterId, null);
  assert.notEqual(back.identity.almaMaterId, "gonzaga");
});

test("minutes and usage are separate controls", () => {
  const born = newDynasty("gonzaga", 8, { careerMode: false, identity: { first: "Ada", last: "Lane", age: 36, almaMaterId: null } });
  const p = born.players.find((x) => x.teamId === "gonzaga")!;
  const next = setPlayerMpg(born, p.id, p.mpg + 4);
  const after = next.players.find((x: { id: string; mpg: number; usage?: number }) => x.id === p.id)!;
  assert.equal(after.mpg, Math.min(38, p.mpg + 4));
  assert.equal(after.usage, p.usage);
});

test("a scholarship and a visit are not counted twice", () => {
  const born = lockSchedule(newDynasty("gonzaga", 11, { careerMode: false, identity: { first: "Ada", last: "Lane", age: 36, almaMaterId: null } }));
  const r = born.recruits[0]!;
  const you = born.playerTeamId;
  const offered = {
    ...born,
    recruits: born.recruits.map((x) =>
      x.id === r.id ? { ...x, offers: [...x.offers, you], visits: [...x.visits, you], interest: { ...x.interest, [you]: 55 } } : x,
    ),
  };
  const kid = offered.recruits.find((x) => x.id === r.id)!;
  const heat = interestIn(kid, you, offered);
  const parts = signParts(kid, offered, heat);
  assert.equal(parts.offer, 0);
  assert.equal(parts.visit, 0);
  const n = heat - parts.rival - parts.pressure;
  const expected = Math.max(5, Math.min(96, Math.round(((n - (70 - 28)) / 62) * 100)));
  assert.equal(parts.chance, expected);
  const line = leanMathLine(kid, offered, heat);
  assert.match(line, new RegExp(`Asking this week is a ${parts.chance}% roll`));
  assert.doesNotMatch(line, /offer \+/);
  assert.doesNotMatch(line, /visit \+/);

  const bare = {
    ...born,
    recruits: born.recruits.map((x) => (x.id === r.id ? { ...x, stars: 5 as const, offers: x.offers.filter((id) => id !== you), visits: [], interest: { ...x.interest, [you]: 55 } } : x)),
  };
  const cold = bare.recruits.find((x) => x.id === r.id)!;
  const coldHeat = interestIn(cold, you, bare);
  const coldParts = signParts(cold, bare, coldHeat);
  assert.equal(coldParts.offer, -28);
  assert.equal(coldParts.visit, -8);
  assert.match(leanMathLine(cold, bare, coldHeat), /no scholarship -28/);
  assert.match(leanMathLine(cold, bare, coldHeat), /no visit -8/);
});

test("asking to commit uses the shown chance, not a hidden interest floor", () => {
  assert.equal(signGate(false, false), "Put a scholarship on the table first.");
  assert.equal(signGate(true, true), "Already asked this week.");
  assert.equal(signGate(true, false), null);
});

test("a commit is verbal or signed, never both", () => {
  const r = { committedTo: "gonzaga" } as Recruit;
  const early = { phase: "regular", week: 4, settings: { flipsOn: true } } as never;
  const late = { phase: "offseason", week: 0, settings: { flipsOn: true } } as never;
  const hard = { phase: "regular", week: 4, settings: { flipsOn: false } } as never;
  assert.equal(recruitStage(r, "gonzaga", early), "verbal");
  assert.equal(recruitStage(r, "gonzaga", late), "signed");
  assert.equal(recruitStage(r, "gonzaga", hard), "signed");
});

test("the projection is not labeled as the contract", () => {
  const born = newDynasty("gonzaga", 9, { careerMode: false, identity: { first: "Ada", last: "Lane", age: 36, almaMaterId: null } });
  const locked = lockSchedule(born);
  assert.match(locked.expectations?.note ?? "", /Projection, not the contract/);
  assert.doesNotMatch(locked.expectations?.note ?? "", /That's the job/);
});

test("foul trouble is not an ordinary foul", () => {
  assert.equal(isFoulTrouble(1, 18 * 60, 1, true), false);
  assert.equal(isFoulTrouble(1, 18 * 60, 2, true), true);
  assert.equal(isFoulTrouble(1, 8 * 60, 2, true), false);
  assert.equal(isFoulTrouble(1, 8 * 60, 3, false), true);
  assert.equal(isFoulTrouble(2, 10 * 60, 3, true), false);
  assert.equal(isFoulTrouble(2, 10 * 60, 4, false), true);
  assert.equal(isFoulTrouble(3, 60, 4, false), true);
  assert.equal(isFoulTrouble(2, 60, 5, true), false);
});

test("five fouls takes a player off the floor", () => {
  const roster = [1, 2, 3, 4, 5, 6].map((n) => ({ id: `p${n}`, mpg: 30 - n, pos: "PG" })) as Player[];
  const lines = roster.map((p) => ({ id: p.id, pf: p.id === "p1" ? 5 : 0 }));
  const five = activeFive(() => 0.2, roster, lines, ["p1", "p2", "p3", "p4", "p5"]);
  assert.equal(five.some((p) => p.id === "p1"), false);
  assert.equal(five.length, 5);
  assert.equal(five.some((p) => p.id === "p6"), true);
});

test("intentional-foul copy follows the team that fouled", () => {
  assert.match(intentionalFoulText(true, "Reed", "Diaz"), /They sent you/);
  assert.match(intentionalFoulText(false, "Reed", "Diaz"), /You sent them/);
  assert.doesNotMatch(intentionalFoulText(false, "Reed", "Diaz"), /They sent you/);
});
