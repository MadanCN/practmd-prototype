"use client";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import { LogOut, Menu, Moon, Search, Sun, X, type LucideIcon } from "lucide-react";
import { useMe } from "./session";
import { Btn, Face, Pick, Status, useLoad } from "./ui";
import { Mark } from "./Brand";
import { list, type Row } from "@/lib/emr/client";
import { ROLES, age, plain } from "@/lib/emr/format";

export type NavItem = { href: string; label: string; icon: LucideIcon; count?: number; exact?: boolean };
export type NavGroup = { title?: string; items: NavItem[] };

export default function Shell({ app, groups, children, search, switcher, wide }: { app: string; groups: NavGroup[]; children: ReactNode; search?: boolean; switcher?: boolean; wide?: boolean }) {
  const path = usePathname(), { me, clinic, setClinic, signOut } = useMe(), [open, setOpen] = useState(false), { resolvedTheme, setTheme } = useTheme();
  // eslint-disable-next-line react-hooks/set-state-in-effect -- closes the menu after navigation
  useEffect(() => setOpen(false), [path]);
  const nav = <nav aria-label={app} className="flex flex-1 flex-col gap-6 overflow-y-auto px-3 pb-4">{groups.filter((g) => g.items.length).map((g, i) => <div key={i}>{g.title && <div className="mb-2 px-2 text-[13px] text-ink2">{g.title}</div>}<ul className="flex flex-col gap-0.5">{g.items.map((n) => { const on = n.exact ? path === n.href : path === n.href || path.startsWith(n.href + "/"); const I = n.icon; return <li key={n.href}><Link href={n.href} aria-current={on ? "page" : undefined} className={`flex h-9 items-center gap-2.5 rounded-lg px-2 ${on ? "bg-act-soft font-medium text-ink" : "text-ink2 hover:bg-sunk hover:text-ink"}`}><I size={18} strokeWidth={1.5} className={on ? "text-act" : ""} /><span className="flex-1">{n.label}</span>{!!n.count && <span className="num text-[13px] text-ink2" aria-label={`${n.count} waiting`}>{n.count}</span>}</Link></li>; })}</ul></div>)}</nav>;
  const side = <><div className="flex h-14 items-center gap-2.5 px-5"><Mark /><div className="min-w-0 leading-4"><div className="font-semibold">{app}</div><div className="truncate text-[12px] text-ink2">{me.tenant?.name ?? "PractMD"}</div></div></div>
    {switcher && (me.clinics?.length ?? 0) > 1 && <div className="px-3 pb-4"><Pick label="Clinic" hideLabel value={clinic.id} set={setClinic} options={me.clinics.map((c) => ({ value: c.id, label: c.name }))} size="sm" /></div>}{nav}
    <div className="border-t border-rule p-3"><div className="flex items-center gap-2.5 px-2 py-1"><Face name={me.name} size={30} /><div className="min-w-0 flex-1 leading-4"><div className="truncate font-medium">{me.name}</div><div className="truncate text-[12px] text-ink2">{ROLES[me.role]}</div></div><Btn label={resolvedTheme === "dark" ? "Light mode" : "Dark mode"} iconOnly kind="ghost" size="sm" icon={resolvedTheme === "dark" ? <Sun size={16} /> : <Moon size={16} />} onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")} /><Btn label="Sign out" iconOnly kind="ghost" size="sm" icon={<LogOut size={16} />} onClick={signOut} /></div></div></>;
  return <div className="flex min-h-dvh"><a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-sheet focus:px-3 focus:py-2">Skip to content</a>
    <aside className="sticky top-0 hidden h-dvh w-[248px] flex-none flex-col border-r border-rule bg-sheet lg:flex">{side}</aside>
    {open && <div className="fixed inset-0 z-40 flex lg:hidden"><div className="flex w-[280px] flex-col bg-sheet">{side}</div><button aria-label="Close menu" className="flex-1 bg-[var(--color-overlay)]" onClick={() => setOpen(false)} /></div>}
    <div className="flex min-w-0 flex-1 flex-col">{(search || !wide) && <div className={`sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-rule bg-sheet px-4 md:px-8 ${search ? "" : "lg:hidden"}`}><span className="lg:hidden"><Btn label={open ? "Close menu" : "Menu"} iconOnly kind="ghost" icon={open ? <X size={18} /> : <Menu size={18} />} onClick={() => setOpen(!open)} /></span>{search ? <PatientSearch /> : <span className="font-semibold">{app}</span>}</div>}<main id="main" className="min-w-0 flex-1">{children}</main></div></div>;
}

