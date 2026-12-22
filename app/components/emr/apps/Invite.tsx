"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { api, rpc, sb, useSurfaceClient as bindSurface, type Row } from "@/lib/emr/client";
import { ROLES } from "@/lib/emr/format";
import { SignInFrame } from "../session";
import { Btn, Check, Field, Loading, Note, Trouble, useLoad } from "../ui";

export default function Invite({ token }: { token: string }) {
  const { data: i, error } = useLoad(async () => (await rpc<Row | null>("emr_invite_peek", { p_token: token })) ?? { state: "missing" }, [token]);
  const [pw, setPw] = useState(""), [again, setAgain] = useState(""), [terms, setTerms] = useState(false), [err, setErr] = useState(""), r = useRouter();
  const go = async () => { setErr(""); if (pw !== again) return setErr("The two passwords do not match."); if (!terms) return setErr("Please accept the terms to continue."); try { await api("accept_invite", { token, password: pw }); bindSurface(i!.role === "patient" ? "portal" : "staff"); await sb().auth.signInWithPassword({ email: i!.email, password: pw }); r.replace(i!.role === "patient" ? `/emr/portal/${i!.clinic_slug}` : "/emr"); } catch (e) { setErr((e as Error).message); } };
  const aside = "One link, one person. It works once and expires after 24 hours.";
  if (error) return <SignInFrame title="Invitation" aside={aside}><Trouble error={error} /></SignInFrame>; if (!i) return <SignInFrame title="Invitation" aside={aside}><Loading /></SignInFrame>;
  if (i.state !== "valid") return <SignInFrame title={i.state === "expired" ? "This invitation has expired" : i.state === "used" ? "You already have an account" : "This link is no longer valid"} aside={aside}><p className="text-ink2">{i.state === "used" ? "This link was already used. Sign in with your password." : "Ask the person who invited you to send a new link."}</p><Btn label="Go to sign in" kind="primary" onClick={() => r.push("/emr")} /></SignInFrame>;
  return <SignInFrame title={`Welcome, ${i.name.split(" ")[0]}`} sub={`${i.tenant ?? "PractMD"} invited you as ${(ROLES[i.role] ?? i.role).toLowerCase()}. Set a password for ${i.email}.`} aside={aside}><form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); void go(); }}><Field label="Password" type="password" value={pw} set={setPw} hint="At least 10 characters, with a letter and a number" auto="new-password" /><Field label="Type it again" type="password" value={again} set={setAgain} auto="new-password" /><Check label="I accept the PractMD terms and will keep patient information private" value={terms} set={setTerms} />{err && <Trouble error={err} />}<Btn label="Create my account" kind="primary" size="lg" wide submit /></form><Note tone="info">Nobody at PractMD or your clinic will ever ask for this password.</Note></SignInFrame>;
}
