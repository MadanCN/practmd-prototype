// Helpers for the note document. A note is HTML limited to the tags in ALLOWED; anything else is dropped when it is shown.
const dom = (html: string) => new DOMParser().parseFromString(`<body>${html}</body>`, "text/html").body;
const isHead = (e: Element) => /^H[1-4]$/.test(e.tagName);
export const BLANK = "***";
export const plainText = (html?: string | null) => (html ? html.replace(/<\/(p|h[1-6]|li|blockquote)>|<br\s*\/?>/g, "\n").replace(/<[^>]+>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").trim() : "");
/** Text under a heading, for example the plan. */
export const under = (html: string | null | undefined, title: RegExp) => { const m = [...(html ?? "").matchAll(/<h[1-4][^>]*>(.*?)<\/h[1-4]>([\s\S]*?)(?=<h[1-4]|$)/g)].find((x) => title.test(plainText(x[1]))); return m ? plainText(m[2]) : ""; };
export const blanks = (html: string) => html.split(BLANK).length - 1;
export const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const paras = (t: string) => t.split(/\n+/).filter(Boolean).map((l) => `<p>${esc(l)}</p>`).join("");
/** Puts drafted text under its headings. Empty places are filled; text already there is kept unless `replace` is set. */
export function fillSections(html: string, draft: { title: string; text: string }[], replace: boolean) {
  const b = dom(html), left = draft.filter((d) => d.text.trim());
  for (const h of [...b.children].filter(isHead)) { const i = left.findIndex((d) => d.title.trim().toLowerCase() === h.textContent?.trim().toLowerCase()); if (i < 0) continue; const { text } = left.splice(i, 1)[0], own: Element[] = []; for (let n = h.nextElementSibling; n && !isHead(n); n = n.nextElementSibling) own.push(n);
    const now = own.map((x) => x.textContent ?? "").join("\n").trim(); if (now.includes(text.trim())) continue; if (replace || !now || now === BLANK) own.forEach((x) => x.remove()); const end = replace || !now || now === BLANK ? h : own[own.length - 1]; end.insertAdjacentHTML("afterend", paras(text)); }
  return b.innerHTML + left.map((d) => `<h3>${esc(d.title)}</h3>${paras(d.text)}`).join("");
}

// ---------- words from speech ----------
const MARKS: [RegExp, string][] = [[/\s*\bnew paragraph\b\s*/gi, "\n\n"], [/\s*\bnew line\b\s*/gi, "\n"], [/\s*\b(?:full stop)\b/gi, "."], [/(?<!\b(?:a|the|this|that|time|each|long|short|last|first|one|trial))\s+period\b(?!\s+of)/gi, "."], [/^period$/i, "."], [/\s*\bcomma\b/gi, ","], [/\s*\bquestion mark\b/gi, "?"], [/\s*\bexclamation (?:point|mark)\b/gi, "!"], [/\s*\bsemicolon\b/gi, ";"], [/(?<!\b(?:the|a|her|his|their|my))\s+colon\b(?!\s+(?:cancer|polyp|exam))/gi, ":"]];
export type Spoken = { text?: string; command?: "undo" | "next" };
export const spoken = (raw: string): Spoken => { const t = raw.trim(); if (/^(scratch|undo) that\.?$/i.test(t)) return { command: "undo" }; if (/^next (blank|field)\.?$/i.test(t)) return { command: "next" }; return { text: MARKS.reduce((x, [a, b]) => x.replace(a, b), t) }; };
/** Adds the space and the capital letter that the text before the cursor calls for. */
export const joinSpoken = (before: string, t: string) => { let x = t.replace(/([.?!]\s+|\n)([a-z])/g, (_, a, c) => a + c.toUpperCase()); if (/^$|[.?!]\s*$|\n\s*$/.test(before)) x = x.replace(/^(\s*)([a-z])/, (_, a, c) => a + c.toUpperCase()); return (before && !/[\s(\n]$/.test(before) && !/^[\s.,?!;:]/.test(x) ? " " : "") + x; };
export const headings = (html?: string | null) => [...(html ?? "").matchAll(/<h[1-4][^>]*>(.*?)<\/h[1-4]>/g)].map((m) => plainText(m[1])).filter(Boolean);
