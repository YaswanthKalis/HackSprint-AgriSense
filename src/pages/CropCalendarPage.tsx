import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Circle,
  CloudRain,
  Sun,
  Tractor,
} from 'lucide-react';
import { useAgriSense } from '../context/AgriSenseContext';
import {
  CROP_CALENDAR_AND_YIELD_BASELINES,
  CROP_STAGES_META,
} from '../data/agrisenseExtendedData';
import { CROP_NAMES_I18N } from '../i18n/translations';

export const CropCalendarPage: React.FC = () => {
  const {
    activeFarm,
    latestReading,
    weather,
    preferences,
    selectedCalendarCrop,
    setSelectedCalendarCrop,
    completedCalendarStages,
    toggleCalendarStageDone,
    openEquipmentForStage,
    setActivePage,
  } = useAgriSense();

  const lang = preferences.language;
  const baseline =
    CROP_CALENDAR_AND_YIELD_BASELINES[selectedCalendarCrop] ??
    CROP_CALENDAR_AND_YIELD_BASELINES.groundnut;

  const [sowingDate, setSowingDate] = useState<string>(() =>
    new Date(Date.now() - 32 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
  );

  const rainyDays = useMemo(
    () => weather.forecast.filter((d) => d.rainfall_probability >= 55),
    [weather.forecast]
  );

  const daysSinceSowing = useMemo(() => {
    const start = new Date(sowingDate).getTime();
    return Math.max(0, Math.round((Date.now() - start) / (24 * 60 * 60 * 1000)));
  }, [sowingDate]);

  const progressPct = Math.min(100, Math.round((daysSinceSowing / baseline.duration_days) * 100));

  const formatStageDate = (offsetDays: number) => {
    const d = new Date(new Date(sowingDate).getTime() + offsetDays * 24 * 60 * 60 * 1000);
    return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#26332A] rounded-lg p-5 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#245B36] dark:text-[#7BB466]">
              <CalendarDays className="w-4 h-4" />
              <span>WEATHER-ADAPTIVE · SYNCED TO EQUIPMENT RENTING</span>
            </div>
            <h2 className="font-display text-2xl font-bold text-[#27332A] dark:text-[#F0F4F0] mt-1">
              {lang === 'ta' ? 'மாறும் பயிர் நாட்காட்டி' : 'Dynamic Crop Calendar'}
            </h2>
            <p className="text-sm text-[#778477] dark:text-[#96A596] mt-1 max-w-2xl">
              Static schedules fail when weather shifts. Every stage adapts to{' '}
              <strong className="text-[#27332A] dark:text-[#EDF2ED]">{activeFarm.location || 'your farm'}</strong>{' '}
              rain outlook{latestReading ? `, soil moisture (${latestReading.moisture}%)` : ''}, and links straight to nearby machinery bookings.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <label className="block">
              <span className="block text-[10px] font-semibold uppercase tracking-wide text-[#778477] mb-1">
                Active Crop
              </span>
              <select
                value={baseline.crop_id}
                onChange={(e) => setSelectedCalendarCrop(e.target.value)}
                className="px-3 py-2 text-xs font-semibold bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md text-[#27332A] dark:text-[#F0F4F0]"
              >
                {Object.values(CROP_CALENDAR_AND_YIELD_BASELINES).map((c) => (
                  <option key={c.crop_id} value={c.crop_id}>
                    {CROP_NAMES_I18N[c.crop_id]?.[lang] || c.crop_name}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="block text-[10px] font-semibold uppercase tracking-wide text-[#778477] mb-1">
                Sowing Date
              </span>
              <input
                type="date"
                value={sowingDate}
                onChange={(e) => setSowingDate(e.target.value)}
                className="px-3 py-2 text-xs font-mono bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md text-[#27332A] dark:text-[#F0F4F0]"
              />
            </label>
          </div>
        </div>

        {/* Live Progress Strip */}
        <div className="pt-4 border-t border-[#E2E6DC] dark:border-[#26332A] grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
          <div className="md:col-span-8 space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#27332A] dark:text-[#F0F4F0]">
                Cycle Progress · Day {Math.min(daysSinceSowing, baseline.duration_days)} of {baseline.duration_days}
              </span>
              <span className="font-mono font-bold text-[#245B36] dark:text-[#89C474]">
                {progressPct}%
              </span>
            </div>
            <div className="w-full h-2.5 bg-[#EEF1EA] dark:bg-[#232F27] rounded-full overflow-hidden">
              <div
                className="h-full bg-[#245B36] dark:bg-[#6B9B55] rounded-full transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          <div className="md:col-span-4 flex justify-start md:justify-end">
            <button
              type="button"
              onClick={() => setActivePage('yield')}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#245B36] dark:text-[#89C474] hover:underline"
            >
              <span>Check Yield & Harvest Window</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>

      {/* Live Weather Adaptive Banner */}
      {rainyDays.length > 0 ? (
        <section className="p-4 rounded-lg bg-[#E9A23B]/15 border border-[#E9A23B]/40 flex items-start gap-3">
          <CloudRain className="w-5 h-5 text-[#B4720F] dark:text-[#F5C065] shrink-0 mt-0.5" />
          <div className="text-xs sm:text-sm text-[#784A06] dark:text-[#F6CB7A]">
            <strong>Adaptive Schedule Active:</strong> Demo forecast flags rain on{' '}
            <strong>
              {rainyDays.map((d) => `${d.day} (${d.rainfall_probability}%)`).join(', ')}
            </strong>
            . Irrigation and foliar nutrient spraying tasks are automatically marked{' '}
            <span className="underline">Postponed — Rain Expected</span> to avoid runoff and wasted inputs.
          </div>
        </section>
      ) : (
        <section className="p-4 rounded-lg bg-[#245B36]/10 border border-[#245B36]/25 flex items-start gap-3">
          <Sun className="w-5 h-5 text-[#245B36] dark:text-[#89C474] shrink-0 mt-0.5" />
          <div className="text-xs sm:text-sm text-[#245B36] dark:text-[#A9CFA0]">
            <strong>Clear Weather Window:</strong> No heavy rain alerts in the next 7-day demo outlook. Irrigation, top-dressing, and dryland harvesting tasks can proceed on schedule.
          </div>
        </section>
      )}

      {/* Stage Timeline */}
      <section className="space-y-4">
        {baseline.calendar_stages.map((stage, idx) => {
          const key = `${activeFarm.farm_id}:${baseline.crop_id}:${stage.stage_id}`;
          const isDone = Boolean(completedCalendarStages[key]);
          const meta = CROP_STAGES_META[stage.stage_id];
          const isRainSensitivePostponed =
            !isDone &&
            rainyDays.length > 0 &&
            (stage.stage_id === 'irrigation' || stage.stage_id === 'nutrient');
          const isFungalAlert =
            !isDone &&
            stage.stage_id === 'disease_watch' &&
            (weather.humidity >= 75 || rainyDays.length > 0);
          const isCurrentWindow =
            daysSinceSowing >= stage.day_start - 7 && daysSinceSowing <= stage.day_end + 7;

          const statusBadge = isDone
            ? { label: 'Completed', cls: 'bg-[#245B36]/15 text-[#245B36] dark:text-[#89C474]' }
            : isRainSensitivePostponed
            ? { label: 'Rain Expected → Postponed', cls: 'bg-[#E9A23B]/20 text-[#8A5608] dark:text-[#F5C065]' }
            : isFungalAlert
            ? { label: 'Heightened Watch', cls: 'bg-[#D65B52]/15 text-[#D65B52]' }
            : isCurrentWindow
            ? { label: 'Active Window', cls: 'bg-[#245B36] text-white' }
            : { label: 'Scheduled', cls: 'bg-[#EEF1EA] dark:bg-[#232F27] text-[#5D6B5F] dark:text-[#A7B5A8]' };

          const recommendedEqCat = meta.equipmentCategories[0];

          return (
            <div
              key={stage.stage_id}
              className={`bg-white dark:bg-[#161E19] border rounded-lg p-5 transition-colors ${
                isCurrentWindow && !isDone
                  ? 'border-[#245B36] dark:border-[#6B9B55]'
                  : 'border-[#E2E6DC] dark:border-[#26332A]'
              }`}
            >
              <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                <div className="flex items-start gap-3.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => toggleCalendarStageDone(key)}
                    aria-label={isDone ? 'Mark incomplete' : 'Mark stage complete'}
                    className="mt-0.5 text-[#245B36] dark:text-[#89C474] shrink-0"
                  >
                    {isDone ? (
                      <CheckCircle2 className="w-6 h-6" />
                    ) : (
                      <Circle className="w-6 h-6 text-[#A3AFA4]" />
                    )}
                  </button>

                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-[#778477]">
                        0{idx + 1} · {formatStageDate(stage.day_start)} – {formatStageDate(stage.day_end)}
                      </span>
                      <span className={`px-2.5 py-0.5 text-[11px] font-semibold rounded-full ${statusBadge.cls}`}>
                        {statusBadge.label}
                      </span>
                    </div>

                    <h3
                      className={`font-display text-lg font-bold ${
                        isDone
                          ? 'line-through text-[#778477]'
                          : 'text-[#27332A] dark:text-[#F0F4F0]'
                      }`}
                    >
                      {lang === 'ta' ? stage.title_ta : stage.title}
                    </h3>

                    <p className="text-sm text-[#4F5D52] dark:text-[#C5CFC6] leading-relaxed">
                      {stage.task_summary}
                    </p>

                    <div className="pt-1 flex items-start gap-2 text-xs text-[#778477] dark:text-[#96A596]">
                      <AlertTriangle className="w-3.5 h-3.5 text-[#E9A23B] shrink-0 mt-0.5" />
                      <span>
                        <strong>Weather Rule:</strong> {stage.weather_rule}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Direct Sync to Equipment Renting */}
                <div className="flex flex-wrap lg:flex-col items-center lg:items-end gap-2 shrink-0 pl-9 lg:pl-0">
                  <button
                    type="button"
                    onClick={() => openEquipmentForStage(stage.stage_id, recommendedEqCat)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#245B36]/35 text-[#245B36] dark:text-[#89C474] hover:bg-[#245B36] hover:text-white transition-colors whitespace-nowrap"
                  >
                    <Tractor className="w-3.5 h-3.5" />
                    <span>Rent {meta.label} Gear</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleCalendarStageDone(key)}
                    className="text-xs text-[#778477] hover:text-[#245B36] underline"
                  >
                    {isDone ? 'Mark Pending' : 'Mark Done'}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
};
