"use client";
import { push } from "../client";

/* eslint-disable @typescript-eslint/no-explicit-any */
export type Listen = { stop(): void; where: "device" | "browser" };
export const canListen = () => typeof window !== "undefined" && !!((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);
/**
 * Each side transcribes only its own microphone, so every line has a certain speaker.
 * Uses on-device recognition where the browser has it. Otherwise the browser's own speech service hears the audio,
 * which is not covered by a BAA: fine for testing, not for patients.
 */
export async function listen(session: string, speaker: "provider" | "patient", onText: (t: string, final: boolean) => void, onError: (m: string) => void): Promise<Listen> {
  const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition; if (!SR) throw new Error("This browser cannot transcribe. Use Chrome or Edge, or type the key points.");
  const r = new SR(); r.lang = "en-US"; r.continuous = true; r.interimResults = true; let where: Listen["where"] = "browser", on = true;
  try { if (SR.available && "processLocally" in r) { let s = await SR.available({ langs: ["en-US"], processLocally: true }); if (s === "downloadable" && SR.install) s = (await SR.install({ langs: ["en-US"], processLocally: true })) ? "available" : s; if (s === "available") { r.processLocally = true; where = "device"; } } } catch { /* older browser */ }
  r.onresult = (e: any) => { for (let i = e.resultIndex; i < e.results.length; i++) { const t = e.results[i][0].transcript.trim(); if (!t) continue; onText(t, e.results[i].isFinal); if (e.results[i].isFinal) push("transcripts", { session_id: session, speaker, body: t }).catch(() => onError("A line of the transcript could not be saved.")); } };
  r.onerror = (e: any) => { if (e.error === "not-allowed" || e.error === "service-not-allowed") { on = false; onError("The browser blocked the microphone for transcription."); } };
  r.onend = () => { if (on) try { r.start(); } catch { /* already running */ } }; r.start(); return { where, stop() { on = false; r.stop(); } };
}
