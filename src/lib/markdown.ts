import MarkdownIt from "markdown-it";

// Raw HTML is disabled: spec files come from arbitrary repositories and the
// output is injected with v-html.
const md = new MarkdownIt({ html: false, linkify: true, breaks: true });

export function renderMd(text: string): string {
  return md.render(text);
}
