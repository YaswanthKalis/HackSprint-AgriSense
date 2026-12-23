import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_ACTIVITY,
  DEFAULT_FARMS,
  DEFAULT_PREFERENCES,
  EMPTY_WEATHER,
  deriveConditionAlerts,
  sourceLabelForReading,
} from '../data/agrisenseData';
import {
  SupabaseConfig,
  fetchActivitiesFromSupabase,
  fetchBookingsFromSupabase,
  fetchFarmerPricesFromSupabase,
  fetchFarmsFromSupabase,
  fetchForumPostsFromSupabase,
  fetchSavedRecommendationsFromSupabase,
  fetchSensorReadingsFromSupabase,
  getDefaultSupabaseConfig,
  insertActivityToSupabase,
  insertFarmerPriceToSupabase,
  insertSensorLogToSupabase,
  insertUserLoginLogToSupabase,
  isSupabaseConfigured,
  removeSavedRecommendationFromSupabase,
  saveRecommendationToSupabase,
  saveSensorReadingToSupabase,
  saveSupabaseConfig,
  subscribeToSupabaseSensorReadings,
  upsertBookingToSupabase,
  upsertFarmToSupabase,
  upsertForumPostToSupabase,
  upsertUserToSupabase,
} from '../lib/supabaseClient';
import {
  DEFAULT_BOOKING_REQUESTS,
  DEFAULT_EQUIPMENT_LISTINGS,
  DEFAULT_FORUM_POSTS,
  DEFAULT_SCHEME_PROFILE,
} from '../data/agrisenseExtendedData';
import { recommendCrops } from '../engine/cropRecommender';
import { fetchWeatherDirect, parseJsonSafe } from '../lib/apiClient';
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
  MarketPriceEntry,
  NavPage,
  SchemeProfile,
  SensorHistoryPoint,
  SensorReading,
  SimulationLogRecord,
  SoilOcrResult,
  SoilType,
  ThemeMode,
  UserSession,
  WeatherData,
} from '../types/agrisense';

export interface SystemHealth {
  geminiConfigured: boolean;
  weatherApiConfigured: boolean;
  marketApiConfigured: boolean;
  hardwareIngestReady: boolean;
}

interface AgriSenseContextValue {
  session: UserSession | null;
  completeOnboarding: (params: {
    mode: 'guest' | 'farmer';
    location: string;
    displayName?: string;
    email?: string;
    soilType?: SoilType;
    areaAcres?: number;
  }) => void;
  signOut: () => void;
  activePage: NavPage;
  setActivePage: (page: NavPage) => void;
  // Seen navigation badges (clear after viewing!)
  seenNavBadges: Record<string, boolean>;
  markNavBadgeSeen: (page: NavPage) => void;
  // Farm & Location
  farms: Farm[];
  activeFarm: Farm;
  setActiveFarmId: (id: string) => void;
  updateActiveFarm: (updated: Partial<Farm>) => void;
  updateFarmLocation: (location: string) => Promise<void>;
  // Sensor & Manual Readings (NO Soil Temperature)
  latestReading: SensorReading | null;
  hasUserSoilData: boolean;
  sensorHistory24h: SensorHistoryPoint[];
  sensorHistory7d: SensorHistoryPoint[];
  sensorHistory30d: SensorHistoryPoint[];
  saveManualReading: (values: {
    nitrogen: number;
    phosphorus: number;
    potassium: number;
    ph: number;
    moisture: number;
  }) => void;
  clearCurrentReading: () => void;
  simulationLogs: SimulationLogRecord[];
  logSimulationEvent: (entry: Omit<SimulationLogRecord, 'created_at'>) => void;
  // Supabase & Mokxi / ESP32 Sensor Sync
  supabaseConfig: SupabaseConfig;
  updateSupabaseConfig: (next: SupabaseConfig) => Promise<void>;
  supabaseStatus: 'disconnected' | 'connecting' | 'connected' | 'error';
  supabaseError: string | null;
  lastSupabaseSyncAt: string | null;
  syncFromSupabase: (silent?: boolean) => Promise<void>;
  // Live Weather
  weather: WeatherData;
  refreshWeather: (overrideLocation?: string) => Promise<void>;
  // Notification System (Full trigger -> delivery -> unread/read flow)
  notifications: AlertItem[];
  unreadNotificationCount: number;
  alerts: AlertItem[]; // alias for notifications (backwards-compatible)
  pushNotification: (
    item: Omit<AlertItem, 'id' | 'timestamp' | 'read'> & { id?: string; showToast?: boolean }
  ) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  dismissNotification: (id: string) => void;
  // Activity
  activities: ActivityLog[];
  addActivity: (log: Omit<ActivityLog, 'id' | 'timestamp'>) => void;
  // Crop Recommendations (only when sufficient input data exists!)
  topCropRecommendations: CropRecommendation[];
  savedRecommendations: CropRecommendation[];
  saveRecommendation: (crop: CropRecommendation) => void;
  removeSavedRecommendation: (cropId: string) => void;
  // Farmer-entered local market prices
  farmerMarketPrices: MarketPriceEntry[];
  addFarmerMarketPrice: (entry: {
    crop_name: string;
    crop_name_ta?: string;
    variety: string;
    market_name: string;
    district: string;
    price_per_quintal: number;
    price_date: string;
  }) => void;
  // Preferences & UI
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
  appToast: { text: string; tone: 'success' | 'info' | 'warn' } | null;
  showToast: (text: string, tone?: 'success' | 'info' | 'warn') => void;
  dismissToast: () => void;
  // Voice Assistant Drawer
  voiceDrawerOpen: boolean;
  setVoiceDrawerOpen: (open: boolean) => void;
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
  // Settings navigation tab
  settingsTargetTab: 'profile' | 'sensors' | 'preferences';
  setSettingsTargetTab: (tab: 'profile' | 'sensors' | 'preferences') => void;
  // Report timestamp tracking
  lastReportGeneratedAt: string | null;
  setLastReportGeneratedAt: (iso: string | null) => void;
}

const STORAGE_KEY = 'agrisense_app_state_v3';
const TAB_SESSION_KEY = 'agrisense_tab_session_v1';

const AgriSenseContext = createContext<AgriSenseContextValue | null>(null);

