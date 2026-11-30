import assert from "node:assert/strict";
import test from "node:test";
import { ovrMark, ovrTone, scoutConfidence, scoutRead } from "./rating.ts";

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

test("roster overall mark follows confidence and keeps the overall color", () => {
  const low = ovrMark(71, 49);
  assert.equal(low.text, "71?");
  assert.equal(low.tone, "is-hot");
  assert.equal(low.title, "Overall 71. Scouting confidence 49, so the rating may be off.");

  const mid = ovrMark(71, 64);
  assert.equal(mid.text, "~71");
  assert.equal(mid.tone, "is-hot");
  assert.equal(mid.title, "Overall 71. Scouting confidence 64, so the rating may be off.");

  const high = ovrMark(71, 82);
  assert.equal(high.text, "71");
  assert.equal(high.tone, "is-hot");
  assert.match(high.title, /Scouting confidence 82/);
  assert.match(high.title, /Green is 70 or better/);

  assert.equal(ovrMark(59, 90).text, "59");
  assert.equal(ovrMark(59, 90).tone, "is-cold");
  assert.equal(ovrMark(65, 40).text, "65?");
  assert.equal(ovrMark(65, 40).tone, "is-mid");
  assert.equal(ovrMark(69, 50).text, "~69");
  assert.equal(ovrMark(80, 70).text, "80");
});

test("a normal roster has all three confidence bands", () => {
  assert.equal(scoutConfidence({ year: 1, seasonGames: 0, careerGames: 0 }), 49);
  assert.equal(ovrMark(71, scoutConfidence({ year: 1 })).text, "71?");
  const so = scoutConfidence({ year: 2, seasonGames: 0, careerGames: 0 });
  const sr = scoutConfidence({ year: 4, seasonGames: 0, careerGames: 0 });
  assert.ok(so >= 50 && so <= 69, String(so));
  assert.ok(sr >= 70, String(sr));
  assert.equal(scoutConfidence({ year: 1, portalFrom: "duke" }), 39);
});
