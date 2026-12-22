"use client";
import { useState } from "react";
import { Copy, Plus, Trash2 } from "lucide-react";
import { Block, Btn, Empty, Field, Note, Pick, Status, Table, Tabs, Tag, useAct, useLoad, type Opt } from "../ui";
import { list, type Row } from "@/lib/emr/client";
import { DAYS, ago, date, time, words } from "@/lib/emr/format";

export function InviteLink({ token, email }: { token: string; email: string }) {
  const act = useAct(), url = `${typeof location === "undefined" ? "" : location.origin}/emr/invite/${token}`;
  return <div className="flex flex-col gap-2"><Note tone="info">Send this link to {email}. It works once, expires in 24 hours and cannot be shown again.</Note><div className="flex items-end gap-2"><Field label="Invitation link" value={url} set={() => {}} /><Btn label="Copy" icon={<Copy size={16} />} onClick={() => act(() => navigator.clipboard.writeText(url), "Link copied")} /></div></div>;
}
/** One log, opened at the question people actually ask: who saw a record, who changed access, what was sent. */
export function AuditLog({ mail }: { mail?: boolean }) {
  const [t, setT] = useState("all"), { data } = useLoad(() => list("audit", { order: "id", desc: true, limit: 1500 }), []), { data: out } = useLoad(() => (mail ? list("outbox", { order: "created_at", desc: true, limit: 500 }).catch(() => []) : Promise.resolve([])), [mail]);
  const seen = (r: Row) => /open|view|read|print|export/i.test(r.action), acc = (r: Row) => /member|invite|permission|role|support|tenant|signed in|password/i.test(`${r.entity} ${r.action}`), rows = data && (t === "seen" ? data.filter(seen) : t === "access" ? data.filter((r) => acc(r) && !(seen(r) && !/support/.test(r.entity))) : t === "change" ? data.filter((r) => !seen(r)) : data);
  return <><Tabs value={t} set={setT} items={[["all", "Everything"], ["seen", "Records opened"], ["change", "Changes"], ["access", "People and access"], ...(mail ? ([["mail", "Messages sent"]] as [string, string][]) : [])]} />{t === "mail" ? <Block title="Messages sent" flush><Table<Row> label="Messages" tools="audit-mail" rows={out} page={50} empty={<Empty title="Nothing sent yet" />} cols={[{ key: "t", head: "To", cell: (r) => r.to_email }, { key: "s", head: "Subject", cell: (r) => r.subject }, { key: "w", head: "Send at", cell: (r) => `${date(r.send_at)}, ${time(r.send_at)}`, sort: (r) => r.send_at }, { key: "st", head: "Status", cell: (r) => <Status s={r.status} /> }]} /></Block>
    : <Block title={{ all: "Everything", seen: "Who opened a record", change: "What was changed", access: "People and access" }[t]!} flush><Table<Row> label="Audit log" tools="audit" rows={rows} page={50} empty={<Empty title="No activity of this kind" />} cols={[{ key: "w", head: "When", cell: (r) => <span className="num whitespace-nowrap">{date(r.created_at)}, {time(r.created_at)}</span>, sort: (r) => r.created_at }, { key: "a", head: "Who", cell: (r) => r.actor_name, sort: (r) => r.actor_name ?? "" }, { key: "d", head: "What", cell: (r) => `${words(r.action)} ${r.entity}` }, { key: "x", head: "Detail", cell: (r) => <span className="text-ink2">{r.detail}</span> }]} /></Block>}</>;
}
type Hours = Record<string, [string, string][]>;
/** Weekly hours: any number of ranges per day. Used for clinics and locations. */
export function HoursEditor({ value, set }: { value: Hours; set: (h: Hours) => void }) {
  const up = (d: number, r: [string, string][]) => { const n = { ...value }; if (r.length) n[d] = r; else delete n[d]; set(n); };
  return <div className="flex flex-col divide-y divide-rule">{[1, 2, 3, 4, 5, 6, 0].map((d) => { const rs = value[d] ?? []; return <div key={d} className="flex min-h-12 flex-wrap items-center gap-3 py-2"><span className="w-24 font-medium">{DAYS[d]}</span><div className="flex flex-1 flex-wrap items-center gap-2">{!rs.length && <span className="text-ink2">Closed</span>}{rs.map((r, i) => <span key={i} className="flex items-center gap-1.5"><input aria-label={`${DAYS[d]} opens`} type="time" value={r[0]} onChange={(e) => up(d, rs.map((x, j) => (j === i ? [e.target.value, x[1]] : x)))} className="num h-8 rounded-md border border-[var(--color-border-control)] bg-sheet px-2" />to<input aria-label={`${DAYS[d]} closes`} type="time" value={r[1]} onChange={(e) => up(d, rs.map((x, j) => (j === i ? [x[0], e.target.value] : x)))} className="num h-8 rounded-md border border-[var(--color-border-control)] bg-sheet px-2" /><Btn label={`Remove ${DAYS[d]} hours`} iconOnly size="sm" kind="ghost" icon={<Trash2 size={15} />} onClick={() => up(d, rs.filter((_, j) => j !== i))} /></span>)}</div><Btn label={`Add ${DAYS[d]} hours`} iconOnly size="sm" kind="ghost" icon={<Plus size={16} />} onClick={() => up(d, [...rs, rs.length ? ["13:00", "17:00"] : ["09:00", "17:00"]])} />{d === 1 && rs.length > 0 && <Btn label="Copy to weekdays" size="sm" kind="ghost" onClick={() => set({ ...value, 2: rs, 3: rs, 4: rs, 5: rs })} />}</div>; })}</div>;
}
/** Choose several from a list, shown as removable tags. */
export function Many({ label, value, set, options, hint }: { label: string; value: string[]; set: (v: string[]) => void; options: Opt[]; hint?: string }) {
  const o = options.map((x) => (typeof x === "string" ? { value: x, label: x } : x)), name = (v: string) => o.find((x) => x.value === v)?.label ?? v;
  return <div className="flex flex-col gap-2"><Pick label={label} hint={hint} value="" set={(v) => v && !value.includes(v) && set([...value, v])} options={o.filter((x) => !value.includes(x.value))} placeholder={value.length ? "Add another" : "Choose"} />{value.length > 0 && <div className="flex flex-wrap gap-2">{value.map((v) => <button key={v} type="button" onClick={() => set(value.filter((x) => x !== v))} aria-label={`Remove ${name(v)}`} className="rounded-full border border-rule bg-sunk px-2.5 py-0.5 text-[13px] hover:border-[var(--color-border-emphasized)]">{name(v)} <span aria-hidden className="text-ink2">×</span></button>)}</div>}</div>;
}
export const Since = ({ at }: { at: string }) => <span className="whitespace-nowrap text-ink2">{ago(at)}</span>;
export const Yes = ({ v }: { v: boolean }) => (v ? <Tag label="Yes" tone="success" /> : <span className="text-ink3">No</span>);
