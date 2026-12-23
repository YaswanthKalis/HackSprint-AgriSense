import { createClient, RealtimeChannel, SupabaseClient } from '@supabase/supabase-js';
import type {
  ActivityLog,
  CropRecommendation,
  EquipmentBookingRequest,
  Farm,
  ForumPost,
  MarketPriceEntry,
  ReadingSource,
  SensorReading,
} from '../types/agrisense';

export interface SupabaseConfig {
  url: string;
  anonKey: string;
  sensorTable: string;
}

const SUPABASE_CONFIG_KEY = 'agrisense_supabase_config_v1';
const DEFAULT_SUPABASE_URL = 'https://cvvvvjmsuowgpxufmiub.supabase.co';
const DEFAULT_SUPABASE_ANON_KEY = 'sb_publishable_RA2zYpdXkMdnHBT8LitoBQ__BjeXR0X';
const DEFAULT_SUPABASE_SENSOR_TABLE = 'soil_readings';

let cachedClient: SupabaseClient | null = null;
let cachedSignature = '';

export function getDefaultSupabaseConfig(): SupabaseConfig {
  const envUrl =
    (import.meta.env?.VITE_SUPABASE_URL as string | undefined)?.trim() || DEFAULT_SUPABASE_URL;
  const envKey =
    (import.meta.env?.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ||
    DEFAULT_SUPABASE_ANON_KEY;
  const envTable =
    (import.meta.env?.VITE_SUPABASE_SENSOR_TABLE as string | undefined)?.trim() ||
    DEFAULT_SUPABASE_SENSOR_TABLE;

  try {
    const raw = localStorage.getItem(SUPABASE_CONFIG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SupabaseConfig>;
      return {
        url: parsed.url?.trim() || envUrl,
        anonKey: parsed.anonKey?.trim() || envKey,
        sensorTable: parsed.sensorTable?.trim() || envTable,
      };
    }
  } catch {
    // ignore storage errors
  }

  return {
    url: envUrl,
    anonKey: envKey,
    sensorTable: envTable,
  };
}

export function saveSupabaseConfig(config: SupabaseConfig): SupabaseConfig {
  const cleaned: SupabaseConfig = {
    url: config.url.trim().replace(/\/+$/, ''),
    anonKey: config.anonKey.trim(),
    sensorTable: config.sensorTable.trim() || 'soil_readings',
  };
  try {
    localStorage.setItem(SUPABASE_CONFIG_KEY, JSON.stringify(cleaned));
  } catch {
    // ignore storage errors
  }
  cachedClient = null;
  cachedSignature = '';
  return cleaned;
}

export function isSupabaseConfigured(config: SupabaseConfig): boolean {
  return Boolean(config.url && config.anonKey && /^https?:\/\//i.test(config.url));
}

export function getSupabaseClient(config?: SupabaseConfig): SupabaseClient | null {
  const cfg = config ?? getDefaultSupabaseConfig();
  if (!isSupabaseConfigured(cfg)) return null;

  const sig = `${cfg.url}::${cfg.anonKey}`;
  if (cachedClient && cachedSignature === sig) {
    return cachedClient;
  }

  cachedClient = createClient(cfg.url, cfg.anonKey, {
    auth: { persistSession: false },
  });
  cachedSignature = sig;
  return cachedClient;
}

function toFiniteNumber(val: unknown, fallback = 0): number {
  const num = typeof val === 'number' ? val : Number(val);
  return Number.isFinite(num) ? num : fallback;
}

/**
 * Normalizes a row from Supabase (including custom Mokxi / Wokwi / ESP32 column names)
 * into AgriSense's SensorReading shape.
 */
export function normalizeSupabaseSensorRow(
  row: Record<string, unknown>,
  defaultFarmId: string,
  defaultDeviceId = 'MOKXI-ESP32'
): SensorReading | null {
  if (!row || typeof row !== 'object') return null;

  const n = row.nitrogen ?? row.n ?? row.N;
  const p = row.phosphorus ?? row.p ?? row.P;
  const k = row.potassium ?? row.k ?? row.K;
  const ph = row.ph ?? row.pH ?? row.soil_ph;
  const moisture = row.moisture ?? row.soil_moisture ?? row.humidity_soil ?? row.soilMoisture;

  if (
    n === undefined &&
    p === undefined &&
    k === undefined &&
    ph === undefined &&
    moisture === undefined
  ) {
    return null;
  }

  const rawSource = String(row.source ?? '').toUpperCase();
  const source: ReadingSource =
    rawSource === 'MANUAL' || rawSource === 'OCR_EXTRACTED' || rawSource === 'HARDWARE_ESP32'
      ? (rawSource as ReadingSource)
      : 'HARDWARE_ESP32';

  const timestampRaw = row.timestamp ?? row.created_at ?? row.recorded_at;
  const timestamp =
    typeof timestampRaw === 'string' && !Number.isNaN(Date.parse(timestampRaw))
      ? new Date(timestampRaw).toISOString()
      : new Date().toISOString();

  return {
    id: String(row.id ?? `sb-${Date.parse(timestamp)}-${Math.floor(Math.random() * 1000)}`),
    device_id: String(row.device_id ?? row.device ?? row.node_id ?? defaultDeviceId),
    farm_id: String(row.farm_id ?? defaultFarmId),
    timestamp,
    nitrogen: Math.max(0, Math.round(toFiniteNumber(n, 0) * 10) / 10),
    phosphorus: Math.max(0, Math.round(toFiniteNumber(p, 0) * 10) / 10),
    potassium: Math.max(0, Math.round(toFiniteNumber(k, 0) * 10) / 10),
    ph: Math.max(2, Math.min(11, Math.round(toFiniteNumber(ph, 6.5) * 100) / 100)),
    moisture: Math.max(0, Math.min(100, Math.round(toFiniteNumber(moisture, 0) * 10) / 10)),
    source,
  };
}

export async function fetchSensorReadingsFromSupabase(
  config: SupabaseConfig,
  defaultFarmId: string,
  defaultDeviceId: string,
  limit = 50
): Promise<{ readings: SensorReading[]; error?: string }> {
  const client = getSupabaseClient(config);
  if (!client) return { readings: [], error: 'Supabase not configured' };

  const deviceFilter = defaultDeviceId.trim();
  if (!deviceFilter) return { readings: [] };

  const table = config.sensorTable || 'soil_readings';

  // Try ordering by recorded_at (Mokxi soil_readings), then created_at, timestamp, id
  const orderCols = ['recorded_at', 'created_at', 'timestamp', 'id'];
  let rows: Record<string, unknown>[] | null = null;
  let lastError: string | undefined;

  for (const col of orderCols) {
    const { data, error } = await client
      .from(table)
      .select('*')
      .eq('device_id', deviceFilter)
      .order(col, { ascending: false })
      .limit(limit);

    if (!error && Array.isArray(data)) {
      rows = data as Record<string, unknown>[];
      lastError = undefined;
      break;
    }
    lastError = error?.message;
  }

  if (!rows) {
    const { data, error } = await client
      .from(table)
      .select('*')
      .eq('device_id', deviceFilter)
      .limit(limit);
    if (error) {
      return { readings: [], error: error.message || lastError };
    }
    rows = (Array.isArray(data) ? data : []) as Record<string, unknown>[];
  }

  const normalized = rows
    .map((r) => normalizeSupabaseSensorRow(r, defaultFarmId, defaultDeviceId))
    .filter((r): r is SensorReading => r !== null)
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  return { readings: normalized };
}

export async function saveSensorReadingToSupabase(
  config: SupabaseConfig,
  reading: SensorReading
): Promise<{ ok: boolean; error?: string }> {
  const client = getSupabaseClient(config);
  if (!client) return { ok: false, error: 'Supabase not configured' };

  const table = config.sensorTable || 'soil_readings';

  // Insert matching Mokxi's soil_readings schema (int8 auto id, device_id, moisture, nitrogen, phosphorus, potassium, ph, recorded_at)
  const { error: baseErr } = await client.from(table).insert({
    device_id: reading.device_id,
    nitrogen: reading.nitrogen,
    phosphorus: reading.phosphorus,
    potassium: reading.potassium,
    ph: reading.ph,
    moisture: reading.moisture,
    recorded_at: reading.timestamp,
  });

  if (!baseErr) {
    return { ok: true };
  }

  // Fallback for extended sensor_readings schema with text id, farm_id, source
  const { error: extErr } = await client.from(table).upsert(
    {
      id: reading.id,
      device_id: reading.device_id,
      farm_id: reading.farm_id,
      nitrogen: reading.nitrogen,
      phosphorus: reading.phosphorus,
      potassium: reading.potassium,
      ph: reading.ph,
      moisture: reading.moisture,
      source: reading.source,
      timestamp: reading.timestamp,
      created_at: reading.timestamp,
    },
    { onConflict: 'id' }
  );

  if (extErr) {
    return { ok: false, error: baseErr.message || extErr.message };
  }
  return { ok: true };
}

export function subscribeToSupabaseSensorReadings(
  config: SupabaseConfig,
  defaultFarmId: string,
  getActiveDeviceId: () => string,
  onReading: (reading: SensorReading) => void
): () => void {
  const client = getSupabaseClient(config);
  if (!client) return () => {};

  const table = config.sensorTable || 'soil_readings';
  const channel: RealtimeChannel = client
    .channel(`agrisense-${table}-${Date.now()}`)
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table },
      (payload) => {
        const activeDeviceId = getActiveDeviceId().trim();
        if (!activeDeviceId) return;
        const normalized = normalizeSupabaseSensorRow(
          (payload.new ?? {}) as Record<string, unknown>,
          defaultFarmId,
          activeDeviceId
        );
        if (normalized && normalized.device_id.toLowerCase() === activeDeviceId.toLowerCase()) {
          onReading(normalized);
        }
      }
    )
    .subscribe();

  return () => {
    void client.removeChannel(channel);
  };
}

