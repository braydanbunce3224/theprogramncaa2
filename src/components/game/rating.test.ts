import assert from "node:assert/strict";
import test from "node:test";
import { ovrTone, scoutRead } from "./rating.ts";

test("overall color follows the number", () => {
  assert.equal(ovrTone(70), "is-hot");
  assert.equal(ovrTone(84), "is-hot");
  assert.equal(ovrTone(60), "is-mid");
  assert.equal(ovrTone(69), "is-mid");
  assert.equal(ovrTone(59), "is-cold");
});

test("scouting confidence is separate from the rating", () => {
  assert.equal(scoutRead({ scouted: true, stars: 3, ovr: 71 }).text, "71");
  assert.equal(scoutRead({ scouted: false, stars: 5, ovr: 91 }).text, "~91");
  assert.equal(scoutRead({ scouted: false, stars: 2, ovr: 61 }).text, "?");
  assert.equal(scoutRead({ scouted: false, stars: 3, ovr: 71 }).text, "?");
  assert.equal(scoutRead({ scouted: false, stars: 4, ovr: 78, committedTo: "you" }, "you").text, "78");
});
