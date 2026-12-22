"use client";
import { api, list, push, type Row } from "../client";

// One small interface; clinical screens never touch LiveKit or RTCPeerConnection directly.
export type Link = "connecting" | "waiting" | "connected" | "reconnecting" | "failed";
export interface Call { kind: "livekit" | "direct"; mic(on: boolean): void; cam(on: boolean): void; share(on: boolean): Promise<boolean>; leave(): void }
export type Events = { onRemote: (s: MediaStream | null) => void; onLink: (l: Link) => void; onShareEnd?: () => void };

export async function joinCall(session: string, role: "provider" | "patient", local: MediaStream, ev: Events): Promise<Call> {
  const t = await api("video_token", { session });
  return t.transport === "livekit" ? livekit(t, local, ev) : direct(session, role, local, ev);
}

async function livekit(t: Row, local: MediaStream, ev: Events): Promise<Call> {
  const { Room, RoomEvent, Track, ConnectionState } = await import("livekit-client");
  const room = new Room({ adaptiveStream: true, dynacast: true }), remote = new MediaStream(); let screen: MediaStream | null = null;
  const sync = () => { remote.getTracks().forEach((x) => remote.removeTrack(x)); let any = false; room.remoteParticipants.forEach((p) => { const vids = [...p.videoTrackPublications.values()].filter((x) => x.track); const v = vids.find((x) => x.source === Track.Source.ScreenShare) ?? vids[0]; if (v?.track) remote.addTrack(v.track.mediaStreamTrack); p.audioTrackPublications.forEach((a) => a.track && remote.addTrack(a.track.mediaStreamTrack)); any = true; }); ev.onRemote(remote.getTracks().length ? new MediaStream(remote.getTracks()) : null); ev.onLink(any ? "connected" : "waiting"); };
  [RoomEvent.TrackSubscribed, RoomEvent.TrackUnsubscribed, RoomEvent.ParticipantConnected, RoomEvent.ParticipantDisconnected, RoomEvent.TrackMuted, RoomEvent.TrackUnmuted].forEach((e) => room.on(e as never, sync as never));
  room.on(RoomEvent.ConnectionStateChanged, (s) => { if (s === ConnectionState.Reconnecting) ev.onLink("reconnecting"); if (s === ConnectionState.Connected) sync(); }); room.on(RoomEvent.Disconnected, () => ev.onLink("failed"));
  await room.connect(t.url, t.token); for (const x of local.getTracks()) await room.localParticipant.publishTrack(x, { source: x.kind === "audio" ? Track.Source.Microphone : Track.Source.Camera }); sync();
  const mute = (k: "audio" | "video", on: boolean) => local.getTracks().filter((x) => x.kind === k).forEach((x) => { x.enabled = on; });
  return { kind: "livekit", mic: (on) => mute("audio", on), cam: (on) => mute("video", on), async share(on) { if (on) { screen = await navigator.mediaDevices.getDisplayMedia({ video: true }); const v = screen.getVideoTracks()[0]; v.onended = () => { void room.localParticipant.unpublishTrack(v); ev.onShareEnd?.(); }; await room.localParticipant.publishTrack(v, { source: Track.Source.ScreenShare }); return true; } screen?.getTracks().forEach((x) => { void room.localParticipant.unpublishTrack(x); x.stop(); }); screen = null; return false; }, leave() { room.removeAllListeners(); screen?.getTracks().forEach((x) => x.stop()); void room.disconnect(); } };
}

