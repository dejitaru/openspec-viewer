// Pure helpers for keeping the app version in sync. See scripts/bump-version.mjs.

const SEMVER = /^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?$/;

export function parseVersion(v) {
  const m = SEMVER.exec(v);
  if (!m) throw new Error(`Not a valid semver version: "${v}"`);
  return { major: +m[1], minor: +m[2], patch: +m[3], pre: m[4] ?? null };
}

/** Resolves "major" | "minor" | "patch" | "x.y.z" against the current version. */
export function nextVersion(current, bump) {
  const c = parseVersion(current);
  if (bump === "major") return `${c.major + 1}.0.0`;
  if (bump === "minor") return `${c.major}.${c.minor + 1}.0`;
  if (bump === "patch") return c.pre ? `${c.major}.${c.minor}.${c.patch}` : `${c.major}.${c.minor}.${c.patch + 1}`;
  parseVersion(bump);
  if (compareVersions(bump, current) <= 0) throw new Error(`New version ${bump} must be greater than ${current}`);
  return bump;
}

export function compareVersions(a, b) {
  const x = parseVersion(a);
  const y = parseVersion(b);
  for (const k of ["major", "minor", "patch"]) if (x[k] !== y[k]) return x[k] - y[k];
  if (x.pre === y.pre) return 0;
  if (!x.pre) return 1;
  if (!y.pre) return -1;
  return x.pre < y.pre ? -1 : 1;
}

export function setJsonVersion(text, version) {
  const out = text.replace(/("version"\s*:\s*")[^"]*(")/, `$1${version}$2`);
  if (out === text && !text.includes(`"version": "${version}"`)) throw new Error("No version field found in JSON");
  return out;
}

/** Updates `version` in the [package] table only. */
export function setCargoTomlVersion(text, version) {
  const out = text.replace(/(\[package\][^[]*?\nversion\s*=\s*")[^"]*(")/, `$1${version}$2`);
  if (!/\[package\][^[]*?\nversion\s*=/.test(text)) throw new Error("No [package] version in Cargo.toml");
  return out;
}

/** Updates the lock entry for `crate` so `cargo build --locked` keeps working. */
export function setCargoLockVersion(text, crate, version) {
  const re = new RegExp(`(\\[\\[package\\]\\]\\nname = "${crate}"\\nversion = ")[^"]*(")`);
  if (!re.test(text)) throw new Error(`Crate ${crate} not found in Cargo.lock`);
  return text.replace(re, `$1${version}$2`);
}

export function readCargoTomlVersion(text) {
  const m = /\[package\][^[]*?\nversion\s*=\s*"([^"]*)"/.exec(text);
  return m ? m[1] : null;
}

/**
 * Turns the "## [Unreleased]" section into "## [version] - date", opens a new
 * empty Unreleased section and updates the compare links at the bottom.
 */
export function releaseChangelog(text, version, date) {
  if (!/^## \[Unreleased\]/m.test(text)) throw new Error("CHANGELOG has no [Unreleased] section");
  const body = text.split(/^## \[Unreleased\][ \t]*$/m)[1].split(/^## \[/m)[0];
  if (!body.trim()) throw new Error("CHANGELOG [Unreleased] section is empty: nothing to release");
  if (new RegExp(`^## \\[${version.replace(/\./g, "\\.")}\\]`, "m").test(text)) {
    throw new Error(`CHANGELOG already has a ${version} section`);
  }
  let out = text.replace(/^## \[Unreleased\][ \t]*$/m, `## [Unreleased]\n\n## [${version}] - ${date}`);
  const link = /^\[Unreleased\]: (.+)\/compare\/v([^.\s]+\.[^.\s]+\.[^.\s]+)\.\.\.HEAD$/m.exec(out);
  if (link) {
    const [line, base, prev] = link;
    out = out.replace(
      line,
      `[Unreleased]: ${base}/compare/v${version}...HEAD\n[${version}]: ${base}/compare/v${prev}...v${version}`
    );
  }
  return out;
}
