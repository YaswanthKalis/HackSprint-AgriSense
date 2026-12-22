-- =============================================================================
-- AgriSense — Complete Supabase PostgreSQL Schema
-- Stores farms, live & simulated ESP32 sensor telemetry, simulation events,
-- crop plans, calendar progress, equipment rentals & bookings, community forum,
-- government scheme profiles, Soil OCR reports, and activity logs.
--
-- How to use:
--   1. Open your Supabase project → SQL Editor → New query
--   2. Paste this entire file and click "Run"
--   3. Copy your Project URL & anon public key into .env.local OR
--      AgriSense → Settings → Supabase Cloud & Sync
-- =============================================================================

-- Enable UUID helper
create extension if not exists "pgcrypto";

-- 1. FARMS
create table if not exists public.farms (
  farm_id text primary key,
  farmer_name text not null,
  farm_name text not null,
  location text not null,
  area_acres numeric(10, 2) not null default 4.5,
  soil_type text not null,
  primary_crops text[] not null default '{}',
  device_id text not null,
  sensor_mode text not null default 'DEMO_MODE',
  connection_status text not null default 'SIMULATED_CONNECTED',
  updated_at timestamptz not null default now()
);

-- 2. SENSOR READINGS (Both DEMO_SIMULATED and HARDWARE_ESP32 telemetry!)
create table if not exists public.sensor_readings (
  id text primary key,
  device_id text not null,
  farm_id text not null references public.farms(farm_id) on delete cascade,
  timestamp timestamptz not null default now(),
  nitrogen numeric(8, 2) not null,
  phosphorus numeric(8, 2) not null,
  potassium numeric(8, 2) not null,
  ph numeric(4, 2) not null,
  moisture numeric(5, 2) not null,
  temperature numeric(5, 2) not null,
  source text not null default 'DEMO_SIMULATED' check (source in ('DEMO_SIMULATED', 'HARDWARE_ESP32')),
  created_at timestamptz not null default now()
);
create index if not exists idx_sensor_readings_farm_time
  on public.sensor_readings(farm_id, timestamp desc);

