"use client";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

// The URL and publishable key are meant to be public; row-level security is what protects data.
const URL_ = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://hgsnsmlwlcicuifiyltj.supabase.co";
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "sb_publishable_Ba0dPlKJsD4rroedUv_r8A_1pJL5REI";

export type Surface = "admin" | "staff" | "portal";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Row = Record<string, any>;
const clients: Record<string, SupabaseClient> = {};
let current: Surface = "staff";
/** Each surface keeps its own sign-in, so a provider and a patient can be open side by side. */
export function useSurfaceClient(s: Surface) { current = s; }
/** A demo persona opened from the start page or the walkthrough keeps its own sign-in in its own tab. */
export const tabSlot = () => { if (typeof window === "undefined") return ""; try { const d = new URLSearchParams(location.search).get("demo"); if (d) sessionStorage.setItem("practmd-slot", d.replace(/[^a-z0-9-]/gi, "").slice(0, 40)); return sessionStorage.getItem("practmd-slot") ?? ""; } catch { return ""; } };
export function sb(): SupabaseClient {
  const t = tabSlot(), k = `practmd-emr-${current}${t && `-${t}`}`;
  return (clients[k] ??= createClient(URL_, KEY, { auth: { storageKey: k, persistSession: true, autoRefreshToken: true, detectSessionInUrl: false } }));
}

export class AppError extends Error { hint?: string; constructor(m: string, hint?: string) { super(m); this.hint = hint; } }
function fail(e: { message: string; hint?: string; code?: string }): never {
  const m = e.message || "Something went wrong. Please try again.";
  if (/failed to fetch|network/i.test(m)) throw new AppError("You appear to be offline. Check your connection and try again.");
  if (/row-level security|permission denied/i.test(m)) throw new AppError("You do not have permission to do this.");
  if (/duplicate key/i.test(m)) throw new AppError("That already exists.");
  if (/violates foreign key/i.test(m)) throw new AppError("This is in use, so it cannot be removed. Make it inactive instead.");
  throw new AppError(m, e.hint);
}
export async function rpc<T = Row>(name: string, args: Row = {}): Promise<T> { const { data, error } = await sb().rpc(name, args); if (error) fail(error); return data as T; }
type Q = { eq?: Row; in?: Record<string, string[]>; gte?: Row; lte?: Row; is?: Record<string, null>; ilike?: Row; order?: string; desc?: boolean; limit?: number; select?: string };
export async function list<T = Row>(table: string, o: Q = {}): Promise<T[]> {
  let q = sb().from(`emr_${table}`).select(o.select ?? "*");
  for (const [k, v] of Object.entries(o.eq ?? {})) q = q.eq(k, v);
  for (const [k, v] of Object.entries(o.in ?? {})) { if (!v.length) return []; q = q.in(k, v); }
  for (const [k, v] of Object.entries(o.gte ?? {})) q = q.gte(k, v);
  for (const [k, v] of Object.entries(o.lte ?? {})) q = q.lte(k, v);
  for (const [k, v] of Object.entries(o.is ?? {})) q = q.is(k, v);
  for (const [k, v] of Object.entries(o.ilike ?? {})) q = q.ilike(k, v);
  if (o.order) q = q.order(o.order, { ascending: !o.desc });
  if (o.limit) q = q.limit(o.limit);
  const { data, error } = await q; if (error) fail(error); return data as T[];
}
export async function add<T = Row>(table: string, row: Row | Row[]): Promise<T[]> { const { data, error } = await sb().from(`emr_${table}`).insert(row).select(); if (error) fail(error); return data as T[]; }
/** Insert into a table whose rows the writer may not read back. */
export async function push(table: string, row: Row) { const { error } = await sb().from(`emr_${table}`).insert(row); if (error) fail(error); }
export async function put(table: string, id: string | Row, patch: Row) {
  let q = sb().from(`emr_${table}`).update(patch); for (const [k, v] of Object.entries(typeof id === "string" ? { id } : id)) q = q.eq(k, v);
  const { error } = await q; if (error) fail(error);
}
export async function del(table: string, match: Row) { let q = sb().from(`emr_${table}`).delete(); for (const [k, v] of Object.entries(match)) q = q.eq(k, v); const { error } = await q; if (error) fail(error); }
export async function api<T = Row>(action: string, body: Row = {}): Promise<T> {
  const { data } = await sb().auth.getSession();
  let r: Response; try { r = await fetch(`${URL_}/functions/v1/emr-api`, { method: "POST", headers: { "Content-Type": "application/json", apikey: KEY, Authorization: `Bearer ${data.session?.access_token ?? KEY}` }, body: JSON.stringify({ action, ...body }) }); } catch { throw new AppError("You appear to be offline. Check your connection and try again."); }
  const b = await r.json().catch(() => ({})); if (!r.ok) throw new AppError(b.error || "The service did not respond. Please try again."); return b as T;
}
const TYPES = ["application/pdf", "image/jpeg", "image/png", "image/heic", "image/webp"];
export async function upload(tenant: string, patient: string, file: File) {
  if (!TYPES.includes(file.type)) throw new AppError("Use a PDF, JPG, PNG, HEIC or WebP file.");
  if (file.size > 10 * 1024 * 1024) throw new AppError("That file is larger than 10 MB.");
  const ext = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "bin", path = `${tenant}/${patient}/${crypto.randomUUID()}.${ext}`;
  const { error } = await sb().storage.from("emr-files").upload(path, file, { contentType: file.type }); if (error) fail(error); return path;
}
export async function openFile(path: string) {
  const w = window.open("", "_blank"); const { data, error } = await sb().storage.from("emr-files").createSignedUrl(path, 60);
  if (error || !data) { w?.close(); fail(error ?? { message: "File not found" }); } if (w) { w.opener = null; w.location.href = data!.signedUrl; }
}

/** A person's own settings, kept with their account so they follow them between computers. */
export async function savePref(key: string, value: unknown) { const { error } = await sb().from("emr_user_prefs").upsert({ key, value, updated_at: new Date().toISOString() }, { onConflict: "user_id,key" }); if (error) fail(error); }
export async function readPref<T>(key: string): Promise<T | null> { return ((await list("user_prefs", { eq: { key } }))[0]?.value as T) ?? null; }
/** Tells PractMD that a screen failed. Only the message and the page address are sent, with ids removed. */
export const report = (m: string) => { void rpc("emr_feedback_send", { d: { kind: "error", body: m.slice(0, 400), page: location.pathname.replace(/[0-9a-f-]{36}/g, "id") } }).catch(() => {}); };
