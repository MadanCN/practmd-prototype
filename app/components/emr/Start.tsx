"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Copy } from "lucide-react";
import { DEMO_PASSWORD, PERSONAS, demoEmail, type Persona } from "@/lib/emr/demo";
import { Wordmark } from "./Brand";
import { Face } from "./ui";

function CopyText({ text, what }: { text: string; what: string }) {
  const [ok, setOk] = useState(false); useEffect(() => { if (!ok) return; const t = setTimeout(() => setOk(false), 1500); return () => clearTimeout(t); }, [ok]);
  return <button type="button" onClick={() => void navigator.clipboard.writeText(text).then(() => setOk(true)).catch(() => {})} aria-label={`Copy ${what}`} title={`Copy ${what}`} className="group flex min-h-8 w-full min-w-0 items-center gap-2 rounded-md px-2 text-left hover:bg-sunk"><span className="num min-w-0 select-all break-all sm:whitespace-nowrap">{text}</span><span className="flex-none text-ink2">{ok ? <Check size={14} className="text-good" /> : <Copy size={14} className="opacity-50 group-hover:opacity-100" />}</span><span role="status" className="sr-only">{ok ? "Copied" : ""}</span></button>;
}
const Row = ({ p }: { p: Persona }) => <li className="grid items-center gap-x-5 gap-y-3 border-b border-rule px-4 py-4 last:border-0 md:grid-cols-[minmax(0,1fr)_318px_auto] md:px-5">
  <div className="flex min-w-0 items-start gap-3"><Face name={p.name} size={40} /><div className="min-w-0"><h3 className="text-[16px] leading-6">{p.role}</h3><p className="text-ink2">{p.name.toLowerCase() === p.role.toLowerCase() ? "" : `${p.name}. `}{p.does}</p></div></div>
  <dl className="grid grid-cols-[72px_minmax(0,1fr)] items-center text-[13px]"><dt className="text-ink2">Username</dt><dd className="min-w-0"><CopyText text={demoEmail(p.key)} what={`username for ${p.role}`} /></dd><dt className="text-ink2">Password</dt><dd className="min-w-0"><CopyText text={DEMO_PASSWORD} what={`password for ${p.role}`} /></dd></dl>
  <Link href={`${p.href}?demo=${p.key}`} aria-label={`Open as ${p.role}`} className="flex h-10 items-center justify-center gap-2 rounded-lg bg-act px-4 font-medium text-[var(--color-on-accent)] hover:opacity-90">Open<ArrowRight size={16} /></Link></li>;

/** Every way into the EMR, in the order care happens. */
export default function Start() {
  return <div className="mx-auto max-w-[1240px] px-4 py-8 md:px-8 lg:grid lg:grid-cols-[272px_minmax(0,1fr)] lg:gap-12 lg:py-14"><header className="mb-10 lg:sticky lg:top-14 lg:mb-0 lg:self-start"><Wordmark height={32} /><h1 className="mt-8 text-[30px] leading-9">Choose who you are at the clinic</h1><p className="mt-3 max-w-[46ch] text-[15px] leading-6 text-ink2">One behavioral health clinic, seen by everyone who works there or is cared for there. Press Open and the sign-in is filled in for you.</p>
      <nav aria-label="Groups" className="mt-8 hidden lg:block"><ol>{PERSONAS.map((g, i) => <li key={g.group} className="relative flex gap-3 pb-5 last:pb-0">{i < PERSONAS.length - 1 && <i aria-hidden className="absolute left-[5px] top-4 h-full w-0.5 bg-act" />}<span className="node on relative mt-1" /><a href={`#g${i}`} className="hover:underline"><span className="block font-medium">{g.group}</span><span className="block text-[13px] text-ink2">{g.note}</span></a></li>)}</ol></nav>
      <p className="mt-8 rounded-lg bg-warn-soft px-3 py-2.5 text-[13px] leading-5 text-warn">Demo data only. This page is public, so anyone can sign in. Never enter a real patient.</p></header>
    <main className="flex flex-col gap-10"><section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-act bg-act-soft p-5"><div className="max-w-[60ch]"><h2 className="text-[18px] leading-7">Follow one patient, from sign-up to signed note</h2><p className="mt-1 text-ink2">Eleven steps with what to do and what to say. Each opens as the right person and ticks itself when the work is done. Made for showing PractMD to a group.</p></div><Link href="/emr/demo" className="flex h-11 items-center gap-2 rounded-lg bg-act px-5 font-medium text-[var(--color-on-accent)] hover:opacity-90">Start the walkthrough</Link></section>{PERSONAS.map((g, i) => <section key={g.group} id={`g${i}`} aria-labelledby={`h${i}`} className="scroll-mt-8"><div className="mb-3 flex flex-wrap items-baseline gap-x-3"><h2 id={`h${i}`} className="text-[20px] leading-7">{g.group}</h2><p className="text-ink2 lg:hidden">{g.note}</p></div><ul className="rounded-xl border border-rule bg-sheet">{g.people.map((p) => <Row key={p.key} p={p} />)}</ul></section>)}
      <footer className="flex flex-col gap-2 border-t border-rule pt-5 text-[13px] text-ink2"><p>Each person you open keeps their own sign-in in their own tab, so you can have the whole clinic open side by side.</p><p>PractMD team: <Link href="/product/priorities" className="underline underline-offset-2">roadmap and priorities</Link></p></footer></main></div>;
}