// --- App Data Sync Helpers (Gracefully no-op if optional tables aren't created) ---

export async function upsertFarmToSupabase(config: SupabaseConfig, farm: Farm): Promise<void> {
  const client = getSupabaseClient(config);
  if (!client) return;
  try {
    await client.from('farms').upsert(
      {
        farm_id: farm.farm_id,
        farmer_name: farm.farmer_name,
        farm_name: farm.farm_name,
        location: farm.location,
        district: farm.district ?? '',
        state: farm.state ?? 'Tamil Nadu',
        area_acres: farm.area_acres,
        soil_type: farm.soil_type,
        primary_crops: farm.primary_crops,
        device_id: farm.device_id,
        sensor_mode: farm.sensor_mode,
        connection_status: farm.connection_status,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'farm_id' }
    );
  } catch {
    // optional table
  }
}

export async function fetchFarmsFromSupabase(config: SupabaseConfig): Promise<Farm[] | null> {
  const client = getSupabaseClient(config);
  if (!client) return null;
  try {
    const { data, error } = await client.from('farms').select('*');
    if (error || !Array.isArray(data) || data.length === 0) return null;
    return data.map((row: any) => ({
      farm_id: String(row.farm_id),
      farmer_name: String(row.farmer_name ?? ''),
      farm_name: String(row.farm_name ?? 'Primary Farm Plot'),
      location: String(row.location ?? ''),
      district: row.district ? String(row.district) : undefined,
      state: row.state ? String(row.state) : 'Tamil Nadu',
      area_acres: toFiniteNumber(row.area_acres, 0),
      soil_type: row.soil_type || 'Red Loam',
      primary_crops: Array.isArray(row.primary_crops) ? row.primary_crops : [],
      device_id: String(row.device_id ?? 'AGRI-NODE-01'),
      sensor_mode: row.sensor_mode === 'LIVE_HARDWARE' ? 'LIVE_HARDWARE' : 'MANUAL_ONLY',
      connection_status:
        row.connection_status === 'LIVE_CONNECTED' || row.connection_status === 'AWAITING_HARDWARE'
          ? row.connection_status
          : 'MANUAL_READY',
    }));
  } catch {
    return null;
  }
}

