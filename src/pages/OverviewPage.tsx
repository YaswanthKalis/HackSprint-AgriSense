import React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CloudRain,
  CloudSun,
  Droplets,
  Info,
  MapPin,
  RefreshCw,
  Sun,
  Thermometer,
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
      {/* A. Welcome Section */}
      <section className="bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#26332A] rounded-lg p-5 sm:p-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="flex items-start gap-4">
            <img
              src="/src/assets/images/crop_groundnut_1796295527858.jpg"
              alt={activeFarm.farm_name}
              referrerPolicy="no-referrer"
              className="hidden sm:block w-20 h-20 rounded-md object-cover border border-[#E2E6DC] dark:border-[#26332A] shrink-0"
            />
            <div>
              <div className="text-xs font-semibold text-[#245B36] dark:text-[#7BB466] mb-1">
                {copy.demoBanner}
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#27332A] dark:text-[#F0F4F0] tracking-tight">
                {copy.goodMorning}
              </h2>
              <p className="text-sm text-[#778477] dark:text-[#96A596] mt-1">
                {copy.dashboardSubtitle}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={simulateNewReading}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-md bg-[#245B36] text-white hover:bg-[#1D4A2C] transition-colors whitespace-nowrap shrink-0"
            >
              <RefreshCw className="w-4 h-4" />
              <span>{copy.simulateReading}</span>
            </button>
          </div>
        </div>

        {/* Farm Metadata Strip */}
        <div className="mt-5 pt-4 border-t border-[#E2E6DC] dark:border-[#26332A] grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
          <div>
            <div className="text-xs text-[#778477] dark:text-[#96A596]">{copy.farmLocation}</div>
            <div className="font-semibold text-[#27332A] dark:text-[#F0F4F0] mt-0.5 truncate">
              {activeFarm.farm_name}
            </div>
            <div className="text-xs text-[#778477] dark:text-[#96A596] flex items-center gap-1 mt-0.5 truncate">
              <MapPin className="w-3 h-3 shrink-0" />
              <span className="truncate">{activeFarm.location}</span>
            </div>
          </div>

          <div>
            <div className="text-xs text-[#778477] dark:text-[#96A596]">{copy.farmArea}</div>
            <div className="font-semibold text-[#27332A] dark:text-[#F0F4F0] mt-0.5 tabular-nums">
              {formatArea(activeFarm.area_acres)}
            </div>
            <div className="text-xs text-[#778477] dark:text-[#96A596] mt-0.5">
              {SOIL_TYPES_I18N[activeFarm.soil_type]?.[lang] || activeFarm.soil_type}
            </div>
          </div>

          <div>
            <div className="text-xs text-[#778477] dark:text-[#96A596]">{copy.lastUpdated}</div>
            <div className="font-mono font-semibold text-[#27332A] dark:text-[#F0F4F0] mt-0.5 tabular-nums">
              {lastTime}
            </div>
            <div className="text-xs text-[#778477] dark:text-[#96A596] mt-0.5">
              {activeFarm.device_id}
            </div>
          </div>

          <div>
            <div className="text-xs text-[#778477] dark:text-[#96A596]">{copy.sensorStatus}</div>
            <div className="font-semibold text-[#245B36] dark:text-[#7BB466] mt-0.5">
              {latestReading.source === 'HARDWARE_ESP32'
                ? copy.hardwareConnected
                : copy.simulatedConnected}
            </div>
            <div className="text-xs text-[#778477] dark:text-[#96A596] mt-0.5">
              {latestReading.source === 'HARDWARE_ESP32' ? 'Live Hardware' : 'ESP32 Demo Feed'}
            </div>
          </div>
        </div>
      </section>

      {/* B. Farm Overview 4 Metrics */}
      <section aria-label="Key Soil Metrics" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#26332A] rounded-lg p-5">
          <div className="flex items-center justify-between text-xs text-[#778477] dark:text-[#96A596]">
            <span>{copy.soilMoisture}</span>
            <Droplets className="w-4 h-4 text-[#245B36] dark:text-[#7BB466]" />
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold text-[#27332A] dark:text-[#F0F4F0] tabular-nums">
            {latestReading.moisture}%
          </div>
          <div className="mt-2 flex items-center justify-between text-xs">
            <span className={`font-medium ${moistureStatus.color}`}>{moistureStatus.label}</span>
            <span className="text-[#778477] dark:text-[#8E9D8E]">{copy.demoDataTag}</span>
          </div>
        </div>

        <div className="bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#26332A] rounded-lg p-5">
          <div className="flex items-center justify-between text-xs text-[#778477] dark:text-[#96A596]">
            <span>{copy.soilPh}</span>
            <span className="font-mono text-[11px]">pH</span>
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold text-[#27332A] dark:text-[#F0F4F0] tabular-nums">
            {latestReading.ph.toFixed(1)}
          </div>
          <div className="mt-2 flex items-center justify-between text-xs">
            <span className={`font-medium ${phStatus.color}`}>{phStatus.label}</span>
            <span className="text-[#778477] dark:text-[#8E9D8E]">{copy.demoDataTag}</span>
          </div>
        </div>

        <div className="bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#26332A] rounded-lg p-5">
          <div className="flex items-center justify-between text-xs text-[#778477] dark:text-[#96A596]">
            <span>{copy.nitrogen}</span>
            <span className="font-mono text-[11px]">mg/kg</span>
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold text-[#27332A] dark:text-[#F0F4F0] tabular-nums">
            {latestReading.nitrogen}{' '}
            <span className="text-sm font-normal text-[#778477] dark:text-[#96A596]">mg/kg</span>
          </div>
          <div className="mt-2 flex items-center justify-between text-xs">
            <span className={`font-medium ${nStatus.color}`}>{nStatus.label}</span>
            <span className="text-[#778477] dark:text-[#8E9D8E]">{copy.demoDataTag}</span>
          </div>
        </div>

        <div className="bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#26332A] rounded-lg p-5">
          <div className="flex items-center justify-between text-xs text-[#778477] dark:text-[#96A596]">
            <span>{copy.soilTemp}</span>
            <Thermometer className="w-4 h-4 text-[#6B9B55]" />
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold text-[#27332A] dark:text-[#F0F4F0] tabular-nums">
            {formatTemp(latestReading.temperature)}
          </div>
          <div className="mt-2 flex items-center justify-between text-xs">
            <span className={`font-medium ${tempStatus.color}`}>{tempStatus.label}</span>
            <span className="text-[#778477] dark:text-[#8E9D8E]">{copy.demoDataTag}</span>
          </div>
        </div>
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
