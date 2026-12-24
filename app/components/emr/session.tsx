"use client";
import { setHomeZone } from "@/lib/emr/format";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { report, rpc, sb, useSurfaceClient as bindSurface, type Row, type Surface } from "@/lib/emr/client";
import { Btn, Field, Loading, Note, Trouble } from "./ui";
import { DEMO_PASSWORD, chosen, clearChosen, tabPersona } from "@/lib/emr/demo";
import { Wordmark } from "./Brand";
import Voice from "./Voice";
import dynamic from "next/dynamic";

const Riffle = dynamic(() => import("@lucasmarkes/hairline/react").then((m) => m.Riffle), { ssr: false });
export type Me = { kind: "platform" | "staff" | "patient"; user_id: string; name: string; email: string; role: string; status: string; perms: string[]; tenant: Row; clinics: Row[]; provider: Row | null; patients: Row[] };
type Ctx = { me: Me; can: (p: string) => boolean; clinic: Row; setClinic: (id: string) => void; refresh: () => Promise<void>; signOut: () => Promise<void> };
const C = createContext<Ctx | null>(null);
export const useMe = () => { const c = useContext(C); if (!c) throw new Error("useMe outside a session"); return c; };
const IDLE_MS = 15 * 60 * 1000;

export function SignInFrame({ children, title, sub, aside }: { children: ReactNode; title: string; sub?: string; aside: string }) {
  return <div className="grid min-h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]"><div className="flex flex-col px-6 py-8 sm:px-12"><Link href="/emr" aria-label="PractMD home"><Wordmark /></Link><div className="m-auto w-full max-w-[380px] py-10"><h1 className="text-[26px] leading-8">{title}</h1>{sub && <p className="mt-2 text-ink2">{sub}</p>}<div className="mt-6 flex flex-col gap-4">{children}</div></div></div>
    <aside className="hidden flex-col justify-center border-l border-rule bg-sheet px-12 lg:flex"><div className="mx-auto w-full max-w-[520px] text-[#02767c]"><Riffle /></div><p className="mx-auto mt-6 max-w-[40ch] text-center text-[17px] leading-7 text-ink2">{aside}</p></aside></div>;
}

export function SignIn({ onDone, title, sub, aside, footer }: { onDone: () => void; title: string; sub?: string; aside: string; footer?: ReactNode }) {
  const [demo] = useState(() => chosen() ?? tabPersona()), [auto] = useState(() => typeof window !== "undefined" && new URLSearchParams(location.search).has("go")), [email, setEmail] = useState(demo?.email ?? ""), [pw, setPw] = useState(demo ? DEMO_PASSWORD : ""), [err, setErr] = useState("");
  const go = async () => { setErr(""); if (!email || !pw) return setErr("Enter your email and password."); const { error } = await sb().auth.signInWithPassword({ email: email.trim(), password: pw }); if (error) setErr(/invalid/i.test(error.message) ? "That email and password do not match." : /fetch/i.test(error.message) ? "You appear to be offline. Check your connection and try again." : error.message); else { clearChosen(); onDone(); } };
  // A walkthrough link opens the tab signed in. The demo password is public, and this never runs for a real account.
  // eslint-disable-next-line react-hooks/set-state-in-effect -- runs once, on a link made for this
  useEffect(() => { if (auto && demo && chosen()) void go(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return <SignInFrame title={title} sub={sub} aside={aside}><form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); void go(); }}><Field label="Email" type="email" value={email} set={setEmail} auto="username" /><Field label="Password" type="password" value={pw} set={setPw} auto="current-password" />{err && <Trouble error={err} />}<Btn label="Sign in" kind="primary" size="lg" wide submit /></form>{demo && <p className="rounded-lg bg-act-soft px-3 py-2">Filled in for {demo.name}, {demo.role.toLowerCase()}. Press Sign in.</p>}{footer}<Link href="/" className="text-ink2 underline underline-offset-2">Choose another demo persona</Link></SignInFrame>;
}

