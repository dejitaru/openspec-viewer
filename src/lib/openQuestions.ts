const SECTION_RE = /## Open Questions([\s\S]*?)(?=\n## |$)/;

/** Body of the "## Open Questions" section, or "" if there is none. */
export function parseOpenQuestions(content: string): string {
  const match = content.match(SECTION_RE);
  return match ? match[1].trim() : "";
}

/** Returns `content` with its Open Questions section replaced (or appended). */
export function withOpenQuestions(content: string, questions: string): string {
  if (content.includes("## Open Questions")) {
    return content.replace(/## Open Questions[\s\S]*?(?=\n## |$)/, `## Open Questions\n${questions}\n\n`);
  }
  return content + `\n\n## Open Questions\n${questions}`;
}
