"use client";
import type { Row } from "@/lib/emr/client";
import { Area, Check, Field, Pick, When } from "./ui";

// Reads the same component JSON that Form.io produces, so existing PractMD forms can be imported.
export const Q_TYPES: [string, string][] = [["textfield", "Short answer"], ["textarea", "Long answer"], ["radio", "Choose one"], ["selectboxes", "Choose several"], ["select", "Dropdown"], ["checkbox", "Agreement checkbox"], ["day", "Date"], ["number", "Number"], ["signature", "Typed signature"], ["content", "Text to read"]];
export function FormFields({ schema, data, set, readOnly }: { schema: Row[]; data: Row; set?: (d: Row) => void; readOnly?: boolean }) {
  const u = (k: string, v: unknown) => set?.({ ...data, [k]: v });
  if (readOnly) return <dl className="flex flex-col divide-y divide-rule">{schema.filter((q) => q.type !== "content").map((q) => { const v = data[q.key], o = (q.values ?? []).find((x: Row) => x.value === v); return <div key={q.key} className="grid gap-1 py-3 sm:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] sm:gap-6"><dt className="text-ink2">{q.label}</dt><dd className="whitespace-pre-wrap font-medium">{o?.label ?? (v === true || v === "true" ? "Yes" : v && typeof v === "object" ? Object.keys(v).filter((x) => v[x]).join(", ") : v) ?? <span className="font-normal text-ink3">No answer</span>}</dd></div>; })}</dl>;
  return <div className="flex flex-col gap-6">{schema.map((q) => { const req = !!q.validate?.required, v = data[q.key]; switch (q.type) {
    case "content": return <p key={q.key} className="rounded-lg bg-sunk px-4 py-3">{q.label}</p>;
    case "textarea": return <Area key={q.key} label={q.label} value={v} set={(x) => u(q.key, x)} req={req} rows={4} />;
    case "checkbox": return <Check key={q.key} label={q.label} value={v === true || v === "true"} set={(x) => u(q.key, x)} />;
    case "select": return <Pick key={q.key} label={q.label} value={v} set={(x) => u(q.key, x)} options={q.values ?? []} req={req} />;
    case "day": case "datetime": return <When key={q.key} label={q.label} value={v} set={(x) => u(q.key, x)} req={req} />;
    case "number": return <When key={q.key} type="number" label={q.label} value={v} set={(x) => u(q.key, x)} req={req} />;
    case "radio": case "selectboxes": { const many = q.type === "selectboxes"; return <fieldset key={q.key}><legend className="mb-2 font-medium">{q.label}{req && <span className="font-normal text-ink2"> (required)</span>}</legend><div className={`grid gap-2 ${(q.values?.length ?? 0) > 2 ? "sm:grid-cols-2" : "grid-cols-2"}`}>{(q.values ?? []).map((o: Row) => { const on = many ? !!v?.[o.value] : v === o.value; return <label key={o.value} className={`flex min-h-11 cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 ${on ? "border-act bg-act-soft font-medium" : "border-[var(--color-border-control)] hover:bg-sunk"}`}><input type={many ? "checkbox" : "radio"} name={q.key} checked={on} onChange={() => u(q.key, many ? { ...(v ?? {}), [o.value]: !on } : o.value)} className="h-4 w-4 accent-[var(--color-accent)]" />{o.label}</label>; })}</div></fieldset>; }
    case "signature": return <div key={q.key}><Field label={q.label} value={v} set={(x) => u(q.key, x)} req={req} />{v && <p className="mt-2 border-b border-rule pb-1 text-[22px]" style={{ fontFamily: "cursive" }}>{v}</p>}</div>;
    default: return <Field key={q.key} label={q.label} value={v} set={(x) => u(q.key, x)} req={req} />; } })}</div>;
}