function loadPersistedState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function loadTabSession() {
  try {
    const raw = sessionStorage.getItem(TAB_SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function sanitizeDistrict(location: string): string {
  const parts = location
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length >= 2) {
    // e.g. "Rasipuram, Namakkal, TN" -> "Namakkal", "Namakkal, Tamil Nadu" -> "Namakkal"
    const second = parts[1];
    if (second.toLowerCase() === 'tamil nadu' || second.toLowerCase() === 'tn' || second.toLowerCase() === 'india') {
      return parts[0];
    }
    return second;
  }
  return parts[0] || 'Namakkal';
}

export const AgriSenseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const persisted = useMemo(() => loadPersistedState(), []);
  const tabSession = useMemo(() => loadTabSession(), []);

  // Keep user logged in across page refreshes (sessionStorage), while new tabs/visits start fresh
  const [session, setSession] = useState<UserSession | null>(tabSession?.session ?? null);
  const [activePage, setActivePageRaw] = useState<NavPage>('overview');
  const [settingsTargetTab, setSettingsTargetTab] = useState<'profile' | 'sensors' | 'preferences'>('profile');
  const [seenNavBadges, setSeenNavBadges] = useState<Record<string, boolean>>(
    persisted?.seenNavBadges ?? {}
  );
  const [farms, setFarms] = useState<Farm[]>(tabSession?.farms ?? DEFAULT_FARMS);
  const [activeFarmId, setActiveFarmId] = useState<string>(
    tabSession?.activeFarmId ?? DEFAULT_FARMS[0].farm_id
  );
  // Start with NULL reading until user manually enters values, applies OCR, or new sensor data arrives
  const [readingsByFarm, setReadingsByFarm] = useState<Record<string, SensorReading | null>>(
    tabSession?.readingsByFarm ?? {}
  );
  const [extra24hPoints, setExtra24hPoints] = useState<Record<string, SensorHistoryPoint[]>>(
    tabSession?.extra24hPoints ?? {}
  );
  const [savedRecommendations, setSavedRecommendations] = useState<CropRecommendation[]>(
    persisted?.savedRecommendations ?? []
  );
  const [farmerMarketPrices, setFarmerMarketPrices] = useState<MarketPriceEntry[]>(
    persisted?.farmerMarketPrices ?? []
  );
  const [activities, setActivities] = useState<ActivityLog[]>(
    persisted?.activities ?? DEFAULT_ACTIVITY
  );
  const [notifications, setNotifications] = useState<AlertItem[]>(
    persisted?.notifications ?? []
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
    persisted?.savedSchemeIds ?? []
  );
  const [selectedCalendarCrop, setSelectedCalendarCrop] = useState<string>(
    persisted?.selectedCalendarCrop ?? 'groundnut'
  );
  const [completedCalendarStages, setCompletedCalendarStages] = useState<Record<string, boolean>>(
    persisted?.completedCalendarStages ?? {}
  );

  // Sensor & Input event logs (no auto-simulation)
  const [simulationLogs, setSimulationLogs] = useState<SimulationLogRecord[]>(
    persisted?.simulationLogs ?? []
  );

  // Supabase connection & live sensor sync state
  const [supabaseConfig, setSupabaseConfigState] = useState<SupabaseConfig>(() =>
    getDefaultSupabaseConfig()
  );
  const [supabaseStatus, setSupabaseStatus] = useState<
    'disconnected' | 'connecting' | 'connected' | 'error'
  >(() => (isSupabaseConfigured(getDefaultSupabaseConfig()) ? 'connecting' : 'disconnected'));
  const [supabaseError, setSupabaseError] = useState<string | null>(null);
  const [lastSupabaseSyncAt, setLastSupabaseSyncAt] = useState<string | null>(null);

  // Weather state (always fetched live for farmer's location)
  const [weatherByFarm, setWeatherByFarm] = useState<Record<string, WeatherData>>({});

  // Global Voice Assistant drawer state
  const [voiceDrawerOpen, setVoiceDrawerOpen] = useState(false);

  // Last report generated timestamp
  const [lastReportGeneratedAt, setLastReportGeneratedAt] = useState<string | null>(
    persisted?.lastReportGeneratedAt ?? null
  );

  // Toast state
  const [appToast, setAppToast] = useState<{ text: string; tone: 'success' | 'info' | 'warn' } | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((text: string, tone: 'success' | 'info' | 'warn' = 'info') => {
    setAppToast({ text, tone });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setAppToast(null), 4000);
  }, []);

  const dismissToast = useCallback(() => setAppToast(null), []);

  const [systemHealth, setSystemHealth] = useState<SystemHealth>({
    geminiConfigured: false,
    weatherApiConfigured: true,
    marketApiConfigured: false,
    hardwareIngestReady: true,
  });

  // Sync Tailwind dark mode class
  useEffect(() => {
    document.documentElement.classList.toggle('dark', preferences.theme === 'dark');
  }, [preferences.theme]);

  // Check backend health
  useEffect(() => {
    fetch('/api/health')
      .then((res) => (res.ok ? parseJsonSafe<any>(res) : null))
      .then((data) => {
        if (data) {
          setSystemHealth({
            geminiConfigured: Boolean(data.geminiConfigured),
            weatherApiConfigured: Boolean(data.weatherApiConfigured),
            marketApiConfigured: Boolean(data.marketApiConfigured),
            hardwareIngestReady: Boolean(data.hardwareIngestReady),
          });
        }
      })
      .catch(() => {});
  }, []);

  // Persist active tab session in sessionStorage so page refresh keeps user logged in
  useEffect(() => {
    try {
      if (!session) {
        sessionStorage.removeItem(TAB_SESSION_KEY);
      } else {
        sessionStorage.setItem(
          TAB_SESSION_KEY,
          JSON.stringify({
            session,
            farms,
            activeFarmId,
            readingsByFarm,
            extra24hPoints,
          })
        );
      }
    } catch {
      // Ignore quota errors
    }
  }, [session, farms, activeFarmId, readingsByFarm, extra24hPoints]);

  // Persist app state cleanly
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          seenNavBadges,
          savedRecommendations,
          farmerMarketPrices,
          activities: activities.slice(0, 30),
          notifications: notifications.slice(0, 40),
          preferences,
          equipmentListings,
          bookingRequests,
          forumPosts,
          schemeProfile,
          savedSchemeIds,
          selectedCalendarCrop,
          completedCalendarStages,
          simulationLogs: simulationLogs.slice(0, 30),
          lastReportGeneratedAt,
        })
      );
    } catch {
      // Ignore quota errors
    }
  }, [
    session,
    seenNavBadges,
    farms,
    activeFarmId,
    readingsByFarm,
    extra24hPoints,
    savedRecommendations,
    farmerMarketPrices,
    activities,
    notifications,
    preferences,
    equipmentListings,
    bookingRequests,
    forumPosts,
    schemeProfile,
    savedSchemeIds,
    selectedCalendarCrop,
    completedCalendarStages,
    simulationLogs,
    lastReportGeneratedAt,
  ]);

  const markNavBadgeSeen = useCallback((page: NavPage) => {
    setSeenNavBadges((prev) => (prev[page] ? prev : { ...prev, [page]: true }));
  }, []);

  const setActivePage = useCallback(
    (page: NavPage) => {
      setActivePageRaw(page);
      // Clear NEW badge permanently once farmer visits the section
      if (page === 'equipment' || page === 'forum') {
        markNavBadgeSeen(page);
      }
    },
    [markNavBadgeSeen]
  );

  const activeFarm = useMemo(
    () => farms.find((f) => f.farm_id === activeFarmId) ?? farms[0],
    [farms, activeFarmId]
  );

  const latestReading: SensorReading | null = useMemo(
    () => readingsByFarm[activeFarm.farm_id] ?? null,
    [readingsByFarm, activeFarm.farm_id]
  );

  const hasUserSoilData = latestReading !== null;

  const weather: WeatherData = useMemo(() => {
    return weatherByFarm[activeFarm.farm_id] ?? EMPTY_WEATHER(activeFarm.farm_id, activeFarm.location);
  }, [weatherByFarm, activeFarm.farm_id, activeFarm.location]);

  // Notification delivery & read/unread management
  const pushNotification = useCallback(
    (item: Omit<AlertItem, 'id' | 'timestamp' | 'read'> & { id?: string; showToast?: boolean }) => {
      const id = item.id ?? `notif-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      const entry: AlertItem = {
        id,
        severity: item.severity,
        category: item.category ?? 'system',
        title: item.title,
        title_ta: item.title_ta,
        description: item.description,
        description_ta: item.description_ta,
        target_page: item.target_page,
        timestamp: new Date().toISOString(),
        read: false,
      };
      setNotifications((prev) => {
        // Avoid duplicating an identical alert ID that was already delivered; update unread only if content changed
        const existing = prev.find((n) => n.id === id);
        if (existing) {
          if (existing.description === entry.description && existing.title === entry.title) {
            return prev; // preserve user's read status!
          }
          return [entry, ...prev.filter((n) => n.id !== id)].slice(0, 40);
        }
        return [entry, ...prev].slice(0, 40);
      });
      if (item.showToast !== false) {
        showToast(
          preferences.language === 'ta' ? item.title_ta : item.title,
          item.severity === 'danger' || item.severity === 'warning' ? 'warn' : item.severity === 'success' ? 'success' : 'info'
        );
      }
    },
    [showToast, preferences.language]
  );

  const markNotificationRead = useCallback((id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }, []);

  const dismissNotification = useCallback((id: string) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  }, []);

  const unreadNotificationCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  // Sync live condition alerts into notification inbox WITHOUT wiping read status or disappearing silently
  const derivedConditions = useMemo(
    () => deriveConditionAlerts(latestReading, weather, preferences),
    [latestReading, weather, preferences]
  );

  useEffect(() => {
    if (derivedConditions.length === 0) return;
    setNotifications((prev) => {
      let changed = false;
      const next = [...prev];
      derivedConditions.forEach((cond) => {
        const idx = next.findIndex((n) => n.id === cond.id);
        if (idx === -1) {
          next.unshift({ ...cond, read: false });
          changed = true;
        }
        // If already exists, keep it & preserve its read status so notifications don't disappear or pop back unread!
      });
      return changed ? next.slice(0, 40) : prev;
    });
  }, [derivedConditions]);

  // Fetch live weather for active farm's location
  const refreshWeather = useCallback(
    async (overrideLocation?: string) => {
      const targetLocation = (overrideLocation ?? activeFarm.location).trim();
      const farmId = activeFarm.farm_id;
      if (!targetLocation) {
        setWeatherByFarm((prev) => ({
          ...prev,
          [farmId]: EMPTY_WEATHER(farmId, ''),
        }));
        return;
      }

      setWeatherByFarm((prev) => ({
        ...prev,
        [farmId]: {
          ...EMPTY_WEATHER(farmId, targetLocation),
          status: 'loading',
          error: undefined,
        },
      }));

      try {
        let data: any = null;
        try {
          const res = await fetch(`/api/weather?location=${encodeURIComponent(targetLocation)}`);
          if (res.ok) {
            data = await parseJsonSafe<any>(res);
          }
        } catch {
          data = null;
        }

        // Direct browser fallback to Open-Meteo when running on static hosting (e.g. Vercel)
        if (!data || data.source !== 'LIVE_OPEN_METEO') {
          data = await fetchWeatherDirect(targetLocation);
        }

        if (!data || data.source !== 'LIVE_OPEN_METEO') {
          setWeatherByFarm((prev) => ({
            ...prev,
            [farmId]: {
              ...EMPTY_WEATHER(farmId, targetLocation),
              status: 'unavailable',
              error:
                data?.error ||
                `Could not find live weather for "${targetLocation}". Try entering your district or nearest town (for example, "Namakkal, Tamil Nadu").`,
            },
          }));
          return;
        }

        setWeatherByFarm((prev) => ({
          ...prev,
          [farmId]: {
            farm_id: farmId,
            location: targetLocation,
            resolved_name: data.resolved_name || targetLocation,
            source: 'LIVE_OPEN_METEO',
            status: 'loaded',
            updated_at: data.updated_at || new Date().toISOString(),
            temperature: data.temperature,
            humidity: data.humidity,
            rainfall_probability: data.rainfall_probability,
            wind_speed: data.wind_speed,
            condition: data.condition,
            condition_ta: data.condition_ta,
            forecast: Array.isArray(data.forecast) ? data.forecast : [],
          },
        }));
      } catch {
        setWeatherByFarm((prev) => ({
          ...prev,
          [farmId]: {
            ...EMPTY_WEATHER(farmId, targetLocation),
            status: 'unavailable',
            error: 'Unable to reach weather service right now. Please check your internet connection.',
          },
        }));
      }
    },
    [activeFarm.farm_id, activeFarm.location]
  );

  // Automatically fetch live weather whenever the user's location changes
  useEffect(() => {
    if (!session?.isAuthenticated) return;
    if (!activeFarm.location.trim()) return;
    void refreshWeather(activeFarm.location);
  }, [session?.isAuthenticated, activeFarm.farm_id, activeFarm.location, refreshWeather]);

  // Real recorded sensor/manual history only (no fabricated/simulated data)
  const sensorHistory24h = useMemo(() => {
    const pts = extra24hPoints[activeFarm.farm_id] ?? [];
    const cutoff = Date.now() - 24 * 60 * 60 * 1000;
    return pts.filter((p) => new Date(p.timestamp).getTime() >= cutoff).slice(-24);
  }, [extra24hPoints, activeFarm.farm_id]);

  const sensorHistory7d = useMemo(() => {
    const pts = extra24hPoints[activeFarm.farm_id] ?? [];
    const cutoff = Date.now() - 7 * 24 * 60 * 60 * 1000;
    return pts.filter((p) => new Date(p.timestamp).getTime() >= cutoff).slice(-50);
  }, [extra24hPoints, activeFarm.farm_id]);

  const sensorHistory30d = useMemo(() => {
    const pts = extra24hPoints[activeFarm.farm_id] ?? [];
    const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000;
    return pts.filter((p) => new Date(p.timestamp).getTime() >= cutoff).slice(-100);
  }, [extra24hPoints, activeFarm.farm_id]);

  // Crop recommendations strictly only when soil data is provided
  const topCropRecommendations = useMemo(() => {
    if (!latestReading) return [];
    return recommendCrops(
      {
        nitrogen: latestReading.nitrogen,
        phosphorus: latestReading.phosphorus,
        potassium: latestReading.potassium,
        ph: latestReading.ph,
        moisture: latestReading.moisture,
        humidity: weather.status === 'loaded' ? weather.humidity : undefined,
        soil_type: activeFarm.soil_type,
        location: activeFarm.location,
      },
      5
    );
  }, [latestReading, weather.status, weather.humidity, activeFarm.soil_type, activeFarm.location]);

  const addActivity = useCallback(
    (log: Omit<ActivityLog, 'id' | 'timestamp'>) => {
      const newItem: ActivityLog = {
        ...log,
        id: `act-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        timestamp: new Date().toISOString(),
      };
      setActivities((prev) => [newItem, ...prev].slice(0, 30));
      void insertActivityToSupabase(supabaseConfig, activeFarm.farm_id, newItem);
    },
    [supabaseConfig, activeFarm.farm_id]
  );

  const logSimulationEvent = useCallback(
    (entry: Omit<SimulationLogRecord, 'created_at'>) => {
      const id = `log-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
      const createdAt = new Date().toISOString();
      const full: SimulationLogRecord = {
        ...entry,
        id,
        created_at: createdAt,
      };
      setSimulationLogs((prev) => [full, ...prev].slice(0, 30));
      void insertSensorLogToSupabase(supabaseConfig, {
        id,
        user_id: session?.email || session?.displayName || 'anonymous',
        farm_id: entry.farm_id,
        device_id: activeFarmRef.current.device_id,
        event_type: entry.event_type,
        title: entry.title,
        payload: entry.payload,
        created_at: createdAt,
      });
    },
    [supabaseConfig, session?.email, session?.displayName]
  );

  // Manual soil reading entry (works independently and syncs to Supabase when configured)
  const saveManualReading = useCallback(
    (values: {
      nitrogen: number;
      phosphorus: number;
      potassium: number;
      ph: number;
      moisture: number;
    }) => {
      const now = new Date();
      const reading: SensorReading = {
        id: `manual-${Date.now()}`,
        device_id: 'MANUAL-ENTRY',
        farm_id: activeFarm.farm_id,
        timestamp: now.toISOString(),
        nitrogen: Math.max(0, Math.round(values.nitrogen * 10) / 10),
        phosphorus: Math.max(0, Math.round(values.phosphorus * 10) / 10),
        potassium: Math.max(0, Math.round(values.potassium * 10) / 10),
        ph: Math.max(2, Math.min(11, Number(values.ph.toFixed(2)))),
        moisture: Math.max(0, Math.min(100, Math.round(values.moisture * 10) / 10)),
        source: 'MANUAL',
      };

      setReadingsByFarm((prev) => ({ ...prev, [activeFarm.farm_id]: reading }));
      setFarms((prev) =>
        prev.map((f) =>
          f.farm_id === activeFarm.farm_id
            ? { ...f, sensor_mode: 'MANUAL_ONLY', connection_status: 'MANUAL_READY' }
            : f
        )
      );

      const point: SensorHistoryPoint = {
        label: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        timestamp: now.toISOString(),
        nitrogen: reading.nitrogen,
        phosphorus: reading.phosphorus,
        potassium: reading.potassium,
        ph: reading.ph,
        moisture: reading.moisture,
        source: 'MANUAL',
      };
      setExtra24hPoints((prev) => ({
        ...prev,
        [activeFarm.farm_id]: [...(prev[activeFarm.farm_id] ?? []), point].slice(-100),
      }));

      logSimulationEvent({
        farm_id: activeFarm.farm_id,
        event_type: 'MANUAL_ENTRY',
        title: `Manual soil input · N:${reading.nitrogen} P:${reading.phosphorus} K:${reading.potassium} · Moisture ${reading.moisture}%`,
        payload: { ...values, source: 'MANUAL' },
      });

      void saveSensorReadingToSupabase(supabaseConfig, reading);

      addActivity({
        type: 'sensor',
        title: 'Saved manual soil parameters',
        title_ta: 'கைமுறை மண் அளவுகள் சேமிக்கப்பட்டன',
        detail: `N ${reading.nitrogen}, P ${reading.phosphorus}, K ${reading.potassium} mg/kg, pH ${reading.ph}, Moisture ${reading.moisture}% (Manually Entered).`,
        detail_ta: `N ${reading.nitrogen}, P ${reading.phosphorus}, K ${reading.potassium} mg/kg, pH ${reading.ph}, ஈரப்பதம் ${reading.moisture}%.`,
      });

      pushNotification({
        id: `notif-manual-${Date.now()}`,
        severity: 'success',
        category: 'sensor',
        title: 'Manual soil values saved',
        title_ta: 'கைமுறை மண் மதிப்புகள் சேமிக்கப்பட்டன',
        description: `Recorded N: ${reading.nitrogen}, P: ${reading.phosphorus}, K: ${reading.potassium}, pH: ${reading.ph}, Moisture: ${reading.moisture}% as Manually Entered data.`,
        description_ta: `கைமுறை உள்ளீடு சேமிக்கப்பட்டது: N:${reading.nitrogen}, P:${reading.phosphorus}, K:${reading.potassium}, ஈரப்பதம்:${reading.moisture}%.`,
        target_page: 'soil',
      });
    },
    [activeFarm.farm_id, addActivity, logSimulationEvent, pushNotification, supabaseConfig]
  );

  const clearCurrentReading = useCallback(() => {
    setReadingsByFarm((prev) => {
      const next = { ...prev };
      delete next[activeFarm.farm_id];
      return next;
    });
    setExtra24hPoints((prev) => ({ ...prev, [activeFarm.farm_id]: [] }));
    showToast('Cleared active soil readings', 'info');
  }, [activeFarm.farm_id, showToast]);

  const latestReadingRef = useRef(latestReading);
  latestReadingRef.current = latestReading;
  const activeFarmRef = useRef(activeFarm);
  activeFarmRef.current = activeFarm;
  const sessionRef = useRef(session);
  sessionRef.current = session;

  const ingestIncomingSensorReading = useCallback(
    (incoming: SensorReading, showNotification = false) => {
      const farmId = activeFarmRef.current.farm_id;
      const normalized: SensorReading = { ...incoming, farm_id: farmId };

      setReadingsByFarm((prev) => {
        const cur = prev[farmId];
        if (cur && new Date(cur.timestamp).getTime() > new Date(normalized.timestamp).getTime()) {
          return prev;
        }
        return { ...prev, [farmId]: normalized };
      });

      if (normalized.source === 'HARDWARE_ESP32') {
        setFarms((prev) =>
          prev.map((f) =>
            f.farm_id === farmId
              ? { ...f, sensor_mode: 'LIVE_HARDWARE', connection_status: 'LIVE_CONNECTED' }
              : f
          )
        );
      }

      const d = new Date(normalized.timestamp);
      const pt: SensorHistoryPoint = {
        label: d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        timestamp: normalized.timestamp,
        nitrogen: normalized.nitrogen,
        phosphorus: normalized.phosphorus,
        potassium: normalized.potassium,
        ph: normalized.ph,
        moisture: normalized.moisture,
        source: normalized.source,
      };

      setExtra24hPoints((prev) => {
        const existing = prev[farmId] ?? [];
        if (existing.some((p) => p.timestamp === pt.timestamp)) return prev;
        const merged = [...existing, pt]
          .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())
          .slice(-100);
        return { ...prev, [farmId]: merged };
      });

      if (showNotification) {
        logSimulationEvent({
          farm_id: farmId,
          event_type: 'HARDWARE_READING',
          title: `Live sensor reading (${normalized.device_id}) · N:${normalized.nitrogen} P:${normalized.phosphorus} K:${normalized.potassium} · Moisture ${normalized.moisture}%`,
          payload: { ...normalized },
        });
        showToast(`New sensor reading from ${normalized.device_id}`, 'success');
      }
    },
    [logSimulationEvent, showToast]
  );

  const syncFromSupabase = useCallback(
    async (silent = false, overrideConfig?: SupabaseConfig, overrideDeviceId?: string) => {
      const cfg = overrideConfig ?? supabaseConfig;
      if (!isSupabaseConfigured(cfg)) {
        setSupabaseStatus('disconnected');
        setSupabaseError(null);
        return;
      }

      if (!silent) setSupabaseStatus('connecting');
      const farm = activeFarmRef.current;
      const targetDeviceId = (overrideDeviceId ?? farm.device_id).trim();

      const { readings, error } = await fetchSensorReadingsFromSupabase(
        cfg,
        farm.farm_id,
        targetDeviceId,
        60
      );

      if (error) {
        setSupabaseStatus('error');
        setSupabaseError(error);
        if (!silent) showToast(`Supabase sync error: ${error}`, 'warn');
        return;
      }

      setSupabaseStatus('connected');
      setSupabaseError(null);
      setLastSupabaseSyncAt(new Date().toISOString());

      const activeSession = sessionRef.current;
      const sessionStartMs = activeSession?.signedInAt
        ? new Date(activeSession.signedInAt).getTime()
        : Number.MAX_SAFE_INTEGER;

      // Only display readings recorded AFTER the user logged in (when sensor data changes)
      const relevantReadings = activeSession?.isAuthenticated
        ? readings.filter((r) => new Date(r.timestamp).getTime() >= sessionStartMs)
        : [];

      if (relevantReadings.length > 0) {
        const newest = relevantReadings[0];
        setReadingsByFarm((prev) => {
          const cur = prev[farm.farm_id];
          if (cur && new Date(cur.timestamp).getTime() > new Date(newest.timestamp).getTime()) {
            return prev;
          }
          return { ...prev, [farm.farm_id]: newest };
        });

        const points: SensorHistoryPoint[] = [...relevantReadings]
          .reverse()
          .map((r) => ({
            label: new Date(r.timestamp).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit',
            }),
            timestamp: r.timestamp,
            nitrogen: r.nitrogen,
            phosphorus: r.phosphorus,
            potassium: r.potassium,
            ph: r.ph,
            moisture: r.moisture,
            source: r.source,
          }));

        setExtra24hPoints((prev) => {
          const existing = prev[farm.farm_id] ?? [];
          const byTs = new Map<string, SensorHistoryPoint>();
          for (const p of [...existing, ...points]) {
            byTs.set(p.timestamp, p);
          }
          const merged = Array.from(byTs.values())
            .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())
            .slice(-100);
          return { ...prev, [farm.farm_id]: merged };
        });

        if (newest.source === 'HARDWARE_ESP32') {
          setFarms((prev) =>
            prev.map((f) =>
              f.farm_id === farm.farm_id
                ? { ...f, sensor_mode: 'LIVE_HARDWARE', connection_status: 'LIVE_CONNECTED' }
                : f
            )
          );
        }
      }

      // Sync shared app tables if present in Supabase (do not overwrite active user's farm/device_id)
      const [remotePosts, remoteBookings, remotePrices, remoteActs] =
        await Promise.all([
          fetchForumPostsFromSupabase(cfg),
          fetchBookingsFromSupabase(cfg),
          fetchFarmerPricesFromSupabase(cfg),
          fetchActivitiesFromSupabase(cfg),
        ]);

      if (remotePosts && remotePosts.length > 0) setForumPosts(remotePosts);
      if (remoteBookings && remoteBookings.length > 0) setBookingRequests(remoteBookings);
      if (remotePrices && remotePrices.length > 0) setFarmerMarketPrices(remotePrices);
      if (remoteActs && remoteActs.length > 0) setActivities(remoteActs);

      if (!silent) {
        logSimulationEvent({
          farm_id: farm.farm_id,
          event_type: 'SUPABASE_SYNC',
          title: `Synced ${readings.length} reading(s) from Supabase (${cfg.sensorTable})`,
          payload: { count: readings.length, table: cfg.sensorTable },
        });
        showToast(
          readings.length > 0
            ? `Synced ${readings.length} reading(s) from Supabase`
            : 'Connected to Supabase (no sensor rows yet)',
          'success'
        );
      }
    },
    [supabaseConfig, logSimulationEvent, showToast]
  );

  const updateSupabaseConfig = useCallback(
    async (next: SupabaseConfig) => {
      const saved = saveSupabaseConfig(next);
      setSupabaseConfigState(saved);
      await syncFromSupabase(false, saved);
    },
    [syncFromSupabase]
  );

  // Initial Supabase sync, Realtime subscription, and 10s polling fallback
  useEffect(() => {
    if (!isSupabaseConfigured(supabaseConfig)) {
      setSupabaseStatus('disconnected');
      return;
    }

    void syncFromSupabase(true);

    const unsubscribe = subscribeToSupabaseSensorReadings(
      supabaseConfig,
      activeFarmRef.current.farm_id,
      () => activeFarmRef.current.device_id,
      (reading) => {
        const activeSession = sessionRef.current;
        if (!activeSession?.isAuthenticated) return;
        const sessionStartMs = new Date(activeSession.signedInAt).getTime();
        if (new Date(reading.timestamp).getTime() < sessionStartMs) return;
        ingestIncomingSensorReading(reading, true);
        setLastSupabaseSyncAt(new Date().toISOString());
      }
    );

    const pollId = window.setInterval(() => {
      void syncFromSupabase(true);
    }, 10000);

    return () => {
      unsubscribe();
      window.clearInterval(pollId);
    };
  }, [supabaseConfig, syncFromSupabase, ingestIncomingSensorReading]);

  // First-step location onboarding
  const completeOnboarding = useCallback(
    (params: {
      mode: 'guest' | 'farmer';
      location: string;
      displayName?: string;
      email?: string;
      soilType?: SoilType;
      areaAcres?: number;
    }) => {
      const cleanLoc = params.location.trim();
      const cleanName = params.displayName?.trim() || '';
      const cleanEmail = params.email?.trim() || undefined;
      const displayName = cleanName || (params.mode === 'guest' ? 'Farmer Guest' : 'Farmer');
      const district = sanitizeDistrict(cleanLoc);
      const userId = cleanEmail || `${params.mode}-${displayName.toLowerCase().replace(/\s+/g, '-')}`;

      // Clear previous user's sensor readings, logs, and notifications so new user starts empty
      setReadingsByFarm({});
      setExtra24hPoints({});
      setSimulationLogs([]);
      setNotifications([]);
      setSavedRecommendations([]);
      setActivities(DEFAULT_ACTIVITY);
      setLastReportGeneratedAt(null);

      setSession({
        isAuthenticated: true,
        mode: params.mode,
        displayName,
        location: cleanLoc,
        email: cleanEmail,
        signedInAt: new Date().toISOString(),
      });

      const defaultDevice = 'agrisense-esp32-01';
      setFarms((prev) =>
        prev.map((f, idx) =>
          idx === 0 || f.farm_id === activeFarmId
            ? {
                ...f,
                farmer_name: cleanName,
                location: cleanLoc,
                district,
                state: cleanLoc.toLowerCase().includes('karnataka')
                  ? 'Karnataka'
                  : cleanLoc.toLowerCase().includes('kerala')
                  ? 'Kerala'
                  : cleanLoc.toLowerCase().includes('andhra')
                  ? 'Andhra Pradesh'
                  : cleanLoc.toLowerCase().includes('telangana')
                  ? 'Telangana'
                  : 'Tamil Nadu',
                soil_type: params.soilType ?? f.soil_type,
                area_acres: params.areaAcres && params.areaAcres > 0 ? params.areaAcres : f.area_acres,
                device_id: defaultDevice,
                sensor_mode: 'MANUAL_ONLY',
                connection_status: 'MANUAL_READY',
              }
            : f
        )
      );

      void upsertUserToSupabase(supabaseConfig, {
        user_id: userId,
        display_name: displayName,
        email: cleanEmail,
        mode: params.mode,
        location: cleanLoc,
        farm_id: activeFarmId,
        device_id: defaultDevice,
      });
      void insertUserLoginLogToSupabase(supabaseConfig, {
        user_id: userId,
        display_name: displayName,
        email: cleanEmail,
        mode: params.mode,
        location: cleanLoc,
        device_id: defaultDevice,
        event: 'SIGN_IN',
      });

      if (params.areaAcres && params.areaAcres > 0) {
        setSchemeProfile((prev) => ({ ...prev, land_acres: params.areaAcres! }));
      }

      setActivePageRaw('overview');

      pushNotification({
        id: 'notif-welcome-setup',
        severity: 'success',
        category: 'system',
        title: `Location set to ${cleanLoc}`,
        title_ta: `இருப்பிடம் ${cleanLoc} என அமைக்கப்பட்டது`,
        description: 'Live weather is being fetched for your location. Enter your NPK & moisture values or connect your Supabase Mokxi/ESP32 sensor in Settings.',
        description_ta: 'உங்கள் இடத்திற்கான நேரடி வானிலை பெறப்படுகிறது. மண் அளவுகளை உள்ளிடவும் அல்லது சென்சாரை இணைக்கவும்.',
        target_page: 'soil',
      });
    },
    [activeFarmId, pushNotification]
  );

  const signOut = useCallback(() => {
    if (session) {
      const userId =
        session.email || `${session.mode}-${session.displayName.toLowerCase().replace(/\s+/g, '-')}`;
      void insertUserLoginLogToSupabase(supabaseConfig, {
        user_id: userId,
        display_name: session.displayName,
        email: session.email,
        mode: session.mode,
        location: activeFarm.location || session.location || '',
        device_id: activeFarm.device_id,
        event: 'SIGN_OUT',
      });
    }
    setReadingsByFarm({});
    setExtra24hPoints({});
    setSimulationLogs([]);
    setNotifications([]);
    setSavedRecommendations([]);
    setActivities(DEFAULT_ACTIVITY);
    setLastReportGeneratedAt(null);
    setFarms(DEFAULT_FARMS);
    setActiveFarmId(DEFAULT_FARMS[0].farm_id);
    setSession(null);
    setActivePageRaw('overview');
  }, [session, supabaseConfig, activeFarm.location, activeFarm.device_id]);

  const updateActiveFarm = useCallback(
    (updated: Partial<Farm>) => {
      const deviceChanged =
        updated.device_id !== undefined && updated.device_id.trim() !== activeFarm.device_id;

      setFarms((prev) =>
        prev.map((f) => {
          if (f.farm_id !== activeFarm.farm_id) return f;
          const next = { ...f, ...updated };
          if (updated.location !== undefined) {
            next.district = sanitizeDistrict(updated.location);
          }
          if (deviceChanged) {
            next.sensor_mode = 'MANUAL_ONLY';
            next.connection_status = 'MANUAL_READY';
          }
          void upsertFarmToSupabase(supabaseConfig, next);
          return next;
        })
      );
      if (deviceChanged && updated.device_id !== undefined) {
        setReadingsByFarm((prev) => {
          const next = { ...prev };
          delete next[activeFarm.farm_id];
          return next;
        });
        setExtra24hPoints((prev) => ({ ...prev, [activeFarm.farm_id]: [] }));
        void syncFromSupabase(false, undefined, updated.device_id.trim());
      }
      if (updated.farmer_name !== undefined && session) {
        setSession((prev) =>
          prev ? { ...prev, displayName: updated.farmer_name!.trim() || prev.displayName } : prev
        );
      }
      if (updated.location !== undefined) {
        void refreshWeather(updated.location);
      }
    },
    [activeFarm.farm_id, activeFarm.device_id, refreshWeather, session, supabaseConfig, syncFromSupabase]
  );

  const updateFarmLocation = useCallback(
    async (newLocation: string) => {
      const clean = newLocation.trim();
      if (!clean) return;
      const district = sanitizeDistrict(clean);
      setFarms((prev) =>
        prev.map((f) => {
          if (f.farm_id !== activeFarm.farm_id) return f;
          const next = { ...f, location: clean, district };
          void upsertFarmToSupabase(supabaseConfig, next);
          return next;
        })
      );
      setSession((prev) => (prev ? { ...prev, location: clean } : prev));
      addActivity({
        type: 'weather',
        title: `Location updated to ${clean}`,
        title_ta: `இருப்பிடம் ${clean} என மாற்றப்பட்டது`,
        detail: 'Refreshing live weather and regional recommendations.',
        detail_ta: 'நேரடி வானிலை மற்றும் பரிந்துரைகள் புதுப்பிக்கப்படுகின்றன.',
      });
      pushNotification({
        id: `notif-loc-${Date.now()}`,
        severity: 'info',
        category: 'weather',
        title: `Location changed to ${clean}`,
        title_ta: `இருப்பிடம் மாற்றப்பட்டது: ${clean}`,
        description: 'Weather forecast, crop suitability context, and nearby equipment sorting have been updated.',
        description_ta: 'வானிலை மற்றும் பகுதி சார்ந்த தகவல்கள் புதுப்பிக்கப்பட்டன.',
        target_page: 'weather',
      });
      await refreshWeather(clean);
    },
    [activeFarm.farm_id, addActivity, pushNotification, refreshWeather]
  );

  const saveRecommendation = (crop: CropRecommendation) => {
    const saved = { ...crop, saved_at: new Date().toISOString() };
    setSavedRecommendations((prev) => [saved, ...prev.filter((c) => c.crop_id !== crop.crop_id)]);
    void saveRecommendationToSupabase(supabaseConfig, activeFarm.farm_id, saved);
    addActivity({
      type: 'crop',
      title: `Saved crop plan: ${crop.crop_name}`,
      title_ta: `பயிர் திட்டம் சேமிக்கப்பட்டது: ${crop.crop_name_ta}`,
      detail: `Suitability ${crop.suitability_score}% based on your current inputs.`,
      detail_ta: `பொருத்த மதிப்பெண் ${crop.suitability_score}%.`,
    });
    pushNotification({
      id: `notif-crop-${crop.crop_id}`,
      severity: 'success',
      category: 'system',
      title: `Saved ${crop.crop_name} to crop plans`,
      title_ta: `${crop.crop_name_ta} சேமிக்கப்பட்டது`,
      description: `Suitability score ${crop.suitability_score}% — included in your farm reports.`,
      description_ta: `பொருத்த மதிப்பெண் ${crop.suitability_score}%.`,
      target_page: 'crops',
    });
  };

  const removeSavedRecommendation = (cropId: string) => {
    setSavedRecommendations((prev) => prev.filter((c) => c.crop_id !== cropId));
    void removeSavedRecommendationFromSupabase(supabaseConfig, activeFarm.farm_id, cropId);
  };

  const addFarmerMarketPrice = (entry: {
    crop_name: string;
    crop_name_ta?: string;
    variety: string;
    market_name: string;
    district: string;
    price_per_quintal: number;
    price_date: string;
  }) => {
    const newEntry: MarketPriceEntry = {
      id: `farmer-mkt-${Date.now()}`,
      crop_name: entry.crop_name.trim(),
      crop_name_ta: entry.crop_name_ta?.trim() || entry.crop_name.trim(),
      variety: entry.variety.trim() || 'Local Grade',
      market_name: entry.market_name.trim(),
      district: entry.district.trim() || activeFarm.district || 'Namakkal',
      latest_price_quintal: Math.round(entry.price_per_quintal),
      previous_price_quintal: Math.round(entry.price_per_quintal),
      change_percent: 0,
      arrival_tonnes: 0,
      updated_at: `${entry.price_date} (Farmer Entry)`,
      price_date: entry.price_date,
      source_label: 'Farmer Recorded Local Mandi Price',
      source: 'FARMER_ENTRY',
      history: [{ month: entry.price_date.slice(5), price_per_quintal: Math.round(entry.price_per_quintal) }],
    };
    setFarmerMarketPrices((prev) => [newEntry, ...prev]);
    void insertFarmerPriceToSupabase(supabaseConfig, newEntry);
    addActivity({
      type: 'market',
      title: `Recorded local mandi price: ${newEntry.crop_name}`,
      title_ta: `உள்ளூர் சந்தை விலை சேர்க்கப்பட்டது: ${newEntry.crop_name}`,
      detail: `₹${newEntry.latest_price_quintal.toLocaleString('en-IN')}/q at ${newEntry.market_name} (${newEntry.price_date}).`,
      detail_ta: `₹${newEntry.latest_price_quintal.toLocaleString('en-IN')}/குவிண்டால் · ${newEntry.market_name}.`,
    });
    pushNotification({
      id: `notif-mkt-${newEntry.id}`,
      severity: 'success',
      category: 'market',
      title: `Recorded ${newEntry.crop_name} mandi price`,
      title_ta: `${newEntry.crop_name} சந்தை விலை பதிவு`,
      description: `₹${newEntry.latest_price_quintal.toLocaleString('en-IN')}/quintal at ${newEntry.market_name} on ${newEntry.price_date}.`,
      description_ta: `₹${newEntry.latest_price_quintal.toLocaleString('en-IN')}/குவிண்டால் · ${newEntry.market_name}.`,
      target_page: 'market',
    });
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
    setSession(null);
    setSeenNavBadges({});
    setFarms(DEFAULT_FARMS);
    setActiveFarmId(DEFAULT_FARMS[0].farm_id);
    setReadingsByFarm({});
    setExtra24hPoints({});
    setSavedRecommendations([]);
    setFarmerMarketPrices([]);
    setActivities(DEFAULT_ACTIVITY);
    setNotifications([]);
    setPreferences(DEFAULT_PREFERENCES);
    setEquipmentListings(DEFAULT_EQUIPMENT_LISTINGS);
    setBookingRequests(DEFAULT_BOOKING_REQUESTS);
    setForumPosts(DEFAULT_FORUM_POSTS);
    setSchemeProfile(DEFAULT_SCHEME_PROFILE);
    setSavedSchemeIds([]);
    setSelectedCalendarCrop('groundnut');
    setCompletedCalendarStages({});
    setSimulationLogs([]);
    setLastReportGeneratedAt(null);
    showToast('App data reset cleanly', 'info');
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
      id: `ocr-${Date.now()}`,
      device_id: 'SOIL-LAB-OCR',
      farm_id: activeFarm.farm_id,
      timestamp: now.toISOString(),
      nitrogen: Math.round(data.nitrogen),
      phosphorus: Math.round(data.phosphorus),
      potassium: Math.round(data.potassium),
      ph: Number(data.ph.toFixed(2)),
      moisture: Math.round(data.moisture),
      source: 'OCR_EXTRACTED',
    };
    setReadingsByFarm((prev) => ({
      ...prev,
      [activeFarm.farm_id]: updated,
    }));
    setExtra24hPoints((prev) => ({
      ...prev,
      [activeFarm.farm_id]: [
        ...(prev[activeFarm.farm_id] ?? []),
        {
          label: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          timestamp: updated.timestamp,
          nitrogen: updated.nitrogen,
          phosphorus: updated.phosphorus,
          potassium: updated.potassium,
          ph: updated.ph,
          moisture: updated.moisture,
          source: 'OCR_EXTRACTED' as const,
        },
      ].slice(-100),
    }));
    void saveSensorReadingToSupabase(supabaseConfig, updated);
    addActivity({
      type: 'analysis',
      title: `Applied Soil Report values (${data.lab_name})`,
      title_ta: `மண் அறிக்கை அளவுகள் சேர்க்கப்பட்டன`,
      detail: `N ${updated.nitrogen} / P ${updated.phosphorus} / K ${updated.potassium} mg/kg, pH ${updated.ph}, Moisture ${updated.moisture}%.`,
      detail_ta: `N ${updated.nitrogen} / P ${updated.phosphorus} / K ${updated.potassium} mg/kg, pH ${updated.ph}.`,
    });
    pushNotification({
      id: `notif-ocr-${Date.now()}`,
      severity: 'success',
      category: 'sensor',
      title: 'Soil report values applied',
      title_ta: 'மண் அறிக்கை மதிப்புகள் இணைக்கப்பட்டன',
      description: `Loaded from ${data.lab_name} (${sourceLabelForReading('OCR_EXTRACTED').label}).`,
      description_ta: `${data.lab_name} அறிக்கையிலிருந்து பெறப்பட்டது.`,
      target_page: 'soil',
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
    addActivity({
      type: 'booking',
      title: `Listed machinery for rent: ${item.name}`,
      title_ta: `வாடகைக்கு கருவி சேர்க்கப்பட்டது: ${item.name}`,
      detail: `${item.town}, ${item.district} · ₹${item.hourly_rate}/hr or ₹${item.daily_rate}/day.`,
      detail_ta: `${item.town}, ${item.district} · ₹${item.hourly_rate}/மணி.`,
    });
    pushNotification({
      id: `notif-eq-list-${newItem.id}`,
      severity: 'success',
      category: 'booking',
      title: `Equipment listed: ${item.name}`,
      title_ta: `கருவி பட்டியலிடப்பட்டது: ${item.name}`,
      description: `Now visible to farmers at ₹${item.hourly_rate}/hr in ${item.district}.`,
      description_ta: `${item.district} பகுதியில் ₹${item.hourly_rate}/மணி வாடகையில் கிடைக்கும்.`,
      target_page: 'equipment',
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
    void upsertBookingToSupabase(supabaseConfig, created);
    addActivity({
      type: 'booking',
      title: `Booked equipment: ${req.equipment_name}`,
      title_ta: `கருவி வாடகை கோரிக்கை: ${req.equipment_name}`,
      detail: `${req.start_date} · ${req.duration_count} ${req.duration_unit} · Est. ₹${req.estimated_total.toLocaleString('en-IN')}.`,
      detail_ta: `${req.start_date} · ₹${req.estimated_total.toLocaleString('en-IN')}.`,
    });
    pushNotification({
      id: `notif-book-${created.id}`,
      severity: 'success',
      category: 'booking',
      title: `Rental requested: ${req.equipment_name}`,
      title_ta: `வாடகை கோரிக்கை பதிவு: ${req.equipment_name}`,
      description: `Scheduled ${req.start_date} for ${req.duration_count} ${req.duration_unit} · Est. ₹${req.estimated_total.toLocaleString('en-IN')}.`,
      description_ta: `${req.start_date} · மதிப்பீடு ₹${req.estimated_total.toLocaleString('en-IN')}.`,
      target_page: 'equipment',
    });
  };

  const cancelBookingRequest = (bookingId: string) => {
    setBookingRequests((prev) =>
      prev.map((b) => {
        if (b.id !== bookingId) return b;
        const next = { ...b, status: 'cancelled' as const };
        void upsertBookingToSupabase(supabaseConfig, next);
        return next;
      })
    );
    showToast('Booking request cancelled', 'info');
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
    void upsertForumPostToSupabase(supabaseConfig, created);
    addActivity({
      type: 'analysis',
      title: `Posted in Community Forum: ${post.title}`,
      title_ta: `விவசாயிகள் மன்றத்தில் புதிய பதிவு`,
      detail: `${post.scope.toUpperCase()} · ${post.district}, ${post.state}.`,
      detail_ta: `${post.district}, ${post.state}.`,
    });
    pushNotification({
      id: `notif-post-${created.id}`,
      severity: 'success',
      category: 'system',
      title: 'Discussion published to Community Forum',
      title_ta: 'விவாதம் மன்றத்தில் வெளியிடப்பட்டது',
      description: post.title,
      description_ta: post.title,
      target_page: 'forum',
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
      prev.map((p) => {
        if (p.id !== postId) return p;
        const next = { ...p, replies: [...p.replies, created] };
        void upsertForumPostToSupabase(supabaseConfig, next);
        return next;
      })
    );
    showToast('Reply posted', 'success');
  };

  const togglePostHelpful = (postId: string) => {
    setForumPosts((prev) =>
      prev.map((p) => {
        if (p.id !== postId) return p;
        const next = !p.user_marked_helpful;
        const nextCount = Math.max(0, p.helpful_count + (next ? 1 : -1));
        const nextPost = { ...p, user_marked_helpful: next, helpful_count: nextCount };
        void upsertForumPostToSupabase(supabaseConfig, nextPost);
        return nextPost;
      })
    );
  };

  const toggleReplyHelpful = (postId: string, replyId: string) => {
    setForumPosts((prev) =>
      prev.map((p) => {
        if (p.id !== postId) return p;
        const nextPost = {
          ...p,
          replies: p.replies.map((r) => {
            if (r.id !== replyId) return r;
            const next = !r.user_marked_helpful;
            const nextCount = Math.max(0, r.helpful_count + (next ? 1 : -1));
            return { ...r, user_marked_helpful: next, helpful_count: nextCount };
          }),
        };
        void upsertForumPostToSupabase(supabaseConfig, nextPost);
        return nextPost;
      })
    );
  };

  const updateSchemeProfile = (updated: Partial<SchemeProfile>) => {
    setSchemeProfile((prev) => ({ ...prev, ...updated }));
  };

  const toggleSavedScheme = (schemeId: string) => {
    setSavedSchemeIds((prev) =>
      prev.includes(schemeId) ? prev.filter((id) => id !== schemeId) : [...prev, schemeId]
    );
  };

  const toggleCalendarStageDone = (key: string) => {
    setCompletedCalendarStages((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <AgriSenseContext.Provider
      value={{
        session,
        completeOnboarding,
        signOut,
        activePage,
        setActivePage,
        seenNavBadges,
        markNavBadgeSeen,
        farms,
        activeFarm,
        setActiveFarmId,
        updateActiveFarm,
        updateFarmLocation,
        latestReading,
        hasUserSoilData,
        sensorHistory24h,
        sensorHistory7d,
        sensorHistory30d,
        saveManualReading,
        clearCurrentReading,
        simulationLogs,
        logSimulationEvent,
        supabaseConfig,
        updateSupabaseConfig,
        supabaseStatus,
        supabaseError,
        lastSupabaseSyncAt,
        syncFromSupabase,
        weather,
        refreshWeather,
        notifications,
        unreadNotificationCount,
        alerts: notifications,
        pushNotification,
        markNotificationRead,
        markAllNotificationsRead,
        dismissNotification,
        activities,
        addActivity,
        topCropRecommendations,
        savedRecommendations,
        saveRecommendation,
        removeSavedRecommendation,
        farmerMarketPrices,
        addFarmerMarketPrice,
        preferences,
        updatePreferences,
        setLanguage,
        toggleTheme,
        setTheme,
        systemHealth,
        globalSearchQuery,
        setGlobalSearchQuery,
        resetDemoState,
        appToast,
        showToast,
        dismissToast,
        voiceDrawerOpen,
        setVoiceDrawerOpen,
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
        lastReportGeneratedAt,
        setLastReportGeneratedAt,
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
