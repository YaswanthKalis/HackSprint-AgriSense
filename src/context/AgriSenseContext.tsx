import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_ACTIVITY,
  DEFAULT_FARMS,
  DEFAULT_PREFERENCES,
  DEFAULT_SENSOR_READINGS,
  DEMO_WEATHER_BY_FARM,
  deriveAlerts,
  generateDemoHistory,
} from '../data/agrisenseData';
import {
  DEFAULT_BOOKING_REQUESTS,
  DEFAULT_EQUIPMENT_LISTINGS,
  DEFAULT_FORUM_POSTS,
  DEFAULT_SCHEME_PROFILE,
} from '../data/agrisenseExtendedData';
import { recommendCrops } from '../engine/cropRecommender';
import {
  clearSupabaseCredentials,
  dbService,
  fetchAllAppDataFromSupabase,
  getSupabaseClient,
  resolveSupabaseConfig,
  saveSupabaseCredentials,
  SimulationLogRecord,
  testSupabaseConnection,
} from '../lib/supabase';
import {
  ActivityLog,
  AlertItem,
  AppPreferences,
  CropRecommendation,
  CropStageId,
  EquipmentBookingRequest,
  EquipmentCategory,
  EquipmentListing,
  Farm,
  ForumPost,
  ForumReply,
  Language,
  NavPage,
  SchemeProfile,
  SensorHistoryPoint,
  SensorReading,
  SoilOcrResult,
  ThemeMode,
  UserSession,
  WeatherData,
} from '../types/agrisense';

export interface SystemHealth {
  geminiConfigured: boolean;
  supabaseServerConfigured: boolean;
  weatherApiConfigured: boolean;
  marketApiConfigured: boolean;
  hardwareIngestReady: boolean;
}

export type SupabaseStatus = 'disconnected' | 'connecting' | 'connected' | 'needs_schema' | 'error';

interface AgriSenseContextValue {
  session: UserSession | null;
  signInAsGuest: () => void;
  signInAsFarmer: (displayName: string, email?: string) => void;
  signOut: () => void;
  activePage: NavPage;
  setActivePage: (page: NavPage) => void;
  farms: Farm[];
  activeFarm: Farm;
  setActiveFarmId: (id: string) => void;
  updateActiveFarm: (updated: Partial<Farm>) => void;
  latestReading: SensorReading;
  sensorHistory24h: SensorHistoryPoint[];
  sensorHistory7d: SensorHistoryPoint[];
  sensorHistory30d: SensorHistoryPoint[];
  simulateNewReading: (isAuto?: boolean) => void;
  // Auto-Simulation Stream (persisted to Supabase!)
  autoSimEnabled: boolean;
  autoSimIntervalSec: number;
  toggleAutoSim: () => void;
  setAutoSimIntervalSec: (sec: number) => void;
  simTickCount: number;
  simulationLogs: SimulationLogRecord[];
  logSimulationEvent: (entry: Omit<SimulationLogRecord, 'created_at'>) => void;
  // Supabase Cloud State & Actions
  supabaseStatus: SupabaseStatus;
  supabaseMessage: string;
  supabaseUrlDisplay: string;
  lastSyncedAt: string | null;
  isSyncing: boolean;
  connectSupabase: (url: string, anonKey: string) => Promise<{ ok: boolean; message: string }>;
  disconnectSupabase: () => void;
  refreshFromSupabase: () => Promise<boolean>;
  syncAllDemoDataToSupabase: () => Promise<{ ok: boolean; syncedCount: number; error?: string }>;
  // App Data
  weather: WeatherData;
  alerts: AlertItem[];
  activities: ActivityLog[];
  addActivity: (log: Omit<ActivityLog, 'id' | 'timestamp'>) => void;
  topCropRecommendations: CropRecommendation[];
  savedRecommendations: CropRecommendation[];
  saveRecommendation: (crop: CropRecommendation) => void;
  removeSavedRecommendation: (cropId: string) => void;
  preferences: AppPreferences;
  updatePreferences: (updated: Partial<AppPreferences>) => void;
  setLanguage: (lang: Language) => void;
  toggleTheme: () => void;
  setTheme: (mode: ThemeMode) => void;
  systemHealth: SystemHealth;
  globalSearchQuery: string;
  setGlobalSearchQuery: (q: string) => void;
  resetDemoState: () => void;
  // Toast helper
  cloudToast: { text: string; tone: 'success' | 'info' | 'warn' } | null;
  dismissCloudToast: () => void;
  // Soil OCR
  applySoilOcrReading: (data: {
    nitrogen: number;
    phosphorus: number;
    potassium: number;
    ph: number;
    moisture: number;
    lab_name: string;
    report?: SoilOcrResult;
  }) => void;
  // Equipment Renting
  equipmentListings: EquipmentListing[];
  addEquipmentListing: (
    item: Omit<EquipmentListing, 'id' | 'rating' | 'trips_completed' | 'source' | 'booked_days_offset'>
  ) => void;
  bookingRequests: EquipmentBookingRequest[];
  createBookingRequest: (req: Omit<EquipmentBookingRequest, 'id' | 'status' | 'created_at'>) => void;
  cancelBookingRequest: (bookingId: string) => void;
  preselectedEquipmentStage: CropStageId | 'all';
  setPreselectedEquipmentStage: (stage: CropStageId | 'all') => void;
  preselectedEquipmentCategory: EquipmentCategory | 'all';
  setPreselectedEquipmentCategory: (cat: EquipmentCategory | 'all') => void;
  openEquipmentForStage: (stage: CropStageId, category?: EquipmentCategory | 'all') => void;
  // Community Forum
  forumPosts: ForumPost[];
  addForumPost: (
    post: Omit<ForumPost, 'id' | 'author_initials' | 'created_at' | 'helpful_count' | 'views' | 'replies'>
  ) => void;
  addForumReply: (postId: string, reply: Omit<ForumReply, 'id' | 'created_at' | 'helpful_count'>) => void;
  togglePostHelpful: (postId: string) => void;
  toggleReplyHelpful: (postId: string, replyId: string) => void;
  // Schemes
  schemeProfile: SchemeProfile;
  updateSchemeProfile: (updated: Partial<SchemeProfile>) => void;
  savedSchemeIds: string[];
  toggleSavedScheme: (schemeId: string) => void;
  // Crop Calendar
  selectedCalendarCrop: string;
  setSelectedCalendarCrop: (cropId: string) => void;
  completedCalendarStages: Record<string, boolean>;
  toggleCalendarStageDone: (key: string) => void;
  // Navigation helper for settings tabs
  settingsTargetTab: 'supabase' | 'farm' | 'preferences';
  setSettingsTargetTab: (tab: 'supabase' | 'farm' | 'preferences') => void;
}

