import React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  CloudRain,
  CloudSun,
  Database,
  Droplets,
  FileScan,
  Info,
  Landmark,
  MapPin,
  Pause,
  Play,
  RefreshCw,
  Sparkles,
  Sun,
  Thermometer,
  Tractor,
  Users,
  Wind,
} from 'lucide-react';
import { useAgriSense } from '../context/AgriSenseContext';
import {
  CROP_NAMES_I18N,
  SOIL_TYPES_I18N,
  UI_COPY,
  WATER_REQ_I18N,
  WEATHER_COND_I18N,
} from '../i18n/translations';
import { CropVisual } from '../components/Common/CropVisual';

export const OverviewPage: React.FC = () => {
  const {
    activeFarm,
    latestReading,
    simulateNewReading,
    autoSimEnabled,
    toggleAutoSim,
    autoSimIntervalSec,
    simTickCount,
    supabaseStatus,
    lastSyncedAt,
    setSettingsTargetTab,
    weather,
    alerts,
    activities,
    topCropRecommendations,
    preferences,
    setActivePage,
  } = useAgriSense();

  const lang = preferences.language;
  const copy = UI_COPY[lang];

  const formatTemp = (c: number) =>
    preferences.temperatureUnit === 'F'
      ? `${((c * 9) / 5 + 32).toFixed(1)}°F`
      : `${c.toFixed(1)}°C`;

  const formatArea = (acres: number) =>
    preferences.areaUnit === 'hectares'
      ? `${(acres * 0.4047).toFixed(2)} ${copy.hectares}`
      : `${acres.toFixed(1)} ${copy.acres}`;

  const lastTime = new Date(latestReading.timestamp).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });

  const moistureStatus =
    latestReading.moisture < preferences.moistureAlertThreshold
      ? { label: copy.statusBelowTarget, color: 'text-[#E9A23B]' }
      : { label: copy.statusNominal, color: 'text-[#245B36] dark:text-[#7BB466]' };

  const phStatus =
    latestReading.ph < 6.0 || latestReading.ph > 7.6
      ? { label: copy.statusWatchRange, color: 'text-[#E9A23B]' }
      : { label: copy.statusBalanced, color: 'text-[#245B36] dark:text-[#7BB466]' };

  const nStatus =
    latestReading.nitrogen < 40
      ? { label: copy.statusLow, color: 'text-[#D65B52]' }
      : { label: copy.statusAdequate, color: 'text-[#245B36] dark:text-[#7BB466]' };

  const tempStatus =
    latestReading.temperature > 34
      ? { label: copy.statusWarm, color: 'text-[#E9A23B]' }
      : { label: copy.statusNormal, color: 'text-[#245B36] dark:text-[#7BB466]' };

  const soilBars = [
    {
      label: copy.nitrogen,
      value: `${latestReading.nitrogen} mg/kg`,
      pct: Math.min(100, Math.round((latestReading.nitrogen / 150) * 100)),
      target: '40 – 120 mg/kg',
      ok: latestReading.nitrogen >= 40,
    },
    {
      label: copy.phosphorus,
      value: `${latestReading.phosphorus} mg/kg`,
      pct: Math.min(100, Math.round((latestReading.phosphorus / 80) * 100)),
      target: '25 – 65 mg/kg',
      ok: latestReading.phosphorus >= 25,
    },
    {
      label: copy.potassium,
      value: `${latestReading.potassium} mg/kg`,
      pct: Math.min(100, Math.round((latestReading.potassium / 240) * 100)),
      target: '110 – 220 mg/kg',
      ok: latestReading.potassium >= 110,
    },
    {
      label: copy.soilPh,
      value: latestReading.ph.toFixed(1),
      pct: Math.min(100, Math.round(((latestReading.ph - 4.0) / 5.0) * 100)),
      target: '6.0 – 7.5 pH',
      ok: latestReading.ph >= 6.0 && latestReading.ph <= 7.5,
    },
    {
      label: copy.soilMoisture,
      value: `${latestReading.moisture}%`,
      pct: Math.min(100, Math.round(latestReading.moisture)),
      target: `${preferences.moistureAlertThreshold}% – 70%`,
      ok: latestReading.moisture >= preferences.moistureAlertThreshold,
    },
  ];

  return (
    <div className="space-y-6">
      {/* A. Executive Command Center Hero */}
      <section className="relative overflow-hidden rounded-2xl border border-[#1B4A2B]/30 bg-gradient-to-br from-[#163D24] via-[#1E5231] to-[#122D1B] text-white p-6 sm:p-7 shadow-md">
        <img
          src="/src/assets/images/crop_groundnut_1796295527858.jpg"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover opacity-[0.14] mix-blend-luminosity pointer-events-none"
        />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 backdrop-blur-sm border border-white/20 text-[#D8F5DF]">
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    supabaseStatus === 'connected' ? 'bg-[#6EE79A] live-dot' : 'bg-[#FCD34D]'
                  }`}
                />
                {supabaseStatus === 'connected'
                  ? `Supabase Live${lastSyncedAt ? ` · ${new Date(lastSyncedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : ''}`
                  : 'Local Demo Storage'}
              </span>
              {autoSimEnabled && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#2D7A49]/80 border border-[#6EE79A]/40 text-white">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#6EE79A] live-dot" />
                  Auto-Stream {autoSimIntervalSec}s · {simTickCount} ticks
                </span>
              )}
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
              {copy.goodMorning}
            </h2>
            <p className="text-sm text-[#D6E6D9] leading-relaxed">
              {copy.dashboardSubtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => simulateNewReading(false)}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-lg bg-white text-[#1E5231] hover:bg-[#F3F7F2] shadow-sm transition-colors whitespace-nowrap"
            >
              <RefreshCw className="w-4 h-4" />
              <span>{copy.simulateReading}</span>
            </button>

            <button
              type="button"
              onClick={toggleAutoSim}
              className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-lg border transition-colors whitespace-nowrap ${
                autoSimEnabled
                  ? 'bg-[#D99026] border-[#F0B452] text-[#1D1302] hover:bg-[#C6811E]'
                  : 'bg-white/12 border-white/25 text-white hover:bg-white/20 backdrop-blur-sm'
              }`}
            >
              {autoSimEnabled ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{autoSimEnabled ? 'Pause Stream' : 'Auto-Stream'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSettingsTargetTab('supabase');
                setActivePage('settings');
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs sm:text-sm font-medium rounded-lg bg-white/10 border border-white/20 text-white hover:bg-white/20 backdrop-blur-sm whitespace-nowrap"
            >
              <Database className="w-4 h-4 text-[#8CE6A8]" />
              <span>Cloud DB</span>
            </button>
          </div>
        </div>

        {/* Farm Metadata Strip */}
        <div className="relative z-10 mt-6 pt-4 border-t border-white/15 grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
          <div>
            <div className="text-[11px] text-[#B7CEBC]">{copy.farmLocation}</div>
            <div className="font-semibold text-white mt-0.5 truncate">
              {activeFarm.farm_name}
            </div>
            <div className="text-xs text-[#C7DACB] flex items-center gap-1 mt-0.5 truncate">
              <MapPin className="w-3 h-3 shrink-0" />
              <span className="truncate">{activeFarm.location}</span>
            </div>
          </div>

          <div>
            <div className="text-[11px] text-[#B7CEBC]">{copy.farmArea}</div>
            <div className="font-semibold text-white mt-0.5 tabular-nums">
              {formatArea(activeFarm.area_acres)}
            </div>
            <div className="text-xs text-[#C7DACB] mt-0.5">
              {SOIL_TYPES_I18N[activeFarm.soil_type]?.[lang] || activeFarm.soil_type}
            </div>
          </div>

          <div>
            <div className="text-[11px] text-[#B7CEBC]">{copy.lastUpdated}</div>
            <div className="font-mono font-semibold text-white mt-0.5 tabular-nums">
              {lastTime}
            </div>
            <div className="text-xs text-[#C7DACB] mt-0.5 font-mono">
              {activeFarm.device_id}
            </div>
          </div>

          <div>
            <div className="text-[11px] text-[#B7CEBC]">Telemetry &amp; Storage</div>
            <div className="font-semibold text-[#8CE6A8] mt-0.5">
              {latestReading.source === 'HARDWARE_ESP32'
                ? copy.hardwareConnected
                : 'ESP32 Demo Active'}
            </div>
            <div className="text-xs text-[#C7DACB] mt-0.5">
              {simTickCount > 0 ? `${simTickCount} simulated ticks logged` : 'Ready for live stream'}
            </div>
          </div>
        </div>
      </section>

      {/* B. Farm Overview 4 Metrics */}
      <section aria-label="Key Soil Metrics" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="agri-card agri-card-interactive p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[#667568] dark:text-[#96A596]">
            <span>{copy.soilMoisture}</span>
            <span className="w-8 h-8 rounded-lg bg-[#2B6E8C]/10 flex items-center justify-center">
              <Droplets className="w-4 h-4 text-[#2B6E8C] dark:text-[#7EC4E0]" />
            </span>
          </div>
          <div className="mt-2 font-mono text-3xl font-bold text-[#1F2B22] dark:text-[#F0F4F0] tabular-nums">
            {latestReading.moisture}%
          </div>
          <div className="mt-2 flex items-center justify-between text-xs">
            <span className={`font-semibold ${moistureStatus.color}`}>{moistureStatus.label}</span>
            <span className="text-[#778477] dark:text-[#8E9D8E]">{copy.demoDataTag}</span>
          </div>
        </div>

        <div className="agri-card agri-card-interactive p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[#667568] dark:text-[#96A596]">
            <span>{copy.soilPh}</span>
            <span className="w-8 h-8 rounded-lg bg-[#1E5231]/10 flex items-center justify-center font-mono text-[11px] font-bold text-[#1E5231] dark:text-[#7CD397]">
              pH
            </span>
          </div>
          <div className="mt-2 font-mono text-3xl font-bold text-[#1F2B22] dark:text-[#F0F4F0] tabular-nums">
            {latestReading.ph.toFixed(1)}
          </div>
          <div className="mt-2 flex items-center justify-between text-xs">
            <span className={`font-semibold ${phStatus.color}`}>{phStatus.label}</span>
            <span className="text-[#778477] dark:text-[#8E9D8E]">{copy.demoDataTag}</span>
          </div>
        </div>

        <div className="agri-card agri-card-interactive p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[#667568] dark:text-[#96A596]">
            <span>{copy.nitrogen}</span>
            <span className="w-8 h-8 rounded-lg bg-[#6B9B55]/15 flex items-center justify-center font-mono text-[10px] font-bold text-[#3B6B28] dark:text-[#96CE7B]">
              N
            </span>
          </div>
          <div className="mt-2 font-mono text-3xl font-bold text-[#1F2B22] dark:text-[#F0F4F0] tabular-nums">
            {latestReading.nitrogen}{' '}
            <span className="text-xs font-normal text-[#778477]">mg/kg</span>
          </div>
          <div className="mt-2 flex items-center justify-between text-xs">
            <span className={`font-semibold ${nStatus.color}`}>{nStatus.label}</span>
            <span className="text-[#778477] dark:text-[#8E9D8E]">{copy.demoDataTag}</span>
          </div>
        </div>

        <div className="agri-card agri-card-interactive p-5">
          <div className="flex items-center justify-between text-xs font-medium text-[#667568] dark:text-[#96A596]">
            <span>{copy.soilTemp}</span>
            <span className="w-8 h-8 rounded-lg bg-[#D99026]/12 flex items-center justify-center">
              <Thermometer className="w-4 h-4 text-[#D99026]" />
            </span>
          </div>
          <div className="mt-2 font-mono text-3xl font-bold text-[#1F2B22] dark:text-[#F0F4F0] tabular-nums">
            {formatTemp(latestReading.temperature)}
          </div>
          <div className="mt-2 flex items-center justify-between text-xs">
            <span className={`font-semibold ${tempStatus.color}`}>{tempStatus.label}</span>
            <span className="text-[#778477] dark:text-[#8E9D8E]">{copy.demoDataTag}</span>
          </div>
        </div>
      </section>

      {/* B2. Unified Agricultural Intelligence Quick-Launch Hub */}
      <section aria-label="Integrated Platform Modules" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {[
          {
            page: 'equipment' as const,
            title: 'Equipment Renting',
            sub: 'Tractors, drones, rotavators & harvesters synced to crop stages',
            tag: 'NEW',
            icon: Tractor,
            accent: 'bg-[#245B36]/10 text-[#245B36] dark:text-[#89C474]',
          },
          {
            page: 'forum' as const,
            title: 'Farmer Community Forum',
            sub: 'District, state & global peer Q&A, weather & mandi discussions',
            tag: 'NEW',
            icon: Users,
            accent: 'bg-[#2B6E8C]/10 text-[#2B6E8C] dark:text-[#7EC4E0]',
          },
          {
            page: 'yield' as const,
            title: 'AI Yield & Harvest Window',
            sub: 'Output range, revenue estimate & safest dry harvest days',
            tag: 'HIGHLIGHT',
            icon: Sparkles,
            accent: 'bg-[#E9A23B]/15 text-[#9A6311] dark:text-[#F5C065]',
          },
          {
            page: 'calendar' as const,
            title: 'Dynamic Crop Calendar',
            sub: 'Weather-adaptive sowing → irrigation → nutrient → harvest plan',
            tag: 'ADAPTIVE',
            icon: CalendarDays,
            accent: 'bg-[#6B9B55]/15 text-[#3B6B28] dark:text-[#96CE7B]',
          },
          {
            page: 'schemes' as const,
            title: 'Govt Scheme Navigator',
            sub: 'Eligibility-matched PM-KISAN, PMFBY, PMKSY, SMAM & state portals',
            tag: 'MATCHED',
            icon: Landmark,
            accent: 'bg-[#5A5F8A]/12 text-[#454A75] dark:text-[#B3B8E3]',
          },
          {
            page: 'soil' as const,
            title: 'Soil Report OCR',
            sub: 'Extract NPK, pH, EC & OC from printed Soil Health Cards',
            tag: 'NO IoT NEEDED',
            icon: FileScan,
            accent: 'bg-[#B85D3B]/12 text-[#9B492A] dark:text-[#E59B7E]',
          },
        ].map((mod) => (
          <button
            key={mod.title}
            type="button"
            onClick={() => setActivePage(mod.page)}
            className="text-left agri-card agri-card-interactive p-4 flex items-start gap-3.5 group"
          >
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${mod.accent}`}>
              <mod.icon className="w-5 h-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-display font-bold text-sm text-[#1F2B22] dark:text-[#F0F4F0] group-hover:text-[#1E5231] dark:group-hover:text-[#89C474]">
                  {mod.title}
                </span>
                <span className="text-[9px] font-bold tracking-wider px-1.5 py-0.5 rounded bg-[#F3F5F0] dark:bg-[#1E2A22] border border-[#E0E5DA] dark:border-[#2A382E] text-[#667568] dark:text-[#96A596] shrink-0">
                  {mod.tag}
                </span>
              </div>
              <p className="text-xs text-[#667568] dark:text-[#96A596] mt-1 leading-snug">
                {mod.sub}
              </p>
              <div className="mt-2 text-[11px] font-semibold text-[#1E5231] dark:text-[#7CD397] inline-flex items-center gap-1 opacity-80 group-hover:opacity-100">
                <span>Open module</span>
                <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
              </div>
            </div>
          </button>
        ))}
      </section>

      {/* C. Soil Health Summary & E. Weather Overview */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#26332A] rounded-lg p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E2E6DC] dark:border-[#26332A]">
              <div>
                <h3 className="font-display font-semibold text-base text-[#27332A] dark:text-[#F0F4F0]">
                  {copy.soilHealthSummary}
                </h3>
                <p className="text-xs text-[#778477] dark:text-[#96A596] mt-0.5">
                  {copy.soilBarsSub}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActivePage('soil')}
                className="text-xs font-medium text-[#245B36] dark:text-[#7BB466] hover:underline inline-flex items-center gap-1 whitespace-nowrap shrink-0"
              >
                <span>{copy.viewAll}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              {soilBars.map((bar) => (
                <div key={bar.label}>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-medium text-[#27332A] dark:text-[#EDF2ED]">
                      {bar.label}
                    </span>
                    <div className="flex items-center gap-2 tabular-nums">
                      <span className="text-[#778477] dark:text-[#96A596]">Ref: {bar.target}</span>
                      <span className="font-mono font-semibold text-[#27332A] dark:text-[#F0F4F0]">
                        {bar.value}
                      </span>
                    </div>
                  </div>
                  <div className="w-full h-2 bg-[#EEF1EA] dark:bg-[#232F27] rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        bar.ok ? 'bg-[#245B36] dark:bg-[#6B9B55]' : 'bg-[#E9A23B]'
                      }`}
                      style={{ width: `${bar.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#26332A] rounded-lg p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E2E6DC] dark:border-[#26332A]">
              <div>
                <h3 className="font-display font-semibold text-base text-[#27332A] dark:text-[#F0F4F0]">
                  {copy.weatherOverview}
                </h3>
                <p className="text-xs text-[#778477] dark:text-[#96A596] mt-0.5">
                  {copy.weatherDemoSub}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActivePage('weather')}
                className="text-xs font-medium text-[#245B36] dark:text-[#7BB466] hover:underline inline-flex items-center gap-1 whitespace-nowrap shrink-0"
              >
                <span>{copy.viewAll}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="mt-4 flex items-center justify-between">
              <div>
                <div className="font-mono text-3xl font-semibold text-[#27332A] dark:text-[#F0F4F0] tabular-nums">
                  {formatTemp(weather.temperature)}
                </div>
                <div className="text-sm text-[#778477] dark:text-[#96A596] mt-0.5">
                  {WEATHER_COND_I18N[weather.condition]?.[lang] || weather.condition}
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3 text-right text-xs">
                <div>
                  <div className="text-[#778477] dark:text-[#96A596] flex items-center justify-end gap-1">
                    <Droplets className="w-3.5 h-3.5" />
                    <span>{lang === 'ta' ? 'ஈரம்' : 'Hum.'}</span>
                  </div>
                  <div className="font-mono font-semibold text-[#27332A] dark:text-[#F0F4F0] mt-0.5 tabular-nums">
                    {weather.humidity}%
                  </div>
                </div>
                <div>
                  <div className="text-[#778477] dark:text-[#96A596] flex items-center justify-end gap-1">
                    <CloudRain className="w-3.5 h-3.5" />
                    <span>{lang === 'ta' ? 'மழை' : 'Rain'}</span>
                  </div>
                  <div className="font-mono font-semibold text-[#27332A] dark:text-[#F0F4F0] mt-0.5 tabular-nums">
                    {weather.rainfall_probability}%
                  </div>
                </div>
                <div>
                  <div className="text-[#778477] dark:text-[#96A596] flex items-center justify-end gap-1">
                    <Wind className="w-3.5 h-3.5" />
                    <span>{lang === 'ta' ? 'காற்று' : 'Wind'}</span>
                  </div>
                  <div className="font-mono font-semibold text-[#27332A] dark:text-[#F0F4F0] mt-0.5 tabular-nums">
                    {weather.wind_speed} km/h
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-5 pt-4 border-t border-[#E2E6DC] dark:border-[#26332A] grid grid-cols-5 gap-2">
              {weather.forecast.slice(0, 5).map((day) => {
                const Icon =
                  day.condition === 'Sunny'
                    ? Sun
                    : day.condition === 'Partly Cloudy'
                    ? CloudSun
                    : CloudRain;
                return (
                  <div
                    key={day.date}
                    className="bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md p-2 text-center"
                  >
                    <div className="text-[11px] font-medium text-[#27332A] dark:text-[#EDF2ED] truncate">
                      {lang === 'ta' ? day.day_ta : day.day}
                    </div>
                    <Icon className="w-4 h-4 text-[#245B36] dark:text-[#7BB466] mx-auto my-1.5" />
                    <div className="font-mono text-xs font-semibold text-[#27332A] dark:text-[#F0F4F0] tabular-nums">
                      {day.temp_max}°
                    </div>
                    <div className="text-[10px] text-[#778477] dark:text-[#96A596] tabular-nums">
                      {day.rainfall_probability}%
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* D. Crop Recommendation Preview */}
      <section className="bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#26332A] rounded-lg p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[#E2E6DC] dark:border-[#26332A]">
          <div>
            <h3 className="font-display font-semibold text-base text-[#27332A] dark:text-[#F0F4F0]">
              {copy.cropPreviewTitle}
            </h3>
            <p className="text-xs text-[#778477] dark:text-[#96A596] mt-0.5">
              {copy.ruleBasedTag} · {copy.cropPreviewSub}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setActivePage('crops')}
            className="text-xs font-medium text-[#245B36] dark:text-[#7BB466] hover:underline inline-flex items-center gap-1 whitespace-nowrap shrink-0"
          >
            <span>{copy.exploreCrops}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
          {topCropRecommendations.map((crop) => {
            const cropLabel = CROP_NAMES_I18N[crop.crop_id]?.[lang] || crop.crop_name;
            const waterLabel = WATER_REQ_I18N[crop.water_requirement]?.[lang] || crop.water_requirement;
            return (
            <div
              key={crop.crop_id}
              className="border border-[#E2E6DC] dark:border-[#26332A] rounded-md overflow-hidden bg-white dark:bg-[#1B251E] flex flex-col"
            >
              <CropVisual
                cropName={cropLabel}
                imageUrl={crop.image_url}
                className="w-full h-36"
              />
              <div className="p-4 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <h4 className="font-display font-semibold text-base text-[#27332A] dark:text-[#F0F4F0]">
                      {cropLabel}
                    </h4>
                    <span className="font-mono text-sm font-semibold text-[#245B36] dark:text-[#7BB466] tabular-nums">
                      {crop.suitability_score}%
                    </span>
                  </div>
                  <div className="text-xs text-[#778477] dark:text-[#96A596] mt-1">
                    {lang === 'ta' ? crop.growing_duration_ta : crop.growing_duration} · {waterLabel}
                  </div>
                  <p className="text-xs text-[#27332A] dark:text-[#DCE5DC] mt-2.5 leading-relaxed">
                    {lang === 'ta' ? crop.explanation_ta : crop.explanation}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActivePage('crops')}
                  className="mt-3 text-left text-xs font-medium text-[#245B36] dark:text-[#7BB466] hover:underline"
                >
                  {copy.whyThisCrop} →
                </button>
              </div>
            </div>
            );
          })}
        </div>
      </section>

      {/* F. Recent Activity & G. Important Alerts */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#26332A] rounded-lg p-5">
          <div className="pb-3 border-b border-[#E2E6DC] dark:border-[#26332A] flex items-center justify-between">
            <h3 className="font-display font-semibold text-base text-[#27332A] dark:text-[#F0F4F0]">
              {copy.importantAlerts}
            </h3>
            <span className="text-xs text-[#778477] dark:text-[#96A596] tabular-nums">
              {alerts.length} {lang === 'ta' ? 'செய்திகள்' : 'active'}
            </span>
          </div>
          <div className="mt-3 divide-y divide-[#E2E6DC] dark:divide-[#26332A]">
            {alerts.length === 0 ? (
              <p className="py-6 text-sm text-[#778477] dark:text-[#96A596]">
                {lang === 'ta'
                  ? 'தற்போது முக்கிய எச்சரிக்கைகள் இல்லை.'
                  : 'All monitored parameters are currently within configured ranges.'}
              </p>
            ) : (
              alerts.map((alert) => {
                const Icon =
                  alert.severity === 'danger'
                    ? AlertCircle
                    : alert.severity === 'warning'
                    ? AlertTriangle
                    : Info;
                const badgeText =
                  alert.severity === 'danger'
                    ? lang === 'ta'
                      ? 'அவசரம்'
                      : 'Action Needed'
                    : alert.severity === 'warning'
                    ? lang === 'ta'
                      ? 'கவனம்'
                      : 'Attention'
                    : lang === 'ta'
                    ? 'தகவல்'
                    : 'Advisory';
                const tone =
                  alert.severity === 'danger'
                    ? 'text-[#D65B52]'
                    : alert.severity === 'warning'
                    ? 'text-[#E9A23B]'
                    : 'text-[#245B36] dark:text-[#7BB466]';

                return (
                  <div key={alert.id} className="py-3 flex items-start gap-3">
                    <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${tone}`} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-medium text-[#27332A] dark:text-[#F0F4F0]">
                          {lang === 'ta' ? alert.title_ta : alert.title}
                        </span>
                        <span className={`text-[11px] font-semibold shrink-0 ${tone}`}>
                          {badgeText}
                        </span>
                      </div>
                      <p className="text-xs text-[#778477] dark:text-[#96A596] mt-1 leading-relaxed">
                        {lang === 'ta' ? alert.description_ta : alert.description}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="lg:col-span-7 bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#26332A] rounded-lg p-5">
          <div className="pb-3 border-b border-[#E2E6DC] dark:border-[#26332A] flex items-center justify-between">
            <h3 className="font-display font-semibold text-base text-[#27332A] dark:text-[#F0F4F0]">
              {copy.recentActivity}
            </h3>
            <span className="text-xs text-[#778477] dark:text-[#96A596]">{copy.demoDataTag}</span>
          </div>
          <div className="mt-3 divide-y divide-[#E2E6DC] dark:divide-[#26332A]">
            {activities.slice(0, 5).map((item) => (
              <div key={item.id} className="py-3 flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="text-sm font-medium text-[#27332A] dark:text-[#F0F4F0]">
                    {lang === 'ta' ? item.title_ta : item.title}
                  </div>
                  <div className="text-xs text-[#778477] dark:text-[#96A596] mt-0.5">
                    {lang === 'ta' ? item.detail_ta : item.detail}
                  </div>
                </div>
                <span className="font-mono text-[11px] text-[#778477] dark:text-[#96A596] whitespace-nowrap shrink-0 tabular-nums">
                  {new Date(item.timestamp).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};
