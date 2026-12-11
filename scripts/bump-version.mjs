#!/usr/bin/env node
// Usage: pnpm release <major|minor|patch|x.y.z>   (bump, changelog, commit, tag)
//        pnpm version:check                        (fail if the versions drift)
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import {
  nextVersion,
  readCargoTomlVersion,
  releaseChangelog,
  setCargoLockVersion,
  setCargoTomlVersion,
  setJsonVersion,
} from "./version.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const files = {
  pkg: join(root, "package.json"),
  tauri: join(root, "src-tauri/tauri.conf.json"),
  cargo: join(root, "src-tauri/Cargo.toml"),
  lock: join(root, "src-tauri/Cargo.lock"),
  changelog: join(root, "CHANGELOG.md"),
};
const read = (f) => readFileSync(f, "utf8");
const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();

function currentVersions() {
  const pkg = JSON.parse(read(files.pkg));
  return {
    "package.json": pkg.version,
    "src-tauri/tauri.conf.json": JSON.parse(read(files.tauri)).version,
    "src-tauri/Cargo.toml": readCargoTomlVersion(read(files.cargo)),
    name: pkg.name,
  };
}

function check() {
  const versions = currentVersions();
  delete versions.name;
  const unique = new Set(Object.values(versions));
  if (unique.size !== 1) {
    console.error("Version mismatch:", versions);
    process.exit(1);
  }
  console.log(`All versions are ${[...unique][0]}`);
}

function release(bump) {
  if (git("status", "--porcelain", "--untracked-files=no")) {
    throw new Error("Working tree has uncommitted changes; commit or stash them first.");
  }
  const { name, ...versions } = currentVersions();
  const current = versions["package.json"];
  if (new Set(Object.values(versions)).size !== 1) throw new Error(`Versions drifted: ${JSON.stringify(versions)}`);
  const version = nextVersion(current, bump);
  const tag = `v${version}`;
  if (git("tag", "--list", tag)) throw new Error(`Tag ${tag} already exists`);
  const date = new Date().toISOString().slice(0, 10);

  writeFileSync(files.changelog, releaseChangelog(read(files.changelog), version, date));
  writeFileSync(files.pkg, setJsonVersion(read(files.pkg), version));
  writeFileSync(files.tauri, setJsonVersion(read(files.tauri), version));
  writeFileSync(files.cargo, setCargoTomlVersion(read(files.cargo), version));
  writeFileSync(files.lock, setCargoLockVersion(read(files.lock), name, version));

  git("add", files.changelog, files.pkg, files.tauri, files.cargo, files.lock);
  git("commit", "-m", `Release ${tag}`);
  git("tag", "-a", tag, "-m", `Release ${tag}`);
  console.log(`${current} -> ${version}. Created commit and tag ${tag}.`);
  console.log(`Publish with: git push origin HEAD ${tag}`);
}

const [cmd, arg] = process.argv.slice(2);
try {
  if (cmd === "check") check();
  else if (cmd === "release" && arg) release(arg);
  else {
    console.error("Usage: bump-version.mjs check | release <major|minor|patch|x.y.z>");
    process.exit(2);
  }
} catch (err) {
  console.error(err.message);
  process.exit(1);
}
