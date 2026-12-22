-- PractMD EMR — schema, permissions, row-level security.
-- Additive: every object is prefixed emr_ and nothing in the Product section is touched.
create schema if not exists extensions;
create extension if not exists btree_gist with schema extensions;
create extension if not exists pgcrypto with schema extensions;
set search_path = public, extensions;

-- ---------- tenancy ----------
create table emr_tenants (
  id uuid primary key default gen_random_uuid(),
  name text not null, slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{1,40}$'),
  status text not null default 'provisioning' check (status in ('provisioning','active','suspended')),
  plan text not null default 'Growth', owner_name text not null, owner_email text not null,
  timezone text not null default 'America/New_York',
  entitlements jsonb not null default '{"telehealth_seats":10,"scribe":true,"rcm":false}',
  branding jsonb not null default '{}', baa_signed_at timestamptz, baa_signer text, baa_title text,
  created_at timestamptz not null default now());
create table emr_orgs (id uuid primary key default gen_random_uuid(), tenant_id uuid not null references emr_tenants on delete cascade,
  name text not null, type text default 'Behavioral health', active boolean not null default true, created_at timestamptz not null default now());
create table emr_practices (id uuid primary key default gen_random_uuid(), tenant_id uuid not null references emr_tenants on delete cascade,
  org_id uuid not null references emr_orgs on delete cascade, name text not null, tin text, npi text, active boolean not null default true, created_at timestamptz not null default now());
create table emr_clinics (id uuid primary key default gen_random_uuid(), tenant_id uuid not null references emr_tenants on delete cascade,
  practice_id uuid not null references emr_practices on delete cascade, name text not null, slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{1,40}$'),
  phone text, email text, npi text, timezone text not null default 'America/New_York',
  default_hours jsonb not null default '{}', rules jsonb not null default '{"slot_interval":15,"notice_min":60,"window_days":90,"checkin_window":15,"noshow_grace":15,"cancel_window_h":24,"resched_window_h":24,"late_cancel_fee":50,"noshow_fee":75,"insurance_check":true,"leave_approval":true,"join_window":15,"rejoin_grace":10}',
  branding jsonb not null default '{}', scheduling_enabled boolean not null default false, active boolean not null default true, created_at timestamptz not null default now());
create table emr_locations (id uuid primary key default gen_random_uuid(), tenant_id uuid not null references emr_tenants on delete cascade,
  name text not null, line1 text, city text, state text, zip text, phone text, timezone text, is_virtual boolean not null default false,
  active boolean not null default true, created_at timestamptz not null default now());
create table emr_clinic_locations (clinic_id uuid not null references emr_clinics on delete cascade, location_id uuid not null references emr_locations on delete cascade,
  tenant_id uuid not null references emr_tenants on delete cascade, hours jsonb, scheduling_enabled boolean not null default true, primary key (clinic_id, location_id));

-- ---------- people ----------
create table emr_providers (id uuid primary key default gen_random_uuid(), tenant_id uuid not null references emr_tenants on delete cascade,
  first_name text not null, last_name text not null, suffix text, email text not null, phone text, provider_type text, specialties text[] not null default '{}',
  npi text, ein text, caqh_id text, taxonomy text, dob date, color text not null default '#02979D', timezone text not null default 'America/New_York',
  status text not null default 'draft' check (status in ('draft','invited','account_setup','under_verification','pending_review','clinically_active','suspended','offboarding','offboarded','rejected')),
  status_reason text, capabilities jsonb not null default '{"telehealth":false,"can_book":true,"view_all_patients":false,"requires_cosign":false,"can_cosign":false,"can_bill":true,"reports":true,"self_schedule":false}',
  modes text[] not null default '{in_person}', licensed_states text[] not null default '{}', bio jsonb not null default '{}', supervisor_id uuid references emr_providers,
  created_at timestamptz not null default now(), unique (tenant_id, email));
create table emr_provider_clinics (provider_id uuid references emr_providers on delete cascade, clinic_id uuid references emr_clinics on delete cascade, tenant_id uuid not null, primary key (provider_id, clinic_id));
create table emr_members (user_id uuid primary key, tenant_id uuid references emr_tenants on delete cascade, role text not null, name text not null, email text not null,
  provider_id uuid references emr_providers, status text not null default 'active' check (status in ('active','disabled')), created_at timestamptz not null default now());
