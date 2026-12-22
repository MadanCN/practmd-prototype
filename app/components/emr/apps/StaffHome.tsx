"use client";
import Link from "next/link";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Session, SignIn, useMe, type Me } from "../session";
import { Loading } from "../ui";

/** One role per person, so signing in always leads to exactly one workspace. */
export const homeFor = (m: Me) => (m.role === "hub_owner" ? "/emr/hub" : ["clinic_admin", "credentialing_admin", "compliance_admin"].includes(m.role) ? "/emr/clinic" : "/emr/ops");
function Go() { const { me } = useMe(), r = useRouter(); useEffect(() => { r.replace(homeFor(me)); }, [me, r]); return <div className="p-10"><Loading label="Opening your workspace" /></div>; }
export const staffSignIn = (done: () => void) => <SignIn onDone={done} title="Sign in to your clinic" sub="For providers, coordinators, billing and administrators." aside="Every patient's chart, one tray. Yours opens where the day needs you." footer={<p className="text-ink2">Patient? Use the portal address your clinic gave you, or the link in your invitation. <Link href="/emr/admin" className="underline underline-offset-2">PractMD team sign-in</Link></p>} />;
export default function StaffHome() { return <Session surface="staff" kind="staff" signIn={staffSignIn}><Go /></Session>; }
