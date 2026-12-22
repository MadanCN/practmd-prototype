import type { Metadata } from "next";
import Guide from "@/components/emr/Guide";
export const metadata: Metadata = { title: "PractMD, patient journey walkthrough" };
export default function Page() { return <Guide />; }