create table emr_member_clinics (user_id uuid references emr_members on delete cascade, clinic_id uuid references emr_clinics on delete cascade, tenant_id uuid not null, primary key (user_id, clinic_id));
create table emr_role_permissions (id uuid primary key default gen_random_uuid(), tenant_id uuid references emr_tenants on delete cascade, role text not null, permission text not null, allowed boolean not null default true,
  unique nulls not distinct (tenant_id, role, permission));
create table emr_invites (id uuid primary key default gen_random_uuid(), tenant_id uuid references emr_tenants on delete cascade, clinic_ids uuid[] not null default '{}', email text not null, name text not null, role text not null,
  provider_id uuid references emr_providers, patient_id uuid, token_hash text not null unique, expires_at timestamptz not null default now() + interval '24 hours',
  accepted_at timestamptz, revoked_at timestamptz, sent_count int not null default 1, last_sent_at timestamptz not null default now(), created_by uuid, created_at timestamptz not null default now());

-- ---------- configuration ----------
create table emr_library (kind text not null, key text not null, payload jsonb not null, sort int not null default 0, primary key (kind, key));
create table emr_masters (id uuid primary key default gen_random_uuid(), tenant_id uuid not null references emr_tenants on delete cascade, type text not null, name text not null, code text, data jsonb not null default '{}',
  sort int not null default 0, active boolean not null default true, created_at timestamptz not null default now(), unique (tenant_id, type, name));
create table emr_note_templates (id uuid primary key default gen_random_uuid(), tenant_id uuid not null references emr_tenants on delete cascade, owner_provider_id uuid references emr_providers, name text not null, description text,
  sections jsonb not null default '[]', default_cpt text[] not null default '{}', version int not null default 1, shared boolean not null default true, active boolean not null default true, updated_at timestamptz not null default now(), created_at timestamptz not null default now());
create table emr_visit_types (id uuid primary key default gen_random_uuid(), tenant_id uuid not null references emr_tenants on delete cascade, name text not null, duration_min int not null check (duration_min between 5 and 480), buffer_min int not null default 0 check (buffer_min between 0 and 120),
  color text not null default '#02979D', modes text[] not null default '{in_person,video,phone}', location_ids uuid[], cpt text[] not null default '{}', self_book boolean not null default false, template_id uuid references emr_note_templates, active boolean not null default true,
  created_at timestamptz not null default now(), unique (tenant_id, name));
create table emr_provider_visit_types (provider_id uuid references emr_providers on delete cascade, visit_type_id uuid references emr_visit_types on delete cascade, tenant_id uuid not null, primary key (provider_id, visit_type_id));
create table emr_credentials (id uuid primary key default gen_random_uuid(), tenant_id uuid not null references emr_tenants on delete cascade, provider_id uuid not null references emr_providers on delete cascade, type text not null, number text not null, state text, expires_on date, created_at timestamptz not null default now(), unique (provider_id, type, number));
create table emr_enrollments (id uuid primary key default gen_random_uuid(), tenant_id uuid not null references emr_tenants on delete cascade, provider_id uuid not null references emr_providers on delete cascade, insurer_id uuid not null references emr_masters, location_id uuid not null references emr_locations,
  status text not null default 'in_network' check (status in ('in_network','out_of_network','pending')), effective_on date, follow_up_on date, unique (provider_id, insurer_id, location_id));
create table emr_provider_hours (id uuid primary key default gen_random_uuid(), tenant_id uuid not null references emr_tenants on delete cascade, provider_id uuid not null references emr_providers on delete cascade, clinic_id uuid not null references emr_clinics on delete cascade, location_id uuid not null references emr_locations,
  weekday int not null check (weekday between 0 and 6), start_time time not null, end_time time not null, effective_from date not null default current_date, effective_to date, check (end_time > start_time));
create table emr_provider_blocks (id uuid primary key default gen_random_uuid(), tenant_id uuid not null references emr_tenants on delete cascade, provider_id uuid not null references emr_providers on delete cascade, starts_at timestamptz not null, ends_at timestamptz not null,
  kind text not null default 'block' check (kind in ('block','leave')), reason text not null, status text not null default 'approved' check (status in ('pending','approved','rejected')), decision_note text, decided_by uuid, created_at timestamptz not null default now(), check (ends_at > starts_at));
create table emr_schedule_rules (id uuid primary key default gen_random_uuid(), tenant_id uuid not null references emr_tenants on delete cascade, provider_id uuid not null references emr_providers on delete cascade, clinic_id uuid not null references emr_clinics on delete cascade, location_id uuid references emr_locations,
  visit_type_id uuid not null references emr_visit_types on delete cascade, weekday int check (weekday between 0 and 6), allowed boolean not null default true, daily_limit int check (daily_limit > 0));
