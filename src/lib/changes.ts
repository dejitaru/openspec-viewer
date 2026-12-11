export interface OpenSpecEntry {
  path: string;
  relative: string;
  section: string;
}

export type ChangeFileKind = "design" | "proposal" | "tasks" | "specs" | "other";

export interface ChangeFileTab {
  kind: ChangeFileKind;
  order: number;
  label: string;
  icon: string;
  path: string;
  relative: string;
}

export interface ChangeSpecFile {
  path: string;
  relative: string;
  capability: string;
}

export interface ChangeGroup {
  folder: string;
  entries: OpenSpecEntry[];
  tabs: ChangeFileTab[];
  specFiles: ChangeSpecFile[];
}

const ARCHIVE_PREFIX = "archive/";

/** Change folder a file belongs to, e.g. "add-x" or "archive/add-x". */
export function changeFolderOf(relative: string): string {
  const idx = relative.indexOf("/");
  if (idx === -1) return relative;
  const first = relative.slice(0, idx);
  if (first === "archive") {
    const rest = relative.slice(idx + 1);
    const idx2 = rest.indexOf("/");
    return idx2 === -1 ? relative : `${ARCHIVE_PREFIX}${rest.slice(0, idx2)}`;
  }
  return first;
}

export function isArchived(folder: string): boolean {
  return folder.startsWith(ARCHIVE_PREFIX);
}

/** Display name for a change folder ("archive/add-x" -> "add-x"). */
export function changeLabel(folder: string): string {
  return isArchived(folder) ? folder.slice(ARCHIVE_PREFIX.length) : folder;
}

function relativeToFolder(folder: string, relative: string): string {
  return relative === folder ? relative : relative.slice(folder.length + 1);
}

/** Capability name for a delta spec inside a change ("specs/<cap>/spec.md"), or null. */
export function specCapabilityOf(folder: string, relative: string): string | null {
  const match = relativeToFolder(folder, relative).match(/^specs\/(.+?)\/spec\.md$/);
  return match ? match[1] : null;
}

const KNOWN_TABS: Record<string, Omit<ChangeFileTab, "path" | "relative">> = {
  "proposal.md": { kind: "proposal", order: 0, label: "Proposal", icon: "📋" },
  "design.md": { kind: "design", order: 1, label: "Design", icon: "📐" },
  "tasks.md": { kind: "tasks", order: 2, label: "Tasks", icon: "✅" },
};

function buildGroup(folder: string, entries: OpenSpecEntry[]): ChangeGroup {
  const specFiles: ChangeSpecFile[] = [];
  const tabs: ChangeFileTab[] = [];
  for (const e of entries) {
    const capability = specCapabilityOf(folder, e.relative);
    if (capability) {
      specFiles.push({ path: e.path, relative: e.relative, capability });
      continue;
    }
    const rel = relativeToFolder(folder, e.relative);
    const known = KNOWN_TABS[rel];
    tabs.push(
      known
        ? { ...known, path: e.path, relative: e.relative }
        : { kind: "other", order: 4, label: rel.replace(/\.md$/, ""), icon: "📝", path: e.path, relative: e.relative }
    );
  }
  if (specFiles.length) {
    tabs.push({
      kind: "specs",
      order: 3,
      label: "Specs",
      icon: "📄",
      path: specFiles[0].path,
      relative: specFiles[0].relative,
    });
  }
  tabs.sort((a, b) => a.order - b.order || a.label.localeCompare(b.label));
  return { folder, entries, tabs, specFiles };
}

/** Groups the files under openspec/changes/ by change folder, preserving input order. */
export function groupChanges(entries: OpenSpecEntry[]): ChangeGroup[] {
  const groups = new Map<string, OpenSpecEntry[]>();
  for (const entry of entries) {
    const folder = changeFolderOf(entry.relative);
    if (!groups.has(folder)) groups.set(folder, []);
    groups.get(folder)!.push(entry);
  }
  return Array.from(groups, ([folder, list]) => buildGroup(folder, list));
}

/** The tab a change should open on by default, or null if it only has specs. */
export function preferredTab(group: ChangeGroup): ChangeFileTab | null {
  const order: ChangeFileKind[] = ["proposal", "design", "tasks"];
  for (const kind of order) {
    const tab = group.tabs.find((t) => t.kind === kind);
    if (tab) return tab;
  }
  return group.tabs.find((t) => t.kind !== "specs") ?? null;
}

/** Case-insensitive substring filter over relative and absolute paths. */
export function filterEntries<T extends OpenSpecEntry>(entries: T[], query: string): T[] {
  const q = query.trim().toLowerCase();
  if (!q) return entries;
  return entries.filter((e) => e.relative.toLowerCase().includes(q) || e.path.toLowerCase().includes(q));
}
