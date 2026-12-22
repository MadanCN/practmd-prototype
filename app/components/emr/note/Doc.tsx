"use client";
import { createElement, useMemo, type ReactNode } from "react";
import type { Row } from "@/lib/emr/client";
import { MODE, age, date, plain, time, zone } from "@/lib/emr/format";
import { BLANK } from "@/lib/emr/note";

const ALLOWED = new Set(["P", "H1", "H2", "H3", "H4", "STRONG", "B", "EM", "I", "U", "S", "UL", "OL", "LI", "BLOCKQUOTE", "BR", "HR", "CODE", "PRE"]);
function node(n: ChildNode, k: number): ReactNode {
  if (n.nodeType === 3) { const p = (n.textContent ?? "").split(BLANK); return p.length === 1 ? n.textContent : p.flatMap((x, i) => (i ? [<mark key={`${k}-${i}`} className="blank">{BLANK}</mark>, x] : [x])); }
  if (n.nodeType !== 1) return null; const e = n as Element, kids = [...e.childNodes].map(node); if (e.tagName === "A") { const h = e.getAttribute("href") ?? ""; return /^https?:|^mailto:/.test(h) ? <a key={k} href={h} target="_blank" rel="noreferrer noopener">{kids}</a> : <span key={k}>{kids}</span>; }
  if (!ALLOWED.has(e.tagName)) return e.tagName === "SCRIPT" || e.tagName === "STYLE" ? null : <span key={k}>{kids}</span>; return createElement(e.tagName.toLowerCase(), { key: k }, ...(kids.length ? kids : []));
}
/** Shows a note's text. Only known tags are rebuilt, so stored markup can never run. */
export function Doc({ html, className = "" }: { html: string; className?: string }) { const c = useMemo(() => (typeof window === "undefined" ? null : [...new DOMParser().parseFromString(html, "text/html").body.childNodes].map(node)), [html]); return <div className={`note-text ${className}`}>{c}</div>; }

const F = ({ k, children }: { k: string; children: ReactNode }) => (children ? <div className="min-w-0"><dt className="text-[12px] leading-4 text-ink2">{k}</dt><dd className="num">{children}</dd></div> : null);
/** Clinic, patient and visit at the top of every note. Filled in by the system, never typed. */
export function NoteHead({ h, title }: { h: Row; title: string }) {
  const tz = h.timezone; return <header className="note-head border-b border-rule pb-5"><div className="flex flex-wrap items-start justify-between gap-x-8 gap-y-2 border-b-2 border-act pb-3"><div><p className="text-[17px] font-semibold leading-6">{h.clinic}</p>{h.practice && h.practice !== h.clinic && <p className="text-ink2">{h.practice}</p>}</div><div className="num text-right text-[13px] leading-5 text-ink2">{h.location && <p>{h.location}{h.address && `, ${h.address}`}</p>}{h.clinic_phone && <p>{h.clinic_phone}</p>}</div></div>
    <h2 className="mt-4 text-[20px] leading-7">{title}</h2><dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-4"><F k="Patient"><span className="font-medium">{h.patient}</span>{h.preferred && ` (${h.preferred})`}</F><F k="Date of birth">{h.dob && `${plain(h.dob)} (${age(h.dob)})`}</F><F k="Sex at birth">{h.sex}</F><F k="Record number">{h.mrn}</F><F k="Visit">{date(h.starts_at, tz)}, {time(h.starts_at, tz)}{h.ends_at && ` to ${time(h.ends_at, tz)}`} {zone(h.starts_at, tz)}</F><F k="Type">{h.visit_type ? `${h.visit_type}, ${MODE[h.mode]?.toLowerCase()}` : MODE[h.mode]}</F><F k="Provider">{h.provider}</F><F k="NPI">{h.npi}</F><F k="Guardian">{h.guardian}</F><F k="Insurance">{h.insurer}</F></dl></header>;
}
export function CodesView({ n }: { n: Row }) { return <><section><h3 className="mb-1 text-[14px]">Diagnoses</h3>{n.diagnoses.length ? n.diagnoses.map((d: Row) => <p key={d.code}><span className="num font-medium">{d.code}</span> {d.description}</p>) : <p className="text-ink2">None</p>}</section><section><h3 className="mb-1 text-[14px]">Procedures</h3>{n.procedures.length ? n.procedures.map((d: Row) => <p key={d.code}><span className="num font-medium">{d.code}</span> {d.description}{d.units > 1 && `, ${d.units} units`}{d.modifier && `, modifier ${d.modifier}`}</p>) : <p className="text-ink2">None</p>}</section></>; }
export function Signatures({ n, tz }: { n: Row; tz?: string }) { const at = (d: string) => `${date(d, tz)} at ${time(d, tz)} ${zone(d, tz)}`; return <footer className="note-sign border-t border-rule pt-4">{n.signed_at ? <><p><span className="font-medium">Electronically signed by {n.signer_name}</span> on {at(n.signed_at)}</p>{n.cosigned_at && <p><span className="font-medium">Co-signed by {n.cosigner_name}</span> on {at(n.cosigned_at)}</p>}{n.amended_at && <p><span className="font-medium">Addendum signed by {n.amended_name}</span> on {at(n.amended_at)}</p>}{n.ai_assisted && <p className="text-ink2">Drafted with the scribe and reviewed by the author.</p>}</> : <p className="text-ink2">Not signed yet</p>}</footer>; }
/** Prints the note alone: a copy of the page goes to the printer, so menus and side panels stay out of it. */
export function printNote() {
  const from = document.querySelector(".note-sheet"), root = document.querySelector(".emr")?.parentElement; if (!from || !root) return; const c = document.createElement("div"); c.className = "emr note-print"; const live = [...from.querySelectorAll("input")]; c.append(from.cloneNode(true));
  c.querySelectorAll("input").forEach((x, i) => { const v = live[i]?.value, s = document.createElement("span"); s.className = "num"; s.textContent = x.type === "number" ? (+v! > 1 ? `${v} units` : "") : (v ?? ""); x.replaceWith(s); }); c.querySelectorAll(".no-print, .note-tools, button").forEach((x) => x.remove()); c.querySelectorAll("[contenteditable]").forEach((x) => x.removeAttribute("contenteditable"));
  root.append(c); const done = () => { c.remove(); window.removeEventListener("afterprint", done); }; window.addEventListener("afterprint", done); window.print();
}
