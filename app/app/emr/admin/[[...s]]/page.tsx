import App from "@/components/emr/apps/Admin";
export default async function Page({ params }: { params: Promise<{ s?: string[] }> }) { return <App s={(await params).s ?? []} />; }
