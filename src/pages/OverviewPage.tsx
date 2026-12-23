import React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  CloudOff,
  CloudRain,
  CloudSun,
  Droplets,
  FileScan,
  Info,
  Landmark,
  MapPin,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Tractor,
  TrendingUp,
  Users,
  Wheat,
  Wind,
} from 'lucide-react';
import { useAgriSense } from '../context/AgriSenseContext';
import { sourceLabelForReading } from '../data/agrisenseData';
import {
  SOIL_TYPES_I18N,
  UI_COPY,
  WEATHER_COND_I18N,
} from '../i18n/translations';

export const OverviewPage: React.FC = () => {
  const {
    activeFarm,
    latestReading,
    hasUserSoilData,
    supabaseStatus,
    syncFromSupabase,
    weather,
    refreshWeather,
    notifications,
    activities,
    preferences,
    setActivePage,
    setSettingsTargetTab,
  } = useAgriSense();

  const lang = preferences.language;
  const copy = UI_COPY[lang];

  const formatTemp = (c: number) =>
    preferences.temperatureUnit === 'F'
      ? `${((c * 9) / 5 + 32).toFixed(1)}°F`
      : `${c.toFixed(1)}°C`;

  const formatArea = (acres: number) => {
    if (!acres || acres <= 0) return 'Not set';
    return preferences.areaUnit === 'hectares'
      ? `${(acres * 0.4047).toFixed(2)} ${copy.hectares}`
      : `${acres.toFixed(1)} ${copy.acres}`;
  };

  const readingSourceMeta = latestReading ? sourceLabelForReading(latestReading.source) : null;

  const sourceBadgeClass =
    readingSourceMeta?.tone === 'hardware'
      ? 'bg-[#1E5231]/15 text-[#1E5231] dark:bg-[#2D7A49]/25 dark:text-[#6EE79A] border-[#1E5231]/30'
      : readingSourceMeta?.tone === 'manual'
      ? 'bg-[#2B6E8C]/15 text-[#1E5066] dark:bg-[#2B6E8C]/25 dark:text-[#7EC4E0] border-[#2B6E8C]/30'
      : readingSourceMeta?.tone === 'ocr'
      ? 'bg-[#5A5F8A]/15 text-[#454A75] dark:text-[#B3B8E3] border-[#5A5F8A]/30'
      : 'bg-[#D99026]/15 text-[#8A5608] dark:bg-[#D99026]/20 dark:text-[#F5C065] border-[#D99026]/35';

  const soilBars = latestReading
    ? [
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
          label: copy.soilMoisture,
          value: `${latestReading.moisture}%`,
          pct: Math.min(100, Math.round(latestReading.moisture)),
          target: `${preferences.moistureAlertThreshold}% – 70%`,
          ok: latestReading.moisture >= preferences.moistureAlertThreshold,
        },
        {
          label: copy.soilPh,
          value: latestReading.ph.toFixed(2),
          pct: Math.min(100, Math.max(0, Math.round((latestReading.ph / 14) * 100))),
          target: '6.0 – 7.5 pH',
          ok: latestReading.ph >= 6.0 && latestReading.ph <= 7.5,
        },
      ]
    : [];

  return (
    <div className="space-y-6">
      {/* A. Farm Overview Hero */}
      <section className="relative overflow-hidden rounded-2xl border border-[#1B4A2B]/30 bg-gradient-to-br from-[#163D24] via-[#1E5231] to-[#122D1B] text-white p-5 sm:p-7 shadow-md">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 backdrop-blur-sm border border-white/20 text-[#D8F5DF]">
                <MapPin className="w-3 h-3" />
                <span>{activeFarm.location || 'Location not set'}</span>
              </span>

              {supabaseStatus === 'connected' && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#6EE79A]/20 border border-[#6EE79A]/40 text-[#D8F5DF] font-semibold">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#6EE79A] live-dot" />
                  <span>Supabase Sensor Connected</span>
                </span>
              )}
            </div>

            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
              {activeFarm.farmer_name
                ? `${copy.goodMorning.replace('!', '')}, ${activeFarm.farmer_name}!`
                : copy.goodMorning}
            </h2>
            <p className="text-sm text-[#D6E6D9] leading-relaxed">{copy.dashboardSubtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                if (supabaseStatus === 'connected') {
                  void syncFromSupabase(false);
                } else {
                  setSettingsTargetTab('sensors');
                  setActivePage('settings');
                }
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-lg bg-white text-[#1E5231] hover:bg-[#F3F7F2] shadow-sm transition-colors whitespace-nowrap"
            >
              <RefreshCw className="w-4 h-4" />
              <span>{supabaseStatus === 'connected' ? 'Sync Sensor' : 'Connect Supabase'}</span>
            </button>

            <button
              type="button"
              onClick={() => setActivePage('soil')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs sm:text-sm font-medium rounded-lg bg-white/10 border border-white/20 text-white hover:bg-white/20 backdrop-blur-sm whitespace-nowrap"
            >
              <SlidersHorizontal className="w-4 h-4 text-[#8CE6A8]" />
              <span>Enter Soil Values</span>
            </button>
          </div>
        </div>

        {/* Farm Metadata Strip */}
        <div className="relative z-10 mt-6 pt-4 border-t border-white/15 grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
          <div>
            <div className="text-[11px] text-[#B7CEBC]">{copy.farmLocation}</div>
            <div className="font-semibold text-white mt-0.5 truncate">
              {activeFarm.location || 'Not set'}
            </div>
            <button
              type="button"
              onClick={() => {
                setSettingsTargetTab('profile');
                setActivePage('settings');
              }}
              className="text-[11px] text-[#8CE6A8] hover:underline mt-0.5"
            >
              Change location
            </button>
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
              {latestReading
                ? new Date(latestReading.timestamp).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                  })
                : 'Awaiting input'}
            </div>
            <div className="text-xs text-[#C7DACB] mt-0.5 font-mono">
              {latestReading ? latestReading.device_id : 'No active sensor'}
            </div>
          </div>

          <div>
            <div className="text-[11px] text-[#B7CEBC]">Reading Source</div>
            <div className="font-semibold text-[#8CE6A8] mt-0.5">
              {readingSourceMeta
                ? lang === 'ta'
                  ? readingSourceMeta.label_ta
                  : readingSourceMeta.label
                : 'No Data Recorded'}
            </div>
            <div className="text-xs text-[#C7DACB] mt-0.5">
              {latestReading?.source === 'HARDWARE_ESP32'
                ? 'Live from Mokxi / Supabase sensor'
                : latestReading?.source === 'MANUAL'
                ? 'Entered by farmer'
                : latestReading?.source === 'OCR_EXTRACTED'
                ? 'Extracted from Soil Health Card'
                : 'Enter manually or connect Supabase'}
            </div>
          </div>
        </div>
      </section>

      {/* B. Key Soil Metrics (N, P, K, Soil Moisture, Soil pH — NO Soil Temperature) */}
      {latestReading ? (
        <section aria-label="Key Soil Metrics" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
          {[
            {
              label: copy.nitrogen,
              value: `${latestReading.nitrogen}`,
              unit: 'mg/kg',
              badge: 'N',
              badgeCls: 'bg-[#1E5231]/10 text-[#1E5231] dark:text-[#7CD397]',
              status: latestReading.nitrogen < 40 ? copy.statusLow : copy.statusAdequate,
              statusCls:
                latestReading.nitrogen < 40
                  ? 'text-[#D04F47]'
                  : 'text-[#245B36] dark:text-[#7BB466]',
            },
            {
              label: copy.phosphorus,
              value: `${latestReading.phosphorus}`,
              unit: 'mg/kg',
              badge: 'P',
              badgeCls: 'bg-[#6B9B55]/15 text-[#3B6B28] dark:text-[#96CE7B]',
              status: latestReading.phosphorus < 25 ? copy.statusLow : copy.statusAdequate,
              statusCls:
                latestReading.phosphorus < 25
                  ? 'text-[#D04F47]'
                  : 'text-[#245B36] dark:text-[#7BB466]',
            },
            {
              label: copy.potassium,
              value: `${latestReading.potassium}`,
              unit: 'mg/kg',
              badge: 'K',
              badgeCls: 'bg-[#D99026]/12 text-[#9A6311] dark:text-[#F5C065]',
              status: latestReading.potassium < 110 ? copy.statusWatchRange : copy.statusAdequate,
              statusCls:
                latestReading.potassium < 110
                  ? 'text-[#D99026]'
                  : 'text-[#245B36] dark:text-[#7BB466]',
            },
            {
              label: copy.soilMoisture,
              value: `${latestReading.moisture}%`,
              unit: '',
              badge: null,
              badgeCls: 'bg-[#2B6E8C]/10 text-[#2B6E8C] dark:text-[#7EC4E0]',
              status:
                latestReading.moisture < preferences.moistureAlertThreshold
                  ? copy.statusBelowTarget
                  : copy.statusNominal,
              statusCls:
                latestReading.moisture < preferences.moistureAlertThreshold
                  ? 'text-[#D99026]'
                  : 'text-[#245B36] dark:text-[#7BB466]',
            },
            {
              label: copy.soilPh,
              value: latestReading.ph.toFixed(2),
              unit: 'pH',
              badge: 'pH',
              badgeCls: 'bg-[#5A5F8A]/12 text-[#454A75] dark:text-[#B3B8E3]',
              status:
                latestReading.ph < 6.0
                  ? 'Acidic'
                  : latestReading.ph > 7.5
                  ? 'Alkaline'
                  : copy.statusAdequate,
              statusCls:
                latestReading.ph < 6.0 || latestReading.ph > 7.5
                  ? 'text-[#D99026]'
                  : 'text-[#245B36] dark:text-[#7BB466]',
            },
          ].map((m) => (
            <div key={m.label} className="agri-card agri-card-interactive p-5">
              <div className="flex items-center justify-between text-xs font-medium text-[#667568] dark:text-[#96A596]">
                <span>{m.label}</span>
                <span className={`w-8 h-8 rounded-lg flex items-center justify-center font-mono text-xs font-bold ${m.badgeCls}`}>
                  {m.badge ?? <Droplets className="w-4 h-4" />}
                </span>
              </div>
              <div className="mt-2 font-mono text-3xl font-bold text-[#1F2B22] dark:text-[#F0F4F0] tabular-nums">
                {m.value}{' '}
                {m.unit && <span className="text-xs font-normal text-[#778477]">{m.unit}</span>}
              </div>
              <div className="mt-2.5 flex flex-col items-start gap-1.5 text-xs">
                <span className={`font-semibold ${m.statusCls}`}>{m.status}</span>
                {readingSourceMeta && (
                  <span className={`inline-flex items-center px-2 py-0.5 text-[10px] font-semibold rounded-md border leading-snug ${sourceBadgeClass}`}>
                    {lang === 'ta' ? readingSourceMeta.label_ta : readingSourceMeta.label}
                  </span>
                )}
              </div>
            </div>
          ))}
        </section>
      ) : (
        <section className="agri-card p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 border-dashed border-2 border-[#C7D3C2] dark:border-[#2C3C31]">
          <div className="space-y-1">
            <div className="text-xs font-bold uppercase tracking-wider text-[#1E5231] dark:text-[#7CD397]">
              No Soil Measurements Recorded Yet
            </div>
            <h3 className="font-display text-lg font-bold text-[#1F2B22] dark:text-[#F0F4F0]">
              Enter Your Soil Values (NPK &amp; Moisture) or Connect Supabase Sensor
            </h3>
            <p className="text-xs text-[#667568] dark:text-[#96A596] max-w-2xl">
              AgriSense only displays real measurements from your Mokxi/ESP32 Supabase sensor or values you enter directly. Enter your values manually, scan a Soil Health Card, or connect Supabase.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setActivePage('soil')}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-lg bg-[#1E5231] text-white hover:bg-[#174026]"
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span>Enter Soil Values</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (supabaseStatus === 'connected') {
                  void syncFromSupabase(false);
                } else {
                  setSettingsTargetTab('sensors');
                  setActivePage('settings');
                }
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-lg border border-[#E0E5DA] dark:border-[#28372D] bg-[#F3F5F0] dark:bg-[#1B251E] hover:border-[#1E5231]"
            >
              <RefreshCw className="w-4 h-4 text-[#1E5231] dark:text-[#7CD397]" />
              <span>{supabaseStatus === 'connected' ? 'Sync Supabase Sensor' : 'Connect Supabase Sensor'}</span>
            </button>
          </div>
        </section>
      )}

      {/* C. Soil Health Summary & Live Weather Overview */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Soil Health Summary */}
        <div className="lg:col-span-7 agri-card p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E2E6DC] dark:border-[#26332A]">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="font-display font-semibold text-base text-[#27332A] dark:text-[#F0F4F0]">
                    {copy.soilHealthSummary}
                  </h3>
                  {readingSourceMeta && (
                    <span className={`px-2 py-0.5 text-[10px] font-semibold rounded-full border ${sourceBadgeClass}`}>
                      {lang === 'ta' ? readingSourceMeta.label_ta : readingSourceMeta.label}
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#778477] dark:text-[#96A596] mt-0.5">
                  Includes Nitrogen (N), Phosphorus (P), Potassium (K), Soil Moisture &amp; pH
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

            {soilBars.length > 0 ? (
              <div className="mt-4 space-y-3.5">
                {soilBars.map((bar) => (
                  <div key={bar.label}>
                    <div className="flex items-center justify-between text-xs mb-1">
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
            ) : (
              <div className="py-10 text-center text-xs text-[#778477] dark:text-[#96A596]">
                Submit your NPK, pH, and moisture values or connect your Supabase sensor to view the Soil Health Summary.
              </div>
            )}
          </div>
        </div>

        {/* Live Location-Based Weather */}
        <div className="lg:col-span-5 agri-card p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E2E6DC] dark:border-[#26332A]">
              <div className="min-w-0">
                <h3 className="font-display font-semibold text-base text-[#27332A] dark:text-[#F0F4F0]">
                  {copy.weatherOverview}
                </h3>
                <p className="text-xs text-[#778477] dark:text-[#96A596] mt-0.5 truncate">
                  {weather.status === 'loaded'
                    ? `Live forecast · ${weather.resolved_name || weather.location}`
                    : activeFarm.location || 'Location not set'}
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

            {weather.status === 'loading' ? (
              <div className="py-12 text-center text-xs text-[#778477] space-y-2">
                <RefreshCw className="w-5 h-5 animate-spin mx-auto text-[#1E5231]" />
                <div>Fetching live weather for {activeFarm.location}...</div>
              </div>
            ) : weather.status === 'loaded' ? (
              <>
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
                        <span>Hum.</span>
                      </div>
                      <div className="font-mono font-semibold text-[#27332A] dark:text-[#F0F4F0] mt-0.5 tabular-nums">
                        {weather.humidity}%
                      </div>
                    </div>
                    <div>
                      <div className="text-[#778477] dark:text-[#96A596] flex items-center justify-end gap-1">
                        <CloudRain className="w-3.5 h-3.5" />
                        <span>Rain</span>
                      </div>
                      <div className="font-mono font-semibold text-[#27332A] dark:text-[#F0F4F0] mt-0.5 tabular-nums">
                        {weather.rainfall_probability}%
                      </div>
                    </div>
                    <div>
                      <div className="text-[#778477] dark:text-[#96A596] flex items-center justify-end gap-1">
                        <Wind className="w-3.5 h-3.5" />
                        <span>Wind</span>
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
              </>
            ) : (
              <div className="py-8 text-center space-y-3">
                <CloudOff className="w-7 h-7 text-[#8A978B] mx-auto" />
                <div className="text-xs text-[#667568] dark:text-[#96A596] max-w-xs mx-auto">
                  {weather.error || 'Weather data is currently unavailable for this location.'}
                </div>
                <div className="flex justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => void refreshWeather()}
                    className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#1E5231] text-white"
                  >
                    Retry
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSettingsTargetTab('profile');
                      setActivePage('settings');
                    }}
                    className="px-3 py-1.5 text-xs font-medium rounded-lg border border-[#E0E5DA] dark:border-[#28372D]"
                  >
                    Edit Location
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* D. Dedicated Crop Recommendation Gateway (No generic/default crops on Overview) */}
      <section className="agri-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#1E5231]/10 dark:bg-[#2D7A49]/20 flex items-center justify-center shrink-0">
            <Wheat className="w-5 h-5 text-[#1E5231] dark:text-[#7CD397]" />
          </div>
          <div>
            <h3 className="font-display font-semibold text-base text-[#27332A] dark:text-[#F0F4F0]">
              Crop Recommendations
            </h3>
            <p className="text-xs text-[#667568] dark:text-[#96A596] mt-0.5 max-w-2xl">
              {hasUserSoilData
                ? `Your soil inputs (${readingSourceMeta?.label}) and location (${activeFarm.location || 'set'}) are ready. Open the dedicated Crop Recommendations module to view tailored matches and explanations.`
                : 'Crop recommendations are generated only after you provide your soil NPK & moisture values (or run a sensor reading) in the Crop Recommendations or Soil module.'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setActivePage('crops')}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-lg bg-[#1E5231] text-white hover:bg-[#174026] whitespace-nowrap shrink-0 self-start sm:self-center"
        >
          <span>{hasUserSoilData ? 'View Recommendations' : 'Go to Recommendations'}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </section>

      {/* E. Quick-Launch Modules */}
      <section aria-label="Platform Modules" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {[
          {
            page: 'market' as const,
            title: 'Crop Price Analysis',
            sub: 'Compare historical vs current prices & get sell-or-wait guidance',
            icon: TrendingUp,
            accent: 'bg-[#1E5231]/10 text-[#1E5231] dark:text-[#89C474]',
          },
          {
            page: 'equipment' as const,
            title: 'Equipment Rental',
            sub: 'Tractors, drones, rotavators & harvesters near your location',
            icon: Tractor,
            accent: 'bg-[#2B6E8C]/10 text-[#2B6E8C] dark:text-[#7EC4E0]',
          },
          {
            page: 'forum' as const,
            title: 'Community Forum',
            sub: 'Equal regional & global farmer discussions and peer Q&A',
            icon: Users,
            accent: 'bg-[#6B9B55]/15 text-[#3B6B28] dark:text-[#96CE7B]',
          },
          {
            page: 'yield' as const,
            title: 'Yield & Harvest Window',
            sub: 'Estimate yield and identify dry harvest days from weather',
            icon: Sparkles,
            accent: 'bg-[#E9A23B]/15 text-[#9A6311] dark:text-[#F5C065]',
          },
          {
            page: 'calendar' as const,
            title: 'Dynamic Crop Calendar',
            sub: 'Weather-adaptive sowing, irrigation, nutrient & harvest plan',
            icon: CalendarDays,
            accent: 'bg-[#5A5F8A]/12 text-[#454A75] dark:text-[#B3B8E3]',
          },
          {
            page: 'schemes' as const,
            title: 'Govt Scheme Navigator',
            sub: 'Match your profile to PM-KISAN, PMFBY, PMKSY & state schemes',
            icon: Landmark,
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
              <div className="font-display font-bold text-sm text-[#1F2B22] dark:text-[#F0F4F0] group-hover:text-[#1E5231] dark:group-hover:text-[#89C474]">
                {mod.title}
              </div>
              <p className="text-xs text-[#667568] dark:text-[#96A596] mt-1 leading-snug">
                {mod.sub}
              </p>
            </div>
          </button>
        ))}
      </section>

      {/* F. Notifications & Recent Activity */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 agri-card p-5">
          <div className="pb-3 border-b border-[#E2E6DC] dark:border-[#26332A] flex items-center justify-between">
            <h3 className="font-display font-semibold text-base text-[#27332A] dark:text-[#F0F4F0]">
              {copy.importantAlerts}
            </h3>
            <span className="text-xs text-[#778477] dark:text-[#96A596] tabular-nums">
              {notifications.length} total
            </span>
          </div>
          <div className="mt-3 divide-y divide-[#E2E6DC] dark:divide-[#26332A]">
            {notifications.length === 0 ? (
              <p className="py-6 text-xs text-[#778477] dark:text-[#96A596]">
                No alerts yet. Notifications appear when soil readings, weather risks, bookings, or reports update.
              </p>
            ) : (
              notifications.slice(0, 4).map((alert) => {
                const Icon =
                  alert.severity === 'danger'
                    ? AlertCircle
                    : alert.severity === 'warning'
                    ? AlertTriangle
                    : Info;
                const tone =
                  alert.severity === 'danger'
                    ? 'text-[#D04F47]'
                    : alert.severity === 'warning'
                    ? 'text-[#D99026]'
                    : 'text-[#245B36] dark:text-[#7BB466]';

                return (
                  <div key={alert.id} className="py-3 flex items-start gap-3">
                    <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${tone}`} />
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-medium text-[#27332A] dark:text-[#F0F4F0]">
                        {lang === 'ta' ? alert.title_ta : alert.title}
                      </div>
                      <p className="text-xs text-[#778477] dark:text-[#96A596] mt-0.5 leading-relaxed">
                        {lang === 'ta' ? alert.description_ta : alert.description}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="lg:col-span-7 agri-card p-5">
          <div className="pb-3 border-b border-[#E2E6DC] dark:border-[#26332A] flex items-center justify-between">
            <h3 className="font-display font-semibold text-base text-[#27332A] dark:text-[#F0F4F0]">
              {copy.recentActivity}
            </h3>
            <span className="text-xs text-[#778477] dark:text-[#96A596]">Session Log</span>
          </div>
          <div className="mt-3 divide-y divide-[#E2E6DC] dark:divide-[#26332A]">
            {activities.length === 0 ? (
              <p className="py-6 text-xs text-[#778477] dark:text-[#96A596]">
                Your recorded actions (manual soil entries, live sensor readings, bookings, and reports) will be listed here.
              </p>
            ) : (
              activities.slice(0, 5).map((item) => (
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
              ))
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
