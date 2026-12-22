import { createClient, SupabaseClient } from '@supabase/supabase-js';
import {
  ActivityLog,
  CropRecommendation,
  EquipmentBookingRequest,
  EquipmentListing,
  Farm,
  ForumPost,
  ForumReply,
  SchemeProfile,
  SensorHistoryPoint,
  SensorReading,
  SoilOcrResult,
} from '../types/agrisense';

export interface SupabaseConfig {
  url: string;
  anonKey: string;
  source: 'env' | 'local' | 'none';
}

export interface SimulationLogRecord {
  id?: string;
  farm_id: string | null;
  event_type:
    | 'SENSOR_TICK'
    | 'AUTO_STREAM_TICK'
    | 'YIELD_SIMULATION'
    | 'SOIL_OCR'
    | 'DISEASE_SCREEN'
    | 'SEED_SYNC';
  title: string;
  payload: Record<string, unknown>;
  created_at?: string;
}

const SUPABASE_CONFIG_KEY = 'agrisense_supabase_config_v1';

export function getSavedSupabaseCredentials(): { url: string; anonKey: string } | null {
  try {
    const raw = localStorage.getItem(SUPABASE_CONFIG_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (typeof parsed?.url === 'string' && typeof parsed?.anonKey === 'string') {
      const url = parsed.url.trim();
      const anonKey = parsed.anonKey.trim();
      if (url && anonKey) return { url, anonKey };
    }
    return null;
  } catch {
    return null;
  }
}

export function saveSupabaseCredentials(url: string, anonKey: string) {
  const cleanUrl = url.trim().replace(/\/+$/, '');
  const cleanKey = anonKey.trim();
  if (!cleanUrl || !cleanKey) {
    localStorage.removeItem(SUPABASE_CONFIG_KEY);
  } else {
    localStorage.setItem(
      SUPABASE_CONFIG_KEY,
      JSON.stringify({ url: cleanUrl, anonKey: cleanKey })
    );
  }
  resetClientInstance();
}

export function clearSupabaseCredentials() {
  localStorage.removeItem(SUPABASE_CONFIG_KEY);
  resetClientInstance();
}

export function resolveSupabaseConfig(): SupabaseConfig {
  const saved = getSavedSupabaseCredentials();
  if (saved) {
    return { url: saved.url, anonKey: saved.anonKey, source: 'local' };
  }

  const envUrl = String((import.meta as unknown as { env?: Record<string, string> }).env?.VITE_SUPABASE_URL ?? '').trim();
  const envKey = String((import.meta as unknown as { env?: Record<string, string> }).env?.VITE_SUPABASE_ANON_KEY ?? '').trim();
  if (
    envUrl &&
    envKey &&
    !envUrl.includes('YOUR_PROJECT_REF') &&
    !envKey.includes('YOUR_SUPABASE_ANON_KEY')
  ) {
    return { url: envUrl.replace(/\/+$/, ''), anonKey: envKey, source: 'env' };
  }

  return { url: '', anonKey: '', source: 'none' };
}

let cachedClient: SupabaseClient | null = null;
let cachedSig = '';

export function resetClientInstance() {
  cachedClient = null;
  cachedSig = '';
}

export function getSupabaseClient(): SupabaseClient | null {
  const cfg = resolveSupabaseConfig();
  if (!cfg.url || !cfg.anonKey) return null;
  const sig = `${cfg.url}|${cfg.anonKey}`;
  if (cachedClient && cachedSig === sig) return cachedClient;
  try {
    cachedClient = createClient(cfg.url, cfg.anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    cachedSig = sig;
    return cachedClient;
  } catch {
    return null;
  }
}

export interface SupabaseTestResult {
  ok: boolean;
  message: string;
  tablesReady: boolean;
  counts: {
    farms: number;
    sensor_readings: number;
    simulation_logs: number;
    equipment_listings: number;
    equipment_bookings: number;
    forum_posts: number;
  };
}

export async function testSupabaseConnection(
  overrideUrl?: string,
  overrideKey?: string
): Promise<SupabaseTestResult> {
  const emptyCounts = {
    farms: 0,
    sensor_readings: 0,
    simulation_logs: 0,
    equipment_listings: 0,
    equipment_bookings: 0,
    forum_posts: 0,
  };

  let client: SupabaseClient | null = null;
  if (overrideUrl && overrideKey) {
    try {
      client = createClient(overrideUrl.trim().replace(/\/+$/, ''), overrideKey.trim(), {
        auth: { persistSession: false, autoRefreshToken: false },
      });
    } catch (err) {
      return {
        ok: false,
        tablesReady: false,
        message: err instanceof Error ? err.message : 'Invalid Supabase URL or key format.',
        counts: emptyCounts,
      };
    }
  } else {
    client = getSupabaseClient();
  }

  if (!client) {
    return {
      ok: false,
      tablesReady: false,
      message: 'No Supabase URL and anon key configured yet.',
      counts: emptyCounts,
    };
  }

  try {
    const [f, s, sim, eq, bk, fp] = await Promise.all([
      client.from('farms').select('farm_id', { count: 'exact', head: true }),
      client.from('sensor_readings').select('id', { count: 'exact', head: true }),
      client.from('simulation_logs').select('id', { count: 'exact', head: true }),
      client.from('equipment_listings').select('id', { count: 'exact', head: true }),
      client.from('equipment_bookings').select('id', { count: 'exact', head: true }),
      client.from('forum_posts').select('id', { count: 'exact', head: true }),
    ]);

    const firstErr = f.error || s.error || sim.error || eq.error || bk.error || fp.error;
    if (firstErr) {
      const missingTable =
        firstErr.code === '42P01' ||
        firstErr.message.toLowerCase().includes('relation') ||
        firstErr.message.toLowerCase().includes('does not exist') ||
        firstErr.message.toLowerCase().includes('could not find the table');
      return {
        ok: !missingTable && false,
        tablesReady: false,
        message: missingTable
          ? 'Connected to Supabase, but AgriSense tables are not created yet. Run supabase/schema.sql in your SQL Editor.'
          : firstErr.message,
        counts: emptyCounts,
      };
    }

    return {
      ok: true,
      tablesReady: true,
      message: 'Connected to Supabase! All AgriSense tables are live and ready.',
      counts: {
        farms: f.count ?? 0,
        sensor_readings: s.count ?? 0,
        simulation_logs: sim.count ?? 0,
        equipment_listings: eq.count ?? 0,
        equipment_bookings: bk.count ?? 0,
        forum_posts: fp.count ?? 0,
      },
    };
  } catch (err) {
    return {
      ok: false,
      tablesReady: false,
      message: err instanceof Error ? err.message : 'Unable to reach Supabase endpoint.',
      counts: emptyCounts,
    };
  }
}

export async function fetchAllAppDataFromSupabase(): Promise<{
  farms?: Farm[];
  readingsByFarm?: Record<string, SensorReading>;
  historyPointsByFarm?: Record<string, SensorHistoryPoint[]>;
  equipmentListings?: EquipmentListing[];
  bookingRequests?: EquipmentBookingRequest[];
  forumPosts?: ForumPost[];
  savedRecommendations?: CropRecommendation[];
  completedCalendarStages?: Record<string, boolean>;
  schemeProfile?: SchemeProfile;
  savedSchemeIds?: string[];
  activities?: ActivityLog[];
  simulationLogs?: SimulationLogRecord[];
} | null> {
  const client = getSupabaseClient();
  if (!client) return null;

  const [
    farmsRes,
    readingsRes,
    eqRes,
    bkRes,
    postsRes,
    repliesRes,
    plansRes,
    calRes,
    profRes,
    savedSchemesRes,
    actRes,
    simRes,
  ] = await Promise.all([
    client.from('farms').select('*').order('farm_id'),
    client.from('sensor_readings').select('*').order('timestamp', { ascending: false }).limit(120),
    client.from('equipment_listings').select('*').order('created_at', { ascending: false }),
    client.from('equipment_bookings').select('*').order('created_at', { ascending: false }),
    client.from('forum_posts').select('*').order('created_at', { ascending: false }),
    client.from('forum_replies').select('*').order('created_at', { ascending: true }),
    client.from('saved_crop_plans').select('*').order('saved_at', { ascending: false }),
    client.from('crop_calendar_progress').select('*'),
    client.from('scheme_profiles').select('*').eq('profile_key', 'default').maybeSingle(),
    client.from('saved_schemes').select('scheme_id'),
    client.from('activity_logs').select('*').order('timestamp', { ascending: false }).limit(25),
    client.from('simulation_logs').select('*').order('created_at', { ascending: false }).limit(25),
  ]);

  if (farmsRes.error) return null;

  const out: {
    farms?: Farm[];
    readingsByFarm?: Record<string, SensorReading>;
    historyPointsByFarm?: Record<string, SensorHistoryPoint[]>;
    equipmentListings?: EquipmentListing[];
    bookingRequests?: EquipmentBookingRequest[];
    forumPosts?: ForumPost[];
    savedRecommendations?: CropRecommendation[];
    completedCalendarStages?: Record<string, boolean>;
    schemeProfile?: SchemeProfile;
    savedSchemeIds?: string[];
    activities?: ActivityLog[];
    simulationLogs?: SimulationLogRecord[];
  } = {};

  if (farmsRes.data && farmsRes.data.length > 0) {
    out.farms = farmsRes.data.map((r) => ({
      farm_id: r.farm_id,
      farmer_name: r.farmer_name,
      farm_name: r.farm_name,
      location: r.location,
      area_acres: Number(r.area_acres),
      soil_type: r.soil_type,
      primary_crops: r.primary_crops ?? [],
      device_id: r.device_id,
      sensor_mode: r.sensor_mode,
      connection_status: r.connection_status,
    })) as Farm[];
  }

  if (readingsRes.data && readingsRes.data.length > 0) {
    const latestMap: Record<string, SensorReading> = {};
    const histMap: Record<string, SensorHistoryPoint[]> = {};
    for (const r of readingsRes.data) {
      const reading: SensorReading = {
        id: r.id,
        device_id: r.device_id,
        farm_id: r.farm_id,
        timestamp: r.timestamp,
        nitrogen: Number(r.nitrogen),
        phosphorus: Number(r.phosphorus),
        potassium: Number(r.potassium),
        ph: Number(r.ph),
        moisture: Number(r.moisture),
        temperature: Number(r.temperature),
        source: r.source,
      };
      if (!latestMap[reading.farm_id]) {
        latestMap[reading.farm_id] = reading;
      }
      if (!histMap[reading.farm_id]) histMap[reading.farm_id] = [];
      if (histMap[reading.farm_id].length < 14) {
        histMap[reading.farm_id].push({
          label: new Date(reading.timestamp).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          }),
          timestamp: reading.timestamp,
          nitrogen: reading.nitrogen,
          phosphorus: reading.phosphorus,
          potassium: reading.potassium,
          ph: reading.ph,
          moisture: reading.moisture,
          temperature: reading.temperature,
        });
      }
    }
    // Reverse history so charts flow left-to-right chronologically
    Object.keys(histMap).forEach((fid) => histMap[fid].reverse());
    out.readingsByFarm = latestMap;
    out.historyPointsByFarm = histMap;
  }

  if (eqRes.data && eqRes.data.length > 0) {
    out.equipmentListings = eqRes.data.map((r) => ({
      id: r.id,
      name: r.name,
      name_ta: r.name_ta || r.name,
      category: r.category,
      stage_tags: r.stage_tags ?? [],
      district: r.district,
      town: r.town,
      distance_km: Number(r.distance_km),
      owner_name: r.owner_name,
      owner_verified: Boolean(r.owner_verified),
      phone_masked: r.phone_masked,
      hourly_rate: Number(r.hourly_rate),
      daily_rate: Number(r.daily_rate),
      operator_rate_per_day: Number(r.operator_rate_per_day),
      operator_included: Boolean(r.operator_included),
      power_hp: r.power_hp ?? undefined,
      specs: r.specs ?? [],
      description: r.description ?? '',
      rating: Number(r.rating),
      trips_completed: Number(r.trips_completed),
      availability_status: r.availability_status,
      image_url: r.image_url,
      source: r.source,
      booked_days_offset: r.booked_days_offset ?? [],
    })) as EquipmentListing[];
  }

  if (bkRes.data && bkRes.data.length > 0) {
    out.bookingRequests = bkRes.data.map((r) => ({
      id: r.id,
      equipment_id: r.equipment_id,
      equipment_name: r.equipment_name,
      owner_name: r.owner_name,
      district: r.district,
      start_date: r.start_date,
      duration_count: Number(r.duration_count),
      duration_unit: r.duration_unit,
      with_operator: Boolean(r.with_operator),
      delivery_option: r.delivery_option,
      estimated_total: Number(r.estimated_total),
      crop_stage: r.crop_stage,
      notes: r.notes ?? '',
      status: r.status,
      created_at: r.created_at,
    })) as EquipmentBookingRequest[];
  }

  if (postsRes.data && postsRes.data.length > 0) {
    const replyMap = new Map<string, ForumReply[]>();
    (repliesRes.data ?? []).forEach((rr) => {
      const list = replyMap.get(rr.post_id) ?? [];
      list.push({
        id: rr.id,
        author: rr.author,
        district: rr.district,
        role_tag: rr.role_tag,
        body: rr.body,
        created_at: rr.created_at,
        helpful_count: Number(rr.helpful_count ?? 0),
      });
      replyMap.set(rr.post_id, list);
    });
    out.forumPosts = postsRes.data.map((p) => ({
      id: p.id,
      title: p.title,
      body: p.body,
      category: p.category,
      scope: p.scope,
      state: p.state,
      district: p.district,
      crop_tag: p.crop_tag,
      author: p.author,
      author_initials: p.author_initials,
      role_tag: p.role_tag,
      created_at: p.created_at,
      helpful_count: Number(p.helpful_count ?? 0),
      views: Number(p.views ?? 1),
      pinned: Boolean(p.pinned),
      linked_equipment_category: p.linked_equipment_category ?? undefined,
      replies: replyMap.get(p.id) ?? [],
    })) as ForumPost[];
  }

  if (plansRes.data) {
    out.savedRecommendations = plansRes.data.map((p) => p.data as CropRecommendation);
  }

  if (calRes.data) {
    const calMap: Record<string, boolean> = {};
    calRes.data.forEach((c) => {
      calMap[c.stage_key] = Boolean(c.is_completed);
    });
    out.completedCalendarStages = calMap;
  }

  if (profRes.data) {
    out.schemeProfile = {
      state: profRes.data.state,
      land_acres: Number(profRes.data.land_acres),
      farmer_category: profRes.data.farmer_category,
      crop_focus: profRes.data.crop_focus,
      irrigation_source: profRes.data.irrigation_source,
      has_kcc: Boolean(profRes.data.has_kcc),
    };
  }

  if (savedSchemesRes.data && savedSchemesRes.data.length > 0) {
    out.savedSchemeIds = savedSchemesRes.data.map((s) => s.scheme_id);
  }

  if (actRes.data && actRes.data.length > 0) {
    out.activities = actRes.data as ActivityLog[];
  }

  if (simRes.data) {
    out.simulationLogs = simRes.data as SimulationLogRecord[];
  }

  return out;
}

