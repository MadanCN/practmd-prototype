import App from "@/components/emr/apps/Portal";
export default async function Page({ params }: { params: Promise<{ slug: string; s?: string[] }> }) { const p = await params; return <App slug={p.slug} s={p.s ?? []} />; }
