import { spawnSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { mkdirSync, rmSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const rootDirectory = fileURLToPath(new URL("../", import.meta.url));
const testDatabaseDirectory = path.join(
  rootDirectory,
  `.test-db-${process.pid}-${randomUUID()}`,
);
const testDatabasePath = path
  .relative(rootDirectory, path.join(testDatabaseDirectory, "test.db"))
  .split(path.sep)
  .join("/");
const testEnvironment = {
  ...process.env,
  DATABASE_URL: `file:./${testDatabasePath}`,
};
const prismaCli = path.join(
  rootDirectory,
  "node_modules",
  "prisma",
  "build",
  "index.js",
);

function run(command, args) {
  const result = spawnSync(command, args, {
    cwd: rootDirectory,
    env: testEnvironment,
    stdio: "inherit",
  });

  if (result.error) {
    console.error(result.error);
    return 1;
  }

  return result.status ?? 1;
}

mkdirSync(testDatabaseDirectory);
let exitCode = 1;

try {
  exitCode = run(process.execPath, [prismaCli, "generate"]);
  if (exitCode === 0) {
    exitCode = run(process.execPath, [prismaCli, "migrate", "deploy"]);
  }
  if (exitCode === 0) {
    exitCode = run(process.execPath, ["--test"]);
  }
} finally {
  rmSync(testDatabaseDirectory, { recursive: true, force: true });
}

process.exitCode = exitCode;
