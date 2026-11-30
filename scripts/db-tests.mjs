#!/usr/bin/env node
/**
 * Runs the database-backed tests against TEST_DATABASE_URL.
 *
 * Why this exists: `src/lib/db.ts` creates a plain `new PrismaClient()`, which
 * reads DATABASE_URL. So `RUN_DB_TESTS=1 npm test` — the opt-in the db tests
 * document — writes to whatever DATABASE_URL points at, and in this repo that is
 * production. This script refuses to run at all unless a *separate*
 * TEST_DATABASE_URL is set, and only then points DATABASE_URL at it.
 *
 * It also runs the files one at a time and caps the pool at one connection.
 * Run in parallel, every test file opens its own client and Neon's pooler starts
 * refusing connections with "Can't reach database server", which reads like a
 * failure in the code under test when it is only connection exhaustion.
 */
import { spawnSync } from "node:child_process";

const testUrl = process.env.TEST_DATABASE_URL?.trim();

if (!testUrl) {
  console.error(
    "Refusing to run database tests: TEST_DATABASE_URL is not set.\n" +
      "These tests create and delete rows. Set TEST_DATABASE_URL to a database\n" +
      "you are willing to wipe — never the production DATABASE_URL."
  );
  process.exit(1);
}

let url;
try {
  url = new URL(testUrl);
} catch {
  console.error("TEST_DATABASE_URL is not a valid connection URL.");
  process.exit(1);
}

if (!/^postgres(ql)?:$/.test(url.protocol)) {
  console.error(`TEST_DATABASE_URL must be a postgres URL, got ${url.protocol}`);
  process.exit(1);
}

if (process.env.DATABASE_URL?.trim() === testUrl) {
  console.error(
    "Refusing to run: TEST_DATABASE_URL and DATABASE_URL are identical, so the\n" +
      "tests would run against the production database."
  );
  process.exit(1);
}

url.searchParams.set("connection_limit", "1");
url.searchParams.set("connect_timeout", "30");

// `--env-file=.env` supplies the rest of the app's config. Node does not let an
// env file overwrite variables already present, so DATABASE_URL below wins.
const result = spawnSync(
  process.execPath,
  [
    "--env-file=.env",
    "--import",
    "tsx",
    "--test",
    "--test-concurrency=1",
    "tests/**/*.test.ts",
  ],
  {
    stdio: "inherit",
    env: { ...process.env, DATABASE_URL: url.toString(), RUN_DB_TESTS: "1" },
  }
);

process.exit(result.status ?? 1);
