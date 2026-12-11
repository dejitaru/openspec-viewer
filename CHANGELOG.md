# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.2.0] - 2026-12-11

### Added

- Vitest unit tests for the spec parser, change grouping, open-questions editing,
  markdown rendering and error handling (`pnpm test`).
- More Rust tests for change-folder resolution: traversal, missing folders,
  files and symlinks escaping `openspec/changes/` (`pnpm test:rust`).
- ESLint, Prettier, rustfmt and clippy setup (`pnpm lint`, `pnpm format:check`,
  `pnpm lint:rust`).
- `CONTRIBUTING.md`, `.env.example` and this changelog.
- `pnpm release` and `pnpm version:check` keep the version in sync across
  `package.json`, `Cargo.toml` and `tauri.conf.json` and tag each release.

### Changed

- Tauri commands now return a structured `{ kind, message }` error instead of a
  plain string.
- `App.vue` split into `FileSidebar`, `DocHeader` and reusable spec components;
  pure logic moved to `src/lib/`.

### Fixed

- Backend errors showed up as "Error reading file: undefined" (or
  "[object Object]" in the delete dialog) because the UI read `.message` from a
  string. They now show the real cause.
- Failures loading or saving settings are now shown in the UI instead of only
  being logged to the console.

## [0.1.0] - 2026-10-20

### Added

- Browse OpenSpec `specs/` and `changes/` folders: purpose, requirements,
  scenarios, known limitations and non-goals.
- Changes grouped by folder with Proposal / Design / Tasks / Specs tabs, and an
  archive section.
- Inline task checkboxes and per-item Open Questions editing.
- Project picker with saved projects, custom names and icons.
- Themes (One Dark Pro, Dracula, Tokyo Night) stored as editable JSON files.
- Soft delete (move to `changes/.trash/`) and permanent delete of changes.
- Automatic refresh when files change on disk.

### Fixed

- Runaway memory use in `tauri dev` caused by watching the whole project tree.

[Unreleased]: https://github.com/dejitaru/openspec-viewer/compare/v0.2.0...HEAD
[0.2.0]: https://github.com/dejitaru/openspec-viewer/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/dejitaru/openspec-viewer/releases/tag/v0.1.0