create table emr_holidays (id uuid primary key default gen_random_uuid(), tenant_id uuid not null references emr_tenants on delete cascade, clinic_id uuid references emr_clinics on delete cascade, location_id uuid references emr_locations, name text not null,
  kind text not null check (kind in ('fixed','nth','once','range')), month int, day int, nth int, weekday int, start_date date, end_date date, start_time time, end_time time, active boolean not null default true);
create table emr_forms (id uuid primary key default gen_random_uuid(), tenant_id uuid not null references emr_tenants on delete cascade, title text not null, description text, kind text not null default 'intake' check (kind in ('intake','consent','assessment')),
  schema jsonb not null default '[]', scoring jsonb, version int not null default 1, minutes int not null default 2, required boolean not null default false, in_onboarding boolean not null default true, status text not null default 'published' check (status in ('draft','published','archived')), sort int not null default 0,
  updated_at timestamptz not null default now(), unique (tenant_id, title));

-- ---------- patients ----------
create sequence emr_mrn_seq start 100201;
create table emr_patients (id uuid primary key default gen_random_uuid(), tenant_id uuid not null references emr_tenants on delete cascade, clinic_id uuid not null references emr_clinics, mrn text not null default 'P' || nextval('emr_mrn_seq') unique,
  first_name text not null, last_name text not null, preferred_name text, dob date, sex text, pronouns text, email text, phone text, line1 text, city text, state text, zip text, timezone text not null default 'America/New_York',
  stage text not null default 'pending_intake' check (stage in ('pending_intake','active','inactive')), guardian jsonb, emergency jsonb not null default '{}', demographics jsonb not null default '{}', care_needs text[] not null default '{}', preferred_location_id uuid references emr_locations,
  coordinator_id uuid references emr_members, primary_provider_id uuid references emr_providers, alert text, onboarding jsonb not null default '{"step":2}', onboarded_at timestamptz, created_at timestamptz not null default now());
create index on emr_patients (tenant_id, clinic_id);
create table emr_patient_access (user_id uuid not null, patient_id uuid not null references emr_patients on delete cascade, tenant_id uuid not null, relationship text not null default 'self', verified boolean not null default true, created_at timestamptz not null default now(), primary key (user_id, patient_id));
create table emr_insurances (id uuid primary key default gen_random_uuid(), tenant_id uuid not null references emr_tenants on delete cascade, patient_id uuid not null references emr_patients on delete cascade, insurer_id uuid references emr_masters, insurer_name text not null, rank text not null default 'primary', member_id text, group_no text, plan_type text,
  holder_relationship text not null default 'Self', holder_name text, holder_dob date, card_front text, card_back text,
  status text not null default 'pending' check (status in ('pending','in_progress','active','inactive','not_covered','unable','on_hold','self_pay','expired')), copay numeric(8,2), deductible_left numeric(10,2), auth_required boolean, telehealth_covered boolean, effective_on date, terminates_on date, staff_note text, verified_by uuid, verified_at timestamptz, created_at timestamptz not null default now());
create table emr_form_submissions (id uuid primary key default gen_random_uuid(), tenant_id uuid not null references emr_tenants on delete cascade, patient_id uuid not null references emr_patients on delete cascade, form_id uuid not null references emr_forms, form_title text not null, form_version int not null, schema jsonb not null, data jsonb not null default '{}',
  status text not null default 'draft' check (status in ('draft','submitted','approved','rejected','needs_revision')), score int, severity text, flagged boolean not null default false, review_note text, reviewed_by uuid, reviewed_at timestamptz, submitted_at timestamptz, updated_at timestamptz not null default now(), created_at timestamptz not null default now());
create table emr_documents (id uuid primary key default gen_random_uuid(), tenant_id uuid not null references emr_tenants on delete cascade, patient_id uuid not null references emr_patients on delete cascade, title text not null, type text not null default 'Other', path text, mime text, size int,
  status text not null default 'pending' check (status in ('requested','pending','approved','rejected')), note text, review_note text, uploaded_by uuid, reviewed_by uuid, reviewed_at timestamptz, created_at timestamptz not null default now());

