export function parseVersion(v: string): { major: number; minor: number; patch: number; pre: string | null };
export function nextVersion(current: string, bump: string): string;
export function compareVersions(a: string, b: string): number;
export function setJsonVersion(text: string, version: string): string;
export function setCargoTomlVersion(text: string, version: string): string;
export function setCargoLockVersion(text: string, crate: string, version: string): string;
export function readCargoTomlVersion(text: string): string | null;
export function releaseChangelog(text: string, version: string, date: string): string;
