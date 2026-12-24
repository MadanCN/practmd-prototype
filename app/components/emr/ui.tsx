"use client";
import { useCallback, useEffect, useRef, useState, type ReactNode, type DependencyList } from "react";
import { Button } from "@astryxdesign/core/Button";
import { Badge } from "@astryxdesign/core/Badge";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Drawer } from "@astryxdesign/core/Drawer";
import { TextInput } from "@astryxdesign/core/TextInput";
import { TextArea } from "@astryxdesign/core/TextArea";
import { Selector } from "@astryxdesign/core/Selector";
import { Switch } from "@astryxdesign/core/Switch";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { TabList, Tab } from "@astryxdesign/core/TabList";
import { useToast } from "@astryxdesign/core/Toast";
import { Spinner } from "@astryxdesign/core/Spinner";
import { Columns3, Download, Search, X } from "lucide-react";
import { isValidElement } from "react";
import { words } from "@/lib/emr/format";
import type { AppError } from "@/lib/emr/client";

// The EMR's component layer: Astryx underneath, one place to change defaults.
export type Tone = "neutral" | "success" | "warning" | "error" | "info" | "teal";
type BtnP = { label: string; onClick?: () => void | Promise<unknown>; kind?: "primary" | "secondary" | "ghost" | "destructive"; size?: "sm" | "md" | "lg"; icon?: ReactNode; iconOnly?: boolean; disabled?: boolean; submit?: boolean; wide?: boolean };
export function Btn({ label, onClick, kind = "secondary", size = "md", icon, iconOnly, disabled, submit, wide }: BtnP) {
  const [busy, setBusy] = useState(false); const alive = useRef(true); useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  return <Button label={label} variant={kind} size={size} icon={icon} isIconOnly={iconOnly} tooltip={iconOnly ? label : undefined} isDisabled={disabled} isLoading={busy} type={submit ? "submit" : "button"} width={wide ? "100%" : undefined}
    onClick={onClick ? async () => { const r = onClick(); if (r instanceof Promise) { setBusy(true); try { await r; } finally { if (alive.current) setBusy(false); } } } : undefined} />;
}
type FieldP = { label: string; value: string | number | null | undefined; set: (v: string) => void; type?: "text" | "password" | "email" | "search" | "tel" | "url"; hint?: string; req?: boolean; error?: string; placeholder?: string; hideLabel?: boolean; auto?: string; onEnter?: () => void; disabled?: boolean; focus?: boolean };
export function Field({ label, value, set, type, hint, req, error, placeholder, hideLabel, auto, onEnter, disabled, focus }: FieldP) {
  return <TextInput label={label} value={String(value ?? "")} onChange={set} type={type} description={hint} isRequired={req} status={error ? { type: "error", message: error } : undefined} placeholder={placeholder} isLabelHidden={hideLabel} autoComplete={auto} onEnter={onEnter} isDisabled={disabled} hasAutoFocus={focus} width="100%" />;
}
export function Area({ label, value, set, rows = 3, hint, req, placeholder, hideLabel, readOnly }: { label: string; value: string | null | undefined; set: (v: string) => void; rows?: number; hint?: string; req?: boolean; placeholder?: string; hideLabel?: boolean; readOnly?: boolean }) {
  return <TextArea label={label} value={value ?? ""} onChange={set} rows={rows} description={hint} isRequired={req} placeholder={placeholder} isLabelHidden={hideLabel} isReadOnly={readOnly} width="100%" />;
}
export type Opt = string | { value: string; label: string; description?: string };
export function Pick({ label, value, set, options, req, hint, search, hideLabel, placeholder, disabled, size }: { label: string; value: string | null | undefined; set: (v: string) => void; options: Opt[]; req?: boolean; hint?: string; search?: boolean; hideLabel?: boolean; placeholder?: string; disabled?: boolean; size?: "sm" | "md" }) {
  return <Selector label={label} value={value || undefined} onChange={(v) => set(v ?? "")} options={options.map((o) => (typeof o === "string" ? { value: o, label: o } : o))} isRequired={req} description={hint} hasSearch={search ?? options.length > 9} isLabelHidden={hideLabel} placeholder={placeholder} isDisabled={disabled} size={size} width="100%" />;
}
/** Native date and time inputs: fast to type, and the phone keyboard and calendar people already know. */
export function When({ label, value, set, type = "date", min, max, req, hint }: { label: string; value: string | null | undefined; set: (v: string) => void; type?: "date" | "time" | "number" | "color"; min?: string; max?: string; req?: boolean; hint?: string }) {
  return <label className="block w-full"><span className="mb-1 block text-[13px] font-medium">{label}{req && <span className="font-normal text-ink2"> (required)</span>}</span>{hint && <span className="mb-1 block text-[13px] text-ink2">{hint}</span>}
    <input type={type} value={value ?? ""} min={min} max={max} required={req} onChange={(e) => set(e.target.value)} className={`num h-9 w-full rounded-lg border border-[var(--color-border-control)] bg-sheet px-3 text-[14px] ${type === "color" ? "p-1" : ""}`} /></label>;
}
export const Check = ({ label, value, set, hint, disabled, hideLabel }: { label: string; value: boolean; set: (v: boolean) => void; hint?: string; disabled?: boolean; hideLabel?: boolean }) => <CheckboxInput label={label} isLabelHidden={hideLabel} value={value} onChange={set} description={hint} isDisabled={disabled} />;
export const Toggle = ({ label, value, set, hint, disabled, hideLabel }: { label: string; value: boolean; set: (v: boolean) => void; hint?: string; disabled?: boolean; hideLabel?: boolean }) => <Switch label={label} value={value} onChange={set} description={hint} isDisabled={disabled} size="sm" isLabelHidden={hideLabel} />;
export const Tag = ({ label, tone = "neutral" }: { label: string; tone?: Tone }) => <Badge label={label} variant={tone} />;
const TONES: Record<string, Tone> = { needed: "warning", used_up: "warning", more_info: "warning", appealed: "info", confirmed: "info", arrived: "teal", in_session: "teal", completed: "success", cancelled: "neutral", no_show: "error", lwbs: "warning", active: "success", pending: "warning", in_progress: "info", inactive: "error", not_covered: "error", unable: "warning", on_hold: "warning", self_pay: "neutral", expired: "error", submitted: "warning", approved: "success", rejected: "error", needs_revision: "warning", draft: "neutral", not_started: "neutral", requested: "warning", signed: "success", awaiting_cosign: "warning", clinically_active: "success", suspended: "error", offboarding: "warning", offboarded: "neutral", invited: "info", account_setup: "info", under_verification: "warning", pending_review: "warning", pending_intake: "warning", provisioning: "warning", urgent: "error", high: "warning", normal: "neutral", low: "neutral", crisis: "error", routine: "neutral", ready: "info", paid: "success", exported: "neutral", voided: "neutral", in_network: "success", out_of_network: "warning", unknown: "neutral", published: "success", archived: "neutral", queued: "info", sent: "success", failed: "error", accepted: "info", denied: "error", new: "info", planned: "info", resolved: "success", closed: "neutral", waiting: "warning", completed_plan: "success", stopped: "neutral" };
const NAMES: Record<string, string> = { needed: "To request", used_up: "No visits left", more_info: "Needs more information", lwbs: "Left before seen", no_show: "No-show", active: "Active", awaiting_cosign: "Needs co-sign", in_network: "In-network", out_of_network: "Out-of-network", pending_intake: "Pending intake", self_pay: "Self-pay" };
export const Status = ({ s }: { s?: string | null }) => (s ? <Badge label={NAMES[s] ?? words(s)} variant={TONES[s] ?? "neutral"} /> : null);
export function Tabs({ value, set, items }: { value: string; set: (v: string) => void; items: [string, string, number?][] }) {
  return <TabList value={value} onChange={set} hasDivider>{items.map(([v, l, n]) => <Tab key={v} value={v} label={n ? `${l} (${n})` : l} />)}</TabList>;
}
export function Modal({ open, close, title, children, actions, width = 520 }: { open: boolean; close: () => void; title: string; children: ReactNode; actions?: ReactNode; width?: number }) {
  return <Dialog isOpen={open} onOpenChange={(o) => !o && close()} width={width} purpose="form" maxHeight="88dvh"><DialogHeader title={title} onOpenChange={() => close()} /><div className="emr-reset flex flex-col gap-4 p-5 pt-2">{children}</div>{actions && <div className="flex justify-end gap-2 border-t border-rule px-5 py-3">{actions}</div>}</Dialog>;
}
export function Panel({ open, close, title, sub, children, foot, width = 560 }: { open: boolean; close: () => void; title: string; sub?: ReactNode; children: ReactNode; foot?: ReactNode; width?: number }) {
  return <Drawer isOpen={open} onOpenChange={(o) => !o && close()} label={title} width={width} padding={0} purpose="form"><div className="flex min-h-full flex-col">
    <header className="sticky top-0 z-10 flex items-start gap-3 border-b border-rule bg-sheet px-5 py-4"><div className="min-w-0 flex-1"><h2 className="text-[17px] leading-6">{title}</h2>{sub && <div className="mt-0.5 text-ink2">{sub}</div>}</div><Btn label="Close" iconOnly kind="ghost" size="sm" icon={<X size={18} />} onClick={close} /></header>
    <div className="flex flex-1 flex-col gap-5 p-5">{children}</div>{foot && <footer className="sticky bottom-0 flex items-center justify-end gap-2 border-t border-rule bg-sheet px-5 py-3">{foot}</footer>}</div></Drawer>;
}
export const Sheet = ({ children, className = "" }: { children: ReactNode; className?: string }) => <section className={`rounded-xl border border-rule bg-sheet ${className}`}>{children}</section>;
export const Block = ({ title, action, children, flush }: { title: string; action?: ReactNode; children: ReactNode; flush?: boolean }) => <Sheet><header className="flex min-h-12 items-center justify-between gap-3 border-b border-rule px-4 py-2"><h2 className="text-[15px]">{title}</h2>{action}</header><div className={flush ? "" : "p-4"}>{children}</div></Sheet>;
export const Page = ({ title, sub, actions, children }: { title: string; sub?: ReactNode; actions?: ReactNode; children: ReactNode }) => <div className="page mx-auto flex w-full max-w-[1440px] flex-col gap-5 px-4 py-6 md:px-8"><header className="flex flex-wrap items-end justify-between gap-3"><div className="min-w-0"><h1 className="text-[22px] leading-7">{title}</h1>{sub && <p className="mt-1 max-w-[70ch] text-ink2">{sub}</p>}</div>{actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}</header>{children}</div>;
export const Empty = ({ title, sub, action }: { title: string; sub?: string; action?: ReactNode }) => <div className="flex flex-col items-start gap-2 px-4 py-8"><p className="font-medium">{title}</p>{sub && <p className="max-w-[56ch] text-ink2">{sub}</p>}{action}</div>;
export const Note = ({ tone = "warn", children, action }: { tone?: "warn" | "bad" | "good" | "info"; children: ReactNode; action?: ReactNode }) => <div role={tone === "bad" ? "alert" : "status"} className={`flex flex-wrap items-center justify-between gap-3 rounded-lg px-4 py-3 ${{ warn: "bg-warn-soft text-warn", bad: "bg-bad-soft text-bad", good: "bg-good-soft text-good", info: "bg-act-soft text-ink" }[tone]}`}><div className="min-w-0 flex-1">{children}</div>{action}</div>;
export const Fact = ({ k, children }: { k: string; children: ReactNode }) => <div className="min-w-0"><dt className="text-[13px] text-ink2">{k}</dt><dd className="break-words">{children || <span className="text-ink3">Not recorded</span>}</dd></div>;
export const Facts = ({ children, cols = 3 }: { children: ReactNode; cols?: 2 | 3 | 4 }) => <dl className={`grid gap-x-6 gap-y-4 ${{ 2: "sm:grid-cols-2", 3: "sm:grid-cols-2 lg:grid-cols-3", 4: "sm:grid-cols-2 lg:grid-cols-4" }[cols]}`}>{children}</dl>;
export const Grid2 = ({ children }: { children: ReactNode }) => <div className="grid gap-4 sm:grid-cols-2">{children}</div>;
export const Figure = ({ label, value, sub, tone }: { label: string; value: ReactNode; sub?: string; tone?: "bad" | "warn" }) => <div className="min-w-0 flex-1 px-4 py-3"><div className="text-[13px] text-ink2">{label}</div><div className={`num mt-1 text-[24px] font-semibold leading-8 ${tone === "bad" ? "text-bad" : tone === "warn" ? "text-warn" : ""}`}>{value}</div>{sub && <div className="text-[13px] text-ink2">{sub}</div>}</div>;
export const Figures = ({ children }: { children: ReactNode }) => <Sheet className="grid grid-cols-2 divide-rule sm:flex sm:divide-x">{children}</Sheet>;
const TINTS = ["#02797F", "#1F5FA8", "#8A5A9E", "#A4602F", "#4F6B3A", "#7A4A5C"];
export const Face = ({ name, size = 32, color }: { name: string; size?: number; color?: string }) => { const c = color ?? TINTS[[...name].reduce((a, x) => a + x.charCodeAt(0), 0) % TINTS.length]; return <span aria-hidden className="inline-flex flex-none items-center justify-center rounded-full font-medium text-white" style={{ width: size, height: size, background: c, fontSize: size * 0.38 }}>{name.split(" ").filter(Boolean).map((x) => x[0]).slice(0, 2).join("").toUpperCase()}</span>; };
/** Linked nodes: where something stands, and what is left. */
export const Path = ({ steps, at }: { steps: string[]; at: number }) => <ol className="w-full" aria-label={`Step ${Math.min(at + 1, steps.length)} of ${steps.length}`}><div className="path">{steps.map((s, i) => [i > 0 && <i key={s + "l"} className={i <= at ? "on" : ""} />, <span key={s} className={`node ${i < at ? "on" : i === at ? "now" : ""}`} />])}</div><div className="mt-2 flex justify-between gap-1 text-[12px]">{steps.map((s, i) => <li key={s} className={`${i === at ? "font-medium text-ink" : "text-ink2"} ${i === 0 ? "text-left" : i === steps.length - 1 ? "text-right" : "text-center"}`}>{s}</li>)}</div></ol>;