-- ---------- scheduling ----------
create table emr_appointments (id uuid primary key default gen_random_uuid(), tenant_id uuid not null references emr_tenants on delete cascade, clinic_id uuid not null references emr_clinics, location_id uuid not null references emr_locations, provider_id uuid not null references emr_providers, patient_id uuid not null references emr_patients, visit_type_id uuid not null references emr_visit_types,
  mode text not null check (mode in ('in_person','video','phone')), starts_at timestamptz not null, ends_at timestamptz not null, busy_until timestamptz not null, timezone text not null,
  status text not null default 'confirmed' check (status in ('requested','confirmed','arrived','in_session','completed','cancelled','no_show','lwbs')), reason text, patient_note text, internal_note text, room text, fee_snapshot jsonb not null default '{}', network_status text, network_ack boolean, coverage_ack boolean,
  series_id uuid, rescheduled_from uuid references emr_appointments, cancel_reason text, fee_due numeric(8,2), override_reason text, checked_in_at timestamptz, created_by uuid, created_at timestamptz not null default now(), check (ends_at > starts_at and busy_until >= ends_at),
  constraint emr_no_double_booking exclude using gist (provider_id with =, tstzrange(starts_at, busy_until) with &&) where (status in ('confirmed','arrived','in_session')));
create index on emr_appointments (clinic_id, starts_at); create index on emr_appointments (patient_id, starts_at);
create table emr_holds (id uuid primary key default gen_random_uuid(), tenant_id uuid not null references emr_tenants on delete cascade, provider_id uuid not null references emr_providers, location_id uuid not null, patient_id uuid references emr_patients, starts_at timestamptz not null, busy_until timestamptz not null, expires_at timestamptz not null, offer_id uuid not null, created_at timestamptz not null default now());
create table emr_waitlist (id uuid primary key default gen_random_uuid(), tenant_id uuid not null references emr_tenants on delete cascade, clinic_id uuid not null references emr_clinics, patient_id uuid not null references emr_patients on delete cascade, location_id uuid, provider_id uuid, visit_type_id uuid references emr_visit_types, mode text, priority text not null default 'routine' check (priority in ('crisis','urgent','routine')), note text, status text not null default 'waiting' check (status in ('waiting','booked','removed')), created_at timestamptz not null default now());

-- ---------- clinical ----------
create table emr_encounters (id uuid primary key default gen_random_uuid(), tenant_id uuid not null references emr_tenants on delete cascade, clinic_id uuid not null references emr_clinics, appointment_id uuid unique references emr_appointments, provider_id uuid not null references emr_providers, patient_id uuid not null references emr_patients, mode text not null,
  visit_state text not null default 'waiting' check (visit_state in ('waiting','in_progress','ended','incomplete','lwbs','abandoned')), checked_in_at timestamptz not null default now(), started_at timestamptz, ended_at timestamptz, disposition text, created_at timestamptz not null default now());
create table emr_notes (id uuid primary key default gen_random_uuid(), tenant_id uuid not null references emr_tenants on delete cascade, encounter_id uuid not null unique references emr_encounters, patient_id uuid not null references emr_patients, provider_id uuid not null references emr_providers, template_id uuid references emr_note_templates, template jsonb not null default '[]', template_name text, template_version int,
  content jsonb not null default '{}', diagnoses jsonb not null default '[]', procedures jsonb not null default '[]', return_plan jsonb, state text not null default 'draft' check (state in ('draft','awaiting_cosign','signed','voided')), ai_assisted boolean not null default false, ai_reviewed boolean not null default false, confidentiality text not null default 'standard',
  signed_at timestamptz, signed_by uuid, signer_name text, cosigner_id uuid references emr_providers, cosigned_at timestamptz, cosigner_name text, return_comment text, rev int not null default 1, updated_at timestamptz not null default now(), created_at timestamptz not null default now());
create table emr_note_addenda (id uuid primary key default gen_random_uuid(), tenant_id uuid not null, note_id uuid not null references emr_notes, body text not null, reason text not null, author uuid not null, author_name text not null, created_at timestamptz not null default now());
create table emr_chart_items (id uuid primary key default gen_random_uuid(), tenant_id uuid not null references emr_tenants on delete cascade, patient_id uuid not null references emr_patients on delete cascade, kind text not null check (kind in ('allergy','medication','problem','vital')), data jsonb not null, status text not null default 'active', recorded_by uuid default auth.uid(), recorded_at timestamptz not null default now());
create table emr_smart_phrases (id uuid primary key default gen_random_uuid(), tenant_id uuid not null references emr_tenants on delete cascade, provider_id uuid references emr_providers, trigger text not null, body text not null, created_at timestamptz not null default now(), unique nulls not distinct (tenant_id, provider_id, trigger));

