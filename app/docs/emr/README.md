# PractMD EMR (`/emr`)

Live at https://practmd-prototype.vercel.app/emr. Five apps on one database: `/emr/admin`, `/emr/hub`, `/emr/clinic`, `/emr/ops`, `/emr/portal/<clinic>`. The rest of the prototype is unchanged. Requirements: [requirements.md](requirements.md).

## Run it

1. Apply `supabase/migrations/0010` to `0018`. They only add tables, functions and one storage bucket whose names start with `emr`.
2. Deploy `supabase/functions/emr-api` with JWT verification off. The function checks the caller itself.
3. Optional demo tenant: replace `__DEMO_PASSWORD__` in `supabase/seed_emr_demo.sql` and run it. Never run it where real patients exist, and never commit the password. Then run `supabase/seed_emr_demo_journey.sql`, which marks the tenant as a demo and turns on the walkthrough.
4. `npm install && npm run dev`. `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` point the app elsewhere. The fallback in `lib/emr/client.ts` is a publishable key, which is meant to be public: access is decided by row level security.

## Function secrets, all optional

| Secret | Without it |
|---|---|
| `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET` | Browsers connect to each other directly. Some strict networks will fail |
| `ANTHROPIC_API_KEY`, `SCRIBE_MODEL` | The scribe sorts what was said into sections and does not rewrite it |
| `RESEND_API_KEY`, `MAIL_FROM` | No email is sent. Invitation links are copied by hand |

LiveKit: `cd infra/livekit`, set `LIVEKIT_DOMAIN`, `LIVEKIT_API_KEY` and `LIVEKIT_API_SECRET`, `docker compose up -d`, open TCP 443 and 7881, UDP 3478 and 50000 to 50200, then set the three secrets with `LIVEKIT_URL=wss://<domain>`.

## Walkthrough

`/emr/demo` leads a presenter through one made-up patient, from sign-up to signed note, and ticks each step as it happens. It works only for addresses starting `guide-` in a tenant whose entitlements hold `demo: true`. Remove that flag, `lib/emr/demo.ts` and the `emr_demo_*` functions before real use.

## Test

`psql -f supabase/tests/emr.test.sql` and `journey.test.sql` against a seeded database. Each runs in a transaction and rolls back.

## Notes

- `emr_notes.body` holds the note as limited HTML. `components/emr/note/Doc.tsx` rebuilds only known tags, so stored markup never runs.
- A draft is saved as you type, over itself. Signing writes version 1 to `emr_note_versions`. Each addendum adds the next. The table cannot be read or changed directly: `emr_note_history` returns it to the clinic admin and tenant owner and logs the look.
- An unfinished addendum lives in `emr_note_amendments`, so readers keep seeing the signed note.
- Voice typing: `components/emr/Voice.tsx`, for providers in Ops only. Alt+V speaks or stops, Alt+M mutes. While someone dictates, the visit scribe in that tab waits.

## Before real patients

Signed BAAs with every vendor that touches patient data, the real agreement text, email verification at sign-up, multi-factor sign-in, a speech service covered by a BAA, a LiveKit server you control, a security review and a penetration test.
