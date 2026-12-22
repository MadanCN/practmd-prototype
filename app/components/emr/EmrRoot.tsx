"use client";
import { useSyncExternalStore, type ReactNode } from "react";
import { useTheme } from "next-themes";
import { Theme } from "@astryxdesign/core/theme";
import { practmdTheme } from "@/components/emr/theme/practmd.js";
import { LayerProvider } from "@astryxdesign/core/Layer";

const noop = () => () => {};
// Messages stay clear of the main buttons: over the sidebar foot on a desktop, over the header on a phone.
const wide = () => window.matchMedia("(min-width: 1024px)"), onWide = (f: () => void) => { const m = wide(); m.addEventListener("change", f); return () => m.removeEventListener("change", f); };
export default function EmrRoot({ children }: { children: ReactNode }) {
  const { resolvedTheme } = useTheme(); const ready = useSyncExternalStore(noop, () => true, () => false), big = useSyncExternalStore(onWide, () => wide().matches, () => true);
  return <Theme theme={practmdTheme} mode={ready && resolvedTheme === "dark" ? "dark" : "light"}><LayerProvider toast={{ position: big ? "bottomStart" : "topStart", maxVisible: 2 }}><div className="emr">{children}</div></LayerProvider></Theme>;
}