const STORAGE_KEY = 'agrisense_prototype_state_v2';

const AgriSenseContext = createContext<AgriSenseContextValue | null>(null);

function loadPersistedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem('agrisense_prototype_state_v1');
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export const AgriSenseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const persisted = useMemo(() => loadPersistedState(), []);

  const [session, setSession] = useState<UserSession | null>(persisted?.session ?? null);
  const [activePage, setActivePage] = useState<NavPage>('overview');
  const [settingsTargetTab, setSettingsTargetTab] = useState<'supabase' | 'farm' | 'preferences'>('supabase');
  const [farms, setFarms] = useState<Farm[]>(persisted?.farms ?? DEFAULT_FARMS);
  const [activeFarmId, setActiveFarmId] = useState<string>(
    persisted?.activeFarmId ?? DEFAULT_FARMS[0].farm_id
  );
  const [readingsByFarm, setReadingsByFarm] = useState<Record<string, SensorReading>>(
    persisted?.readingsByFarm ?? DEFAULT_SENSOR_READINGS
  );
  const [extra24hPoints, setExtra24hPoints] = useState<Record<string, SensorHistoryPoint[]>>(
    persisted?.extra24hPoints ?? {}
  );
  const [savedRecommendations, setSavedRecommendations] = useState<CropRecommendation[]>(
    persisted?.savedRecommendations ?? []
  );
  const [activities, setActivities] = useState<ActivityLog[]>(
    persisted?.activities ?? DEFAULT_ACTIVITY
  );
  const [preferences, setPreferences] = useState<AppPreferences>({
    ...DEFAULT_PREFERENCES,
    ...(persisted?.preferences ?? {}),
  });
  const [globalSearchQuery, setGlobalSearchQuery] = useState('');
  const [equipmentListings, setEquipmentListings] = useState<EquipmentListing[]>(
    persisted?.equipmentListings ?? DEFAULT_EQUIPMENT_LISTINGS
  );
  const [bookingRequests, setBookingRequests] = useState<EquipmentBookingRequest[]>(
    persisted?.bookingRequests ?? DEFAULT_BOOKING_REQUESTS
  );
  const [preselectedEquipmentStage, setPreselectedEquipmentStage] = useState<CropStageId | 'all'>('all');
  const [preselectedEquipmentCategory, setPreselectedEquipmentCategory] = useState<EquipmentCategory | 'all'>('all');
  const [forumPosts, setForumPosts] = useState<ForumPost[]>(
    persisted?.forumPosts ?? DEFAULT_FORUM_POSTS
  );
  const [schemeProfile, setSchemeProfile] = useState<SchemeProfile>(
    persisted?.schemeProfile ?? DEFAULT_SCHEME_PROFILE
  );
  const [savedSchemeIds, setSavedSchemeIds] = useState<string[]>(
    persisted?.savedSchemeIds ?? ['pm-kisan', 'shc']
  );
  const [selectedCalendarCrop, setSelectedCalendarCrop] = useState<string>(
    persisted?.selectedCalendarCrop ?? 'groundnut'
  );
  const [completedCalendarStages, setCompletedCalendarStages] = useState<Record<string, boolean>>(
    persisted?.completedCalendarStages ?? { 'farm-erode-01:groundnut:land_prep': true }
  );

  // Auto-simulation state
  const [autoSimEnabled, setAutoSimEnabled] = useState<boolean>(false);
  const [autoSimIntervalSec, setAutoSimIntervalSec] = useState<number>(8);
  const [simTickCount, setSimTickCount] = useState<number>(persisted?.simTickCount ?? 0);
  const [simulationLogs, setSimulationLogs] = useState<SimulationLogRecord[]>(
    persisted?.simulationLogs ?? []
  );

  // Supabase status state
  const [supabaseStatus, setSupabaseStatus] = useState<SupabaseStatus>('disconnected');
  const [supabaseMessage, setSupabaseMessage] = useState<string>(
    'Running in local browser storage. Connect your Supabase project in Settings for cloud database persistence & real-time sync.'
  );
  const [supabaseUrlDisplay, setSupabaseUrlDisplay] = useState<string>(
    () => resolveSupabaseConfig().url
  );
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [cloudToast, setCloudToast] = useState<{ text: string; tone: 'success' | 'info' | 'warn' } | null>(null);

  const [systemHealth, setSystemHealth] = useState<SystemHealth>({
    geminiConfigured: false,
    supabaseServerConfigured: false,
    weatherApiConfigured: false,
    marketApiConfigured: false,
    hardwareIngestReady: true,
  });

  const toastTimerRef = useRef<number | null>(null);
  const showToast = useCallback((text: string, tone: 'success' | 'info' | 'warn' = 'info') => {
    setCloudToast({ text, tone });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setCloudToast(null), 3600);
  }, []);

  const dismissCloudToast = () => setCloudToast(null);

  // Sync Tailwind v4 .dark class on <html>
  useEffect(() => {
    const isDark = preferences.theme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
  }, [preferences.theme]);

  // Check backend health
  useEffect(() => {
    fetch('/api/health')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) {
          setSystemHealth({
            geminiConfigured: Boolean(data.geminiConfigured),
            supabaseServerConfigured: Boolean(data.supabaseConfigured),
            weatherApiConfigured: Boolean(data.weatherApiConfigured),
            marketApiConfigured: Boolean(data.marketApiConfigured),
            hardwareIngestReady: Boolean(data.hardwareIngestReady),
          });
        }
      })
      .catch(() => {});
  }, []);

  // Persist local cache continuously
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          session,
          farms,
          activeFarmId,
          readingsByFarm,
          extra24hPoints,
          savedRecommendations,
          activities: activities.slice(0, 25),
          preferences,
          equipmentListings,
          bookingRequests,
          forumPosts,
          schemeProfile,
          savedSchemeIds,
          selectedCalendarCrop,
          completedCalendarStages,
          simTickCount,
          simulationLogs: simulationLogs.slice(0, 25),
        })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [
    session,
    farms,
    activeFarmId,
    readingsByFarm,
    extra24hPoints,
    savedRecommendations,
    activities,
    preferences,
    equipmentListings,
    bookingRequests,
    forumPosts,
    schemeProfile,
    savedSchemeIds,
    selectedCalendarCrop,
    completedCalendarStages,
    simTickCount,
    simulationLogs,
  ]);

  const refreshFromSupabase = useCallback(async (): Promise<boolean> => {
    const cfg = resolveSupabaseConfig();
    if (!cfg.url || !cfg.anonKey) {
      setSupabaseStatus('disconnected');
      setSupabaseUrlDisplay('');
      return false;
    }
    setSupabaseUrlDisplay(cfg.url);
    setSupabaseStatus('connecting');
    setIsSyncing(true);
    try {
      const test = await testSupabaseConnection();
      if (!test.tablesReady) {
        setSupabaseStatus(test.message.includes('schema.sql') ? 'needs_schema' : 'error');
        setSupabaseMessage(test.message);
        return false;
      }

      const remote = await fetchAllAppDataFromSupabase();
      if (remote) {
        if (remote.farms?.length) setFarms(remote.farms);
        if (remote.readingsByFarm && Object.keys(remote.readingsByFarm).length) {
          setReadingsByFarm((prev) => ({ ...prev, ...remote.readingsByFarm }));
        }
        if (remote.historyPointsByFarm && Object.keys(remote.historyPointsByFarm).length) {
          setExtra24hPoints((prev) => ({ ...prev, ...remote.historyPointsByFarm }));
        }
        if (remote.equipmentListings?.length) setEquipmentListings(remote.equipmentListings);
        if (remote.bookingRequests?.length) setBookingRequests(remote.bookingRequests);
        if (remote.forumPosts?.length) setForumPosts(remote.forumPosts);
        if (remote.savedRecommendations) setSavedRecommendations(remote.savedRecommendations);
        if (remote.completedCalendarStages) setCompletedCalendarStages(remote.completedCalendarStages);
        if (remote.schemeProfile) setSchemeProfile(remote.schemeProfile);
        if (remote.savedSchemeIds) setSavedSchemeIds(remote.savedSchemeIds);
        if (remote.activities?.length) setActivities(remote.activities);
        if (remote.simulationLogs) setSimulationLogs(remote.simulationLogs);
      }

      setSupabaseStatus('connected');
      setSupabaseMessage(test.message);
      setLastSyncedAt(new Date().toISOString());
      return true;
    } catch (err) {
      setSupabaseStatus('error');
      setSupabaseMessage(err instanceof Error ? err.message : 'Supabase sync failed.');
      return false;
    } finally {
      setIsSyncing(false);
    }
  }, []);

  // Auto-connect Supabase on mount if credentials exist (.env or Settings)
  useEffect(() => {
    const cfg = resolveSupabaseConfig();
    if (cfg.url && cfg.anonKey) {
      void refreshFromSupabase();
    }
  }, [refreshFromSupabase]);

  // Supabase Realtime channel listener for live multi-tab updates
  useEffect(() => {
    if (supabaseStatus !== 'connected') return;
    const client = getSupabaseClient();
    if (!client) return;

    const channel = client
      .channel('agrisense-live-sync')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'sensor_readings' },
        (payload) => {
          const r = payload.new as SensorReading;
          if (!r?.farm_id) return;
          const reading: SensorReading = {
            ...r,
            nitrogen: Number(r.nitrogen),
            phosphorus: Number(r.phosphorus),
            potassium: Number(r.potassium),
            ph: Number(r.ph),
            moisture: Number(r.moisture),
            temperature: Number(r.temperature),
          };
          setReadingsByFarm((prev) => ({ ...prev, [reading.farm_id]: reading }));
          setLastSyncedAt(new Date().toISOString());
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'equipment_bookings' },
        () => {
          void refreshFromSupabase();
        }
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'forum_posts' },
        () => {
          void refreshFromSupabase();
        }
      )
      .subscribe();

    return () => {
      void client.removeChannel(channel);
    };
  }, [supabaseStatus, refreshFromSupabase]);

  const connectSupabase = async (url: string, anonKey: string) => {
    const cleanUrl = url.trim().replace(/\/+$/, '');
    const cleanKey = anonKey.trim();
    if (!cleanUrl || !cleanKey) {
      return { ok: false, message: 'Please enter both Supabase Project URL and Anon Public Key.' };
    }
    setSupabaseStatus('connecting');
    const test = await testSupabaseConnection(cleanUrl, cleanKey);
    if (!test.tablesReady) {
      saveSupabaseCredentials(cleanUrl, cleanKey);
      setSupabaseUrlDisplay(cleanUrl);
      setSupabaseStatus(test.message.includes('schema.sql') ? 'needs_schema' : 'error');
      setSupabaseMessage(test.message);
      return { ok: false, message: test.message };
    }

    saveSupabaseCredentials(cleanUrl, cleanKey);
    setSupabaseUrlDisplay(cleanUrl);
    await refreshFromSupabase();
    showToast('Connected to Supabase Cloud Database!', 'success');
    return { ok: true, message: test.message };
  };

  const disconnectSupabase = () => {
    clearSupabaseCredentials();
    setSupabaseUrlDisplay('');
    setSupabaseStatus('disconnected');
    setSupabaseMessage('Disconnected from Supabase. Using local browser storage.');
    setLastSyncedAt(null);
    showToast('Switched to Local Demo Storage', 'info');
  };

  const runCloudWrite = useCallback(
    async (task: () => Promise<boolean>) => {
      if (supabaseStatus !== 'connected') return;
      setIsSyncing(true);
      try {
        const ok = await task();
        if (ok) {
          setLastSyncedAt(new Date().toISOString());
        }
      } finally {
        setIsSyncing(false);
      }
    },
    [supabaseStatus]
  );

  const activeFarm = useMemo(
    () => farms.find((f) => f.farm_id === activeFarmId) ?? farms[0],
    [farms, activeFarmId]
  );

  const latestReading = useMemo(
    () =>
      readingsByFarm[activeFarm.farm_id] ??
      DEFAULT_SENSOR_READINGS[activeFarm.farm_id] ??
      DEFAULT_SENSOR_READINGS['farm-erode-01'],
    [readingsByFarm, activeFarm.farm_id]
  );

  const weather = useMemo(
    () =>
      DEMO_WEATHER_BY_FARM[activeFarm.farm_id] ?? {
        ...DEMO_WEATHER_BY_FARM['farm-erode-01'],
        farm_id: activeFarm.farm_id,
        location: activeFarm.location,
      },
    [activeFarm.farm_id, activeFarm.location]
  );

  const sensorHistory24h = useMemo(() => {
    const base = generateDemoHistory(latestReading, '24h');
    const extras = extra24hPoints[activeFarm.farm_id] ?? [];
    return [...base, ...extras].slice(-14);
  }, [latestReading, extra24hPoints, activeFarm.farm_id]);

  const sensorHistory7d = useMemo(
    () => generateDemoHistory(latestReading, '7d'),
    [latestReading]
  );

  const sensorHistory30d = useMemo(
    () => generateDemoHistory(latestReading, '30d'),
    [latestReading]
  );

  const alerts = useMemo(
    () => deriveAlerts(latestReading, weather, preferences),
    [latestReading, weather, preferences]
  );

  const topCropRecommendations = useMemo(
    () =>
      recommendCrops(
        {
          nitrogen: latestReading.nitrogen,
          phosphorus: latestReading.phosphorus,
          potassium: latestReading.potassium,
          ph: latestReading.ph,
          moisture: latestReading.moisture,
          temperature: latestReading.temperature,
          humidity: weather.humidity,
          rainfall: activeFarm.soil_type === 'Alluvial Clay Loam' ? 1150 : 720,
          soil_type: activeFarm.soil_type,
          location: activeFarm.location,
        },
        3
      ),
    [latestReading, weather.humidity, activeFarm.soil_type, activeFarm.location]
  );

  const addActivity = useCallback(
    (log: Omit<ActivityLog, 'id' | 'timestamp'>) => {
      const newItem: ActivityLog = {
        ...log,
        id: `act-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        timestamp: new Date().toISOString(),
      };
      setActivities((prev) => [newItem, ...prev].slice(0, 25));
      void runCloudWrite(() => dbService.insertActivityLog(newItem));
    },
    [runCloudWrite]
  );

  const logSimulationEvent = useCallback(
    (entry: Omit<SimulationLogRecord, 'created_at'>) => {
      const full: SimulationLogRecord = {
        ...entry,
        id: `simlog-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        created_at: new Date().toISOString(),
      };
      setSimulationLogs((prev) => [full, ...prev].slice(0, 30));
      void runCloudWrite(() => dbService.insertSimulationLog(entry));
    },
    [runCloudWrite]
  );

  const latestReadingRef = useRef(latestReading);
  latestReadingRef.current = latestReading;
  const activeFarmRef = useRef(activeFarm);
  activeFarmRef.current = activeFarm;

  const simulateNewReading = useCallback(
    (isAuto = false) => {
      const cur = latestReadingRef.current;
      const farm = activeFarmRef.current;
      const jitter = (val: number, delta: number, min: number, max: number, decimals = 0) => {
        const next = Math.max(min, Math.min(max, val + (Math.random() - 0.48) * delta * 2));
        return decimals === 0 ? Math.round(next) : Number(next.toFixed(decimals));
      };

      const now = new Date();
      const nextReading: SensorReading = {
        id: `sim-${Date.now()}-${Math.floor(Math.random() * 999)}`,
        device_id: farm.device_id,
        farm_id: farm.farm_id,
        timestamp: now.toISOString(),
        nitrogen: jitter(cur.nitrogen, 5, 20, 160),
        phosphorus: jitter(cur.phosphorus, 3, 15, 90),
        potassium: jitter(cur.potassium, 10, 60, 260),
        ph: jitter(cur.ph, 0.2, 4.9, 8.3, 2),
        moisture: jitter(cur.moisture, 4, 18, 88),
        temperature: jitter(cur.temperature, 1.2, 19, 41, 1),
        source: 'DEMO_SIMULATED',
      };

      setReadingsByFarm((prev) => ({
        ...prev,
        [farm.farm_id]: nextReading,
      }));

      const newPoint: SensorHistoryPoint = {
        label: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        timestamp: now.toISOString(),
        nitrogen: nextReading.nitrogen,
        phosphorus: nextReading.phosphorus,
        potassium: nextReading.potassium,
        ph: nextReading.ph,
        moisture: nextReading.moisture,
        temperature: nextReading.temperature,
      };

      setExtra24hPoints((prev) => ({
        ...prev,
        [farm.farm_id]: [...(prev[farm.farm_id] ?? []), newPoint].slice(-12),
      }));

      setSimTickCount((prev) => prev + 1);

      // Persist both reading + simulation log to Supabase!
      void runCloudWrite(async () => {
        const ok1 = await dbService.insertSensorReading(nextReading);
        const ok2 = await dbService.insertSimulationLog({
          farm_id: farm.farm_id,
          event_type: isAuto ? 'AUTO_STREAM_TICK' : 'SENSOR_TICK',
          title: `${isAuto ? 'Auto-stream' : 'Simulated'} ESP32 reading (${farm.device_id})`,
          payload: {
            N: nextReading.nitrogen,
            P: nextReading.phosphorus,
            K: nextReading.potassium,
            ph: nextReading.ph,
            moisture: nextReading.moisture,
            temperature: nextReading.temperature,
          },
        });
        return ok1 || ok2;
      });

      setSimulationLogs((prev) =>
        [
          {
            id: `simlog-${Date.now()}`,
            farm_id: farm.farm_id,
            event_type: (isAuto ? 'AUTO_STREAM_TICK' : 'SENSOR_TICK') as SimulationLogRecord['event_type'],
            title: `${isAuto ? 'Auto-stream' : 'Simulated'} ESP32 tick · Moisture ${nextReading.moisture}% · pH ${nextReading.ph.toFixed(1)}`,
            payload: {
              N: nextReading.nitrogen,
              P: nextReading.phosphorus,
              K: nextReading.potassium,
              ph: nextReading.ph,
              moisture: nextReading.moisture,
              temperature: nextReading.temperature,
            },
            created_at: now.toISOString(),
          },
          ...prev,
        ].slice(0, 30)
      );

      if (!isAuto) {
        addActivity({
          type: 'sensor',
          title: `Simulated reading from ${farm.device_id}`,
          title_ta: `${farm.device_id} புதிய மாதிரி அளவீடு`,
          detail: `Moisture ${nextReading.moisture}%, pH ${nextReading.ph.toFixed(1)}, NPK ${nextReading.nitrogen}/${nextReading.phosphorus}/${nextReading.potassium} mg/kg${supabaseStatus === 'connected' ? ' · Saved to Supabase' : ''}.`,
          detail_ta: `ஈரப்பதம் ${nextReading.moisture}%, pH ${nextReading.ph.toFixed(1)}, NPK ${nextReading.nitrogen}/${nextReading.phosphorus}/${nextReading.potassium} mg/kg.`,
        });
        showToast(
          supabaseStatus === 'connected'
            ? 'Simulated reading saved to Supabase!'
            : 'New simulated ESP32 reading generated',
          supabaseStatus === 'connected' ? 'success' : 'info'
        );
      }
    },
    [runCloudWrite, addActivity, supabaseStatus, showToast]
  );

  // Live Auto-Simulation Timer
  useEffect(() => {
    if (!autoSimEnabled) return;
    const id = window.setInterval(() => {
      simulateNewReading(true);
    }, Math.max(3, autoSimIntervalSec) * 1000);
    return () => window.clearInterval(id);
  }, [autoSimEnabled, autoSimIntervalSec, simulateNewReading]);

  const toggleAutoSim = () => {
    setAutoSimEnabled((prev) => {
      const next = !prev;
      showToast(
        next
          ? `Live ESP32 auto-simulation started (every ${autoSimIntervalSec}s)${supabaseStatus === 'connected' ? ' → saving to Supabase' : ''}`
          : 'Live auto-simulation paused',
        next ? 'success' : 'info'
      );
      return next;
    });
  };

  const syncAllDemoDataToSupabase = async () => {
    setIsSyncing(true);
    try {
      const res = await dbService.seedAllDemoData({
        farms,
        readings: Object.values(readingsByFarm),
        equipment: equipmentListings,
        bookings: bookingRequests,
        posts: forumPosts,
        activities,
        schemeProfile,
        savedSchemeIds,
      });
      if (res.ok) {
        setLastSyncedAt(new Date().toISOString());
        setSupabaseStatus('connected');
        showToast(`Synced ${res.syncedCount} records to Supabase!`, 'success');
      } else {
        showToast(res.error || 'Failed to sync data to Supabase', 'warn');
      }
      return res;
    } finally {
      setIsSyncing(false);
    }
  };

  const signInAsGuest = () => {
    setSession({
      isAuthenticated: true,
      mode: 'guest',
      displayName: 'Demo Viewer (Guest)',
      signedInAt: new Date().toISOString(),
    });
    setActivePage('overview');
  };

  const signInAsFarmer = (displayName: string, email?: string) => {
    const cleanName = displayName.trim() || 'Karthikeyan S.';
    setSession({
      isAuthenticated: true,
      mode: 'farmer',
      displayName: cleanName,
      email: email?.trim() || undefined,
      signedInAt: new Date().toISOString(),
    });
    setFarms((prev) =>
      prev.map((f) => {
        if (f.farm_id !== activeFarmId) return f;
        const nextFarm = { ...f, farmer_name: cleanName };
        void runCloudWrite(() => dbService.upsertFarm(nextFarm));
        return nextFarm;
      })
    );
    setActivePage('overview');
  };

  const signOut = () => {
    setAutoSimEnabled(false);
    setSession(null);
    setActivePage('overview');
  };

  const updateActiveFarm = (updated: Partial<Farm>) => {
    setFarms((prev) =>
      prev.map((f) => {
        if (f.farm_id !== activeFarm.farm_id) return f;
        const next = { ...f, ...updated };
        void runCloudWrite(() => dbService.upsertFarm(next));
        return next;
      })
    );
  };

  const saveRecommendation = (crop: CropRecommendation) => {
    const saved = { ...crop, saved_at: new Date().toISOString() };
    setSavedRecommendations((prev) => [saved, ...prev.filter((c) => c.crop_id !== crop.crop_id)]);
    void runCloudWrite(() => dbService.upsertCropPlan(activeFarm.farm_id, saved));
    addActivity({
      type: 'crop',
      title: `Saved crop plan: ${crop.crop_name}`,
      title_ta: `பயிர் திட்டம் சேமிக்கப்பட்டது: ${crop.crop_name_ta}`,
      detail: `Suitability ${crop.suitability_score}% (Rule-based prototype).`,
      detail_ta: `பொருத்த மதிப்பெண் ${crop.suitability_score}% (விதி-அடிப்படை).`,
    });
  };

  const removeSavedRecommendation = (cropId: string) => {
    setSavedRecommendations((prev) => prev.filter((c) => c.crop_id !== cropId));
    void runCloudWrite(() => dbService.deleteCropPlan(activeFarm.farm_id, cropId));
  };

  const updatePreferences = (updated: Partial<AppPreferences>) => {
    setPreferences((prev) => ({ ...prev, ...updated }));
  };

  const setLanguage = (language: Language) => {
    setPreferences((prev) => ({ ...prev, language }));
  };

  const toggleTheme = () => {
    setPreferences((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
    }));
  };

  const setTheme = (theme: ThemeMode) => {
    setPreferences((prev) => ({ ...prev, theme }));
  };

  const resetDemoState = () => {
    localStorage.removeItem(STORAGE_KEY);
    setAutoSimEnabled(false);
    setFarms(DEFAULT_FARMS);
    setActiveFarmId(DEFAULT_FARMS[0].farm_id);
    setReadingsByFarm(DEFAULT_SENSOR_READINGS);
    setExtra24hPoints({});
    setSavedRecommendations([]);
    setActivities(DEFAULT_ACTIVITY);
    setPreferences(DEFAULT_PREFERENCES);
    setEquipmentListings(DEFAULT_EQUIPMENT_LISTINGS);
    setBookingRequests(DEFAULT_BOOKING_REQUESTS);
    setForumPosts(DEFAULT_FORUM_POSTS);
    setSchemeProfile(DEFAULT_SCHEME_PROFILE);
    setSavedSchemeIds(['pm-kisan', 'shc']);
    setSelectedCalendarCrop('groundnut');
    setCompletedCalendarStages({ 'farm-erode-01:groundnut:land_prep': true });
    setSimulationLogs([]);
    setSimTickCount(0);
    showToast('Reset local prototype defaults', 'info');
  };

  const applySoilOcrReading = (data: {
    nitrogen: number;
    phosphorus: number;
    potassium: number;
    ph: number;
    moisture: number;
    lab_name: string;
    report?: SoilOcrResult;
  }) => {
    const now = new Date();
    const updated: SensorReading = {
      ...latestReading,
      id: `ocr-${Date.now()}`,
      timestamp: now.toISOString(),
      nitrogen: Math.round(data.nitrogen),
      phosphorus: Math.round(data.phosphorus),
      potassium: Math.round(data.potassium),
      ph: Number(data.ph.toFixed(2)),
      moisture: Math.round(data.moisture),
      source: 'DEMO_SIMULATED',
    };
    setReadingsByFarm((prev) => ({
      ...prev,
      [activeFarm.farm_id]: updated,
    }));
    void runCloudWrite(async () => {
      await dbService.insertSensorReading(updated);
      if (data.report) {
        await dbService.insertSoilOcrReport(activeFarm.farm_id, data.report);
      }
      return dbService.insertSimulationLog({
        farm_id: activeFarm.farm_id,
        event_type: 'SOIL_OCR',
        title: `Applied Soil Lab OCR values (${data.lab_name})`,
        payload: { N: updated.nitrogen, P: updated.phosphorus, K: updated.potassium, ph: updated.ph },
      });
    });
    addActivity({
      type: 'analysis',
      title: `Applied Soil Lab OCR values (${data.lab_name})`,
      title_ta: `மண் அறிக்கை OCR அளவுகள் சேர்க்கப்பட்டன`,
      detail: `N ${updated.nitrogen} / P ${updated.phosphorus} / K ${updated.potassium} mg/kg, pH ${updated.ph}, Moisture ${updated.moisture}%.`,
      detail_ta: `N ${updated.nitrogen} / P ${updated.phosphorus} / K ${updated.potassium} mg/kg, pH ${updated.ph}.`,
    });
  };

  const addEquipmentListing = (
    item: Omit<EquipmentListing, 'id' | 'rating' | 'trips_completed' | 'source' | 'booked_days_offset'>
  ) => {
    const newItem: EquipmentListing = {
      ...item,
      id: `eq-user-${Date.now()}`,
      rating: 5.0,
      trips_completed: 0,
      source: 'USER_LISTED',
      booked_days_offset: [],
    };
    setEquipmentListings((prev) => [newItem, ...prev]);
    void runCloudWrite(() => dbService.upsertEquipmentListing(newItem));
    addActivity({
      type: 'analysis',
      title: `Listed machinery for rent: ${item.name}`,
      title_ta: `வாடகைக்கு கருவி சேர்க்கப்பட்டது: ${item.name}`,
      detail: `${item.town}, ${item.district} · ₹${item.hourly_rate}/hr or ₹${item.daily_rate}/day.`,
      detail_ta: `${item.town}, ${item.district} · ₹${item.hourly_rate}/மணி.`,
    });
  };

  const createBookingRequest = (
    req: Omit<EquipmentBookingRequest, 'id' | 'status' | 'created_at'>
  ) => {
    const created: EquipmentBookingRequest = {
      ...req,
      id: `req-${Date.now()}`,
      status: 'requested',
      created_at: new Date().toISOString(),
    };
    setBookingRequests((prev) => [created, ...prev]);
    void runCloudWrite(() => dbService.upsertEquipmentBooking(created));
    addActivity({
      type: 'analysis',
      title: `Requested rental: ${req.equipment_name}`,
      title_ta: `கருவி வாடகை கோரிக்கை: ${req.equipment_name}`,
      detail: `${req.start_date} · ${req.duration_count} ${req.duration_unit} · Est. ₹${req.estimated_total.toLocaleString('en-IN')} (${req.crop_stage}).`,
      detail_ta: `${req.start_date} · ₹${req.estimated_total.toLocaleString('en-IN')}.`,
    });
  };

  const cancelBookingRequest = (bookingId: string) => {
    setBookingRequests((prev) =>
      prev.map((b) => (b.id === bookingId ? { ...b, status: 'cancelled' } : b))
    );
    void runCloudWrite(() => dbService.updateBookingStatus(bookingId, 'cancelled'));
  };

  const openEquipmentForStage = (
    stage: CropStageId,
    category: EquipmentCategory | 'all' = 'all'
  ) => {
    setPreselectedEquipmentStage(stage);
    setPreselectedEquipmentCategory(category);
    setActivePage('equipment');
  };

  const addForumPost = (
    post: Omit<ForumPost, 'id' | 'author_initials' | 'created_at' | 'helpful_count' | 'views' | 'replies'>
  ) => {
    const initials =
      post.author
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((s) => s[0]?.toUpperCase() || '')
        .join('') || 'FM';
    const created: ForumPost = {
      ...post,
      id: `post-${Date.now()}`,
      author_initials: initials,
      created_at: new Date().toISOString(),
      helpful_count: 1,
      user_marked_helpful: true,
      views: 1,
      replies: [],
    };
    setForumPosts((prev) => [created, ...prev]);
    void runCloudWrite(() => dbService.upsertForumPost(created));
    addActivity({
      type: 'analysis',
      title: `Posted in Community Forum: ${post.title}`,
      title_ta: `விவசாயிகள் மன்றத்தில் புதிய பதிவு`,
      detail: `${post.scope.toUpperCase()} · ${post.district}, ${post.state} (${post.category}).`,
      detail_ta: `${post.district}, ${post.state}.`,
    });
  };

  const addForumReply = (
    postId: string,
    reply: Omit<ForumReply, 'id' | 'created_at' | 'helpful_count'>
  ) => {
    const created: ForumReply = {
      ...reply,
      id: `rep-${Date.now()}`,
      created_at: new Date().toISOString(),
      helpful_count: 0,
    };
    setForumPosts((prev) =>
      prev.map((p) => (p.id === postId ? { ...p, replies: [...p.replies, created] } : p))
    );
    void runCloudWrite(() => dbService.insertForumReply(postId, created));
  };

  const togglePostHelpful = (postId: string) => {
    setForumPosts((prev) =>
      prev.map((p) => {
        if (p.id !== postId) return p;
        const next = !p.user_marked_helpful;
        const nextCount = Math.max(0, p.helpful_count + (next ? 1 : -1));
        void runCloudWrite(() => dbService.updatePostHelpful(postId, nextCount));
        return { ...p, user_marked_helpful: next, helpful_count: nextCount };
      })
    );
  };

  const toggleReplyHelpful = (postId: string, replyId: string) => {
    setForumPosts((prev) =>
      prev.map((p) => {
        if (p.id !== postId) return p;
        return {
          ...p,
          replies: p.replies.map((r) => {
            if (r.id !== replyId) return r;
            const next = !r.user_marked_helpful;
            const nextCount = Math.max(0, r.helpful_count + (next ? 1 : -1));
            void runCloudWrite(() => dbService.updateReplyHelpful(replyId, nextCount));
            return { ...r, user_marked_helpful: next, helpful_count: nextCount };
          }),
        };
      })
    );
  };

  const updateSchemeProfile = (updated: Partial<SchemeProfile>) => {
    setSchemeProfile((prev) => {
      const next = { ...prev, ...updated };
      void runCloudWrite(() => dbService.upsertSchemeProfile(next));
      return next;
    });
  };

  const toggleSavedScheme = (schemeId: string) => {
    setSavedSchemeIds((prev) => {
      const exists = prev.includes(schemeId);
      void runCloudWrite(() => dbService.setSavedScheme(schemeId, !exists));
      return exists ? prev.filter((id) => id !== schemeId) : [...prev, schemeId];
    });
  };

  const toggleCalendarStageDone = (key: string) => {
    setCompletedCalendarStages((prev) => {
      const nextVal = !prev[key];
      const [farmId, cropId, stageId] = key.split(':');
      if (farmId && cropId && stageId) {
        void runCloudWrite(() =>
          dbService.upsertCalendarStage(key, farmId, cropId, stageId, nextVal)
        );
      }
      return { ...prev, [key]: nextVal };
    });
  };

  return (
    <AgriSenseContext.Provider
      value={{
        session,
        signInAsGuest,
        signInAsFarmer,
        signOut,
        activePage,
        setActivePage,
        farms,
        activeFarm,
        setActiveFarmId,
        updateActiveFarm,
        latestReading,
        sensorHistory24h,
        sensorHistory7d,
        sensorHistory30d,
        simulateNewReading,
        autoSimEnabled,
        autoSimIntervalSec,
        toggleAutoSim,
        setAutoSimIntervalSec,
        simTickCount,
        simulationLogs,
        logSimulationEvent,
        supabaseStatus,
        supabaseMessage,
        supabaseUrlDisplay,
        lastSyncedAt,
        isSyncing,
        connectSupabase,
        disconnectSupabase,
        refreshFromSupabase,
        syncAllDemoDataToSupabase,
        weather,
        alerts,
        activities,
        addActivity,
        topCropRecommendations,
        savedRecommendations,
        saveRecommendation,
        removeSavedRecommendation,
        preferences,
        updatePreferences,
        setLanguage,
        toggleTheme,
        setTheme,
        systemHealth,
        globalSearchQuery,
        setGlobalSearchQuery,
        resetDemoState,
        cloudToast,
        dismissCloudToast,
        applySoilOcrReading,
        equipmentListings,
        addEquipmentListing,
        bookingRequests,
        createBookingRequest,
        cancelBookingRequest,
        preselectedEquipmentStage,
        setPreselectedEquipmentStage,
        preselectedEquipmentCategory,
        setPreselectedEquipmentCategory,
        openEquipmentForStage,
        forumPosts,
        addForumPost,
        addForumReply,
        togglePostHelpful,
        toggleReplyHelpful,
        schemeProfile,
        updateSchemeProfile,
        savedSchemeIds,
        toggleSavedScheme,
        selectedCalendarCrop,
        setSelectedCalendarCrop,
        completedCalendarStages,
        toggleCalendarStageDone,
        settingsTargetTab,
        setSettingsTargetTab,
      }}
    >
      {children}
    </AgriSenseContext.Provider>
  );
};

export function useAgriSense() {
  const ctx = useContext(AgriSenseContext);
  if (!ctx) throw new Error('useAgriSense must be used inside AgriSenseProvider');
  return ctx;
}