export function Session({ surface, kind, children, signIn, gate }: { surface: Surface; kind: Me["kind"]; children: ReactNode; signIn: (done: () => void) => ReactNode; gate?: (me: Me) => ReactNode | null }) {
  bindSurface(surface); const path = usePathname();
  const [me, setMe] = useState<Me | null>(null), [state, setState] = useState<"load" | "out" | "in" | "err">("load"), [err, setErr] = useState(""), [clinicId, setClinicId] = useState(""), [timedOut, setTimedOut] = useState(false);
  const refresh = useCallback(async () => { bindSurface(surface); const { data } = await sb().auth.getSession(), want = chosen(); if (data.session && want && data.session.user.email !== want.email) { await sb().auth.signOut({ scope: "local" }); setMe(null); setState("out"); return; } if (data.session) clearChosen(); if (!data.session) { setMe(null); setState("out"); return; } try { const m = await rpc<Me>("emr_me"); setMe(m); setState("in"); setErr(""); } catch (e) { setErr((e as Error).message); setState("err"); } }, [surface]);
  const signOut = useCallback(async () => { bindSurface(surface); await sb().auth.signOut({ scope: "local" }); setMe(null); setState("out"); }, [surface]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- reads the saved clinic once, after hydration
  useEffect(() => { try { setClinicId(localStorage.getItem("practmd-emr-clinic") ?? ""); } catch {} void refresh(); }, [refresh]);
  // Signs out after 15 minutes without activity. A live video visit counts as activity.
  useEffect(() => { if (state !== "in") return; let last = Date.now(); const hit = () => { last = Date.now(); }; const ev = ["pointerdown", "keydown", "scroll", "emr-active"]; ev.forEach((e) => window.addEventListener(e, hit, { passive: true })); const t = setInterval(() => { if (Date.now() - last > IDLE_MS) { setTimedOut(true); void signOut(); } }, 15000); return () => { ev.forEach((e) => window.removeEventListener(e, hit)); clearInterval(t); }; }, [state, signOut]);
  // A screen that breaks reports itself, so PractMD hears about it before the clinic calls.
  useEffect(() => { if (state !== "in") return; const e = (x: ErrorEvent) => report(x.message), r = (x: PromiseRejectionEvent) => report(String(x.reason?.message ?? x.reason)); window.addEventListener("error", e); window.addEventListener("unhandledrejection", r); return () => { window.removeEventListener("error", e); window.removeEventListener("unhandledrejection", r); }; }, [state]);
  if (state === "load") return <div className="p-10"><Loading label="Opening PractMD" /></div>;
  if (state === "err") return <div className="mx-auto max-w-lg p-10"><Trouble error={err} retry={() => void refresh()} /></div>;
  if (state === "out" || !me) return <>{timedOut && <div className="fixed inset-x-0 top-3 z-50 mx-auto w-fit"><Note>You were signed out after 15 minutes without activity.</Note></div>}{signIn(() => { setTimedOut(false); void refresh(); })}</>;
  const wrong = me.kind !== kind ? "This account belongs to a different part of PractMD." : me.kind === "staff" && me.status !== "active" ? "Your account is not active. Please contact your clinic." : me.kind === "staff" && me.tenant?.status === "suspended" ? "Your organization's access is paused. Please contact PractMD support." : "";
  if (wrong) return <div className="mx-auto flex max-w-lg flex-col gap-4 p-10"><Wordmark /><Note>{wrong}</Note><Btn label="Sign out" onClick={signOut} /></div>;
  const clinics = me.clinics ?? [], clinic = clinics.find((c) => c.id === clinicId) ?? clinics[0] ?? {}; setHomeZone(me.provider?.timezone ?? clinic.timezone);
  const v: Ctx = { me, can: (p) => (me.perms ?? []).includes(p), clinic, setClinic: (id) => { setClinicId(id); try { localStorage.setItem("practmd-emr-clinic", id); } catch {} }, refresh, signOut };
  // Voice typing is a provider tool: only in Ops, and only for someone signed in as a provider.
  return <C.Provider value={v}>{gate?.(me) ?? children}{path?.startsWith("/emr/ops") && me.provider && <Voice />}</C.Provider>;
}
