import assert from "node:assert/strict";
import { test } from "node:test";
import { newDynasty } from "./engine.ts";
import { fieldSize, projectedField } from "./selection.ts";
import { applyMailReply, mailChoices } from "./mail.ts";
import type { Mail } from "./types.ts";

const id = { first: "Ada", last: "Lane", age: 40, almaMaterId: null };

test("2026 field is 76 with a 12-game opening round", () => {
  const s = newDynasty("kentucky", 3, { careerMode: false, identity: id });
  assert.equal(fieldSize(s.season), 76);
  const bids = projectedField(s);
  assert.equal(bids.length, 76);
  assert.equal(new Set(bids.map((b) => b.teamId)).size, 76);
  const play = bids.filter((b) => b.playIn);
  assert.equal(play.length, 24);
  assert.equal(play.filter((b) => b.seed === 16 && b.path === "auto").length, 8);
  assert.equal(play.filter((b) => b.seed === 15 && b.path === "auto").length, 4);
  assert.equal(play.filter((b) => b.seed === 12 && b.path === "at-large").length, 8);
  assert.equal(play.filter((b) => b.seed === 11 && b.path === "at-large").length, 4);
  assert.equal(bids.filter((b) => b.seed === 16 && !b.playIn).length, 0);
  assert.equal(bids.filter((b) => b.seed === 12 && !b.playIn).length, 0);
  assert.equal(bids.filter((b) => b.seed === 15 && !b.playIn).length, 2);
  assert.equal(bids.filter((b) => b.seed === 11 && !b.playIn).length, 2);
  assert.equal(bids.filter((b) => b.seed === 1).length, 4);
  const groups = new Map<string, number>();
  for (const b of play) {
    const key = `${b.region}-${b.seed}`;
    groups.set(key, (groups.get(key) ?? 0) + 1);
  }
  assert.equal(groups.size, 12);
  for (const n of groups.values()) assert.equal(n, 2);
  for (const region of ["East", "West", "South", "Midwest"]) {
    const seeds = new Set(bids.filter((b) => b.region === region).map((b) => b.seed));
    for (let i = 1; i <= 16; i++) assert.ok(seeds.has(i), `${region} missing ${i}`);
  }
});

test("a season before 2026 stays a field of 68", () => {
  const born = newDynasty("duke", 4, { careerMode: false, identity: id });
  const s = { ...born, season: 1998 };
  assert.equal(fieldSize(s.season), 68);
  const bids = projectedField(s);
  assert.equal(bids.length, 68);
  const play = bids.filter((b) => b.playIn);
  assert.equal(play.length, 8);
  assert.equal(play.filter((b) => b.seed === 16).length, 4);
  assert.equal(play.filter((b) => b.seed === 11).length, 4);
});

test("a mail reply is stored once and nudges mood", () => {
  const born = newDynasty("kansas", 5, { careerMode: false, identity: id });
  const letter: Mail = {
    id: "adg-1",
    from: "AD",
    subject: "loss",
    body: "Come by.",
    week: 4,
    read: false,
    tone: "bad",
  };
  const s = { ...born, mail: [letter, ...born.mail] };
  const choice = mailChoices(letter)[0]!;
  const once = applyMailReply(s, letter.id, choice.id);
  assert.ok(once.note);
  assert.equal(once.state.mail.length, s.mail.length);
  assert.equal(once.state.mail[0]?.replyId, choice.id);
  assert.equal(once.state.adHeat, Math.min(100, s.adHeat + choice.ad));
  const twice = applyMailReply(once.state, letter.id, "back");
  assert.equal(twice.note, "");
  assert.equal(twice.state.mail[0]?.replyId, choice.id);
});
