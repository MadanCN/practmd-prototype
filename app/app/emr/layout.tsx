import type { Metadata, Viewport } from "next";
import "@fontsource-variable/instrument-sans/wght.css";
import "@astryxdesign/core/astryx.css";
import "@/components/emr/theme/practmd.css";
import "@/components/emr/theme/emr.css";
import EmrRoot from "@/components/emr/EmrRoot";

export const metadata: Metadata = { title: "PractMD EMR", description: "Behavioral health practice platform", robots: { index: false, follow: false } };
export const viewport: Viewport = { width: "device-width", initialScale: 1 };
export default function EmrLayout({ children }: { children: React.ReactNode }) { return <EmrRoot>{children}</EmrRoot>; }
