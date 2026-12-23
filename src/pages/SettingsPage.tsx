import React, { useEffect, useState } from 'react';
import {
  Activity,
  Check,
  Database,
  LocateFixed,
  MapPin,
  Moon,
  RefreshCw,
  RotateCcw,
  Save,
  Sliders,
  Sprout,
  Sun,
} from 'lucide-react';
import { useAgriSense } from '../context/AgriSenseContext';
import { POPULAR_LOCATIONS, sourceLabelForReading } from '../data/agrisenseData';
import { LANGUAGE_OPTIONS, SOIL_TYPES_I18N, UI_COPY } from '../i18n/translations';
import { Language, SoilType, ThemeMode } from '../types/agrisense';

const SOIL_TYPES: SoilType[] = [
  'Red Loam',
  'Alluvial Clay Loam',
  'Black Cotton Soil',
  'Sandy Loam',
  'Laterite Loam',
];

export const SettingsPage: React.FC = () => {
  const {
    activeFarm,
    updateActiveFarm,
    updateFarmLocation,
    latestReading,
    preferences,
    updatePreferences,
    setTheme,
    resetDemoState,
    addActivity,
    supabaseConfig,
    updateSupabaseConfig,
    supabaseStatus,
    supabaseError,
    lastSupabaseSyncAt,
    syncFromSupabase,
    simulationLogs,
    settingsTargetTab,
    setSettingsTargetTab,
  } = useAgriSense();

  const lang = preferences.language;
  const copy = UI_COPY[lang];

  const [tab, setTab] = useState<'profile' | 'sensors' | 'preferences'>(settingsTargetTab);
  useEffect(() => {
    setTab(settingsTargetTab);
  }, [settingsTargetTab]);

  // Farm & Location Profile state
  const [farmerName, setFarmerName] = useState(activeFarm.farmer_name);
  const [location, setLocation] = useState(activeFarm.location);
  const [areaAcres, setAreaAcres] = useState(activeFarm.area_acres ? String(activeFarm.area_acres) : '');
  const [soilType, setSoilType] = useState<SoilType>(activeFarm.soil_type);
  const [primaryCropsText, setPrimaryCropsText] = useState(activeFarm.primary_crops.join(', '));
  const [sbUrl, setSbUrl] = useState(supabaseConfig.url);
  const [sbAnonKey, setSbAnonKey] = useState(supabaseConfig.anonKey);
  const [sbTable, setSbTable] = useState(supabaseConfig.sensorTable || 'soil_readings');
  const [sbSaving, setSbSaving] = useState(false);
  const [deviceId, setDeviceId] = useState(activeFarm.device_id);
  const [locLoading, setLocLoading] = useState(false);
  const [savedBanner, setSavedBanner] = useState(false);

  useEffect(() => {
    setFarmerName(activeFarm.farmer_name);
    setLocation(activeFarm.location);
    setAreaAcres(activeFarm.area_acres ? String(activeFarm.area_acres) : '');
    setSoilType(activeFarm.soil_type);
    setPrimaryCropsText(activeFarm.primary_crops.join(', '));
    setDeviceId(activeFarm.device_id);
  }, [activeFarm]);

  const handleUseGps = () => {
    if (!navigator.geolocation) return;
    setLocLoading(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${pos.coords.latitude}&lon=${pos.coords.longitude}&zoom=10`
          );
          if (res.ok) {
            const data = await res.json();
            const addr = data?.address ?? {};
            const town = addr.county || addr.city || addr.town || addr.state_district || '';
            const state = addr.state || '';
            const label = [town, state].filter(Boolean).join(', ');
            if (label) setLocation(label);
          }
        } finally {
          setLocLoading(false);
        }
      },
      () => setLocLoading(false),
      { timeout: 8000 }
    );
  };

  const handleSaveFarm = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanLoc = location.trim();
    const parsedArea = areaAcres.trim() ? Math.max(0.1, Number(areaAcres)) : 0;

    updateActiveFarm({
      farmer_name: farmerName.trim(),
      area_acres: parsedArea,
      soil_type: soilType,
      primary_crops: primaryCropsText
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean),
      device_id: deviceId.trim() || activeFarm.device_id,
    });

    if (cleanLoc && cleanLoc !== activeFarm.location) {
      await updateFarmLocation(cleanLoc);
    }

    addActivity({
      type: 'analysis',
      title: 'Updated farm profile & location settings',
      title_ta: 'பண்ணை சுயவிவரம் மற்றும் இருப்பிடம் சேமிக்கப்பட்டது',
      detail: `${cleanLoc || 'Location'} · Soil: ${soilType}`,
      detail_ta: `${cleanLoc || 'இருப்பிடம்'} · மண்: ${soilType}`,
    });

    setSavedBanner(true);
    setTimeout(() => setSavedBanner(false), 3000);
  };

  const readingSource = latestReading ? sourceLabelForReading(latestReading.source) : null;

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Header & Clean Tab Bar */}
      <section className="agri-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#1F2B22] dark:text-[#F0F4F0]">
            Profile, Location &amp; Preferences
          </h2>
          <p className="text-xs text-[#667568] dark:text-[#96A596] mt-0.5">
            Update your farm location, sensor simulation controls, language, and alert thresholds.
          </p>
        </div>

        <div className="inline-flex p-1 bg-[#F3F5F0] dark:bg-[#19231C] border border-[#E0E5DA] dark:border-[#28372D] rounded-lg shrink-0">
          {[
            { id: 'profile' as const, label: 'Location & Profile', icon: MapPin },
            { id: 'sensors' as const, label: 'Sensors & Sim', icon: Activity },
            { id: 'preferences' as const, label: 'Preferences', icon: Sliders },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setTab(id);
                setSettingsTargetTab(id);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                tab === id
                  ? 'bg-[#1E5231] text-white shadow-sm'
                  : 'text-[#2B382E] dark:text-[#CFD9D0] hover:text-[#1E5231]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </section>

      {/* TAB 1: LOCATION & FARM PROFILE */}
      {tab === 'profile' && (
        <form onSubmit={(e) => void handleSaveFarm(e)} className="agri-card p-6 space-y-5">
          {savedBanner && (
            <div className="p-3.5 rounded-lg bg-[#1E5231]/10 border border-[#1E5231]/30 text-sm text-[#1E5231] dark:text-[#89C474] font-medium flex items-center gap-2">
              <Check className="w-4 h-4" />
              <span>Profile and location saved. Weather and crop context updated.</span>
            </div>
          )}

          <div className="pb-3 border-b border-[#E0E5DA] dark:border-[#243129]">
            <h3 className="font-display text-lg font-bold text-[#1F2B22] dark:text-[#F0F4F0]">
              {copy.farmDetailsTitle}
            </h3>
            <p className="text-xs text-[#667568] mt-0.5">
              Changing your location automatically refreshes weather forecasts and regional crop recommendations.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block sm:col-span-2">
              <span className="text-xs font-medium text-[#667568]">Farm Location (Town / District / State)</span>
              <div className="mt-1 flex gap-2">
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="e.g., Namakkal, Tamil Nadu"
                  className="flex-1 px-3 py-2 text-sm bg-[#F3F5F0] dark:bg-[#19231C] border border-[#E0E5DA] dark:border-[#28372D] rounded-lg"
                />
                <button
                  type="button"
                  onClick={handleUseGps}
                  disabled={locLoading}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-[#E0E5DA] dark:border-[#28372D] bg-[#F3F5F0] dark:bg-[#19231C]"
                >
                  <LocateFixed className={`w-4 h-4 text-[#1E5231] ${locLoading ? 'animate-spin' : ''}`} />
                  <span>{locLoading ? 'Locating...' : 'Use GPS'}</span>
                </button>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {POPULAR_LOCATIONS.slice(0, 6).map((loc) => (
                  <button
                    key={loc.label}
                    type="button"
                    onClick={() => setLocation(loc.label)}
                    className={`px-2.5 py-0.5 text-[11px] font-medium rounded-full border ${
                      location === loc.label
                        ? 'bg-[#1E5231] text-white border-[#1E5231]'
                        : 'bg-[#F3F5F0] dark:bg-[#19231C] border-[#E0E5DA] dark:border-[#28372D]'
                    }`}
                  >
                    {loc.label}
                  </button>
                ))}
              </div>
            </label>

            <label className="block">
              <span className="text-xs font-medium text-[#667568]">Farmer Name</span>
              <input
                type="text"
                value={farmerName}
                onChange={(e) => setFarmerName(e.target.value)}
                placeholder="Enter your name"
                className="mt-1 w-full px-3 py-2 text-sm bg-[#F3F5F0] dark:bg-[#19231C] border border-[#E0E5DA] dark:border-[#28372D] rounded-lg"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-[#667568]">Farm Size (acres)</span>
              <input
                type="number"
                step="0.1"
                min="0.1"
                value={areaAcres}
                onChange={(e) => setAreaAcres(e.target.value)}
                placeholder="e.g., 3.5"
                className="mt-1 w-full px-3 py-2 text-sm font-mono bg-[#F3F5F0] dark:bg-[#19231C] border border-[#E0E5DA] dark:border-[#28372D] rounded-lg"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-[#667568]">Soil Type</span>
              <select
                value={soilType}
                onChange={(e) => setSoilType(e.target.value as SoilType)}
                className="mt-1 w-full px-3 py-2 text-sm bg-[#F3F5F0] dark:bg-[#19231C] border border-[#E0E5DA] dark:border-[#28372D] rounded-lg"
              >
                {SOIL_TYPES.map((s) => (
                  <option key={s} value={s}>
                    {SOIL_TYPES_I18N[s]?.[lang] || s}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-medium text-[#667568]">Primary Crops (comma separated)</span>
              <input
                type="text"
                value={primaryCropsText}
                onChange={(e) => setPrimaryCropsText(e.target.value)}
                placeholder="e.g., Groundnut, Maize"
                className="mt-1 w-full px-3 py-2 text-sm bg-[#F3F5F0] dark:bg-[#19231C] border border-[#E0E5DA] dark:border-[#28372D] rounded-lg"
              />
            </label>
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-end gap-3">
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-[#1E5231] text-white hover:bg-[#174026]"
            >
              <Save className="w-4 h-4" />
              <span>{copy.saveChanges}</span>
            </button>
          </div>
        </form>
      )}

      {/* TAB 2: SUPABASE & LIVE SENSOR (MOKXI / ESP32) */}
      {tab === 'sensors' && (
        <div className="space-y-6">
          <section className="agri-card p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E0E5DA] dark:border-[#243129]">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1E5231] dark:text-[#7CD397]">
                  <Database className="w-4 h-4" />
                  <span>SUPABASE &amp; MOKXI / ESP32 SENSOR SYNC</span>
                </div>
                <h3 className="font-display text-base font-bold text-[#1F2B22] dark:text-[#F0F4F0] mt-0.5">
                  Connect Live Sensor Readings &amp; Persistent Storage
                </h3>
                <p className="text-xs text-[#667568] mt-0.5">
                  Connect your Supabase project to stream live Mokxi / ESP32 sensor readings in real time and store all farm, soil, forum, and booking data in Supabase.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-full ${
                    supabaseStatus === 'connected'
                      ? 'bg-[#1E5231]/12 text-[#1E5231] dark:bg-[#6B9B55]/25 dark:text-[#89C474]'
                      : supabaseStatus === 'error'
                      ? 'bg-red-500/10 text-red-600 dark:text-red-400'
                      : 'bg-[#F3F5F0] dark:bg-[#19231C] text-[#667568]'
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      supabaseStatus === 'connected'
                        ? 'bg-[#2D7A49]'
                        : supabaseStatus === 'error'
                        ? 'bg-red-500'
                        : 'bg-[#94A396]'
                    }`}
                  />
                  <span>
                    {supabaseStatus === 'connected'
                      ? 'Connected'
                      : supabaseStatus === 'connecting'
                      ? 'Connecting...'
                      : supabaseStatus === 'error'
                      ? 'Error'
                      : 'Not Configured'}
                  </span>
                </span>

                {supabaseStatus === 'connected' && (
                  <button
                    type="button"
                    onClick={() => void syncFromSupabase(false)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-[#E0E5DA] dark:border-[#28372D] bg-[#F3F5F0] dark:bg-[#19231C] hover:border-[#1E5231]"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Sync Now</span>
                  </button>
                )}
              </div>
            </div>

            {supabaseError && (
              <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-700 dark:text-red-300">
                {supabaseError}
              </div>
            )}

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setSbSaving(true);
                const cleanDev = deviceId.trim() || 'AGRI-NODE-01';
                updateActiveFarm({ device_id: cleanDev });
                await updateSupabaseConfig({
                  url: sbUrl,
                  anonKey: sbAnonKey,
                  sensorTable: sbTable || 'soil_readings',
                });
                setSbSaving(false);
              }}
              className="space-y-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <label className="block sm:col-span-2">
                  <span className="font-medium text-[#667568]">Supabase Project URL</span>
                  <input
                    type="url"
                    value={sbUrl}
                    onChange={(e) => setSbUrl(e.target.value)}
                    placeholder="https://your-project-ref.supabase.co"
                    className="mt-1 w-full px-3 py-2 text-sm font-mono bg-[#F3F5F0] dark:bg-[#19231C] border border-[#E0E5DA] dark:border-[#28372D] rounded-lg"
                  />
                </label>

                <label className="block sm:col-span-2">
                  <span className="font-medium text-[#667568]">Supabase Anon / Public Key</span>
                  <input
                    type="password"
                    value={sbAnonKey}
                    onChange={(e) => setSbAnonKey(e.target.value)}
                    placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                    className="mt-1 w-full px-3 py-2 text-sm font-mono bg-[#F3F5F0] dark:bg-[#19231C] border border-[#E0E5DA] dark:border-[#28372D] rounded-lg"
                  />
                </label>

                <label className="block">
                  <span className="font-medium text-[#667568]">Mokxi Sensor Table Name</span>
                  <input
                    type="text"
                    value={sbTable}
                    onChange={(e) => setSbTable(e.target.value)}
                    placeholder="soil_readings"
                    className="mt-1 w-full px-3 py-2 text-sm font-mono bg-[#F3F5F0] dark:bg-[#19231C] border border-[#E0E5DA] dark:border-[#28372D] rounded-lg"
                  />
                </label>

                <label className="block">
                  <span className="font-medium text-[#667568]">Sensor Node ID (for hardware)</span>
                  <input
                    type="text"
                    value={deviceId}
                    onChange={(e) => setDeviceId(e.target.value)}
                    placeholder="e.g. agrisense-esp32-01"
                    className="mt-1 w-full px-3 py-2 text-sm font-mono bg-[#F3F5F0] dark:bg-[#19231C] border border-[#E0E5DA] dark:border-[#28372D] rounded-lg"
                  />
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="text-[11px] text-[#667568]">
                  {lastSupabaseSyncAt
                    ? `Last synced: ${new Date(lastSupabaseSyncAt).toLocaleTimeString()}`
                    : 'Run supabase_schema.sql in your Supabase SQL Editor for full app storage.'}
                </div>
                <button
                  type="submit"
                  disabled={sbSaving}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-[#1E5231] text-white hover:bg-[#174026] disabled:opacity-60"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{sbSaving ? 'Connecting...' : 'Save & Connect Supabase'}</span>
                </button>
              </div>
            </form>

            <div className="grid grid-cols-1 gap-4 text-xs">
              <div>
                <span className="font-medium text-[#667568]">Current Active Reading Source</span>
                <div className="mt-1 px-3 py-2 text-xs font-mono bg-[#F3F5F0] dark:bg-[#19231C] border border-[#E0E5DA] dark:border-[#28372D] rounded-lg">
                  {readingSource
                    ? `${readingSource.label} · ${new Date(latestReading!.timestamp).toLocaleTimeString()}`
                    : 'No reading recorded yet'}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-[#667568]">
                <span className="font-semibold">Recent Sensor &amp; Input Events ({simulationLogs.length})</span>
                <span className="font-mono">Live &amp; Manual Only</span>
              </div>

              {simulationLogs.length === 0 ? (
                <div className="p-5 text-center rounded-lg bg-[#F3F5F0] dark:bg-[#19231C] text-xs text-[#667568]">
                  No sensor events logged yet.
                </div>
              ) : (
                <div className="border border-[#E0E5DA] dark:border-[#243129] rounded-lg overflow-hidden max-h-52 overflow-y-auto divide-y divide-[#E0E5DA] dark:divide-[#243129]">
                  {simulationLogs.slice(0, 12).map((log, i) => (
                    <div key={log.id || i} className="px-3.5 py-2 flex items-center justify-between gap-3 text-xs">
                      <div className="min-w-0 flex items-center gap-2">
                        <span className="px-1.5 py-0.5 text-[9px] font-mono font-bold rounded bg-[#1E5231]/10 text-[#1E5231] dark:text-[#7CD397] shrink-0">
                          {log.event_type}
                        </span>
                        <span className="truncate">{log.title}</span>
                      </div>
                      <span className="font-mono text-[11px] text-[#778477] shrink-0">
                        {log.created_at ? new Date(log.created_at).toLocaleTimeString() : 'now'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: DISPLAY, LANGUAGE & ALERT PREFERENCES */}
      {tab === 'preferences' && (
        <section className="agri-card p-6 space-y-5">
          <div className="pb-3 border-b border-[#E0E5DA] dark:border-[#243129]">
            <h3 className="font-display text-lg font-bold text-[#1F2B22] dark:text-[#F0F4F0]">
              {copy.preferencesTitle}
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <span className="text-xs font-medium text-[#667568]">{copy.themeModeLabel}</span>
              <div className="mt-1 grid grid-cols-2 gap-1 p-1 bg-[#F3F5F0] dark:bg-[#19231C] border border-[#E0E5DA] dark:border-[#28372D] rounded-lg">
                {(['light', 'dark'] as ThemeMode[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setTheme(mode)}
                    className={`inline-flex items-center justify-center gap-1.5 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                      preferences.theme === mode
                        ? 'bg-[#1E5231] text-white'
                        : 'text-[#2B382E] dark:text-[#D5DFD5]'
                    }`}
                  >
                    {mode === 'light' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                    <span className="capitalize">{mode}</span>
                  </button>
                ))}
              </div>
            </div>

            <label className="block">
              <span className="text-xs font-medium text-[#667568]">{copy.languageLabel}</span>
              <select
                value={preferences.language}
                onChange={(e) => updatePreferences({ language: e.target.value as Language })}
                className="mt-1 w-full px-3 py-2 text-sm bg-[#F3F5F0] dark:bg-[#19231C] border border-[#E0E5DA] dark:border-[#28372D] rounded-lg"
              >
                {LANGUAGE_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.nativeLabel} ({opt.label})
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-medium text-[#667568]">Weather Temperature Unit</span>
              <select
                value={preferences.temperatureUnit}
                onChange={(e) => updatePreferences({ temperatureUnit: e.target.value as 'C' | 'F' })}
                className="mt-1 w-full px-3 py-2 text-sm bg-[#F3F5F0] dark:bg-[#19231C] border border-[#E0E5DA] dark:border-[#28372D] rounded-lg"
              >
                <option value="C">Celsius (°C)</option>
                <option value="F">Fahrenheit (°F)</option>
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-medium text-[#667568]">Area Unit</span>
              <select
                value={preferences.areaUnit}
                onChange={(e) => updatePreferences({ areaUnit: e.target.value as 'acres' | 'hectares' })}
                className="mt-1 w-full px-3 py-2 text-sm bg-[#F3F5F0] dark:bg-[#19231C] border border-[#E0E5DA] dark:border-[#28372D] rounded-lg"
              >
                <option value="acres">Acres</option>
                <option value="hectares">Hectares</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <label className="block">
              <span className="text-xs font-medium text-[#667568]">
                Low Moisture Alert Threshold (%)
              </span>
              <input
                type="number"
                min="15"
                max="80"
                value={preferences.moistureAlertThreshold}
                onChange={(e) =>
                  updatePreferences({
                    moistureAlertThreshold: Math.max(15, Math.min(80, Number(e.target.value))),
                  })
                }
                className="mt-1 w-full px-3 py-2 text-sm font-mono bg-[#F3F5F0] dark:bg-[#19231C] border border-[#E0E5DA] dark:border-[#28372D] rounded-lg"
              />
            </label>

            <div className="flex flex-col justify-end gap-2 text-sm">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={preferences.enableSoilAlerts}
                  onChange={(e) => updatePreferences({ enableSoilAlerts: e.target.checked })}
                  className="accent-[#1E5231] w-4 h-4"
                />
                <span className="text-xs">Enable Soil Health Alerts</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={preferences.enableWeatherAlerts}
                  onChange={(e) => updatePreferences({ enableWeatherAlerts: e.target.checked })}
                  className="accent-[#1E5231] w-4 h-4"
                />
                <span className="text-xs">Enable Weather &amp; Rain Alerts</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={preferences.voiceReplyEnabled}
                  onChange={(e) => updatePreferences({ voiceReplyEnabled: e.target.checked })}
                  className="accent-[#1E5231] w-4 h-4"
                />
                <span className="text-xs">Enable Spoken Voice Replies</span>
              </label>
            </div>
          </div>

          <div className="pt-4 border-t border-[#E0E5DA] dark:border-[#243129] flex justify-end">
            <button
              type="button"
              onClick={resetDemoState}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg border border-[#E0E5DA] dark:border-[#28372D] text-[#667568] hover:text-[#D04F47] hover:border-[#D04F47]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset All App Data</span>
            </button>
          </div>
        </section>
      )}
    </div>
  );
};
