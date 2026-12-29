import { spawnSync } from "node:child_process";
import path from "node:path";
import nextEnv from "@next/env";

const projectDirectory = process.cwd();
nextEnv.loadEnvConfig(projectDirectory);

const prismaCli = path.join(
  projectDirectory,
  "node_modules",
  "prisma",
  "build",
  "index.js",
);
const result = spawnSync(process.execPath, [prismaCli, ...process.argv.slice(2)], {
  cwd: projectDirectory,
  env: process.env,
  stdio: "inherit",
});

if (result.error) {
  console.error("Could not start the Prisma CLI.", result.error);
  process.exitCode = 1;
} else {
  process.exitCode = result.status ?? 1;
}
