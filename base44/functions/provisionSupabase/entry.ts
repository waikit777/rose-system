import { createClientFromRequest } from 'npm:@base44/sdk@0.8.52';
import { getSupabase } from '../../shared/supabaseClient.ts';

// One-time provisioning: creates the NGO data tables in Supabase (public schema, rose_ prefix)
// with RLS enabled. Coordinators/admins only. Idempotent (CREATE TABLE IF NOT EXISTS).
// The rose_ prefix avoids collisions with any pre-existing tables in the project.
const DDL = `
CREATE TABLE IF NOT EXISTS public.rose_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  title text NOT NULL,
  description text,
  event_date date,
  location text,
  capacity integer,
  status text NOT NULL DEFAULT 'planned'
);
ALTER TABLE public.rose_events ENABLE ROW LEVEL SECURITY;
-- Standardized Event Category. Existing rows stay NULL ("Not set") until updated.
ALTER TABLE public.rose_events ADD COLUMN IF NOT EXISTS event_category text;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'rose_events_event_category_check') THEN
    ALTER TABLE public.rose_events ADD CONSTRAINT rose_events_event_category_check
      CHECK (event_category IS NULL OR event_category IN (
        'Health Screening','Vaccination','Health Education','Community Outreach',
        'Workshop / Seminar','Family Activity','Elderly Support','Women''s Health',
        'Youth Activity','Other'
      ));
  END IF;
END $$;
-- Standardized Event location: allow-listed District and Venue Type, plus the
-- free-text Venue Name (venue names are too varied for a fixed dropdown). The
-- legacy location column is kept for compatibility. Existing rows stay NULL
-- ("Not set") until updated, so legacy events remain valid.
ALTER TABLE public.rose_events ADD COLUMN IF NOT EXISTS district text;
ALTER TABLE public.rose_events ADD COLUMN IF NOT EXISTS venue_type text;
ALTER TABLE public.rose_events ADD COLUMN IF NOT EXISTS venue_name text;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'rose_events_district_check') THEN
    ALTER TABLE public.rose_events ADD CONSTRAINT rose_events_district_check
      CHECK (district IS NULL OR district IN (
        'Central and Western','Eastern','Southern','Wan Chai','Kowloon City',
        'Kwun Tong','Sham Shui Po','Wong Tai Sin','Yau Tsim Mong','Islands',
        'Kwai Tsing','North','Sai Kung','Sha Tin','Tai Po','Tsuen Wan',
        'Tuen Mun','Yuen Long'
      ));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'rose_events_venue_type_check') THEN
    ALTER TABLE public.rose_events ADD CONSTRAINT rose_events_venue_type_check
      CHECK (venue_type IS NULL OR venue_type IN (
        'Community Centre','Sports Centre','School','Clinic / Health Centre',
        'Shopping Mall','Public Housing Estate','Church / Religious Venue',
        'NGO Centre','Outdoor Public Space','University / College','Other'
      ));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'rose_events_venue_name_check') THEN
    ALTER TABLE public.rose_events ADD CONSTRAINT rose_events_venue_name_check
      CHECK (venue_name IS NULL OR btrim(venue_name) <> '');
  END IF;
END $$;

-- Event Picture. The cover is stored only as a reference (URL) to an image held
-- in ROSE file storage — never image bytes or base64. event_image_source records
-- whether the cover was uploaded by staff or generated from the event details.
ALTER TABLE public.rose_events ADD COLUMN IF NOT EXISTS event_image_url text;
ALTER TABLE public.rose_events ADD COLUMN IF NOT EXISTS event_image_source text NOT NULL DEFAULT 'none';
ALTER TABLE public.rose_events ADD COLUMN IF NOT EXISTS event_image_generated_at timestamptz;
ALTER TABLE public.rose_events ADD COLUMN IF NOT EXISTS event_image_prompt_summary text;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'rose_events_event_image_source_check') THEN
    ALTER TABLE public.rose_events ADD CONSTRAINT rose_events_event_image_source_check
      CHECK (event_image_source IN ('upload','ai','none'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'rose_events_event_image_url_check') THEN
    ALTER TABLE public.rose_events ADD CONSTRAINT rose_events_event_image_url_check
      CHECK (event_image_url IS NULL OR (event_image_url LIKE 'https://%' AND length(event_image_url) <= 1000));
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS public.rose_outreach_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  event_id uuid,
  community_leader_id text,
  title text NOT NULL,
  description text,
  due_date date,
  status text NOT NULL DEFAULT 'assigned'
);
ALTER TABLE public.rose_outreach_tasks ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.rose_outreach_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  outreach_task_id uuid,
  event_id uuid,
  community_leader_id text,
  report_date date,
  households_contacted integer,
  people_interested integer,
  notes text,
  status text NOT NULL DEFAULT 'submitted'
);
ALTER TABLE public.rose_outreach_reports ENABLE ROW LEVEL SECURITY;
-- Admin-only soft delete: a deleted report is flagged and hidden from every
-- normal query but never removed, so the original report content stays intact
-- for auditing. Existing rows default to is_deleted = false.
ALTER TABLE public.rose_outreach_reports ADD COLUMN IF NOT EXISTS is_deleted boolean NOT NULL DEFAULT false;
ALTER TABLE public.rose_outreach_reports ADD COLUMN IF NOT EXISTS deleted_at timestamptz;
ALTER TABLE public.rose_outreach_reports ADD COLUMN IF NOT EXISTS deleted_by_user_id text;
CREATE INDEX IF NOT EXISTS rose_outreach_reports_is_deleted_idx ON public.rose_outreach_reports (is_deleted);

CREATE TABLE IF NOT EXISTS public.rose_interest_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  event_id uuid,
  community_leader_id text,
  interest_level text NOT NULL DEFAULT 'medium',
  count integer,
  notes text,
  recorded_date date,
  created_by_id text
);
ALTER TABLE public.rose_interest_records ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.rose_estimate_snapshots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  event_id uuid,
  snapshot_date date,
  estimated_attendance integer NOT NULL,
  confidence text NOT NULL DEFAULT 'medium',
  notes text
);
ALTER TABLE public.rose_estimate_snapshots ENABLE ROW LEVEL SECURITY;
-- AI historical attendance estimates reuse this table. Rule-based rows keep
-- estimate_source = 'calculated'; AI rows carry their own columns and leave
-- estimated_attendance NULL, so every rule-based reader (Calculated Estimate,
-- attendance comparison) continues to see rule-based snapshots only. Each AI
-- generation inserts a new row, so earlier estimates stay auditable.
ALTER TABLE public.rose_estimate_snapshots ALTER COLUMN estimated_attendance DROP NOT NULL;
ALTER TABLE public.rose_estimate_snapshots ADD COLUMN IF NOT EXISTS estimate_source text NOT NULL DEFAULT 'calculated';
ALTER TABLE public.rose_estimate_snapshots ADD COLUMN IF NOT EXISTS ai_low_estimate integer;
ALTER TABLE public.rose_estimate_snapshots ADD COLUMN IF NOT EXISTS ai_base_estimate integer;
ALTER TABLE public.rose_estimate_snapshots ADD COLUMN IF NOT EXISTS ai_high_estimate integer;
ALTER TABLE public.rose_estimate_snapshots ADD COLUMN IF NOT EXISTS ai_confidence text;
ALTER TABLE public.rose_estimate_snapshots ADD COLUMN IF NOT EXISTS ai_reasoning_summary text;
ALTER TABLE public.rose_estimate_snapshots ADD COLUMN IF NOT EXISTS similar_events_used jsonb;
ALTER TABLE public.rose_estimate_snapshots ADD COLUMN IF NOT EXISTS ai_generated_at timestamptz;
ALTER TABLE public.rose_estimate_snapshots ADD COLUMN IF NOT EXISTS ai_generated_by_user_id text;
CREATE INDEX IF NOT EXISTS rose_estimate_snapshots_event_source_idx ON public.rose_estimate_snapshots (event_id, estimate_source);
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'rose_estimate_snapshots_source_check') THEN
    ALTER TABLE public.rose_estimate_snapshots ADD CONSTRAINT rose_estimate_snapshots_source_check
      CHECK (estimate_source IN ('calculated', 'ai_historical'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'rose_estimate_snapshots_ai_order_check') THEN
    ALTER TABLE public.rose_estimate_snapshots ADD CONSTRAINT rose_estimate_snapshots_ai_order_check
      CHECK (ai_low_estimate IS NULL OR (ai_base_estimate IS NOT NULL AND ai_high_estimate IS NOT NULL
        AND ai_low_estimate >= 0 AND ai_low_estimate <= ai_base_estimate AND ai_base_estimate <= ai_high_estimate));
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS public.rose_outreach_decisions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  event_id uuid,
  decision_date date,
  decision_type text NOT NULL,
  rationale text,
  decided_by_id text,
  responsible_person_id text,
  review_date date,
  acknowledgement_status text NOT NULL DEFAULT 'pending',
  acknowledged_by_id text,
  acknowledged_at timestamptz
);
ALTER TABLE public.rose_outreach_decisions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rose_outreach_decisions ADD COLUMN IF NOT EXISTS responsible_person_id text;
ALTER TABLE public.rose_outreach_decisions ADD COLUMN IF NOT EXISTS review_date date;
ALTER TABLE public.rose_outreach_decisions ADD COLUMN IF NOT EXISTS acknowledgement_status text NOT NULL DEFAULT 'pending';
ALTER TABLE public.rose_outreach_decisions ADD COLUMN IF NOT EXISTS acknowledged_by_id text;
ALTER TABLE public.rose_outreach_decisions ADD COLUMN IF NOT EXISTS acknowledged_at timestamptz;

CREATE TABLE IF NOT EXISTS public.rose_attendance_outcomes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  event_id uuid,
  total_arrivals integer,
  walk_ins integer,
  people_served integer,
  unmet_demand integer,
  recorded_date date,
  notes text
);
ALTER TABLE public.rose_attendance_outcomes ENABLE ROW LEVEL SECURITY;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='rose_attendance_outcomes' AND column_name='actual_attendance')
     AND NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='rose_attendance_outcomes' AND column_name='total_arrivals') THEN
    ALTER TABLE public.rose_attendance_outcomes RENAME COLUMN actual_attendance TO total_arrivals;
  END IF;
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='rose_attendance_outcomes' AND column_name='total_arrivals') THEN
    ALTER TABLE public.rose_attendance_outcomes ALTER COLUMN total_arrivals DROP NOT NULL;
  END IF;
END $$;
ALTER TABLE public.rose_attendance_outcomes DROP COLUMN IF EXISTS no_show_count;
ALTER TABLE public.rose_attendance_outcomes ADD COLUMN IF NOT EXISTS walk_ins integer;
ALTER TABLE public.rose_attendance_outcomes ADD COLUMN IF NOT EXISTS people_served integer;
ALTER TABLE public.rose_attendance_outcomes ADD COLUMN IF NOT EXISTS unmet_demand integer;

CREATE TABLE IF NOT EXISTS public.rose_user_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  base44_user_id text NOT NULL,
  display_name text,
  email text,
  role_snapshot text,
  status text NOT NULL DEFAULT 'active'
);
ALTER TABLE public.rose_user_profiles ENABLE ROW LEVEL SECURITY;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'rose_user_profiles_base44_user_id_key') THEN
    ALTER TABLE public.rose_user_profiles ADD CONSTRAINT rose_user_profiles_base44_user_id_key UNIQUE (base44_user_id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'rose_user_profiles_email_key') THEN
    ALTER TABLE public.rose_user_profiles ADD CONSTRAINT rose_user_profiles_email_key UNIQUE (email);
  END IF;
END $$;

-- Profile photo and gender. A profile photo is stored only as a reference (URL)
-- to a file uploaded through ROSE storage — never as image bytes or base64.
-- Gender is optional, self-declared and never used for access control.
ALTER TABLE public.rose_user_profiles ADD COLUMN IF NOT EXISTS avatar_url text;
ALTER TABLE public.rose_user_profiles ADD COLUMN IF NOT EXISTS gender text;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'rose_user_profiles_gender_check') THEN
    ALTER TABLE public.rose_user_profiles ADD CONSTRAINT rose_user_profiles_gender_check
      CHECK (gender IS NULL OR gender IN ('male','female','non_binary','prefer_not_to_say'));
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS public.rose_event_registrations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  event_id uuid NOT NULL,
  base44_user_id text NOT NULL,
  status text NOT NULL DEFAULT 'registered',
  registered_at timestamptz,
  cancelled_at timestamptz
);
ALTER TABLE public.rose_event_registrations ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS rose_event_registrations_event_status_idx ON public.rose_event_registrations (event_id, status);
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'rose_event_registrations_event_user_key') THEN
    ALTER TABLE public.rose_event_registrations ADD CONSTRAINT rose_event_registrations_event_user_key UNIQUE (event_id, base44_user_id);
  END IF;
END $$;

-- Phase 3: manual desk check-in is a second allowed method alongside a QR scan.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'rose_event_registrations_check_in_method_check'
      AND pg_get_constraintdef(oid) NOT LIKE '%manual%'
  ) THEN
    ALTER TABLE public.rose_event_registrations DROP CONSTRAINT rose_event_registrations_check_in_method_check;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'rose_event_registrations_check_in_method_check') THEN
    ALTER TABLE public.rose_event_registrations ADD CONSTRAINT rose_event_registrations_check_in_method_check
      CHECK (check_in_method IS NULL OR check_in_method IN ('qr','manual'));
  END IF;
END $$;

-- Phase 3: individual walk-in arrivals. A walk-in is a person who arrived
-- without registering, so walk-ins are never written into
-- rose_event_registrations. Each arrival keeps its own row, and cancelling one is
-- a soft update (status + who cancelled it) so an accidental entry stays
-- auditable and simply stops counting towards the attendance totals.
CREATE TABLE IF NOT EXISTS public.rose_event_walkins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  event_id uuid NOT NULL,
  display_name text,
  notes text,
  status text NOT NULL DEFAULT 'active',
  recorded_at timestamptz NOT NULL DEFAULT now(),
  recorded_by_user_id text,
  cancelled_at timestamptz,
  cancelled_by_user_id text
);
ALTER TABLE public.rose_event_walkins ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS rose_event_walkins_event_status_idx ON public.rose_event_walkins (event_id, status);
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'rose_event_walkins_status_check') THEN
    ALTER TABLE public.rose_event_walkins ADD CONSTRAINT rose_event_walkins_status_check
      CHECK (status IN ('active','cancelled'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'rose_event_walkins_display_name_check') THEN
    ALTER TABLE public.rose_event_walkins ADD CONSTRAINT rose_event_walkins_display_name_check
      CHECK (display_name IS NULL OR btrim(display_name) <> '');
  END IF;
END $$;

NOTIFY pgrst, 'reload schema';
`;

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Unauthorized' }, { status: 401 });
    if (user.role !== 'admin' && user.role !== 'coordinator') {
      return Response.json({ error: 'Forbidden' }, { status: 403 });
    }
    const { accessToken, projectRef } = await getSupabase(base44);
    const res = await fetch(`https://api.supabase.com/v1/projects/${projectRef}/database/query`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: DDL }),
      signal: AbortSignal.timeout(30000),
    });
    if (!res.ok) {
      return Response.json({ error: `Provision failed: ${res.status} ${await res.text()}` }, { status: 500 });
    }
    return Response.json({ success: true, projectRef, tables: 10 });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}