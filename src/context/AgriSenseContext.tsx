import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_ACTIVITY,
  DEFAULT_FARMS,
  DEFAULT_PREFERENCES,
  DEFAULT_SENSOR_READINGS,
  DEMO_WEATHER_BY_FARM,
  deriveAlerts,
  generateDemoHistory,
} from '../data/agrisenseData';
import { recommendCrops } from '../engine/cropRecommender';
import {
  ActivityLog,
  AlertItem,
  AppPreferences,
  CropRecommendation,
  Farm,
  Language,
  NavPage,
  SensorHistoryPoint,
  SensorReading,
  ThemeMode,
  UserSession,
  WeatherData,
} from '../types/agrisense';

interface SystemHealth {
  geminiConfigured: boolean;
  weatherApiConfigured: boolean;
  marketApiConfigured: boolean;
  hardwareIngestReady: boolean;
}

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
  simulateNewReading: () => void;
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
}

const STORAGE_KEY = 'agrisense_prototype_state_v1';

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

export const AgriSenseProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const persisted = useMemo(() => loadPersistedState(), []);

  const [session, setSession] = useState<UserSession | null>(persisted?.session ?? null);
  const [activePage, setActivePage] = useState<NavPage>('overview');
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
  const [systemHealth, setSystemHealth] = useState<SystemHealth>({
    geminiConfigured: false,
    weatherApiConfigured: false,
    marketApiConfigured: false,
    hardwareIngestReady: true,
  });

  // Sync Tailwind v4 .dark class on <html>
  useEffect(() => {
    const isDark = preferences.theme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
  }, [preferences.theme]);

  useEffect(() => {
    fetch('/api/health')
      .then((res) => (res.ok ? res.json() : null))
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
      .catch(() => {
        // Offline fallback keeps honest false flags
      });
  }, []);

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
          activities: activities.slice(0, 20),
          preferences,
        })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [session, farms, activeFarmId, readingsByFarm, extra24hPoints, savedRecommendations, activities, preferences]);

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
      prev.map((f) =>
        f.farm_id === activeFarmId ? { ...f, farmer_name: cleanName } : f
      )
    );
    setActivePage('overview');
  };

  const signOut = () => {
    setSession(null);
    setActivePage('overview');
  };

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

  const addActivity = (log: Omit<ActivityLog, 'id' | 'timestamp'>) => {
    const newItem: ActivityLog = {
      ...log,
      id: `act-${Date.now()}`,
      timestamp: new Date().toISOString(),
    };
    setActivities((prev) => [newItem, ...prev].slice(0, 20));
  };

  const simulateNewReading = () => {
    const jitter = (val: number, delta: number, min: number, max: number, decimals = 0) => {
      const next = Math.max(min, Math.min(max, val + (Math.random() - 0.48) * delta * 2));
      return decimals === 0 ? Math.round(next) : Number(next.toFixed(decimals));
    };

    const now = new Date();
    const nextReading: SensorReading = {
      id: `sim-${Date.now()}`,
      device_id: activeFarm.device_id,
      farm_id: activeFarm.farm_id,
      timestamp: now.toISOString(),
      nitrogen: jitter(latestReading.nitrogen, 6, 20, 160),
      phosphorus: jitter(latestReading.phosphorus, 4, 15, 90),
      potassium: jitter(latestReading.potassium, 12, 60, 260),
      ph: jitter(latestReading.ph, 0.25, 4.9, 8.3, 2),
      moisture: jitter(latestReading.moisture, 5, 18, 88),
      temperature: jitter(latestReading.temperature, 1.4, 19, 41, 1),
      source: 'DEMO_SIMULATED',
    };

    setReadingsByFarm((prev) => ({
      ...prev,
      [activeFarm.farm_id]: nextReading,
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
      [activeFarm.farm_id]: [...(prev[activeFarm.farm_id] ?? []), newPoint].slice(-8),
    }));

    addActivity({
      type: 'sensor',
      title: `Simulated reading from ${activeFarm.device_id}`,
      title_ta: `${activeFarm.device_id} புதிய மாதிரி அளவீடு`,
      detail: `Moisture ${nextReading.moisture}%, pH ${nextReading.ph.toFixed(1)}, NPK ${nextReading.nitrogen}/${nextReading.phosphorus}/${nextReading.potassium} mg/kg (Demo Mode).`,
      detail_ta: `ஈரப்பதம் ${nextReading.moisture}%, pH ${nextReading.ph.toFixed(1)}, NPK ${nextReading.nitrogen}/${nextReading.phosphorus}/${nextReading.potassium} mg/kg.`,
    });
  };

  const updateActiveFarm = (updated: Partial<Farm>) => {
    setFarms((prev) =>
      prev.map((f) => (f.farm_id === activeFarm.farm_id ? { ...f, ...updated } : f))
    );
  };

  const saveRecommendation = (crop: CropRecommendation) => {
    setSavedRecommendations((prev) => {
      const filtered = prev.filter((c) => c.crop_id !== crop.crop_id);
      return [{ ...crop, saved_at: new Date().toISOString() }, ...filtered];
    });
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
    setFarms(DEFAULT_FARMS);
    setActiveFarmId(DEFAULT_FARMS[0].farm_id);
    setReadingsByFarm(DEFAULT_SENSOR_READINGS);
    setExtra24hPoints({});
    setSavedRecommendations([]);
    setActivities(DEFAULT_ACTIVITY);
    setPreferences(DEFAULT_PREFERENCES);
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
