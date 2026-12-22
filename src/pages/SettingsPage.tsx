import React, { useEffect, useState } from 'react';
import {
  Activity,
  Check,
  CheckCircle2,
  CloudUpload,
  Copy,
  Database,
  Moon,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Save,
  Sliders,
  Sprout,
  Sun,
  Unplug,
  AlertTriangle,
} from 'lucide-react';
import { useAgriSense } from '../context/AgriSenseContext';
import { LANGUAGE_OPTIONS, SOIL_TYPES_I18N, UI_COPY } from '../i18n/translations';
import { getSavedSupabaseCredentials, resolveSupabaseConfig } from '../lib/supabase';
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
    latestReading,
    preferences,
    updatePreferences,
    setTheme,
    resetDemoState,
    addActivity,
    // Supabase & Simulation
    supabaseStatus,
    supabaseMessage,
    supabaseUrlDisplay,
    lastSyncedAt,
    isSyncing,
    connectSupabase,
    disconnectSupabase,
    refreshFromSupabase,
    syncAllDemoDataToSupabase,
    autoSimEnabled,
    autoSimIntervalSec,
    toggleAutoSim,
    setAutoSimIntervalSec,
    simulateNewReading,
    simTickCount,
    simulationLogs,
    settingsTargetTab,
    setSettingsTargetTab,
  } = useAgriSense();

  const lang = preferences.language;
  const copy = UI_COPY[lang];

  const [tab, setTab] = useState<'supabase' | 'farm' | 'preferences'>(settingsTargetTab);
  useEffect(() => {
    setTab(settingsTargetTab);
  }, [settingsTargetTab]);

  // Supabase connection form
  const initialSaved = getSavedSupabaseCredentials();
  const initialResolved = resolveSupabaseConfig();
  const [sbUrl, setSbUrl] = useState(initialSaved?.url || initialResolved.url || '');
  const [sbKey, setSbKey] = useState(initialSaved?.anonKey || initialResolved.anonKey || '');
  const [sbFeedback, setSbFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [copiedPath, setCopiedPath] = useState(false);

  // Farm profile form
  const [farmName, setFarmName] = useState(activeFarm.farm_name);
  const [farmerName, setFarmerName] = useState(activeFarm.farmer_name);
  const [location, setLocation] = useState(activeFarm.location);
  const [areaAcres, setAreaAcres] = useState(activeFarm.area_acres);
  const [soilType, setSoilType] = useState<SoilType>(activeFarm.soil_type);
  const [primaryCropsText, setPrimaryCropsText] = useState(activeFarm.primary_crops.join(', '));
  const [deviceId, setDeviceId] = useState(activeFarm.device_id);
  const [sensorMode, setSensorMode] = useState<'DEMO_MODE' | 'LIVE_HARDWARE'>(
    activeFarm.sensor_mode
  );
  const [savedBanner, setSavedBanner] = useState(false);

  useEffect(() => {
    setFarmName(activeFarm.farm_name);
    setFarmerName(activeFarm.farmer_name);
    setLocation(activeFarm.location);
    setAreaAcres(activeFarm.area_acres);
    setSoilType(activeFarm.soil_type);
    setPrimaryCropsText(activeFarm.primary_crops.join(', '));
    setDeviceId(activeFarm.device_id);
    setSensorMode(activeFarm.sensor_mode);
  }, [activeFarm]);

  const handleConnect = async (e: React.FormEvent) => {
    e.preventDefault();
    setSbFeedback(null);
    const res = await connectSupabase(sbUrl, sbKey);
    setSbFeedback({ ok: res.ok, text: res.message });
  };

  const handleSeedAll = async () => {
    setSbFeedback(null);
    const res = await syncAllDemoDataToSupabase();
    setSbFeedback({
      ok: res.ok,
      text: res.ok
        ? `Success! Pushed ${res.syncedCount} farms, sensor readings, equipment listings, bookings & forum threads to Supabase.`
        : res.error || 'Could not sync demo data.',
    });
  };

  const handleSaveFarm = (e: React.FormEvent) => {
    e.preventDefault();
    updateActiveFarm({
      farm_name: farmName.trim() || activeFarm.farm_name,
      farmer_name: farmerName.trim() || activeFarm.farmer_name,
      location: location.trim() || activeFarm.location,
      area_acres: Math.max(0.1, Number(areaAcres) || activeFarm.area_acres),
      soil_type: soilType,
      primary_crops: primaryCropsText
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean),
      device_id: deviceId.trim() || activeFarm.device_id,
      sensor_mode: sensorMode,
      connection_status:
        sensorMode === 'DEMO_MODE' ? 'SIMULATED_CONNECTED' : 'AWAITING_HARDWARE',
    });

    addActivity({
      type: 'analysis',
      title: `Updated profile settings for ${farmName}`,
      title_ta: `${farmName} அமைப்புகள் சேமிக்கப்பட்டன`,
      detail: `Soil type: ${soilType} · Device: ${deviceId}`,
      detail_ta: `மண் வகை: ${soilType} · சாதனம்: ${deviceId}`,
    });

    setSavedBanner(true);
    setTimeout(() => setSavedBanner(false), 3000);
  };

  const statusStyles =
    supabaseStatus === 'connected'
      ? {
          bg: 'bg-[#1E5231]/10 border-[#1E5231]/30',
          text: 'text-[#1E5231] dark:text-[#7CD397]',
          label: 'Connected & Syncing Live',
        }
      : supabaseStatus === 'needs_schema'
      ? {
          bg: 'bg-[#D99026]/12 border-[#D99026]/40',
          text: 'text-[#8F590A] dark:text-[#F5C065]',
          label: 'Connected — Schema Needed',
        }
      : supabaseStatus === 'error'
      ? {
          bg: 'bg-[#D04F47]/12 border-[#D04F47]/35',
          text: 'text-[#D04F47]',
          label: 'Connection Error',
        }
      : {
          bg: 'bg-[#F3F5F0] dark:bg-[#19231C] border-[#E0E5DA] dark:border-[#26342B]',
          text: 'text-[#5A695C] dark:text-[#A4B3A6]',
          label: 'Local Browser Storage Mode',
        };

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Header & Professional Tab Bar */}
      <section className="agri-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#1F2B22] dark:text-[#F0F4F0]">
            Workspace &amp; Cloud Settings
          </h2>
          <p className="text-xs text-[#667568] dark:text-[#96A596] mt-0.5">
            Connect Supabase for persistent cloud storage &amp; live simulation streaming, or manage your farm plot and preferences.
          </p>
        </div>

        <div className="inline-flex p-1 bg-[#F3F5F0] dark:bg-[#19231C] border border-[#E0E5DA] dark:border-[#28372D] rounded-lg shrink-0">
          {[
            { id: 'supabase' as const, label: 'Supabase & Sim', icon: Database },
            { id: 'farm' as const, label: 'Farm & ESP32', icon: Sprout },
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

      {/* TAB 1: SUPABASE CLOUD & SIMULATION CONTROL CENTER */}
      {tab === 'supabase' && (
        <div className="space-y-6">
          {/* Status Banner */}
          <section className={`rounded-xl border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${statusStyles.bg}`}>
            <div className="space-y-1">
              <div className={`text-xs font-bold flex items-center gap-2 ${statusStyles.text}`}>
                {supabaseStatus === 'connected' ? (
                  <CheckCircle2 className="w-4 h-4" />
                ) : (
                  <AlertTriangle className="w-4 h-4" />
                )}
                <span>{statusStyles.label}</span>
              </div>
              <p className="text-xs text-[#2B382E] dark:text-[#CFD9D0] leading-relaxed">
                {supabaseMessage}
              </p>
              {supabaseUrlDisplay && (
                <div className="text-[11px] font-mono text-[#5A695C] dark:text-[#96A596]">
                  Project: {supabaseUrlDisplay}
                  {lastSyncedAt && ` · Last sync: ${new Date(lastSyncedAt).toLocaleTimeString()}`}
                </div>
              )}
            </div>

            {supabaseStatus === 'connected' && (
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => void refreshFromSupabase()}
                  disabled={isSyncing}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-white dark:bg-[#141D17] border border-[#1E5231]/30 text-[#1E5231] dark:text-[#7CD397] hover:bg-[#1E5231]/5"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                  <span>Pull Latest</span>
                </button>
                <button
                  type="button"
                  onClick={disconnectSupabase}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-[#D04F47]/40 text-[#D04F47] hover:bg-[#D04F47]/10"
                >
                  <Unplug className="w-3.5 h-3.5" />
                  <span>Disconnect</span>
                </button>
              </div>
            )}
          </section>

          {/* Credentials & Setup Form */}
          <form onSubmit={handleConnect} className="agri-card p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#E0E5DA] dark:border-[#243129]">
              <div>
                <h3 className="font-display text-base font-bold text-[#1F2B22] dark:text-[#F0F4F0]">
                  Connect Your Supabase Project
                </h3>
                <p className="text-xs text-[#667568] mt-0.5">
                  Paste your Project URL &amp; public <code className="font-mono">anon</code> key here (or set <code className="font-mono">VITE_SUPABASE_URL</code> &amp; <code className="font-mono">VITE_SUPABASE_ANON_KEY</code> in <code className="font-mono">.env.local</code>).
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText('supabase/schema.sql');
                  setCopiedPath(true);
                  setTimeout(() => setCopiedPath(false), 2000);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#F3F5F0] dark:bg-[#19231C] border border-[#E0E5DA] dark:border-[#28372D] text-[#1F2B22] dark:text-[#EDF2ED] hover:border-[#1E5231] shrink-0"
              >
                {copiedPath ? <Check className="w-3.5 h-3.5 text-[#2D7A49]" /> : <Copy className="w-3.5 h-3.5" />}
                <span>supabase/schema.sql</span>
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4">
              <label className="block">
                <span className="text-xs font-medium text-[#5A695C] dark:text-[#9AA89C]">
                  Supabase Project URL
                </span>
                <input
                  type="url"
                  required
                  value={sbUrl}
                  onChange={(e) => setSbUrl(e.target.value)}
                  placeholder="https://abcdefghijklmnop.supabase.co"
                  className="mt-1 w-full px-3.5 py-2.5 text-sm font-mono bg-[#F3F5F0] dark:bg-[#19231C] border border-[#E0E5DA] dark:border-[#28372D] rounded-lg text-[#1F2B22] dark:text-[#F0F4F0] focus:outline-none focus:border-[#1E5231]"
                />
              </label>

              <label className="block">
                <span className="text-xs font-medium text-[#5A695C] dark:text-[#9AA89C]">
                  Supabase Anon Public Key
                </span>
                <input
                  type="password"
                  required
                  value={sbKey}
                  onChange={(e) => setSbKey(e.target.value)}
                  placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                  className="mt-1 w-full px-3.5 py-2.5 text-sm font-mono bg-[#F3F5F0] dark:bg-[#19231C] border border-[#E0E5DA] dark:border-[#28372D] rounded-lg text-[#1F2B22] dark:text-[#F0F4F0] focus:outline-none focus:border-[#1E5231]"
                />
              </label>
            </div>

            {sbFeedback && (
              <div
                className={`p-3 rounded-lg text-xs font-medium border ${
                  sbFeedback.ok
                    ? 'bg-[#1E5231]/10 border-[#1E5231]/30 text-[#1E5231] dark:text-[#7CD397]'
                    : 'bg-[#D99026]/12 border-[#D99026]/35 text-[#8F590A] dark:text-[#F5C065]'
                }`}
              >
                {sbFeedback.text}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <button
                type="button"
                onClick={handleSeedAll}
                disabled={isSyncing || !sbUrl || !sbKey}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-lg border border-[#1E5231] text-[#1E5231] dark:text-[#7CD397] dark:border-[#5B9E6A] hover:bg-[#1E5231]/10 disabled:opacity-50 transition-colors"
              >
                <CloudUpload className="w-4 h-4" />
                <span>Seed / Sync All Demo Data to Supabase</span>
              </button>

              <button
                type="submit"
                disabled={isSyncing}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-[#1E5231] text-white hover:bg-[#174026] disabled:opacity-60 shadow-sm transition-colors"
              >
                <Database className="w-4 h-4" />
                <span>{isSyncing ? 'Checking...' : 'Test & Connect Supabase'}</span>
              </button>
            </div>

            {/* Quick 3-step Setup Instructions */}
            <div className="pt-4 border-t border-[#E0E5DA] dark:border-[#243129] grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
              {[
                {
                  n: '01',
                  t: 'Run SQL Schema',
                  d: 'Open Supabase SQL Editor and run the file supabase/schema.sql from this repo to create all 13 tables & RLS.',
                },
                {
                  n: '02',
                  t: 'Connect Credentials',
                  d: 'Paste your Project URL & anon key above (Project Settings → API) and click Test & Connect.',
                },
                {
                  n: '03',
                  t: 'Seed & Stream Live',
                  d: 'Click Seed / Sync All Demo Data, then turn on Auto-Simulation to stream live readings straight to Postgres.',
                },
              ].map((step) => (
                <div
                  key={step.n}
                  className="p-3.5 rounded-lg bg-[#F3F5F0] dark:bg-[#19231C] border border-[#E0E5DA] dark:border-[#28372D]"
                >
                  <div className="font-mono text-[10px] font-bold text-[#1E5231] dark:text-[#7CD397]">
                    STEP {step.n}
                  </div>
                  <div className="font-semibold text-[#1F2B22] dark:text-[#F0F4F0] mt-0.5">
                    {step.t}
                  </div>
                  <p className="text-[11px] text-[#667568] dark:text-[#9AA89C] mt-1 leading-relaxed">
                    {step.d}
                  </p>
                </div>
              ))}
            </div>
          </form>

          {/* Auto-Simulation Stream Controller */}
          <section className="agri-card p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E0E5DA] dark:border-[#243129]">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1E5231] dark:text-[#7CD397]">
                  <Activity className="w-4 h-4" />
                  <span>LIVE ESP32 TELEMETRY SIMULATION</span>
                </div>
                <h3 className="font-display text-base font-bold text-[#1F2B22] dark:text-[#F0F4F0] mt-0.5">
                  Auto-Simulation Stream &amp; Log Persistence
                </h3>
                <p className="text-xs text-[#667568] mt-0.5">
                  Generates realistic NPK, pH, moisture &amp; temperature ticks continuously and writes every tick to <code className="font-mono">sensor_readings</code> + <code className="font-mono">simulation_logs</code> in Supabase.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <select
                  value={autoSimIntervalSec}
                  onChange={(e) => setAutoSimIntervalSec(Number(e.target.value))}
                  aria-label="Simulation interval"
                  className="px-3 py-2 text-xs font-semibold bg-[#F3F5F0] dark:bg-[#19231C] border border-[#E0E5DA] dark:border-[#28372D] rounded-lg text-[#1F2B22] dark:text-[#F0F4F0]"
                >
                  <option value={3}>Every 3s</option>
                  <option value={5}>Every 5s</option>
                  <option value={8}>Every 8s</option>
                  <option value={15}>Every 15s</option>
                  <option value={30}>Every 30s</option>
                </select>

                <button
                  type="button"
                  onClick={() => simulateNewReading(false)}
                  className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-[#E0E5DA] dark:border-[#28372D] bg-[#F3F5F0] dark:bg-[#19231C] hover:border-[#1E5231]"
                >
                  Push 1 Tick Now
                </button>

                <button
                  type="button"
                  onClick={toggleAutoSim}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg transition-colors ${
                    autoSimEnabled
                      ? 'bg-[#D99026] text-[#1D1302] hover:bg-[#C6811E]'
                      : 'bg-[#1E5231] text-white hover:bg-[#174026]'
                  }`}
                >
                  {autoSimEnabled ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>{autoSimEnabled ? 'Pause Auto-Sim' : 'Start Auto-Sim'}</span>
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-[#667568]">
                <span className="font-semibold">Recent Simulation Events ({simulationLogs.length})</span>
                <span className="font-mono">Session ticks: {simTickCount}</span>
              </div>

              {simulationLogs.length === 0 ? (
                <div className="p-6 text-center rounded-lg bg-[#F3F5F0] dark:bg-[#19231C] text-xs text-[#667568]">
                  Click <strong>Push 1 Tick Now</strong> or <strong>Start Auto-Sim</strong> to start recording live simulation events.
                </div>
              ) : (
                <div className="border border-[#E0E5DA] dark:border-[#243129] rounded-lg overflow-hidden">
                  <div className="max-h-56 overflow-y-auto divide-y divide-[#E0E5DA] dark:divide-[#243129]">
                    {simulationLogs.slice(0, 12).map((log, i) => (
                      <div
                        key={log.id || i}
                        className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs hover:bg-[#F3F5F0]/60 dark:hover:bg-[#19231C]"
                      >
                        <div className="min-w-0 flex items-center gap-2.5">
                          <span className="px-1.5 py-0.5 text-[9px] font-mono font-bold rounded bg-[#1E5231]/10 text-[#1E5231] dark:text-[#7CD397] shrink-0">
                            {log.event_type}
                          </span>
                          <span className="truncate text-[#1F2B22] dark:text-[#EDF2ED]">
                            {log.title}
                          </span>
                        </div>
                        <span className="font-mono text-[11px] text-[#778477] shrink-0">
                          {log.created_at
                            ? new Date(log.created_at).toLocaleTimeString()
                            : 'now'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: FARM & ESP32 CONFIG */}
      {tab === 'farm' && (
        <form onSubmit={handleSaveFarm} className="agri-card p-6 space-y-5">
          {savedBanner && (
            <div className="p-3.5 rounded-lg bg-[#1E5231]/10 border border-[#1E5231]/30 text-sm text-[#1E5231] dark:text-[#89C474] font-medium flex items-center gap-2">
              <Check className="w-4 h-4" />
              <span>
                Farm profile saved{supabaseStatus === 'connected' ? ' & synced to Supabase!' : ' locally.'}
              </span>
            </div>
          )}

          <div className="pb-3 border-b border-[#E0E5DA] dark:border-[#243129]">
            <h3 className="font-display text-lg font-bold text-[#1F2B22] dark:text-[#F0F4F0]">
              {copy.farmDetailsTitle}
            </h3>
            <p className="text-xs text-[#667568] mt-0.5">
              Changes update the active farm across Overview, Crop Recommendations, Calendar, Yield AI &amp; Reports.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="text-xs font-medium text-[#667568]">Farm Name</span>
              <input
                type="text"
                value={farmName}
                onChange={(e) => setFarmName(e.target.value)}
                className="mt-1 w-full px-3 py-2 text-sm bg-[#F3F5F0] dark:bg-[#19231C] border border-[#E0E5DA] dark:border-[#28372D] rounded-lg text-[#1F2B22] dark:text-[#F0F4F0]"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-[#667568]">Farmer Name</span>
              <input
                type="text"
                value={farmerName}
                onChange={(e) => setFarmerName(e.target.value)}
                className="mt-1 w-full px-3 py-2 text-sm bg-[#F3F5F0] dark:bg-[#19231C] border border-[#E0E5DA] dark:border-[#28372D] rounded-lg text-[#1F2B22] dark:text-[#F0F4F0]"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-[#667568]">Location</span>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="mt-1 w-full px-3 py-2 text-sm bg-[#F3F5F0] dark:bg-[#19231C] border border-[#E0E5DA] dark:border-[#28372D] rounded-lg text-[#1F2B22] dark:text-[#F0F4F0]"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-[#667568]">Farm Size (acres)</span>
              <input
                type="number"
                step="0.1"
                min="0.1"
                value={areaAcres}
                onChange={(e) => setAreaAcres(Number(e.target.value))}
                className="mt-1 w-full px-3 py-2 text-sm font-mono bg-[#F3F5F0] dark:bg-[#19231C] border border-[#E0E5DA] dark:border-[#28372D] rounded-lg text-[#1F2B22] dark:text-[#F0F4F0]"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-[#667568]">Soil Type</span>
              <select
                value={soilType}
                onChange={(e) => setSoilType(e.target.value as SoilType)}
                className="mt-1 w-full px-3 py-2 text-sm bg-[#F3F5F0] dark:bg-[#19231C] border border-[#E0E5DA] dark:border-[#28372D] rounded-lg text-[#1F2B22] dark:text-[#F0F4F0]"
              >
                {SOIL_TYPES.map((s) => (
                  <option key={s} value={s}>
                    {SOIL_TYPES_I18N[s]?.[lang] || s}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-medium text-[#667568]">
                Primary Crops (comma separated)
              </span>
              <input
                type="text"
                value={primaryCropsText}
                onChange={(e) => setPrimaryCropsText(e.target.value)}
                className="mt-1 w-full px-3 py-2 text-sm bg-[#F3F5F0] dark:bg-[#19231C] border border-[#E0E5DA] dark:border-[#28372D] rounded-lg text-[#1F2B22] dark:text-[#F0F4F0]"
              />
            </label>
          </div>

          <div className="pt-4 border-t border-[#E0E5DA] dark:border-[#243129]">
            <h4 className="font-display text-base font-semibold text-[#1F2B22] dark:text-[#F0F4F0]">
              {copy.sensorConfigTitle}
            </h4>
            <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-4">
              <label className="block">
                <span className="text-xs font-medium text-[#667568]">ESP32 Device ID</span>
                <input
                  type="text"
                  value={deviceId}
                  onChange={(e) => setDeviceId(e.target.value)}
                  className="mt-1 w-full px-3 py-2 text-sm font-mono bg-[#F3F5F0] dark:bg-[#19231C] border border-[#E0E5DA] dark:border-[#28372D] rounded-lg text-[#1F2B22] dark:text-[#F0F4F0]"
                />
              </label>

              <label className="block">
                <span className="text-xs font-medium text-[#667568]">Operating Mode</span>
                <select
                  value={sensorMode}
                  onChange={(e) => setSensorMode(e.target.value as 'DEMO_MODE' | 'LIVE_HARDWARE')}
                  className="mt-1 w-full px-3 py-2 text-sm bg-[#F3F5F0] dark:bg-[#19231C] border border-[#E0E5DA] dark:border-[#28372D] rounded-lg text-[#1F2B22] dark:text-[#F0F4F0]"
                >
                  <option value="DEMO_MODE">Demo Mode (Simulated ESP32)</option>
                  <option value="LIVE_HARDWARE">Live Hardware (Awaiting ESP32 POST)</option>
                </select>
              </label>

              <div>
                <span className="text-xs font-medium text-[#667568]">Last Received Reading</span>
                <div className="mt-1 px-3 py-2 text-xs font-mono bg-[#F3F5F0] dark:bg-[#19231C] border border-[#E0E5DA] dark:border-[#28372D] rounded-lg text-[#1F2B22] dark:text-[#EDF2ED] tabular-nums">
                  {new Date(latestReading.timestamp).toLocaleTimeString()} ·{' '}
                  {latestReading.source === 'HARDWARE_ESP32' ? 'Hardware' : 'Demo'}
                </div>
              </div>
            </div>
          </div>

          <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={resetDemoState}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg border border-[#E0E5DA] dark:border-[#28372D] text-[#667568] hover:text-[#D04F47] hover:border-[#D04F47]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Prototype Defaults</span>
            </button>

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

      {/* TAB 3: DISPLAY & ALERT PREFERENCES */}
      {tab === 'preferences' && (
        <section className="agri-card p-6 space-y-5">
          <div className="pb-3 border-b border-[#E0E5DA] dark:border-[#243129]">
            <h3 className="font-display text-lg font-bold text-[#1F2B22] dark:text-[#F0F4F0]">
              {copy.preferencesTitle}
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="block">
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
                className="mt-1 w-full px-3 py-2 text-sm bg-[#F3F5F0] dark:bg-[#19231C] border border-[#E0E5DA] dark:border-[#28372D] rounded-lg text-[#1F2B22] dark:text-[#F0F4F0]"
              >
                {LANGUAGE_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.nativeLabel} ({opt.label})
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-medium text-[#667568]">Temperature Unit</span>
              <select
                value={preferences.temperatureUnit}
                onChange={(e) => updatePreferences({ temperatureUnit: e.target.value as 'C' | 'F' })}
                className="mt-1 w-full px-3 py-2 text-sm bg-[#F3F5F0] dark:bg-[#19231C] border border-[#E0E5DA] dark:border-[#28372D] rounded-lg text-[#1F2B22] dark:text-[#F0F4F0]"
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
                className="mt-1 w-full px-3 py-2 text-sm bg-[#F3F5F0] dark:bg-[#19231C] border border-[#E0E5DA] dark:border-[#28372D] rounded-lg text-[#1F2B22] dark:text-[#F0F4F0]"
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
                className="mt-1 w-full px-3 py-2 text-sm font-mono bg-[#F3F5F0] dark:bg-[#19231C] border border-[#E0E5DA] dark:border-[#28372D] rounded-lg text-[#1F2B22] dark:text-[#F0F4F0]"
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
                <span className="text-xs text-[#1F2B22] dark:text-[#EDF2ED]">
                  Enable Soil Health Alerts
                </span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={preferences.enableWeatherAlerts}
                  onChange={(e) => updatePreferences({ enableWeatherAlerts: e.target.checked })}
                  className="accent-[#1E5231] w-4 h-4"
                />
                <span className="text-xs text-[#1F2B22] dark:text-[#EDF2ED]">
                  Enable Weather &amp; Rain Alerts
                </span>
              </label>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