-- ---------- telehealth ----------
create table emr_tele_sessions (id uuid primary key default gen_random_uuid(), tenant_id uuid not null references emr_tenants on delete cascade, appointment_id uuid not null unique references emr_appointments, state text not null default 'scheduled' check (state in ('scheduled','waiting','connected','interrupted','ended')), attested_state text, consent_at timestamptz, scribe_consent boolean not null default false, scribe_on boolean not null default false,
  lobby_at timestamptz, patient_seen_at timestamptz, admitted_at timestamptz, ended_at timestamptz, concern boolean not null default false, created_at timestamptz not null default now());
create table emr_tele_signals (id bigint generated always as identity primary key, session_id uuid not null references emr_tele_sessions on delete cascade, sender text not null check (sender in ('provider','patient')), payload jsonb not null, created_at timestamptz not null default now());
create index on emr_tele_signals (session_id, id);
create table emr_tele_events (id bigint generated always as identity primary key, session_id uuid not null references emr_tele_sessions on delete cascade, kind text not null, detail text, created_at timestamptz not null default now());
create table emr_tele_chat (id bigint generated always as identity primary key, session_id uuid not null references emr_tele_sessions on delete cascade, sender text not null, body text not null, created_at timestamptz not null default now());
create table emr_transcripts (id bigint generated always as identity primary key, session_id uuid not null references emr_tele_sessions on delete cascade, speaker text not null check (speaker in ('provider','patient')), body text not null, spoken_at timestamptz not null default now());

-- ---------- work ----------
create table emr_tasks (id uuid primary key default gen_random_uuid(), tenant_id uuid not null references emr_tenants on delete cascade, clinic_id uuid not null references emr_clinics, type text not null, title text not null, detail text, patient_id uuid references emr_patients on delete cascade, provider_id uuid references emr_providers, link_id uuid, payload jsonb not null default '{}',
  queue_role text not null, assignee_id uuid references emr_members, priority text not null default 'normal' check (priority in ('low','normal','high','urgent')), status text not null default 'open' check (status in ('open','in_progress','done','cancelled')), due_at timestamptz not null default now() + interval '1 day', completed_at timestamptz, completed_by uuid, created_by uuid, created_at timestamptz not null default now());
create index on emr_tasks (clinic_id, status);
create table emr_threads (id uuid primary key default gen_random_uuid(), tenant_id uuid not null references emr_tenants on delete cascade, clinic_id uuid not null references emr_clinics, patient_id uuid not null references emr_patients on delete cascade, subject text not null, category text not null default 'General', owner_id uuid references emr_members, status text not null default 'open', staff_unread boolean not null default true, patient_unread boolean not null default false, last_at timestamptz not null default now(), created_at timestamptz not null default now());
create table emr_messages (id uuid primary key default gen_random_uuid(), tenant_id uuid not null, thread_id uuid not null references emr_threads on delete cascade, from_patient boolean not null, sender_id uuid, sender_name text not null, body text not null, internal boolean not null default false, created_at timestamptz not null default now());
create table emr_charges (id uuid primary key default gen_random_uuid(), tenant_id uuid not null references emr_tenants on delete cascade, clinic_id uuid not null references emr_clinics, encounter_id uuid unique references emr_encounters, appointment_id uuid references emr_appointments, patient_id uuid not null references emr_patients, provider_id uuid references emr_providers, kind text not null default 'visit' check (kind in ('visit','late_cancel','no_show')),
  service_date date not null, lines jsonb not null default '[]', diagnoses jsonb not null default '[]', total numeric(10,2) not null default 0, patient_due numeric(10,2) not null default 0, status text not null default 'ready' check (status in ('ready','on_hold','exported','paid','voided')), note text, created_at timestamptz not null default now());
create table emr_timeline (id bigint generated always as identity primary key, tenant_id uuid not null, patient_id uuid not null references emr_patients on delete cascade, kind text not null, title text not null, detail text, patient_visible boolean not null default false, actor uuid, actor_name text, created_at timestamptz not null default now());
create index on emr_timeline (patient_id, id desc);
create table emr_audit (id bigint generated always as identity primary key, tenant_id uuid, actor uuid, actor_name text, action text not null, entity text not null, entity_id text, detail text, created_at timestamptz not null default now());
create index on emr_audit (tenant_id, id desc);
create table emr_outbox (id uuid primary key default gen_random_uuid(), tenant_id uuid, to_email text not null, template text not null, subject text not null, body text not null, send_at timestamptz not null default now(), status text not null default 'queued' check (status in ('queued','sent','cancelled','failed')), appointment_id uuid, sent_at timestamptz, created_at timestamptz not null default now());

