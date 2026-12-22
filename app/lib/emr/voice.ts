"use client";
import { speechOn, canListen, type Where } from "./video/scribe";
import { joinSpoken, spoken, type Spoken } from "./note";

const TYPES = new Set(["", "text", "search", "tel", "url", "email", "number"]);
/** Boxes that take speech. Passwords never do. */
export const speakable = (e: EventTarget | null): e is HTMLElement => e instanceof HTMLElement && !e.closest("[data-no-voice]") && ((e instanceof HTMLTextAreaElement && !e.readOnly && !e.disabled) || (e instanceof HTMLInputElement && TYPES.has(e.getAttribute("type") ?? "") && !e.readOnly && !e.disabled) || (e.isContentEditable && !!e.closest("[data-voice]")));
export const nameOf = (e: HTMLElement | null) => { if (!e) return ""; const l = e.getAttribute("aria-label") || ((e as HTMLInputElement).labels?.[0]?.textContent ?? "") || e.getAttribute("placeholder") || "this box"; return l.replace(/\s*(∙|·)?\s*Required$/i, "").trim().slice(0, 40); };
/** Writes where the cursor is, the way typing would, so undo, autosave and checks all still work. */
export function write(e: HTMLElement, s: Spoken) {
  if (e.isContentEditable) { e.closest("[data-voice]")!.dispatchEvent(new CustomEvent("emr-speak", { detail: s })); return; }
  const b = e as HTMLInputElement | HTMLTextAreaElement; if (document.activeElement !== b) b.focus(); if (s.command) { if (s.command === "undo") document.execCommand("undo"); return; }
  let at = b.value.length; try { at = b.selectionStart ?? at; } catch { /* number and email boxes have no cursor position */ } const one = b instanceof HTMLInputElement; let t = joinSpoken(b.value.slice(0, at), s.text ?? ""); if (one) t = t.replace(/\s*\n+\s*/g, " "); if (one && ["number", "tel", "email"].includes(b.type)) t = t.replace(/\s+/g, b.type === "tel" ? " " : "").toLowerCase().trim();
  if (!document.execCommand("insertText", false, t)) { const set = Object.getOwnPropertyDescriptor(one ? HTMLInputElement.prototype : HTMLTextAreaElement.prototype, "value")!.set!; set.call(b, b.value.slice(0, at) + t + b.value.slice(at)); b.dispatchEvent(new Event("input", { bubbles: true })); }
}
export type Dictation = { mute(on: boolean): void; stop(): void; where: Where };
/** One dictation at a time in a browser. While it runs, the visit scribe in this tab waits, because a browser hears one listener. */
export async function dictate(on: { interim: (t: string) => void; final: (s: Spoken) => void; error: (m: string) => void }): Promise<Dictation> { const r = await speechOn({ interim: on.interim, final: (t) => on.final(spoken(t)), error: on.error, first: true }); return { where: r.where, mute: r.pause, stop: r.stop }; }
export { canListen };
