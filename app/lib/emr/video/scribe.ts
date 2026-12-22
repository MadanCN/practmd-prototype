"use client";
import { push } from "../client";

/* eslint-disable @typescript-eslint/no-explicit-any */
export type Where = "device" | "browser";
export type Listen = { stop(): void; where: Where };
export const canListen = () => typeof window !== "undefined" && !!((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);

// A browser gives one page one listener. Voice typing goes first; the scribe waits and then carries on.
let first = 0; const waiting = new Set<() => void>();
/**
 * Turns this microphone into text. Uses on-device recognition where the browser has it. Otherwise the browser's own
 * speech service hears the audio, which is not covered by a BAA: fine for testing, not for patients.
 */
export async function speechOn(o: { interim: (t: string) => void; final: (t: string) => void; error: (m: string) => void; first?: boolean }): Promise<{ where: Where; pause(on: boolean): void; stop(): void }> {
  const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition; if (!SR) throw new Error("This browser cannot turn speech into text. Use Chrome, Edge or Safari.");
  const r = new SR(); r.lang = "en-US"; r.continuous = true; r.interimResults = true; let where: Where = "browser", on = true, held = false, ok = 0;
  try { if (SR.available && "processLocally" in r) { let s = await SR.available({ langs: ["en-US"], processLocally: true }); if (s === "downloadable" && SR.install) s = (await SR.install({ langs: ["en-US"], processLocally: true })) ? "available" : s; if (s === "available") { r.processLocally = true; where = "device"; } } } catch { /* older browser */ }
  const go = () => { if (on && !held && (o.first || !first)) try { r.start(); } catch { /* already running */ } }, sync = () => { if (o.first || !first) go(); else r.stop(); };
  r.onresult = (e: any) => { for (let i = e.resultIndex; i < e.results.length; i++) { const t = e.results[i][0].transcript.trim(); if (!t || (held && !e.results[i].isFinal)) continue; ok = Date.now(); if (e.results[i].isFinal) { o.interim(""); o.final(t); } else o.interim(t); } };
  r.onerror = (e: any) => { if (e.error === "not-allowed" || e.error === "service-not-allowed") { on = false; o.error("Your browser blocked the microphone. Allow it in the address bar, then try again."); } else if (e.error === "network") o.error("The speech service cannot be reached. Check your connection."); else if (e.error === "audio-capture") { on = false; o.error("No microphone was found."); } };
  r.onend = () => { if (on && !held) setTimeout(go, Date.now() - ok < 1000 ? 0 : 250); };
  if (o.first) { first++; waiting.forEach((f) => f()); } else waiting.add(sync); go();
  return { where, pause(h) { held = h; if (h) { r.stop(); o.interim(""); } else go(); }, stop() { if (!on && !o.first) { waiting.delete(sync); return; } on = false; r.stop(); if (o.first) { o.first = false; first--; setTimeout(() => waiting.forEach((f) => f()), 300); } else waiting.delete(sync); } };
}
/** The visit scribe. Each side transcribes only its own microphone, so every line has a certain speaker. */
export async function listen(session: string, speaker: "provider" | "patient", onText: (t: string, final: boolean) => void, onError: (m: string) => void): Promise<Listen> {
  const r = await speechOn({ interim: (t) => onText(t, false), final: (t) => { onText(t, true); push("transcripts", { session_id: session, speaker, body: t }).catch(() => onError("A line of the transcript could not be saved.")); }, error: onError }); return { where: r.where, stop: r.stop };
}
