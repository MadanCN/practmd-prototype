"use client";
import { useMemo } from "react";
import { diffWordsWithSpace } from "diff";
import { plainText } from "@/lib/emr/note";
import type { Row } from "@/lib/emr/client";
import { Note } from "../ui";

const lines = (h: string) => plainText(h).replace(/\n\s*\n+/g, "\n");
/** Long stretches that did not change are cut to a few words on each side. */
const near = (t: string, first: boolean, last: boolean) => (t.length < 240 ? t : `${first ? "" : t.slice(0, 90)} […] ${last ? "" : t.slice(-110)}`);
const codes = (n: Row) => [...n.diagnoses, ...n.procedures].map((d: Row) => `${d.code} ${d.description}${d.modifier ? `, modifier ${d.modifier}` : ""}${d.units > 1 ? `, ${d.units} units` : ""}`).join("\n");
/** What changed between two versions: added words underlined, removed words struck through. */
export default function Changes({ before, after }: { before: Row; after: Row }) {
  const d = useMemo(() => [diffWordsWithSpace(lines(before.body), lines(after.body)), diffWordsWithSpace(codes(before), codes(after))], [before, after]), same = d.every((x) => x.every((p) => !p.added && !p.removed));
  if (same) return <Note tone="info">The wording did not change. Only formatting or a signature did.</Note>;
  return <div className="flex flex-col gap-5">{d.map((x, i) => (x.some((p) => p.added || p.removed) ? <section key={i}><h3 className="mb-1 text-[14px]">{i ? "Codes" : "Text"}</h3><p className="whitespace-pre-wrap leading-6">{x.map((p, k) => (p.added ? <ins key={k} className="rounded-sm bg-good-soft text-good underline">{p.value}</ins> : p.removed ? <del key={k} className="rounded-sm bg-bad-soft text-bad line-through">{p.value}</del> : <span key={k} className="text-ink2">{near(p.value, k === 0, k === x.length - 1)}</span>))}</p></section> : null))}</div>;
}