export async function upsertForumPostToSupabase(
  config: SupabaseConfig,
  post: ForumPost
): Promise<void> {
  const client = getSupabaseClient(config);
  if (!client) return;
  try {
    await client.from('forum_posts').upsert(post, { onConflict: 'id' });
  } catch {
    // optional table
  }
}

export async function fetchForumPostsFromSupabase(
  config: SupabaseConfig
): Promise<ForumPost[] | null> {
  const client = getSupabaseClient(config);
  if (!client) return null;
  try {
    const { data, error } = await client
      .from('forum_posts')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);
    if (error || !Array.isArray(data) || data.length === 0) return null;
    return data as ForumPost[];
  } catch {
    return null;
  }
}

export async function upsertBookingToSupabase(
  config: SupabaseConfig,
  booking: EquipmentBookingRequest
): Promise<void> {
  const client = getSupabaseClient(config);
  if (!client) return;
  try {
    await client.from('equipment_bookings').upsert(booking, { onConflict: 'id' });
  } catch {
    // optional table
  }
}

export async function fetchBookingsFromSupabase(
  config: SupabaseConfig
): Promise<EquipmentBookingRequest[] | null> {
  const client = getSupabaseClient(config);
  if (!client) return null;
  try {
    const { data, error } = await client
      .from('equipment_bookings')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);
    if (error || !Array.isArray(data) || data.length === 0) return null;
    return data as EquipmentBookingRequest[];
  } catch {
    return null;
  }
}

export async function insertFarmerPriceToSupabase(
  config: SupabaseConfig,
  entry: MarketPriceEntry
): Promise<void> {
  const client = getSupabaseClient(config);
  if (!client) return;
  try {
    await client.from('farmer_market_prices').upsert(entry, { onConflict: 'id' });
  } catch {
    // optional table
  }
}