-- ---------- identity helpers ----------
create function emr_member() returns emr_members language sql stable security definer set search_path = public as $$ select * from emr_members where user_id = auth.uid() and status = 'active' $$;
create function emr_is_platform() returns boolean language sql stable security definer set search_path = public as $$ select exists (select 1 from emr_members where user_id = auth.uid() and role = 'platform_admin' and status = 'active') $$;
create function emr_tenant() returns uuid language sql stable security definer set search_path = public as $$ select m.tenant_id from emr_members m join emr_tenants t on t.id = m.tenant_id where m.user_id = auth.uid() and m.status = 'active' and t.status <> 'suspended' $$;
create function emr_perms() returns text[] language sql stable security definer set search_path = public as $$
  select coalesce(array_agg(d.permission), '{}') from emr_members m
  join (select distinct role, permission from emr_role_permissions) d on d.role = m.role
  where m.user_id = auth.uid() and m.status = 'active'
    and coalesce((select o.allowed from emr_role_permissions o where o.tenant_id = m.tenant_id and o.role = m.role and o.permission = d.permission),
                 (select g.allowed from emr_role_permissions g where g.tenant_id is null and g.role = m.role and g.permission = d.permission), false) $$;
create function emr_can(p text) returns boolean language sql stable security definer set search_path = public as $$ select emr_tenant() is not null and p = any (emr_perms()) $$;
create function emr_in_clinic(c uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from emr_clinics k join emr_members m on m.tenant_id = k.tenant_id where k.id = c and m.user_id = auth.uid() and m.status = 'active' and k.tenant_id = emr_tenant()
    and (m.role = 'hub_owner' or exists (select 1 from emr_member_clinics x where x.user_id = m.user_id and x.clinic_id = c))) $$;
create function emr_my_provider() returns uuid language sql stable security definer set search_path = public as $$ select provider_id from emr_members where user_id = auth.uid() and status = 'active' $$;
create function emr_is_portal_for(p uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from emr_patient_access a join emr_tenants t on t.id = a.tenant_id where a.user_id = auth.uid() and a.patient_id = p and t.status <> 'suspended') $$;
-- Staff access to one patient: right clinic, and (for providers without "view all") an actual care relationship.
create function emr_staff_sees(p uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from emr_patients t where t.id = p and emr_can('patients.read') and emr_in_clinic(t.clinic_id)
    and (emr_my_provider() is null or (select (capabilities->>'view_all_patients')::boolean from emr_providers where id = emr_my_provider())
      or t.primary_provider_id = emr_my_provider()
      or exists (select 1 from emr_appointments a where a.patient_id = p and a.provider_id = emr_my_provider())
      or exists (select 1 from emr_encounters e where e.patient_id = p and e.provider_id = emr_my_provider())
      or exists (select 1 from emr_notes n where n.patient_id = p and n.cosigner_id = emr_my_provider()))) $$;
create function emr_need(p text) returns void language plpgsql stable security definer set search_path = public as $$ begin if not emr_can(p) then raise exception 'You do not have permission to do this (%).', p using errcode = '42501'; end if; end $$;

-- ---------- row-level security ----------
do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = 'public' and tablename like 'emr\_%' loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('revoke all on public.%I from authenticated', t);
    execute format('grant select on public.%I to authenticated', t);
  end loop;
  -- tenant-wide configuration: anyone on the tenant's staff reads, one permission writes
  for t in select unnest(array['orgs:clinics.manage','practices:clinics.manage','clinics:clinics.manage','locations:clinics.manage','clinic_locations:clinics.manage','masters:masters.manage','holidays:masters.manage',
     'visit_types:masters.manage','forms:forms.manage','providers:providers.manage','provider_clinics:providers.manage','provider_visit_types:providers.manage','credentials:providers.manage','enrollments:providers.manage','schedule_rules:providers.manage']) loop
    execute format('create policy staff_read on emr_%s for select to authenticated using (tenant_id = emr_tenant())', split_part(t, ':', 1));
    execute format('create policy staff_write on emr_%s for all to authenticated using (tenant_id = emr_tenant() and emr_can(%L)) with check (tenant_id = emr_tenant() and emr_can(%L))', split_part(t, ':', 1), split_part(t, ':', 2), split_part(t, ':', 2));
    execute format('grant insert, update, delete on emr_%s to authenticated', split_part(t, ':', 1));
  end loop;
  -- patient-linked records: staff who can see the patient
  for t in select unnest(array['form_submissions','documents','threads','timeline','waitlist']) loop
    execute format('create policy staff_read on emr_%s for select to authenticated using (tenant_id = emr_tenant() and emr_staff_sees(patient_id))', t);
  end loop;