/** Browser-to-browser WebRTC, signalled through the database under the same row-level security. One provider, one patient. */
async function direct(session: string, role: "provider" | "patient", local: MediaStream, ev: Events): Promise<Call> {
  const me = crypto.randomUUID(), ice: RTCIceServer[] = [{ urls: "stun:stun.l.google.com:19302" }]; if (process.env.NEXT_PUBLIC_TURN_URL) ice.push({ urls: process.env.NEXT_PUBLIC_TURN_URL, username: process.env.NEXT_PUBLIC_TURN_USER, credential: process.env.NEXT_PUBLIC_TURN_PASS });
  let pc: RTCPeerConnection | null = null, peer = "", seen = 0, over = false, screen: MediaStream | null = null, queue: RTCIceCandidateInit[] = [], out: MediaStreamTrack | null = local.getVideoTracks()[0] ?? null, lost = 0;
  const say = (p: Row) => push("tele_signals", { session_id: session, sender: role, payload: { ...p, from: me } }).catch(() => {});
  const build = (to: string) => { pc?.close(); peer = to; queue = []; const c = (pc = new RTCPeerConnection({ iceServers: ice })), rs = new MediaStream(); local.getAudioTracks().forEach((t) => c.addTrack(t, local)); if (out) c.addTrack(out, local); c.ontrack = (e) => { rs.addTrack(e.track); ev.onRemote(new MediaStream(rs.getTracks())); }; c.onicecandidate = (e) => { if (e.candidate) void say({ t: "ice", to, c: e.candidate.toJSON() }); };
    c.onconnectionstatechange = () => { if (c !== pc) return; if (c.connectionState === "connected") { lost = 0; ev.onLink("connected"); } else if (c.connectionState === "disconnected") { ev.onLink("reconnecting"); lost = Date.now(); } else if (c.connectionState === "failed") { ev.onRemote(null); ev.onLink("waiting"); peer = ""; void say({ t: "hello" }); } }; return c; };
  const offer = async (to: string) => { const c = build(to); await c.setLocalDescription(await c.createOffer()); await say({ t: "offer", to, sdp: c.localDescription!.sdp }); };
  const handle = async (p: Row) => { if (p.from === me || (p.to && p.to !== me)) return; switch (p.t) {
    case "hello": if (role === "provider") { if (p.from !== peer) await offer(p.from); } else await say({ t: "here" }); break;
    case "here": if (role === "provider" && p.from !== peer) await offer(p.from); break;
    case "offer": { const c = build(p.from); await c.setRemoteDescription({ type: "offer", sdp: p.sdp }); for (const x of queue) await c.addIceCandidate(x); queue = []; await c.setLocalDescription(await c.createAnswer()); await say({ t: "answer", to: p.from, sdp: c.localDescription!.sdp }); break; }
    case "answer": if (pc && p.from === peer && pc.signalingState === "have-local-offer") { await pc.setRemoteDescription({ type: "answer", sdp: p.sdp }); for (const x of queue) await pc.addIceCandidate(x); queue = []; } break;
    case "ice": if (pc && p.from === peer && pc.remoteDescription) await pc.addIceCandidate(p.c).catch(() => {}); else queue.push(p.c); break;
    case "bye": if (p.from === peer) { pc?.close(); pc = null; peer = ""; ev.onRemote(null); ev.onLink("waiting"); } } };
  const last = await list("tele_signals", { eq: { session_id: session }, order: "id", desc: true, limit: 1, select: "id" }); seen = last[0]?.id ?? 0; ev.onLink("waiting"); await say({ t: "hello" });
  const loop = async () => { while (!over) { try { const rows = await list("tele_signals", { eq: { session_id: session }, gte: { id: seen + 1 } as Row, order: "id", limit: 50 }); for (const r of rows) { seen = r.id; if (r.sender !== role) await handle(r.payload); } if (lost && Date.now() - lost > 8000) { lost = 0; peer = ""; ev.onRemote(null); ev.onLink("waiting"); await say({ t: "hello" }); } } catch { /* offline: keep trying */ } await new Promise((r) => setTimeout(r, pc?.connectionState === "connected" ? 2500 : 700)); } }; void loop();
  const swap = async (t: MediaStreamTrack | null) => { out = t; const s = pc?.getSenders().find((x) => x.track?.kind === "video" || x.track === null); if (s) await s.replaceTrack(t); };
  return { kind: "direct", mic: (on) => local.getAudioTracks().forEach((t) => { t.enabled = on; }), cam: (on) => local.getVideoTracks().forEach((t) => { t.enabled = on; }), async share(on) { if (on) { screen = await navigator.mediaDevices.getDisplayMedia({ video: true }); const v = screen.getVideoTracks()[0]; v.onended = () => { void swap(local.getVideoTracks()[0] ?? null); ev.onShareEnd?.(); }; await swap(v); return true; } screen?.getTracks().forEach((t) => t.stop()); screen = null; await swap(local.getVideoTracks()[0] ?? null); return false; }, leave() { over = true; void say({ t: "bye" }); pc?.close(); screen?.getTracks().forEach((t) => t.stop()); } };
}