-- 3. SIMULATION LOGS (Tracks sensor simulations, yield what-if runs, OCR & AI flows)
create table if not exists public.simulation_logs (
  id uuid primary key default gen_random_uuid(),
  farm_id text references public.farms(farm_id) on delete set null,
  event_type text not null, -- e.g. 'SENSOR_TICK', 'YIELD_SIMULATION', 'SOIL_OCR', 'DISEASE_SCREEN', 'AUTO_STREAM_BATCH'
  title text not null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists idx_simulation_logs_created
  on public.simulation_logs(created_at desc);

-- 4. SAVED CROP PLANS
create table if not exists public.saved_crop_plans (
  id text primary key, -- farm_id:crop_id or crop_id
  farm_id text references public.farms(farm_id) on delete cascade,
  crop_id text not null,
  crop_name text not null,
  suitability_score numeric(5, 2) not null,
  data jsonb not null,
  saved_at timestamptz not null default now()
);

-- 5. CROP CALENDAR PROGRESS
create table if not exists public.crop_calendar_progress (
  stage_key text primary key, -- e.g. 'farm-erode-01:groundnut:land_prep'
  farm_id text not null references public.farms(farm_id) on delete cascade,
  crop_id text not null,
  stage_id text not null,
  is_completed boolean not null default false,
  updated_at timestamptz not null default now()
);

-- 6. EQUIPMENT LISTINGS
create table if not exists public.equipment_listings (
  id text primary key,
  name text not null,
  name_ta text not null default '',
  category text not null,
  stage_tags text[] not null default '{}',
  district text not null,
  town text not null,
  distance_km numeric(6, 2) not null default 5.0,
  owner_name text not null,
  owner_verified boolean not null default false,
  phone_masked text not null default '+91 98XXX •••XX',
  hourly_rate numeric(10, 2) not null,
  daily_rate numeric(10, 2) not null,
  operator_rate_per_day numeric(10, 2) not null default 0,
  operator_included boolean not null default true,
  power_hp integer,
  specs text[] not null default '{}',
  description text not null default '',
  rating numeric(3, 2) not null default 5.0,
  trips_completed integer not null default 0,
  availability_status text not null default 'available',
  image_url text not null,
  source text not null default 'DEMO_DATA',
  booked_days_offset integer[] not null default '{}',
  created_at timestamptz not null default now()
);

-- 7. EQUIPMENT BOOKING REQUESTS
create table if not exists public.equipment_bookings (
  id text primary key,
  equipment_id text not null,
  equipment_name text not null,
  owner_name text not null,
  district text not null,
  start_date date not null,
  duration_count integer not null default 1,
  duration_unit text not null default 'hours',
  with_operator boolean not null default true,
  delivery_option text not null default 'field_delivery',
  estimated_total numeric(12, 2) not null,
  crop_stage text not null,
  notes text not null default '',
  status text not null default 'requested',
  created_at timestamptz not null default now()
);
create index if not exists idx_equipment_bookings_created
  on public.equipment_bookings(created_at desc);

-- 8. COMMUNITY FORUM POSTS
create table if not exists public.forum_posts (
  id text primary key,
  title text not null,
  body text not null,
  category text not null,
  scope text not null default 'district',
  state text not null default 'Tamil Nadu',
  district text not null default 'Erode',
  crop_tag text not null default 'General',
  author text not null,
  author_initials text not null default 'FM',
  role_tag text not null default 'Farmer',
  helpful_count integer not null default 0,
  views integer not null default 1,
  pinned boolean not null default false,
  linked_equipment_category text,
  created_at timestamptz not null default now()
);
create index if not exists idx_forum_posts_created
  on public.forum_posts(created_at desc);

-- 9. COMMUNITY FORUM REPLIES
create table if not exists public.forum_replies (
  id text primary key,
  post_id text not null references public.forum_posts(id) on delete cascade,
  author text not null,
  district text not null default 'Erode',
  role_tag text not null default 'Farmer',
  body text not null,
  helpful_count integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists idx_forum_replies_post
  on public.forum_replies(post_id, created_at asc);

-- 10. GOVERNMENT SCHEME PROFILES & SAVED SCHEMES
create table if not exists public.scheme_profiles (
  profile_key text primary key default 'default',
  state text not null default 'Tamil Nadu',
  land_acres numeric(10, 2) not null default 4.5,
  farmer_category text not null default 'small_marginal',
  crop_focus text not null default 'oilseeds',
  irrigation_source text not null default 'borewell_drip',
  has_kcc boolean not null default false,
  updated_at timestamptz not null default now()
);

create table if not exists public.saved_schemes (
  scheme_id text primary key,
  saved_at timestamptz not null default now()
);

-- 11. SOIL REPORT OCR SCANS
create table if not exists public.soil_ocr_reports (
  id text primary key,
  farm_id text references public.farms(farm_id) on delete set null,
  filename text not null,
  mode text not null default 'DEMO_OCR',
  lab_name text not null,
  sample_id text not null,
  nitrogen numeric(8, 2) not null,
  phosphorus numeric(8, 2) not null,
  potassium numeric(8, 2) not null,
  ph numeric(4, 2) not null,
  moisture numeric(5, 2) not null default 44,
  ec numeric(6, 3),
  organic_carbon numeric(5, 3),
  soil_texture text,
  raw_summary text,
  extracted_at timestamptz not null default now()
);

-- 12. ACTIVITY LOGS
create table if not exists public.activity_logs (
  id text primary key,
  type text not null,
  title text not null,
  title_ta text not null default '',
  detail text not null default '',
  detail_ta text not null default '',
  timestamp timestamptz not null default now()
);
create index if not exists idx_activity_logs_time
  on public.activity_logs(timestamp desc);

-- =============================================================================
-- ROW LEVEL SECURITY (Prototype open policies — replace with auth.uid() checks
-- when enabling Supabase Auth in production!)
-- =============================================================================
alter table public.farms enable row level security;
alter table public.sensor_readings enable row level security;
alter table public.simulation_logs enable row level security;
alter table public.saved_crop_plans enable row level security;
alter table public.crop_calendar_progress enable row level security;
alter table public.equipment_listings enable row level security;
alter table public.equipment_bookings enable row level security;
alter table public.forum_posts enable row level security;
alter table public.forum_replies enable row level security;
alter table public.scheme_profiles enable row level security;
alter table public.saved_schemes enable row level security;
alter table public.soil_ocr_reports enable row level security;
alter table public.activity_logs enable row level security;

do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'farms', 'sensor_readings', 'simulation_logs', 'saved_crop_plans',
    'crop_calendar_progress', 'equipment_listings', 'equipment_bookings',
    'forum_posts', 'forum_replies', 'scheme_profiles', 'saved_schemes',
    'soil_ocr_reports', 'activity_logs'
  ] loop
    execute format('grant select, insert, update, delete on table public.%I to anon, authenticated;', tbl);
    execute format('drop policy if exists "agrisense_demo_all_%s" on public.%I;', tbl, tbl);
    execute format(
      'create policy "agrisense_demo_all_%s" on public.%I for all to anon, authenticated using (true) with check (true);',
      tbl, tbl
    );
  end loop;
  -- Ensure PostgREST picks up new tables immediately
  perform pg_notify('pgrst', 'reload schema');
end $$;

-- =============================================================================
-- REALTIME SUBSCRIPTIONS (Multi-tab & live ESP32/simulation dashboard updates)
-- =============================================================================
do $$
begin
  begin alter publication supabase_realtime add table public.sensor_readings; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.equipment_bookings; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.forum_posts; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.forum_replies; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.activity_logs; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.simulation_logs; exception when duplicate_object then null; end;
end $$;

-- Note: You can seed all demo farms, sensor readings, equipment, and forum
-- posts with 1 click inside AgriSense → Settings → Supabase Cloud & Sync!