// =============================================================================
// Granular Persistence Writers (all safe & non-throwing for smooth UI UX)
// =============================================================================
export const dbService = {
  async upsertFarm(farm: Farm) {
    const client = getSupabaseClient();
    if (!client) return false;
    const { error } = await client.from('farms').upsert({
      farm_id: farm.farm_id,
      farmer_name: farm.farmer_name,
      farm_name: farm.farm_name,
      location: farm.location,
      area_acres: farm.area_acres,
      soil_type: farm.soil_type,
      primary_crops: farm.primary_crops,
      device_id: farm.device_id,
      sensor_mode: farm.sensor_mode,
      connection_status: farm.connection_status,
      updated_at: new Date().toISOString(),
    });
    return !error;
  },

  async insertSensorReading(reading: SensorReading) {
    const client = getSupabaseClient();
    if (!client) return false;
    const { error } = await client.from('sensor_readings').upsert({
      id: reading.id,
      device_id: reading.device_id,
      farm_id: reading.farm_id,
      timestamp: reading.timestamp,
      nitrogen: reading.nitrogen,
      phosphorus: reading.phosphorus,
      potassium: reading.potassium,
      ph: reading.ph,
      moisture: reading.moisture,
      temperature: reading.temperature,
      source: reading.source,
    });
    return !error;
  },

  async insertSimulationLog(entry: SimulationLogRecord) {
    const client = getSupabaseClient();
    if (!client) return false;
    const { error } = await client.from('simulation_logs').insert({
      farm_id: entry.farm_id,
      event_type: entry.event_type,
      title: entry.title,
      payload: entry.payload,
      created_at: entry.created_at ?? new Date().toISOString(),
    });
    return !error;
  },

  async upsertCropPlan(farmId: string, crop: CropRecommendation) {
    const client = getSupabaseClient();
    if (!client) return false;
    const { error } = await client.from('saved_crop_plans').upsert({
      id: `${farmId}:${crop.crop_id}`,
      farm_id: farmId,
      crop_id: crop.crop_id,
      crop_name: crop.crop_name,
      suitability_score: crop.suitability_score,
      data: crop,
      saved_at: crop.saved_at ?? new Date().toISOString(),
    });
    return !error;
  },

  async deleteCropPlan(farmId: string, cropId: string) {
    const client = getSupabaseClient();
    if (!client) return false;
    const { error } = await client
      .from('saved_crop_plans')
      .delete()
      .eq('id', `${farmId}:${cropId}`);
    return !error;
  },

  async upsertCalendarStage(
    stageKey: string,
    farmId: string,
    cropId: string,
    stageId: string,
    isCompleted: boolean
  ) {
    const client = getSupabaseClient();
    if (!client) return false;
    const { error } = await client.from('crop_calendar_progress').upsert({
      stage_key: stageKey,
      farm_id: farmId,
      crop_id: cropId,
      stage_id: stageId,
      is_completed: isCompleted,
      updated_at: new Date().toISOString(),
    });
    return !error;
  },

  async upsertEquipmentListing(item: EquipmentListing) {
    const client = getSupabaseClient();
    if (!client) return false;
    const { error } = await client.from('equipment_listings').upsert({
      id: item.id,
      name: item.name,
      name_ta: item.name_ta,
      category: item.category,
      stage_tags: item.stage_tags,
      district: item.district,
      town: item.town,
      distance_km: item.distance_km,
      owner_name: item.owner_name,
      owner_verified: item.owner_verified,
      phone_masked: item.phone_masked,
      hourly_rate: item.hourly_rate,
      daily_rate: item.daily_rate,
      operator_rate_per_day: item.operator_rate_per_day,
      operator_included: item.operator_included,
      power_hp: item.power_hp ?? null,
      specs: item.specs,
      description: item.description,
      rating: item.rating,
      trips_completed: item.trips_completed,
      availability_status: item.availability_status,
      image_url: item.image_url,
      source: item.source,
      booked_days_offset: item.booked_days_offset,
    });
    return !error;
  },

  async upsertEquipmentBooking(req: EquipmentBookingRequest) {
    const client = getSupabaseClient();
    if (!client) return false;
    const { error } = await client.from('equipment_bookings').upsert({
      id: req.id,
      equipment_id: req.equipment_id,
      equipment_name: req.equipment_name,
      owner_name: req.owner_name,
      district: req.district,
      start_date: req.start_date,
      duration_count: req.duration_count,
      duration_unit: req.duration_unit,
      with_operator: req.with_operator,
      delivery_option: req.delivery_option,
      estimated_total: req.estimated_total,
      crop_stage: req.crop_stage,
      notes: req.notes,
      status: req.status,
      created_at: req.created_at,
    });
    return !error;
  },

  async updateBookingStatus(bookingId: string, status: EquipmentBookingRequest['status']) {
    const client = getSupabaseClient();
    if (!client) return false;
    const { error } = await client
      .from('equipment_bookings')
      .update({ status })
      .eq('id', bookingId);
    return !error;
  },

  async upsertForumPost(post: ForumPost) {
    const client = getSupabaseClient();
    if (!client) return false;
    const { error } = await client.from('forum_posts').upsert({
      id: post.id,
      title: post.title,
      body: post.body,
      category: post.category,
      scope: post.scope,
      state: post.state,
      district: post.district,
      crop_tag: post.crop_tag,
      author: post.author,
      author_initials: post.author_initials,
      role_tag: post.role_tag,
      helpful_count: post.helpful_count,
      views: post.views,
      pinned: Boolean(post.pinned),
      linked_equipment_category: post.linked_equipment_category ?? null,
      created_at: post.created_at,
    });
    return !error;
  },

  async insertForumReply(postId: string, reply: ForumReply) {
    const client = getSupabaseClient();
    if (!client) return false;
    const { error } = await client.from('forum_replies').upsert({
      id: reply.id,
      post_id: postId,
      author: reply.author,
      district: reply.district,
      role_tag: reply.role_tag,
      body: reply.body,
      helpful_count: reply.helpful_count,
      created_at: reply.created_at,
    });
    return !error;
  },

  async updatePostHelpful(postId: string, helpfulCount: number) {
    const client = getSupabaseClient();
    if (!client) return false;
    const { error } = await client
      .from('forum_posts')
      .update({ helpful_count: helpfulCount })
      .eq('id', postId);
    return !error;
  },

  async updateReplyHelpful(replyId: string, helpfulCount: number) {
    const client = getSupabaseClient();
    if (!client) return false;
    const { error } = await client
      .from('forum_replies')
      .update({ helpful_count: helpfulCount })
      .eq('id', replyId);
    return !error;
  },

  async upsertSchemeProfile(profile: SchemeProfile) {
    const client = getSupabaseClient();
    if (!client) return false;
    const { error } = await client.from('scheme_profiles').upsert({
      profile_key: 'default',
      state: profile.state,
      land_acres: profile.land_acres,
      farmer_category: profile.farmer_category,
      crop_focus: profile.crop_focus,
      irrigation_source: profile.irrigation_source,
      has_kcc: profile.has_kcc,
      updated_at: new Date().toISOString(),
    });
    return !error;
  },

  async setSavedScheme(schemeId: string, saved: boolean) {
    const client = getSupabaseClient();
    if (!client) return false;
    if (saved) {
      const { error } = await client
        .from('saved_schemes')
        .upsert({ scheme_id: schemeId, saved_at: new Date().toISOString() });
      return !error;
    } else {
      const { error } = await client
        .from('saved_schemes')
        .delete()
        .eq('scheme_id', schemeId);
      return !error;
    }
  },

  async insertSoilOcrReport(farmId: string, report: SoilOcrResult) {
    const client = getSupabaseClient();
    if (!client) return false;
    const { error } = await client.from('soil_ocr_reports').upsert({
      id: report.id,
      farm_id: farmId,
      filename: report.filename,
      mode: report.mode,
      lab_name: report.lab_name,
      sample_id: report.sample_id,
      nitrogen: report.nitrogen,
      phosphorus: report.phosphorus,
      potassium: report.potassium,
      ph: report.ph,
      moisture: report.moisture,
      ec: report.ec,
      organic_carbon: report.organic_carbon,
      soil_texture: report.soil_texture,
      raw_summary: report.raw_summary,
      extracted_at: report.extracted_at,
    });
    return !error;
  },

  async insertActivityLog(log: ActivityLog) {
    const client = getSupabaseClient();
    if (!client) return false;
    const { error } = await client.from('activity_logs').upsert({
      id: log.id,
      type: log.type,
      title: log.title,
      title_ta: log.title_ta,
      detail: log.detail,
      detail_ta: log.detail_ta,
      timestamp: log.timestamp,
    });
    return !error;
  },

  async seedAllDemoData(bundle: {
    farms: Farm[];
    readings: SensorReading[];
    equipment: EquipmentListing[];
    bookings: EquipmentBookingRequest[];
    posts: ForumPost[];
    activities: ActivityLog[];
    schemeProfile: SchemeProfile;
    savedSchemeIds: string[];
  }): Promise<{ ok: boolean; syncedCount: number; error?: string }> {
    const client = getSupabaseClient();
    if (!client) return { ok: false, syncedCount: 0, error: 'Supabase is not configured.' };

    try {
      let syncedCount = 0;

      const fRes = await client.from('farms').upsert(
        bundle.farms.map((f) => ({
          farm_id: f.farm_id,
          farmer_name: f.farmer_name,
          farm_name: f.farm_name,
          location: f.location,
          area_acres: f.area_acres,
          soil_type: f.soil_type,
          primary_crops: f.primary_crops,
          device_id: f.device_id,
          sensor_mode: f.sensor_mode,
          connection_status: f.connection_status,
        }))
      );
      if (fRes.error) return { ok: false, syncedCount, error: fRes.error.message };
      syncedCount += bundle.farms.length;

      const sRes = await client.from('sensor_readings').upsert(bundle.readings);
      if (sRes.error) return { ok: false, syncedCount, error: sRes.error.message };
      syncedCount += bundle.readings.length;

      const eRes = await client.from('equipment_listings').upsert(
        bundle.equipment.map((item) => ({
          id: item.id,
          name: item.name,
          name_ta: item.name_ta,
          category: item.category,
          stage_tags: item.stage_tags,
          district: item.district,
          town: item.town,
          distance_km: item.distance_km,
          owner_name: item.owner_name,
          owner_verified: item.owner_verified,
          phone_masked: item.phone_masked,
          hourly_rate: item.hourly_rate,
          daily_rate: item.daily_rate,
          operator_rate_per_day: item.operator_rate_per_day,
          operator_included: item.operator_included,
          power_hp: item.power_hp ?? null,
          specs: item.specs,
          description: item.description,
          rating: item.rating,
          trips_completed: item.trips_completed,
          availability_status: item.availability_status,
          image_url: item.image_url,
          source: item.source,
          booked_days_offset: item.booked_days_offset,
        }))
      );
      if (eRes.error) return { ok: false, syncedCount, error: eRes.error.message };
      syncedCount += bundle.equipment.length;

      if (bundle.bookings.length > 0) {
        const bRes = await client.from('equipment_bookings').upsert(bundle.bookings);
        if (bRes.error) return { ok: false, syncedCount, error: bRes.error.message };
        syncedCount += bundle.bookings.length;
      }

      const pRes = await client.from('forum_posts').upsert(
        bundle.posts.map((p) => ({
          id: p.id,
          title: p.title,
          body: p.body,
          category: p.category,
          scope: p.scope,
          state: p.state,
          district: p.district,
          crop_tag: p.crop_tag,
          author: p.author,
          author_initials: p.author_initials,
          role_tag: p.role_tag,
          helpful_count: p.helpful_count,
          views: p.views,
          pinned: Boolean(p.pinned),
          linked_equipment_category: p.linked_equipment_category ?? null,
          created_at: p.created_at,
        }))
      );
      if (pRes.error) return { ok: false, syncedCount, error: pRes.error.message };
      syncedCount += bundle.posts.length;

      const flatReplies = bundle.posts.flatMap((p) =>
        p.replies.map((r) => ({
          id: r.id,
          post_id: p.id,
          author: r.author,
          district: r.district,
          role_tag: r.role_tag,
          body: r.body,
          helpful_count: r.helpful_count,
          created_at: r.created_at,
        }))
      );
      if (flatReplies.length > 0) {
        const rRes = await client.from('forum_replies').upsert(flatReplies);
        if (rRes.error) return { ok: false, syncedCount, error: rRes.error.message };
        syncedCount += flatReplies.length;
      }

      await client.from('scheme_profiles').upsert({
        profile_key: 'default',
        ...bundle.schemeProfile,
        updated_at: new Date().toISOString(),
      });

      if (bundle.savedSchemeIds.length > 0) {
        await client.from('saved_schemes').upsert(
          bundle.savedSchemeIds.map((scheme_id) => ({
            scheme_id,
            saved_at: new Date().toISOString(),
          }))
        );
      }

      if (bundle.activities.length > 0) {
        await client.from('activity_logs').upsert(bundle.activities);
        syncedCount += bundle.activities.length;
      }

      await client.from('simulation_logs').insert({
        farm_id: bundle.farms[0]?.farm_id ?? null,
        event_type: 'SEED_SYNC',
        title: `Synced ${syncedCount} prototype & simulation records to Supabase`,
        payload: {
          farms: bundle.farms.length,
          readings: bundle.readings.length,
          equipment: bundle.equipment.length,
          bookings: bundle.bookings.length,
          forum_posts: bundle.posts.length,
          replies: flatReplies.length,
        },
      });

      return { ok: true, syncedCount };
    } catch (err) {
      return {
        ok: false,
        syncedCount: 0,
        error: err instanceof Error ? err.message : 'Unexpected sync error.',
      };
    }
  },
};
