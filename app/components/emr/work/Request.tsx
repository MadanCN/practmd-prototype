"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { list, rpc, type Row } from "@/lib/emr/client";
import { MODE, ago, longDay, money, nowMs, time, zone } from "@/lib/emr/format";
import { useSetup } from "../Board";
import Booking from "../Booking";
import { useMe } from "../session";
import { Area, Btn, Fact, Facts, Loading, Note, Panel, Status, useAct, useLoad } from "../ui";

/** A time the patient asked for. One look at what matters, then yes, another time, or no with a reason. */
export default function RequestPanel({ id, close }: { id: string; close: () => void }) {
  const { clinic, can } = useMe(), act = useAct(), r = useRouter(), { data: setup } = useSetup(clinic.id), [say, setSay] = useState(""), [book, setBook] = useState(false), [no, setNo] = useState(false);
  const { data: d } = useLoad(async () => { const t = (await list("tasks", { eq: { id } }))[0], x = t.payload; const [p, ins, h, old] = await Promise.all([list("patients", { eq: { id: t.patient_id } }), list("insurances", { eq: { patient_id: t.patient_id, rank: "primary" }, order: "created_at", desc: true, limit: 1 }).catch(() => []), list("holds", { eq: { offer_id: id } }).catch(() => []), x.reschedule_of ? list("appointments", { eq: { id: x.reschedule_of } }) : []]); return { t, x, p: p[0], ins: ins[0], h: h[0], old: old[0] } as Row; }, [id]);
  if (book && d && setup) return <Booking setup={setup} preset={{ ...d.x, starts_at: undefined, lockPatient: true }} taskId={id} close={() => setBook(false)} done={close} />;
  if (!d || !setup) return <Panel open close={close} title="Requested time"><Loading /></Panel>;
  const { t, x, p, ins } = d, l = setup.locations.find((y) => y.id === x.location_id), pr = setup.providers.find((y) => y.id === x.provider_id), v = setup.types.find((y) => y.id === x.visit_type_id), tz = l?.timezone ?? clinic.timezone, open = ["open", "in_progress"].includes(t.status), held = d.h && +new Date(d.h.expires_at) > nowMs(), past = +new Date(x.starts_at) < nowMs();
  const answer = (ok: boolean) => act(() => rpc("emr_booking_decide", { p: id, p_ok: ok, p_note: say.trim() || null }), ok ? "Confirmed. The patient and provider were told" : "The patient was told", close);
  return <Panel open close={close} title={x.reschedule_of ? "Confirm a requested move" : "Confirm a requested time"} sub={`${p.first_name} ${p.last_name} asked ${ago(t.created_at)}`} foot={open && can("scheduling.write") && (no ? <><Btn label="Back" onClick={() => setNo(false)} /><Btn label="Tell the patient" kind="primary" disabled={!say.trim()} onClick={() => answer(false)} /></> : <><Btn label="Cannot offer it" kind="ghost" onClick={() => setNo(true)} /><Btn label="Choose another time" onClick={() => (x.reschedule_of ? r.push(`/emr/ops/schedule/${x.reschedule_of}`) : setBook(true))} /><Btn label={x.reschedule_of ? "Confirm the move" : "Confirm the visit"} kind="primary" disabled={past} onClick={() => answer(true)} /></>)}>
    <div className="rounded-xl bg-act-soft p-4"><p className="num text-[18px] font-semibold leading-7">{longDay(x.starts_at, tz)}, {time(x.starts_at, tz)} {zone(x.starts_at, tz)}</p><p>{v?.name} with {pr ? `${pr.first_name} ${pr.last_name}` : "the provider"}, {MODE[x.mode].toLowerCase()}{x.mode === "in_person" ? ` at ${l?.name}` : ""}</p></div>
    {!open ? <Note tone="info">{t.outcome ?? "Already answered."}</Note> : past ? <Note>This time has passed. Choose another time with the patient.</Note> : held ? <Note tone="good">The time is held for them, so nobody else can take it.</Note> : <Note>The hold has ended. You can still confirm if the time is open.</Note>}
    <Facts cols={2}>{d.old && <Fact k="Booked now">{longDay(d.old.starts_at, d.old.timezone)}, {time(d.old.starts_at, d.old.timezone)}. It stays until you confirm</Fact>}<Fact k="What it is for">{x.reason}</Fact><Fact k="Coverage">{ins && <span className="flex flex-wrap items-center gap-2">{ins.insurer_name}<Status s={ins.status} /></span>}</Fact><Fact k="Copay">{ins?.copay != null ? money(ins.copay) : "Unknown"}</Fact><Fact k="Patient is in">{p.state}</Fact><Fact k="Phone">{p.phone ?? p.guardian?.phone}</Fact></Facts>
    {open && <Area label={no ? "What should we tell them?" : "Note to the patient (optional)"} req={no} value={say} set={setSay} rows={3} hint={no ? "They read this, and can choose another time" : "Shown on their visit"} />}</Panel>;
}
