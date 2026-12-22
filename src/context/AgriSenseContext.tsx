import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_ACTIVITY,
  DEFAULT_FARMS,
  DEFAULT_PREFERENCES,
  EMPTY_WEATHER,
  deriveConditionAlerts,
  generateSimulatedHistory,
  generateSimulatedReading,
  sourceLabelForReading,
} from '../data/agrisenseData';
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
  simulateNewReading: (isAuto?: boolean) => void;
  autoSimEnabled: boolean;
  autoSimIntervalSec: number;
  toggleAutoSim: () => void;
  setAutoSimIntervalSec: (sec: number) => void;
  simTickCount: number;
  simulationLogs: SimulationLogRecord[];
  logSimulationEvent: (entry: Omit<SimulationLogRecord, 'created_at'>) => void;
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

  const [session, setSession] = useState<UserSession | null>(persisted?.session ?? null);
  const [activePage, setActivePageRaw] = useState<NavPage>('overview');
  const [settingsTargetTab, setSettingsTargetTab] = useState<'profile' | 'sensors' | 'preferences'>('profile');
  const [seenNavBadges, setSeenNavBadges] = useState<Record<string, boolean>>(
    persisted?.seenNavBadges ?? {}
  );
  const [farms, setFarms] = useState<Farm[]>(persisted?.farms ?? DEFAULT_FARMS);
  const [activeFarmId, setActiveFarmId] = useState<string>(
    persisted?.activeFarmId ?? DEFAULT_FARMS[0].farm_id
  );
  // Start with NULL reading until user manually enters values, applies OCR, connects hardware, or enables simulation
  const [readingsByFarm, setReadingsByFarm] = useState<Record<string, SensorReading | null>>(
    persisted?.readingsByFarm ?? {}
  );
  const [extra24hPoints, setExtra24hPoints] = useState<Record<string, SensorHistoryPoint[]>>(
    persisted?.extra24hPoints ?? {}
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

  // Simulation stream state
  const [autoSimEnabled, setAutoSimEnabled] = useState<boolean>(false);
  const [autoSimIntervalSec, setAutoSimIntervalSec] = useState<number>(6);
  const [simTickCount, setSimTickCount] = useState<number>(persisted?.simTickCount ?? 0);
  const [simulationLogs, setSimulationLogs] = useState<SimulationLogRecord[]>(
    persisted?.simulationLogs ?? []
  );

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

  // Persist app state cleanly
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          session,
          seenNavBadges,
          farms,
          activeFarmId,
          readingsByFarm,
          extra24hPoints,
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
          simTickCount,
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
    simTickCount,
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

  // Sensor history only when there is an actual/simulated reading
  const sensorHistory24h = useMemo(() => {
    if (!latestReading) return [];
    const base =
      latestReading.source === 'SIMULATED'
        ? generateSimulatedHistory(latestReading, '24h')
        : [];
    const extras = extra24hPoints[activeFarm.farm_id] ?? [];
    return [...base, ...extras].slice(-14);
  }, [latestReading, extra24hPoints, activeFarm.farm_id]);

  const sensorHistory7d = useMemo(() => {
    if (!latestReading || latestReading.source !== 'SIMULATED') return [];
    return generateSimulatedHistory(latestReading, '7d');
  }, [latestReading]);

  const sensorHistory30d = useMemo(() => {
    if (!latestReading || latestReading.source !== 'SIMULATED') return [];
    return generateSimulatedHistory(latestReading, '30d');
  }, [latestReading]);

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

  const addActivity = useCallback((log: Omit<ActivityLog, 'id' | 'timestamp'>) => {
    const newItem: ActivityLog = {
      ...log,
      id: `act-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      timestamp: new Date().toISOString(),
    };
    setActivities((prev) => [newItem, ...prev].slice(0, 30));
  }, []);

  const logSimulationEvent = useCallback((entry: Omit<SimulationLogRecord, 'created_at'>) => {
    const full: SimulationLogRecord = {
      ...entry,
      id: `log-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      created_at: new Date().toISOString(),
    };
    setSimulationLogs((prev) => [full, ...prev].slice(0, 30));
  }, []);

  // Manual soil reading entry (works independently without any physical sensor)
  const saveManualReading = useCallback(
    (values: {
      nitrogen: number;
      phosphorus: number;
      potassium: number;
      ph: number;
      moisture: number;
    }) => {
      // Turn off auto-simulation so manual farmer input is never overwritten silently
      setAutoSimEnabled(false);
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
        [activeFarm.farm_id]: [...(prev[activeFarm.farm_id] ?? []), point].slice(-12),
      }));

      logSimulationEvent({
        farm_id: activeFarm.farm_id,
        event_type: 'MANUAL_ENTRY',
        title: `Manual soil input · N:${reading.nitrogen} P:${reading.phosphorus} K:${reading.potassium} · Moisture ${reading.moisture}%`,
        payload: { ...values, source: 'MANUAL' },
      });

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
    [activeFarm.farm_id, addActivity, logSimulationEvent, pushNotification]
  );

  const clearCurrentReading = useCallback(() => {
    setAutoSimEnabled(false);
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

  // Dynamic sensor reading simulation
  const simulateNewReading = useCallback(
    (isAuto = false) => {
      const farm = activeFarmRef.current;
      const cur = latestReadingRef.current;
      const nextReading = generateSimulatedReading(
        farm.farm_id,
        farm.device_id,
        cur && cur.source === 'SIMULATED' ? cur : cur
      );

      setReadingsByFarm((prev) => ({
        ...prev,
        [farm.farm_id]: nextReading,
      }));

      setFarms((prev) =>
        prev.map((f) =>
          f.farm_id === farm.farm_id && f.sensor_mode !== 'SIMULATION'
            ? { ...f, sensor_mode: 'SIMULATION', connection_status: 'SIMULATED_CONNECTED' }
            : f
        )
      );

      const now = new Date();
      const newPoint: SensorHistoryPoint = {
        label: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        timestamp: now.toISOString(),
        nitrogen: nextReading.nitrogen,
        phosphorus: nextReading.phosphorus,
        potassium: nextReading.potassium,
        ph: nextReading.ph,
        moisture: nextReading.moisture,
        source: 'SIMULATED',
      };

      setExtra24hPoints((prev) => ({
        ...prev,
        [farm.farm_id]: [...(prev[farm.farm_id] ?? []), newPoint].slice(-12),
      }));

      setSimTickCount((prev) => prev + 1);

      logSimulationEvent({
        farm_id: farm.farm_id,
        event_type: isAuto ? 'AUTO_STREAM_TICK' : 'SENSOR_TICK',
        title: `${isAuto ? 'Auto-stream' : 'Simulated'} reading · N:${nextReading.nitrogen} P:${nextReading.phosphorus} K:${nextReading.potassium} · Moisture ${nextReading.moisture}%`,
        payload: {
          N: nextReading.nitrogen,
          P: nextReading.phosphorus,
          K: nextReading.potassium,
          ph: nextReading.ph,
          moisture: nextReading.moisture,
          source: 'SIMULATED',
        },
      });

      if (!isAuto) {
        addActivity({
          type: 'sensor',
          title: 'Generated simulated sensor reading',
          title_ta: 'புதிய மாதிரி சென்சார் அளவீடு உருவாக்கப்பட்டது',
          detail: `Moisture ${nextReading.moisture}%, pH ${nextReading.ph.toFixed(1)}, NPK ${nextReading.nitrogen}/${nextReading.phosphorus}/${nextReading.potassium} mg/kg (Simulated Sensor).`,
          detail_ta: `ஈரப்பதம் ${nextReading.moisture}%, pH ${nextReading.ph.toFixed(1)}, NPK ${nextReading.nitrogen}/${nextReading.phosphorus}/${nextReading.potassium} mg/kg (மாதிரி).`,
        });
        showToast('New simulated sensor reading updated', 'info');
      }
    },
    [addActivity, logSimulationEvent, showToast]
  );

  // Automatic streaming interval when simulation mode is active
  useEffect(() => {
    if (!autoSimEnabled) return;
    const id = window.setInterval(() => {
      simulateNewReading(true);
    }, Math.max(3, autoSimIntervalSec) * 1000);
    return () => window.clearInterval(id);
  }, [autoSimEnabled, autoSimIntervalSec, simulateNewReading]);

  const toggleAutoSim = useCallback(() => {
    setAutoSimEnabled((prev) => {
      const next = !prev;
      if (next) {
        simulateNewReading(true);
        pushNotification({
          id: `notif-sim-started-${Date.now()}`,
          severity: 'info',
          category: 'sensor',
          title: `Live simulation started (every ${autoSimIntervalSec}s)`,
          title_ta: `மாதிரி சென்சார் ஓட்டம் தொடங்கியது (${autoSimIntervalSec} வினாடி)`,
          description: 'Values shown on Overview are clearly marked as Simulated Sensor readings — not physical hardware measurements.',
          description_ta: 'காண்பிக்கப்படும் அளவுகள் மாதிரி சென்சார் தரவுகள் ஆகும்.',
          target_page: 'overview',
        });
      } else {
        showToast('Sensor simulation paused', 'info');
      }
      return next;
    });
  }, [autoSimIntervalSec, simulateNewReading, pushNotification, showToast]);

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
      const district = sanitizeDistrict(cleanLoc);

      setSession({
        isAuthenticated: true,
        mode: params.mode,
        displayName: cleanName || (params.mode === 'guest' ? 'Farmer Guest' : 'Farmer'),
        location: cleanLoc,
        email: params.email?.trim() || undefined,
        signedInAt: new Date().toISOString(),
      });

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
              }
            : f
        )
      );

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
        description: 'Live weather is being fetched for your location. Enter your NPK & moisture values or start Sensor Simulation on Soil & Sensor Data.',
        description_ta: 'உங்கள் இடத்திற்கான நேரடி வானிலை பெறப்படுகிறது. மண் அளவுகளை உள்ளிடவும் அல்லது மாதிரி சென்சார் தொடங்கவும்.',
        target_page: 'soil',
      });
    },
    [activeFarmId, pushNotification]
  );

  const signOut = useCallback(() => {
    setAutoSimEnabled(false);
    setSession(null);
    setActivePageRaw('overview');
  }, []);

  const updateActiveFarm = useCallback(
    (updated: Partial<Farm>) => {
      setFarms((prev) =>
        prev.map((f) => {
          if (f.farm_id !== activeFarm.farm_id) return f;
          const next = { ...f, ...updated };
          if (updated.location !== undefined) {
            next.district = sanitizeDistrict(updated.location);
          }
          return next;
        })
      );
      if (updated.farmer_name !== undefined && session) {
        setSession((prev) =>
          prev ? { ...prev, displayName: updated.farmer_name!.trim() || prev.displayName } : prev
        );
      }
      if (updated.location !== undefined) {
        void refreshWeather(updated.location);
      }
    },
    [activeFarm.farm_id, refreshWeather, session]
  );

  const updateFarmLocation = useCallback(
    async (newLocation: string) => {
      const clean = newLocation.trim();
      if (!clean) return;
      const district = sanitizeDistrict(clean);
      setFarms((prev) =>
        prev.map((f) =>
          f.farm_id === activeFarm.farm_id ? { ...f, location: clean, district } : f
        )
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
    setAutoSimEnabled(false);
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
    setSimTickCount(0);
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
    setAutoSimEnabled(false);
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
      prev.map((b) => (b.id === bookingId ? { ...b, status: 'cancelled' } : b))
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
      prev.map((p) => (p.id === postId ? { ...p, replies: [...p.replies, created] } : p))
    );
    showToast('Reply posted', 'success');
  };

  const togglePostHelpful = (postId: string) => {
    setForumPosts((prev) =>
      prev.map((p) => {
        if (p.id !== postId) return p;
        const next = !p.user_marked_helpful;
        const nextCount = Math.max(0, p.helpful_count + (next ? 1 : -1));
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
            return { ...r, user_marked_helpful: next, helpful_count: nextCount };
          }),
        };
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
        simulateNewReading,
        autoSimEnabled,
        autoSimIntervalSec,
        toggleAutoSim,
        setAutoSimIntervalSec,
        simTickCount,
        simulationLogs,
        logSimulationEvent,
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