function PatientSearch() {
  const [q, setQ] = useState(""), [open, setOpen] = useState(false), [at, setAt] = useState(0), router = useRouter(), { clinic } = useMe();
  const { data } = useLoad(() => (open ? list("patients", { eq: { clinic_id: clinic.id }, select: "id,first_name,last_name,preferred_name,mrn,dob,stage,phone", order: "last_name", limit: 1000 }) : Promise.resolve([])), [open, clinic.id]);
  useEffect(() => { const k = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); document.getElementById("patient-search")?.focus(); } }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, []);
  const hits = useMemo(() => { const w = q.toLowerCase().split(/\s+/).filter(Boolean); return w.length ? (data ?? []).filter((p) => w.every((x) => `${p.first_name} ${p.last_name} ${p.preferred_name ?? ""} ${p.mrn} ${p.dob} ${p.phone ?? ""}`.toLowerCase().includes(x))).slice(0, 8) : []; }, [q, data]);
  const go = (p?: Row) => { if (p) { router.push(`/emr/ops/patients/${p.id}`); setQ(""); setOpen(false); (document.activeElement as HTMLElement)?.blur(); } };
  return <div className="relative w-full max-w-[440px]"><Search size={16} className="pointer-events-none absolute left-3 top-2.5 text-ink2" /><input id="patient-search" role="combobox" aria-expanded={!!q && open} aria-controls="patient-hits" aria-label="Find a patient" placeholder="Find a patient by name, MRN or date of birth" value={q} onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 150)} onChange={(e) => { setQ(e.target.value); setAt(0); setOpen(true); }} onKeyDown={(e) => { if (e.key === "ArrowDown") { e.preventDefault(); setAt(Math.min(at + 1, hits.length - 1)); } if (e.key === "ArrowUp") { e.preventDefault(); setAt(Math.max(at - 1, 0)); } if (e.key === "Enter") go(hits[at]); if (e.key === "Escape") setOpen(false); }} className="h-9 w-full rounded-lg border border-rule bg-canvas pl-9 pr-16 text-[14px]" /><kbd className="pointer-events-none absolute right-2 top-2 hidden rounded border border-rule bg-sheet px-1.5 text-[12px] leading-5 text-ink2 md:block">Ctrl K</kbd>
    {open && q && <ul id="patient-hits" role="listbox" className="absolute inset-x-0 top-11 overflow-hidden rounded-xl border border-rule bg-sheet py-1 shadow-lg">{hits.length ? hits.map((p, i) => <li key={p.id} role="option" aria-selected={i === at}><button onMouseDown={(e) => { e.preventDefault(); go(p); }} className={`flex w-full items-center gap-3 px-3 py-2 text-left ${i === at ? "bg-sunk" : ""}`}><Face name={`${p.first_name} ${p.last_name}`} size={28} /><span className="min-w-0 flex-1"><span className="block truncate font-medium">{p.first_name} {p.last_name}</span><span className="num block text-[13px] text-ink2">{p.mrn}, born {p.dob ? plain(p.dob) : "unknown"} ({age(p.dob)})</span></span><Status s={p.stage} /></button></li>) : <li className="px-3 py-3 text-ink2">{data ? "No patient matches" : "Searching"}</li>}</ul>}</div>;
}
