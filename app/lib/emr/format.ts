// Times without their own zone are shown on the signed-in person's clinic clock, not the computer's.
let home: string | undefined;
export const setHomeZone = (tz?: string) => { home = tz || undefined; };
const f = (o: Intl.DateTimeFormatOptions, tz: string | undefined = home) => new Intl.DateTimeFormat("en-US", { ...o, timeZone: tz });
export const browserTz = () => Intl.DateTimeFormat().resolvedOptions().timeZone;
export const time = (d: string | Date, tz?: string) => f({ hour: "numeric", minute: "2-digit" }, tz).format(new Date(d));
export const day = (d: string | Date, tz?: string) => f({ weekday: "short", month: "short", day: "numeric" }, tz).format(new Date(d));
export const longDay = (d: string | Date, tz?: string) => f({ weekday: "long", month: "long", day: "numeric" }, tz).format(new Date(d));
export const date = (d: string | Date, tz?: string) => f({ month: "short", day: "numeric", year: "numeric" }, tz).format(new Date(d));
export const zone = (d: string | Date, tz?: string) => f({ timeZoneName: "short" }, tz).formatToParts(new Date(d)).find((p) => p.type === "timeZoneName")?.value ?? "";
/** Calendar date (YYYY-MM-DD) of an instant in a zone. */
export const ymd = (d: string | Date, tz?: string) => { const p = Object.fromEntries(f({ year: "numeric", month: "2-digit", day: "2-digit" }, tz).formatToParts(new Date(d)).map((x) => [x.type, x.value])); return `${p.year}-${p.month}-${p.day}`; };
export const addDays = (s: string, n: number) => { const d = new Date(s + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
export const plain = (s: string, o: Intl.DateTimeFormatOptions = { month: "short", day: "numeric", year: "numeric" }) => new Intl.DateTimeFormat("en-US", { ...o, timeZone: "UTC" }).format(new Date(s.slice(0, 10) + "T12:00:00Z"));
/** Minutes after midnight of an instant in a zone. */
export const minutes = (d: string | Date, tz?: string) => { const p = Object.fromEntries(f({ hour: "2-digit", minute: "2-digit", hourCycle: "h23" }, tz).formatToParts(new Date(d)).map((x) => [x.type, x.value])); return +p.hour * 60 + +p.minute; };
/** The instant of a wall-clock time in a zone (handles daylight saving). */
export const instant = (dateStr: string, hhmm: string, tz: string) => { const want = Date.parse(`${dateStr}T${hhmm}:00Z`); let t = want; for (let i = 0; i < 2; i++) { const shown = Date.parse(`${ymd(new Date(t), tz)}T00:00:00Z`) + minutes(new Date(t), tz) * 60000; t += want - shown; } return new Date(t).toISOString(); };
export const age = (dob?: string | null) => { if (!dob) return ""; const b = new Date(dob + "T12:00:00Z"), n = new Date(); let a = n.getUTCFullYear() - b.getUTCFullYear(); if (n.getUTCMonth() < b.getUTCMonth() || (n.getUTCMonth() === b.getUTCMonth() && n.getUTCDate() < b.getUTCDate())) a--; return a; };
export const money = (n: number | string | null | undefined) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: Number(n ?? 0) % 1 ? 2 : 0 }).format(Number(n ?? 0));
export const ago = (d: string) => { const m = Math.max(0, Math.round((Date.now() - +new Date(d)) / 60000)); return m < 1 ? "just now" : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : m < 10080 ? `${Math.round(m / 1440)} d ago` : date(d); };
export const words = (s?: string | null) => { const t = (s ?? "").replace(/_/g, " "); return t.charAt(0).toUpperCase() + t.slice(1); };
export const MODE: Record<string, string> = { in_person: "In person", video: "Video", phone: "Phone" };
export const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
export const ZONES = ["America/New_York", "America/Chicago", "America/Denver", "America/Phoenix", "America/Los_Angeles", "America/Anchorage", "Pacific/Honolulu", "Asia/Kolkata"];
export const zoneName = (z: string) => ({ "America/New_York": "Eastern", "America/Chicago": "Central", "America/Denver": "Mountain", "America/Phoenix": "Arizona", "America/Los_Angeles": "Pacific", "America/Anchorage": "Alaska", "Pacific/Honolulu": "Hawaii", "Asia/Kolkata": "India" })[z] ?? z;
export const STATES = "AL AK AZ AR CA CO CT DE DC FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY".split(" ");
export const ROLES: Record<string, string> = { platform_admin: "Platform admin", hub_owner: "Tenant owner", clinic_admin: "Clinic admin", billing_admin: "Billing admin", credentialing_admin: "Credentialing admin", compliance_admin: "Compliance admin", care_coordinator: "Care coordinator", care_supervisor: "Care supervisor", care_manager: "Care manager", front_office: "Front office", rcm_specialist: "Revenue cycle specialist", rcm_supervisor: "Revenue cycle supervisor", rcm_manager: "Revenue cycle manager", provider: "Provider", patient: "Patient" };

/** Clock read for labels like "overdue" where being a render behind does not matter. */
export const nowMs = () => Date.now();
/** "1 form", "2 forms". */
export const many = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
