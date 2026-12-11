import { spawnSync } from "node:child_process";

function run(script, args, env = process.env) {
  const result = spawnSync(process.execPath, [script, ...args], { env, stdio: "inherit" });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

const prisma = "node_modules/prisma/build/index.js";
const production = process.env.VERCEL_ENV === "production";
if (process.env.DATABASE_URL_UNPOOLED && !process.env.DIRECT_URL) {
  process.env.DIRECT_URL = process.env.DATABASE_URL_UNPOOLED;
}

if (production && process.env.DATABASE_URL) {
  if (!process.env.DIRECT_URL) throw new Error("A direct PostgreSQL URL is required for production migrations.");
  run(prisma, ["migrate", "deploy"]);
}
run(prisma, ["generate"]);

if (production && process.env.DATABASE_URL && process.env.SEED_ADMIN_EMAIL && process.env.SEED_ADMIN_PASSWORD) {
  run("node_modules/tsx/dist/cli.mjs", ["prisma/seed.ts"], { ...process.env, SEED_SAMPLE_DATA: "false" });
}

run("node_modules/next/dist/bin/next", ["build"]);