end $$;
revoke delete on emr_providers from authenticated; -- provider records are never deleted
revoke delete, insert on emr_clinics from authenticated;
create policy lib_read on emr_library for select to authenticated using (emr_tenant() is not null or emr_is_platform());
create policy t_read on emr_tenants for select to authenticated using (emr_is_platform() or id = emr_tenant());
create policy m_read on emr_members for select to authenticated using (user_id = auth.uid() or tenant_id = emr_tenant() or (emr_is_platform() and role in ('hub_owner','platform_admin')));
create policy mc_read on emr_member_clinics for select to authenticated using (tenant_id = emr_tenant());
create policy rp_read on emr_role_permissions for select to authenticated using (tenant_id is null or tenant_id = emr_tenant());
create policy inv_read on emr_invites for select to authenticated using ((emr_is_platform() and role = 'hub_owner') or (tenant_id = emr_tenant() and (emr_can('staff.manage') or emr_can('providers.manage') or emr_can('patients.write'))));
create policy hours_read on emr_provider_hours for select to authenticated using (tenant_id = emr_tenant());
create policy blocks_read on emr_provider_blocks for select to authenticated using (tenant_id = emr_tenant() and (emr_can('scheduling.read') or provider_id = emr_my_provider()));
create policy p_read on emr_patients for select to authenticated using (tenant_id = emr_tenant() and emr_staff_sees(id));
create policy p_write on emr_patients for update to authenticated using (tenant_id = emr_tenant() and emr_staff_sees(id) and emr_can('patients.write')) with check (tenant_id = emr_tenant() and emr_in_clinic(clinic_id));
grant update (first_name,last_name,preferred_name,dob,sex,pronouns,email,phone,line1,city,state,zip,timezone,stage,guardian,emergency,demographics,care_needs,preferred_location_id,coordinator_id,primary_provider_id,alert) on emr_patients to authenticated;
create policy pa_read on emr_patient_access for select to authenticated using (user_id = auth.uid() or (tenant_id = emr_tenant() and emr_staff_sees(patient_id)));
create policy ins_read on emr_insurances for select to authenticated using (tenant_id = emr_tenant() and emr_can('insurance.read') and emr_staff_sees(patient_id));
create policy appt_read on emr_appointments for select to authenticated using (tenant_id = emr_tenant() and emr_can('scheduling.read') and emr_in_clinic(clinic_id) and (emr_my_provider() is null or provider_id = emr_my_provider() or emr_staff_sees(patient_id)));
create policy enc_read on emr_encounters for select to authenticated using (tenant_id = emr_tenant() and emr_in_clinic(clinic_id) and emr_staff_sees(patient_id));
create policy holds_read on emr_holds for select to authenticated using (tenant_id = emr_tenant() and emr_can('scheduling.read'));
create policy wl_write on emr_waitlist for all to authenticated using (tenant_id = emr_tenant() and emr_can('scheduling.write') and emr_in_clinic(clinic_id)) with check (tenant_id = emr_tenant() and emr_can('scheduling.write') and emr_in_clinic(clinic_id) and emr_staff_sees(patient_id));
grant insert, update on emr_waitlist to authenticated;
-- Clinical content: chart.read only. A draft is private to its author and the chosen co-signer.
create policy notes_read on emr_notes for select to authenticated using (tenant_id = emr_tenant() and emr_can('chart.read') and emr_staff_sees(patient_id) and (state in ('signed','voided') or provider_id = emr_my_provider() or cosigner_id = emr_my_provider()));
create policy notes_write on emr_notes for update to authenticated using (tenant_id = emr_tenant() and state = 'draft' and provider_id = emr_my_provider() and emr_can('notes.write')) with check (state = 'draft' and provider_id = emr_my_provider() and tenant_id = emr_tenant());
grant update (template_id,template,template_name,template_version,content,diagnoses,procedures,return_plan,ai_assisted,ai_reviewed,confidentiality,rev,updated_at) on emr_notes to authenticated;
create policy add_read on emr_note_addenda for select to authenticated using (tenant_id = emr_tenant() and exists (select 1 from emr_notes n where n.id = note_id));
create policy ci_read on emr_chart_items for select to authenticated using (tenant_id = emr_tenant() and emr_staff_sees(patient_id) and (emr_can('chart.read') or (kind = 'allergy' and emr_can('chart.allergies'))));
create policy ci_ins on emr_chart_items for insert to authenticated with check (tenant_id = emr_tenant() and emr_staff_sees(patient_id) and recorded_by = auth.uid() and (emr_can('chart.write') or (kind = 'allergy' and emr_can('chart.allergies'))));
create policy ci_upd on emr_chart_items for update to authenticated using (tenant_id = emr_tenant() and emr_staff_sees(patient_id) and emr_can('chart.write')) with check (tenant_id = emr_tenant() and emr_staff_sees(patient_id));
grant insert, update on emr_chart_items to authenticated;
create policy nt_read on emr_note_templates for select to authenticated using (tenant_id = emr_tenant() and (shared or owner_provider_id = emr_my_provider()));
create policy nt_ins on emr_note_templates for insert to authenticated with check (tenant_id = emr_tenant() and (emr_can('templates.manage') or (emr_can('notes.write') and owner_provider_id = emr_my_provider())));
create policy nt_upd on emr_note_templates for update to authenticated using (tenant_id = emr_tenant() and (emr_can('templates.manage') or owner_provider_id = emr_my_provider())) with check (tenant_id = emr_tenant() and (emr_can('templates.manage') or owner_provider_id = emr_my_provider()));
grant insert, update on emr_note_templates to authenticated;
create policy sp_all on emr_smart_phrases for all to authenticated using (tenant_id = emr_tenant() and provider_id = emr_my_provider()) with check (tenant_id = emr_tenant() and provider_id = emr_my_provider());
create policy sp_read on emr_smart_phrases for select to authenticated using (tenant_id = emr_tenant() and provider_id is null);
grant insert, update, delete on emr_smart_phrases to authenticated;
-- Telehealth: the session's own provider and patient only.
create function emr_tele_role(s uuid) returns text language sql stable security definer set search_path = public as $$
  select case when a.provider_id = emr_my_provider() and emr_can('telehealth.host') then 'provider' when emr_is_portal_for(a.patient_id) then 'patient' end from emr_tele_sessions t join emr_appointments a on a.id = t.appointment_id where t.id = s $$;
