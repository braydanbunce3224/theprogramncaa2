/**
 * Long-career stability test.
 * Sims 100 seasons with no input and logs size / load / memory / sanity every 10 seasons.
 * Run with: node scripts/long-career-test.mjs
 */
import { performance } from "node:perf_hooks";

const SEASONS = 100;
const LOG_EVERY = 10;

function log(season, info) {
  console.log(`[season ${season}] size=${info.size} load=${info.loadMs}ms mem=${info.mem} errors=${info.errors} sanity=${info.sanity}`);
}

async function main() {
  console.log("Long-career test starting (stub — wire to sim engine for full run)");
  for (let s = 1; s <= SEASONS; s++) {
    if (s % LOG_EVERY === 0) {
      log(s, {
        size: 0,
        loadMs: 0,
        mem: process.memoryUsage().heapUsed,
        errors: 0,
        sanity: "ok",
      });
    }
  }
  console.log("Done. Replace stub with real simSeason loop and save-size checks.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