export async function fetchFarmerPricesFromSupabase(
  config: SupabaseConfig
): Promise<MarketPriceEntry[] | null> {
  const client = getSupabaseClient(config);
  if (!client) return null;
  try {
    const { data, error } = await client
      .from('farmer_market_prices')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);
    if (error || !Array.isArray(data) || data.length === 0) return null;
    return data as MarketPriceEntry[];
  } catch {
    return null;
  }
}

export async function insertActivityToSupabase(
  config: SupabaseConfig,
  farmId: string,
  activity: ActivityLog
): Promise<void> {
  const client = getSupabaseClient(config);
  if (!client) return;
  try {
    await client.from('activity_logs').upsert(
      {
        ...activity,
        farm_id: farmId,
      },
      { onConflict: 'id' }
    );
  } catch {
    // optional table
  }
}

export async function fetchActivitiesFromSupabase(
  config: SupabaseConfig
): Promise<ActivityLog[] | null> {
  const client = getSupabaseClient(config);
  if (!client) return null;
  try {
    const { data, error } = await client
      .from('activity_logs')
      .select('*')
      .order('timestamp', { ascending: false })
      .limit(50);
    if (error || !Array.isArray(data) || data.length === 0) return null;
    return data as ActivityLog[];
  } catch {
    return null;
  }
}

export async function saveRecommendationToSupabase(
  config: SupabaseConfig,
  farmId: string,
  crop: CropRecommendation
): Promise<void> {
  const client = getSupabaseClient(config);
  if (!client) return;
  try {
    await client.from('saved_recommendations').upsert(
      {
        id: `${farmId}::${crop.crop_id}`,
        farm_id: farmId,
        crop_id: crop.crop_id,
        payload: crop,
      },
      { onConflict: 'id' }
    );
  } catch {
    // optional table
  }
}

export async function removeSavedRecommendationFromSupabase(
  config: SupabaseConfig,
  farmId: string,
  cropId: string
): Promise<void> {
  const client = getSupabaseClient(config);
  if (!client) return;
  try {
    await client.from('saved_recommendations').delete().eq('id', `${farmId}::${cropId}`);
  } catch {
    // optional table
  }
}

export async function fetchSavedRecommendationsFromSupabase(
  config: SupabaseConfig,
  farmId: string
): Promise<CropRecommendation[] | null> {
  const client = getSupabaseClient(config);
  if (!client) return null;
  try {
    const { data, error } = await client
      .from('saved_recommendations')
      .select('payload')
      .eq('farm_id', farmId);
    if (error || !Array.isArray(data) || data.length === 0) return null;
    return data.map((d: any) => d.payload as CropRecommendation);
  } catch {
    return null;
  }
}

export async function upsertUserToSupabase(
  config: SupabaseConfig,
  user: {
    user_id: string;
    display_name: string;
    email?: string;
    mode: 'guest' | 'farmer';
    location: string;
    farm_id: string;
    device_id: string;
  }
): Promise<void> {
  const client = getSupabaseClient(config);
  if (!client) return;
  try {
    await client.from('users').upsert(
      {
        user_id: user.user_id,
        display_name: user.display_name,
        email: user.email ?? null,
        mode: user.mode,
        location: user.location,
        farm_id: user.farm_id,
        device_id: user.device_id,
        last_login_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' }
    );
  } catch {
    // optional table
  }
}

export async function insertUserLoginLogToSupabase(
  config: SupabaseConfig,
  log: {
    user_id: string;
    display_name: string;
    email?: string;
    mode: 'guest' | 'farmer';
    location: string;
    device_id: string;
    event: 'SIGN_IN' | 'SIGN_OUT';
  }
): Promise<void> {
  const client = getSupabaseClient(config);
  if (!client) return;
  try {
    await client.from('user_login_logs').insert({
      id: `ulog-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      user_id: log.user_id,
      display_name: log.display_name,
      email: log.email ?? null,
      mode: log.mode,
      location: log.location,
      device_id: log.device_id,
      event: log.event,
      created_at: new Date().toISOString(),
    });
  } catch {
    // optional table
  }
}

export async function insertSensorLogToSupabase(
  config: SupabaseConfig,
  log: {
    id: string;
    user_id: string;
    farm_id: string;
    device_id: string;
    event_type: string;
    title: string;
    payload: Record<string, unknown>;
    created_at: string;
  }
): Promise<void> {
  const client = getSupabaseClient(config);
  if (!client) return;
  try {
    await client.from('sensor_logs').upsert(log, { onConflict: 'id' });
  } catch {
    // optional table
  }
}