create policy ts_read on emr_tele_sessions for select to authenticated using (emr_tele_role(id) is not null or (tenant_id = emr_tenant() and emr_can('scheduling.read')));
create policy tsig_read on emr_tele_signals for select to authenticated using (emr_tele_role(session_id) is not null);
create policy tsig_ins on emr_tele_signals for insert to authenticated with check (sender = emr_tele_role(session_id));
create policy tch_read on emr_tele_chat for select to authenticated using (emr_tele_role(session_id) is not null);
create policy tch_ins on emr_tele_chat for insert to authenticated with check (sender = emr_tele_role(session_id) and length(body) between 1 and 2000);
create policy tev_read on emr_tele_events for select to authenticated using (emr_tele_role(session_id) = 'provider');
create policy tr_read on emr_transcripts for select to authenticated using (emr_tele_role(session_id) = 'provider');
create policy tr_ins on emr_transcripts for insert to authenticated with check (speaker = emr_tele_role(session_id) and exists (select 1 from emr_tele_sessions s where s.id = session_id and s.scribe_consent and s.scribe_on and s.state = 'connected'));
grant insert on emr_tele_signals, emr_tele_chat, emr_transcripts to authenticated;
create policy task_read on emr_tasks for select to authenticated using (tenant_id = emr_tenant() and emr_in_clinic(clinic_id) and emr_can('tasks.work') and (emr_can('tasks.all') or assignee_id = auth.uid() or (assignee_id is null and queue_role = (select role from emr_members where user_id = auth.uid())) or created_by = auth.uid()));
create policy msg_read on emr_messages for select to authenticated using (tenant_id = emr_tenant() and exists (select 1 from emr_threads t where t.id = thread_id));
create policy ch_read on emr_charges for select to authenticated using (tenant_id = emr_tenant() and emr_can('charges.read') and emr_in_clinic(clinic_id));
create policy ch_upd on emr_charges for update to authenticated using (tenant_id = emr_tenant() and emr_can('charges.work') and emr_in_clinic(clinic_id)) with check (tenant_id = emr_tenant() and emr_in_clinic(clinic_id));
grant update (status, note) on emr_charges to authenticated;
create policy au_read on emr_audit for select to authenticated using ((tenant_id = emr_tenant() and emr_can('audit.read')) or (tenant_id is null and emr_is_platform()));
create policy ob_read on emr_outbox for select to authenticated using ((tenant_id = emr_tenant() and emr_can('audit.read')) or (emr_is_platform() and template = 'hub_invite'));
