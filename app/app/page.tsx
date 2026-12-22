import type { Metadata } from "next";
import "@fontsource-variable/instrument-sans/wght.css";
import "@astryxdesign/core/astryx.css";
import "@/components/emr/theme/practmd.css";
import "@/components/emr/theme/emr.css";
import EmrRoot from "@/components/emr/EmrRoot";
import Start from "@/components/emr/Start";

export const metadata: Metadata = { title: "PractMD EMR demo", description: "Sign in as any person at the demo clinic", robots: { index: false, follow: false } };
export default function RootPage() { return <EmrRoot><Start /></EmrRoot>; }
