-- AgriSense Supabase Schema
-- Run this in your Supabase SQL Editor (https://supabase.com/dashboard -> SQL Editor)
-- If you already have a `sensor_readings` table connected from Mokxi / ESP32,
-- `CREATE TABLE IF NOT EXISTS` will preserve it. Make sure Realtime is enabled for `sensor_readings`.

-- 1. Sensor & Manual Soil Readings (shared with Mokxi / ESP32 hardware)
create table if not exists public.soil_readings (
  id bigserial primary key,
  device_id text not null default 'MOKXI-ESP32',
  nitrogen numeric not null,
  phosphorus numeric not null,
  potassium numeric not null,
  ph numeric not null,
  moisture numeric not null,
  recorded_at timestamptz not null default now()
);

-- 2. Farm Profiles
create table if not exists public.farms (
  farm_id text primary key,
  farmer_name text default '',
  farm_name text not null default 'Primary Farm Plot',
  location text default '',
  district text default '',
  state text default 'Tamil Nadu',
  area_acres double precision not null default 0,
  soil_type text not null default 'Red Loam',
  primary_crops jsonb not null default '[]'::jsonb,
  device_id text not null default 'AGRI-NODE-01',
  sensor_mode text not null default 'MANUAL_ONLY',
  connection_status text not null default 'MANUAL_READY',
  updated_at timestamptz not null default now()
);

-- 3. Community Forum Posts & Replies
create table if not exists public.forum_posts (
  id text primary key,
  author_name text not null,
  author_role text not null default 'Farmer',
  district text not null,
  state text not null default 'Tamil Nadu',
  scope text not null default 'district',
  category text not null default 'crops',
  crop_tag text not null default 'General',
  title text not null,
  body text not null,
  helpful_count integer not null default 0,
  helpful_by_me boolean not null default false,
  pinned boolean not null default false,
  replies jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

-- 4. Equipment Bookings
create table if not exists public.equipment_bookings (
  id text primary key,
  equipment_id text not null,
  equipment_name text not null,
  category text not null,
  owner_name text not null,
  owner_phone text not null,
  farm_location text not null,
  date text not null,
  hours integer not null default 4,
  estimated_cost integer not null default 0,
  status text not null default 'pending',
  notes text,
  created_at timestamptz not null default now()
);

-- 5. Farmer-entered Market Prices
create table if not exists public.farmer_market_prices (
  id text primary key,
  crop_name text not null,
  crop_name_ta text not null,
  variety text not null,
  market_name text not null,
  district text not null,
  price_per_quintal double precision not null,
  price_date text not null,
  trend text not null default 'stable',
  change_pct double precision not null default 0,
  source text not null default 'FARMER_ENTRY',
  created_at timestamptz not null default now()
);

-- 6. Saved Crop Recommendations
create table if not exists public.saved_recommendations (
  id text primary key,
  farm_id text not null,
  crop_id text not null,
  payload jsonb not null,
  created_at timestamptz not null default now()
);

-- 7. Activity Logs
create table if not exists public.activity_logs (
  id text primary key,
  farm_id text not null default 'farm-namakkal-01',
  type text not null,
  title text not null,
  title_ta text not null default '',
  detail text not null default '',
  detail_ta text not null default '',
  timestamp timestamptz not null default now()
);

-- 8. Users Table
create table if not exists public.users (
  user_id text primary key,
  display_name text not null default 'Farmer',
  email text,
  mode text not null default 'guest',
  location text not null default '',
  farm_id text not null default 'farm-namakkal-01',
  device_id text not null default 'AGRI-NODE-01',
  last_login_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- 9. User Login / Session Audit Log Table
create table if not exists public.user_login_logs (
  id text primary key,
  user_id text not null,
  display_name text not null default 'Farmer',
  email text,
  mode text not null default 'guest',
  location text not null default '',
  device_id text not null default 'AGRI-NODE-01',
  event text not null default 'SIGN_IN',
  created_at timestamptz not null default now()
);

-- 10. Sensor & System Event Logs Table
create table if not exists public.sensor_logs (
  id text primary key,
  user_id text not null default 'anonymous',
  farm_id text not null default 'farm-namakkal-01',
  device_id text not null default 'AGRI-NODE-01',
  event_type text not null,
  title text not null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Grant table & sequence privileges + permissive RLS policies for anon/authenticated
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to anon, authenticated;
grant usage, select on all sequences in schema public to anon, authenticated;

alter table public.soil_readings enable row level security;
alter table public.farms enable row level security;
alter table public.forum_posts enable row level security;
alter table public.equipment_bookings enable row level security;
alter table public.farmer_market_prices enable row level security;
alter table public.saved_recommendations enable row level security;
alter table public.activity_logs enable row level security;
alter table public.users enable row level security;
alter table public.user_login_logs enable row level security;
alter table public.sensor_logs enable row level security;

do $$
declare
  tbl text;
begin
  foreach tbl in array array[
    'soil_readings',
    'farms',
    'forum_posts',
    'equipment_bookings',
    'farmer_market_prices',
    'saved_recommendations',
    'activity_logs',
    'users',
    'user_login_logs',
    'sensor_logs'
  ]
  loop
    execute format('drop policy if exists "Allow anon all on %I" on public.%I;', tbl, tbl);
    execute format('create policy "Allow anon all on %I" on public.%I for all to anon, authenticated using (true) with check (true);', tbl, tbl);
  end loop;
end $$;

-- Enable Realtime on soil_readings so Mokxi / ESP32 updates appear instantly (idempotent)
do $$
begin
  alter publication supabase_realtime add table public.soil_readings;
exception
  when duplicate_object then null;
end $$;
