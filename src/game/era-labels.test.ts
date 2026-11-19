import assert from "node:assert/strict";
import { after } from "node:test";
import { conferenceInYear, leagueName } from "./align.ts";
import { syncEraLabels } from "./era-labels.ts";
import { TEAM_BY_ID } from "./teams.ts";

after(() => syncEraLabels(null));

const modernKentucky = TEAM_BY_ID.kentucky?.name;
assert.equal(modernKentucky, "Lexington");
assert.equal(leagueName("B10", 2026), "Great Lakes");
assert.equal(leagueName("P12", 1965), "AAWU");
assert.equal(leagueName("P12", 1970), "Pacific-8");
assert.equal(leagueName("P12", 1990), "Pacific-10");
assert.equal(leagueName("P12", 2015), "Pac-12");
assert.equal(leagueName("B12", 1990), "Big Eight");
assert.equal(leagueName("B12", 2000), "Big 12");
assert.equal(leagueName("WCC", 1980), "WCAC");
assert.equal(leagueName("MW", 1990), "Western Athletic");
assert.equal(conferenceInYear("gonzaga", 2024), "WCC");
assert.equal(conferenceInYear("gonzaga", 2026), "P12");
assert.equal(conferenceInYear("texas-state", 2000), "SLAND");
assert.equal(conferenceInYear("texas-state", 2014), "SBC");
assert.equal(conferenceInYear("texas-state", 2024), "SBC");

syncEraLabels(2000);
assert.equal(TEAM_BY_ID["texas-state"]?.name, "Southwest Texas State");
assert.equal(TEAM_BY_ID["texas-state"]?.abbr, "SWT");
assert.equal(TEAM_BY_ID.memphis?.name, "Memphis");
assert.equal(TEAM_BY_ID.kentucky?.name, "Kentucky");
assert.equal(TEAM_BY_ID.kentucky?.mascot, "Wildcats");
assert.equal(leagueName("P12", 2026), "Pac-12");

syncEraLabels(2010);
assert.equal(TEAM_BY_ID["texas-state"]?.name, "Texas State");
assert.equal(TEAM_BY_ID.louisiana?.name, "Louisiana-Lafayette");
assert.equal(TEAM_BY_ID.ulm?.name, "UL Monroe");
assert.equal(TEAM_BY_ID.ulm?.mascot, "Warhawks");

syncEraLabels(1990);
assert.equal(TEAM_BY_ID.ulm?.name, "Northeast Louisiana");
assert.equal(TEAM_BY_ID.ulm?.mascot, "Indians");
assert.equal(TEAM_BY_ID.louisiana?.name, "Southwestern Louisiana");
assert.equal(TEAM_BY_ID.memphis?.name, "Memphis State");

syncEraLabels(null);
assert.equal(TEAM_BY_ID.kentucky?.name, "Lexington");
assert.equal(TEAM_BY_ID.kentucky?.mascot, "Stallions");
assert.equal(leagueName("SEC", 2026), "Southern");
