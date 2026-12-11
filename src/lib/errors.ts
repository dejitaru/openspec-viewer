/** Shape of errors returned by Tauri commands (see src-tauri/src/error.rs). */
export interface CommandError {
  kind: string;
  message: string;
}

export function isCommandError(err: unknown): err is CommandError {
  return (
    typeof err === "object" &&
    err !== null &&
    typeof (err as CommandError).kind === "string" &&
    typeof (err as CommandError).message === "string"
  );
}

/** Human-readable message for anything thrown by `invoke` or regular code. */
export function errorMessage(err: unknown): string {
  if (typeof err === "string") return err;
  if (isCommandError(err)) return err.message;
  if (err instanceof Error) return err.message;
  return String(err);
}

/** Machine-readable error kind, or "unknown" when the error did not come from a command. */
export function errorKind(err: unknown): string {
  return isCommandError(err) ? err.kind : "unknown";
}
