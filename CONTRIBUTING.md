# Contributing

Thanks for helping improve OpenSpec Visualizer. This guide covers the local
workflow; see the [README](./README.md) for prerequisites.

## Setup

```bash
pnpm install
pnpm tauri dev
```

Optional environment variables are documented in [`.env.example`](./.env.example).

## Before opening a pull request

Run the same checks a reviewer will:

```bash
pnpm lint          # ESLint (TypeScript + Vue)
pnpm format:check  # Prettier
pnpm typecheck     # vue-tsc
pnpm test          # Vitest unit tests
pnpm lint:rust     # rustfmt --check + clippy -D warnings
pnpm test:rust     # cargo test
```

`pnpm format` and `pnpm lint:fix` fix most formatting and lint issues
automatically; `cargo fmt` does the same for Rust (run it in `src-tauri/`).

## Code layout

| Path                     | What lives there                                                                        |
| ------------------------ | --------------------------------------------------------------------------------------- |
| `src/lib/`               | Pure TypeScript logic (parsing, grouping, errors). No Vue, no Tauri: easy to unit test. |
| `src/lib/__tests__/`     | Vitest tests for `src/lib/`.                                                            |
| `src/components/`        | Vue components. Keep them presentational; put logic in `src/lib/`.                      |
| `src/stores/`            | Pinia store for saved projects and themes.                                              |
| `src-tauri/src/lib.rs`   | Tauri commands (file system, config, watcher) and their tests.                          |
| `src-tauri/src/error.rs` | `AppError`, the error type every command returns.                                       |

## Guidelines

- **Ship tests with the change.** New logic in `src/lib/` or a new Tauri command
  should come with tests in the same commit.
- **Keep commits small and focused.** One logical change per commit, with a
  message in the imperative mood ("Add …", "Fix …").
- **Errors from commands** must be `AppError` variants, not strings. Add a new
  variant (and its `kind`) when the frontend needs to tell a case apart.
- **File-system safety.** Anything that takes a path from the UI and deletes or
  moves files must go through `resolve_change_dir` (or an equivalent guard) and
  needs a test for path traversal.
- Update `CHANGELOG.md` under **Unreleased** for user-visible changes.