export type Col<T> = { key: string; head: string; cell: (r: T) => ReactNode; sort?: (r: T) => string | number; right?: boolean; hide?: boolean };
/** The words a cell shows, for searching and for the download. */
const textOf = (n: ReactNode): string => { if (n === null || n === undefined || typeof n === "boolean") return ""; if (typeof n === "string" || typeof n === "number") return String(n); if (Array.isArray(n)) return n.map(textOf).join(" "); if (isValidElement(n)) { const p = n.props as { children?: ReactNode; label?: string; s?: string }; return p.children !== undefined ? textOf(p.children) : p.label ?? (p.s ? NAMES[p.s] ?? words(p.s) : ""); } return ""; };
export function download(name: string, lines: unknown[][]) { const u = URL.createObjectURL(new Blob([lines.map((l) => l.map((c) => `"${String(c ?? "").replace(/^[=+\-@]/, "'$&").replace(/"/g, '""')}"`).join(",")).join("\n")], { type: "text/csv" })), k = document.createElement("a"); k.href = u; k.download = `${name}.csv`; k.click(); URL.revokeObjectURL(u); }
/** A button that opens a small panel beside it. Closes on Escape or a click elsewhere. */
export function Pop({ button, children, align = "right", width = 260 }: { button: (toggle: () => void, open: boolean) => ReactNode; children: ReactNode | ((close: () => void) => ReactNode); align?: "left" | "right"; width?: number }) {
  const [o, setO] = useState(false), r = useRef<HTMLDivElement>(null);
  useEffect(() => { if (!o) return; const c = (e: Event) => { if (e instanceof KeyboardEvent ? e.key === "Escape" : !r.current?.contains(e.target as Node)) setO(false); }; document.addEventListener("pointerdown", c); document.addEventListener("keydown", c); return () => { document.removeEventListener("pointerdown", c); document.removeEventListener("keydown", c); }; }, [o]);
  return <div ref={r} className="relative">{button(() => setO(!o), o)}{o && <div className={`absolute top-full z-40 mt-1.5 max-w-[calc(100vw-24px)] rounded-xl border border-rule bg-sheet shadow-lg ${align === "right" ? "right-0" : "left-0"}`} style={{ width }}>{typeof children === "function" ? children(() => setO(false)) : children}</div>}</div>;
}
/** `tools` names the table: it then gets a search box, a column chooser that is remembered, and a download. */
export function Table<T extends { id?: string | number }>({ rows: all, cols: every, onRow, empty, page = 25, label, tools }: { rows: T[] | null; cols: Col<T>[]; onRow?: (r: T) => void; empty: ReactNode; page?: number; label: string; tools?: string }) {
  const [s, setS] = useState<{ k: string; d: 1 | -1 } | null>(null), [n, setN] = useState(page), [q, setQ] = useState(""), [off, setOff] = useState<string[] | null>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- reads the saved column choice once, after hydration
  useEffect(() => { if (tools) try { const v = localStorage.getItem(`practmd-cols-${tools}`); if (v) setOff(JSON.parse(v)); } catch {} }, [tools]);
  if (!all) return <Loading />; if (!all.length) return <>{empty}</>;
  const cols = off ? every.filter((c) => !off.includes(c.key)).map((c) => ({ ...c, hide: false })) : every, w = q.toLowerCase().split(/\s+/).filter(Boolean), rows = w.length ? all.filter((r) => { const t = every.map((c) => textOf(c.cell(r))).join(" ").toLowerCase(); return w.every((x) => t.includes(x)); }) : all;
  const c = cols.find((x) => x.key === s?.k), data = c?.sort ? [...rows].sort((a, b) => { const x = c.sort!(a), y = c.sort!(b); return (x < y ? -1 : x > y ? 1 : 0) * s!.d; }) : rows, pickCol = (k: string) => { const cur = off ?? every.filter((x) => x.hide && window.innerWidth < 1024).map((x) => x.key), nx = cur.includes(k) ? cur.filter((x) => x !== k) : [...cur, k]; setOff(nx); try { localStorage.setItem(`practmd-cols-${tools}`, JSON.stringify(nx)); } catch {} };
  return <>{tools && <div className="flex flex-wrap items-center gap-2 border-b border-rule px-3 py-2"><label className="relative min-w-40 flex-1 sm:max-w-72"><span className="sr-only">Search {label.toLowerCase()}</span><Search size={15} className="pointer-events-none absolute left-2.5 top-2 text-ink2" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${label.toLowerCase()}`} className="h-8 w-full rounded-lg border border-rule bg-canvas pl-8 pr-2 text-[14px]" /></label><span className="num ml-auto text-[13px] text-ink2">{w.length ? `${rows.length} of ${all.length}` : all.length}</span><Pop button={(t) => <Btn label="Choose columns" iconOnly size="sm" kind="ghost" icon={<Columns3 size={16} />} onClick={t} />}><div className="flex flex-col gap-2 p-3">{every.filter((x) => x.head).map((x, i) => <Check key={x.key} label={x.head} disabled={i === 0} value={!(off ?? []).includes(x.key)} set={() => pickCol(x.key)} />)}</div></Pop><Btn label="Download as CSV" iconOnly size="sm" kind="ghost" icon={<Download size={16} />} onClick={() => download(tools, [cols.filter((x) => x.head).map((x) => x.head), ...data.map((r) => cols.filter((x) => x.head).map((x) => textOf(x.cell(r)).replace(/\s+/g, " ").trim()))])} /></div>}{!data.length ? <Empty title="Nothing matches" sub="Try fewer words." /> : <div className="overflow-x-auto"><table className="w-full border-collapse text-left" aria-label={label}><thead><tr className="border-b border-rule text-[13px] text-ink2">{cols.map((x) => <th key={x.key} scope="col" aria-sort={s?.k === x.key ? (s.d === 1 ? "ascending" : "descending") : undefined} className={`whitespace-nowrap px-4 py-2 font-medium ${x.right ? "text-right" : ""} ${x.hide ? "hidden lg:table-cell" : ""}`}>{x.sort ? <button className="hover:text-ink" onClick={() => setS({ k: x.key, d: s?.k === x.key && s.d === 1 ? -1 : 1 })}>{x.head}{s?.k === x.key ? (s.d === 1 ? " ↑" : " ↓") : ""}</button> : x.head}</th>)}</tr></thead>
    <tbody>{data.slice(0, n).map((r, i) => <tr key={r.id ?? i} onClick={onRow ? () => onRow(r) : undefined} onKeyDown={onRow ? (e) => { if (e.key === "Enter" && e.target === e.currentTarget) onRow(r); } : undefined} tabIndex={onRow ? 0 : undefined} className={`border-b border-rule last:border-0 ${onRow ? "cursor-pointer hover:bg-sunk" : ""}`}>{cols.map((x) => <td key={x.key} className={`px-4 py-2.5 align-middle ${x.right ? "num text-right" : ""} ${x.hide ? "hidden lg:table-cell" : ""}`}>{x.cell(r)}</td>)}</tr>)}</tbody></table>
    {data.length > n && <div className="flex items-center justify-between px-4 py-3 text-ink2"><span className="num">Showing {n} of {data.length}</span><Btn label="Show more" size="sm" onClick={() => setN(n + page)} /></div>}</div>}</>;
}
export const Loading = ({ label = "Loading" }: { label?: string }) => <div className="flex items-center gap-3 px-4 py-8 text-ink2" role="status"><Spinner size="sm" /><span>{label}</span></div>;
export const Trouble = ({ error, retry }: { error: string; retry?: () => void }) => <Note tone="bad" action={retry && <Btn label="Try again" size="sm" onClick={retry} />}>{error}</Note>;

/** Load data, keep the last good copy on refresh, and optionally poll. */
export function useLoad<T>(f: () => Promise<T>, deps: DependencyList, every?: number) {
  const [data, setData] = useState<T | null>(null), [error, setError] = useState(""), [tick, setTick] = useState(0); const fn = useRef(f); useEffect(() => { fn.current = f; });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { let on = true; const go = () => fn.current().then((d) => { if (on) { setData(d); setError(""); } }).catch((e) => on && setError(e.message)); go(); const t = every ? setInterval(() => document.visibilityState === "visible" && go(), every) : 0; return () => { on = false; if (t) clearInterval(t); }; }, [...deps, tick]);
  return { data, error, reload: useCallback(() => setTick((x) => x + 1), []), setData };
}
/** Run an action, say what happened, and never lose the error. */
export function useAct() {
  const toast = useToast();
  return useCallback(async <T,>(f: () => Promise<T>, done?: string, after?: (v: T) => void): Promise<AppError | null> => {
    try { const v = await f(); if (done) toast({ body: done }); after?.(v); return null; } catch (e) { toast({ body: (e as Error).message, type: "error" }); return e as AppError; }
  }, [toast]);
}
export const useNow = (ms = 30000) => { const [n, set] = useState(() => Date.now()); useEffect(() => { const t = setInterval(() => set(Date.now()), ms); return () => clearInterval(t); }, [ms]); return n; };
