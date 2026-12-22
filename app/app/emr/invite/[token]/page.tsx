import Invite from "@/components/emr/apps/Invite";
export default async function Page({ params }: { params: Promise<{ token: string }> }) { return <Invite token={(await params).token} />; }
