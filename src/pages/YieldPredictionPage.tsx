import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ArrowRight,
  CalendarCheck2,
  CloudRain,
  Sparkles,
  Sun,
  Tractor,
  TrendingUp,
} from 'lucide-react';
import { useAgriSense } from '../context/AgriSenseContext';
import {
  CROP_CALENDAR_AND_YIELD_BASELINES,
  computeYieldPrediction,
} from '../data/agrisenseExtendedData';
import { CROP_NAMES_I18N } from '../i18n/translations';

export const YieldPredictionPage: React.FC = () => {
  const {
    activeFarm,
    latestReading,
    weather,
    preferences,
    openEquipmentForStage,
    setActivePage,
    logSimulationEvent,
  } = useAgriSense();

  const lang = preferences.language;
  const isDark = preferences.theme === 'dark';

  const [selectedCropId, setSelectedCropId] = useState<string>('groundnut');
  const [areaAcres, setAreaAcres] = useState<number>(activeFarm.area_acres > 0 ? activeFarm.area_acres : 1);
  const [nitrogen, setNitrogen] = useState<number>(latestReading?.nitrogen ?? 55);
  const [phosphorus, setPhosphorus] = useState<number>(latestReading?.phosphorus ?? 35);
  const [potassium, setPotassium] = useState<number>(latestReading?.potassium ?? 120);
  const [moisture, setMoisture] = useState<number>(latestReading?.moisture ?? 45);
  const [ph, setPh] = useState<number>(latestReading?.ph ?? 6.5);

  const baseline =
    CROP_CALENDAR_AND_YIELD_BASELINES[selectedCropId] ??
    CROP_CALENDAR_AND_YIELD_BASELINES.groundnut;

  const avgRainRisk = useMemo(() => {
    return Math.round(
      weather.forecast.reduce((sum, d) => sum + d.rainfall_probability, 0) /
        Math.max(1, weather.forecast.length)
    );
  }, [weather.forecast]);

  const prediction = useMemo(
    () =>
      computeYieldPrediction(baseline, {
        areaAcres,
        nitrogen,
        phosphorus,
        potassium,
        ph,
        moisture,
        rainRiskPct: avgRainRisk,
        humidity: weather.humidity,
      }),
    [baseline, areaAcres, nitrogen, phosphorus, potassium, ph, moisture, avgRainRisk, weather.humidity]
  );

  // Best Harvest Window Days from 7-day forecast
  const optimalHarvestDays = useMemo(
    () => weather.forecast.filter((d) => d.rainfall_probability <= 25),
    [weather.forecast]
  );

  const factorChartData = [
    { name: 'Nutrient (NPK)', score: prediction.nutrientFactor, color: '#245B36' },
    { name: 'Soil pH', score: prediction.phFactor, color: '#4E8550' },
    { name: 'Moisture', score: prediction.moistureFactor, color: '#6B9B55' },
    { name: 'Weather Fit', score: prediction.weatherFactor, color: '#E9A23B' },
  ];

  const comparisonCrops = useMemo(() => {
    return Object.values(CROP_CALENDAR_AND_YIELD_BASELINES).map((b) => {
      const p = computeYieldPrediction(b, {
        areaAcres,
        nitrogen,
        phosphorus,
        potassium,
        ph,
        moisture,
        rainRiskPct: avgRainRisk,
        humidity: weather.humidity,
      });
      return {
        crop: b.crop_name.split(' ')[0],
        cropId: b.crop_id,
        revenueLakhs: Number((p.estRevenueMid / 100000).toFixed(2)),
        tonnes: p.totalTonnes,
      };
    });
  }, [areaAcres, nitrogen, phosphorus, potassium, ph, moisture, avgRainRisk, weather.humidity]);

  const syncFromFarm = () => {
    setAreaAcres(activeFarm.area_acres > 0 ? activeFarm.area_acres : 1);
    if (latestReading) {
      setNitrogen(latestReading.nitrogen);
      setPhosphorus(latestReading.phosphorus);
      setPotassium(latestReading.potassium);
      setMoisture(latestReading.moisture);
      setPh(latestReading.ph);
    }
    logSimulationEvent({
      farm_id: activeFarm.farm_id,
      event_type: 'YIELD_SIMULATION',
      title: `Yield run synced for ${baseline.crop_name} (${prediction.projectedPerAcre} t/ac)`,
      payload: {
        crop: baseline.crop_id,
        areaAcres: activeFarm.area_acres,
        projectedPerAcre: prediction.projectedPerAcre,
        estRevenueMid: prediction.estRevenueMid,
      },
    });
  };

  const gridStroke = isDark ? '#26332A' : '#E2E6DC';
  const axisColor = isDark ? '#96A596' : '#778477';
  const tooltipStyle = {
    backgroundColor: isDark ? '#161E19' : '#FFFFFF',
    borderColor: isDark ? '#2A382E' : '#E2E6DC',
    color: isDark ? '#EDF2ED' : '#27332A',
    fontSize: '12px',
    borderRadius: '6px',
  };

  return (
    <div className="space-y-6">
      {/* Feature Highlight Header */}
      <section className="bg-gradient-to-br from-[#245B36] to-[#173B23] text-white rounded-xl p-6 sm:p-7 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-xs font-semibold tracking-wide">
              <Sparkles className="w-3.5 h-3.5 text-[#F4C46D]" />
              <span>PROTOTYPE ENGINE · REPORT HIGHLIGHT</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold">
              {lang === 'ta'
                ? 'AI விளைச்சல் கணிப்பு & அறுவடை சாளரம்'
                : 'AI Yield Prediction & Harvest Window Engine'}
            </h2>
            <p className="text-sm text-white/85 leading-relaxed">
              Combines soil NPK, pH, root-zone moisture, weather rainfall risk, and sample mandi rates to estimate your yield band, expected farm revenue, and the safest dry harvest window.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5 shrink-0">
            <button
              type="button"
              onClick={syncFromFarm}
              className="px-4 py-2 text-xs font-semibold rounded-md bg-white text-[#245B36] hover:bg-[#F7F8F3] transition-colors"
            >
              Sync Active Sensor Readings
            </button>
            <button
              type="button"
              onClick={() => openEquipmentForStage('harvest', 'harvester')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md bg-white/15 border border-white/30 text-white hover:bg-white/25 transition-colors"
            >
              <Tractor className="w-4 h-4" />
              <span>Book Harvester</span>
            </button>
          </div>
        </div>
      </section>

      {/* Top KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#26332A] rounded-lg p-5">
          <div className="text-xs text-[#778477] dark:text-[#96A596]">Estimated Yield / Acre</div>
          <div className="mt-2 font-mono text-3xl font-bold text-[#245B36] dark:text-[#89C474] tabular-nums">
            {prediction.projectedPerAcre}{' '}
            <span className="text-sm font-normal text-[#778477]">t/ac</span>
          </div>
          <div className="text-xs text-[#778477] mt-1 font-mono tabular-nums">
            Band: {prediction.lowPerAcre} – {prediction.highPerAcre} t/ac
          </div>
        </div>

        <div className="bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#26332A] rounded-lg p-5">
          <div className="text-xs text-[#778477] dark:text-[#96A596]">
            Total Farm Output ({areaAcres.toFixed(1)} ac)
          </div>
          <div className="mt-2 font-mono text-3xl font-bold text-[#27332A] dark:text-[#F0F4F0] tabular-nums">
            {prediction.totalTonnes}{' '}
            <span className="text-sm font-normal text-[#778477]">tonnes</span>
          </div>
          <div className="text-xs text-[#778477] mt-1 font-mono tabular-nums">
            {(prediction.totalTonnes * 10).toFixed(1)} quintals projected
          </div>
        </div>

        <div className="bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#26332A] rounded-lg p-5">
          <div className="text-xs text-[#778477] dark:text-[#96A596] flex items-center justify-between">
            <span>Est. Gross Revenue (Demo)</span>
            <TrendingUp className="w-4 h-4 text-[#245B36] dark:text-[#7BB466]" />
          </div>
          <div className="mt-2 font-mono text-2xl sm:text-3xl font-bold text-[#27332A] dark:text-[#F0F4F0] tabular-nums">
            ₹{(prediction.estRevenueMid / 100000).toFixed(2)}{' '}
            <span className="text-sm font-normal text-[#778477]">L</span>
          </div>
          <div className="text-xs text-[#778477] mt-1 font-mono tabular-nums">
            @ ₹{baseline.sample_price_per_quintal.toLocaleString('en-IN')}/q sample rate
          </div>
        </div>

        <div className="bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#26332A] rounded-lg p-5">
          <div className="text-xs text-[#778477] dark:text-[#96A596] flex items-center justify-between">
            <span>Optimal Harvest Days</span>
            <CalendarCheck2 className="w-4 h-4 text-[#E9A23B]" />
          </div>
          <div className="mt-2 font-mono text-3xl font-bold text-[#27332A] dark:text-[#F0F4F0] tabular-nums">
            {optimalHarvestDays.length}/7{' '}
            <span className="text-sm font-normal text-[#778477]">dry days</span>
          </div>
          <div className="text-xs text-[#778477] mt-1">
            Sensitivity: <strong>{baseline.harvest_sensitivity}</strong> · Avg rain {avgRainRisk}%
          </div>
        </div>
      </section>

      {/* Interactive Controls + Factor Breakdown */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#26332A] rounded-lg p-5 space-y-4">
          <div className="pb-3 border-b border-[#E2E6DC] dark:border-[#26332A]">
            <h3 className="font-display font-semibold text-base text-[#27332A] dark:text-[#F0F4F0]">
              What-If Agronomic Simulator
            </h3>
            <p className="text-xs text-[#778477] mt-0.5">
              Adjust soil & plot parameters to see projected yield response.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-medium text-[#778477]">Crop</span>
              <select
                value={selectedCropId}
                onChange={(e) => setSelectedCropId(e.target.value)}
                className="mt-1 w-full px-3 py-2 text-xs font-semibold bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md text-[#27332A] dark:text-[#F0F4F0]"
              >
                {Object.values(CROP_CALENDAR_AND_YIELD_BASELINES).map((c) => (
                  <option key={c.crop_id} value={c.crop_id}>
                    {CROP_NAMES_I18N[c.crop_id]?.[lang] || c.crop_name}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-medium text-[#778477]">Plot Size (acres)</span>
              <input
                type="number"
                min={0.5}
                max={100}
                step={0.5}
                value={areaAcres}
                onChange={(e) => setAreaAcres(Math.max(0.5, Number(e.target.value) || 1))}
                className="mt-1 w-full px-3 py-2 text-xs font-mono bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md text-[#27332A] dark:text-[#F0F4F0]"
              />
            </label>
          </div>

          <div className="space-y-3 pt-1">
            {[
              { label: `Nitrogen (N): ${nitrogen} mg/kg`, min: 15, max: 160, step: 1, val: nitrogen, set: setNitrogen },
              { label: `Phosphorus (P): ${phosphorus} mg/kg`, min: 10, max: 90, step: 1, val: phosphorus, set: setPhosphorus },
              { label: `Potassium (K): ${potassium} mg/kg`, min: 40, max: 240, step: 1, val: potassium, set: setPotassium },
              { label: `Soil Moisture: ${moisture}%`, min: 15, max: 95, step: 1, val: moisture, set: setMoisture },
              { label: `Soil pH: ${ph.toFixed(1)}`, min: 4.5, max: 8.5, step: 0.1, val: ph, set: setPh },
            ].map((s) => (
              <label key={s.label} className="block">
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-medium text-[#27332A] dark:text-[#EDF2ED]">{s.label}</span>
                </div>
                <input
                  type="range"
                  min={s.min}
                  max={s.max}
                  step={s.step}
                  value={s.val}
                  onChange={(e) => s.set(Number(e.target.value))}
                  className="w-full accent-[#245B36]"
                />
              </label>
            ))}
          </div>

          <p className="text-[11px] text-[#778477] dark:text-[#96A596] pt-2 border-t border-[#E2E6DC] dark:border-[#26332A]">
            <strong>Honest Prototype Note:</strong> Estimates use an illustrative multi-factor agronomic baseline formula for demonstration — not a field-calibrated ML yield model.
          </p>
        </div>

        <div className="lg:col-span-7 space-y-6">
          <div className="bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#26332A] rounded-lg p-5">
            <h3 className="font-display font-semibold text-base text-[#27332A] dark:text-[#F0F4F0] mb-1">
              Yield Multiplier Factors (% of Baseline)
            </h3>
            <p className="text-xs text-[#778477] mb-4">
              Shows which soil or weather signals are lifting or limiting {baseline.crop_name} yield.
            </p>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={factorChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: axisColor }} />
                  <YAxis domain={[60, 120]} tick={{ fontSize: 11, fill: axisColor }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="score" name="Factor %" radius={[4, 4, 0, 0]}>
                    {factorChartData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#26332A] rounded-lg p-5">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="font-display font-semibold text-base text-[#27332A] dark:text-[#F0F4F0]">
                  Cross-Crop Revenue Potential (₹ Lakhs · Demo)
                </h3>
                <p className="text-xs text-[#778477]">
                  Computed for {areaAcres.toFixed(1)} acres at current soil settings
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActivePage('market')}
                className="text-xs font-semibold text-[#245B36] dark:text-[#89C474] hover:underline inline-flex items-center gap-1"
              >
                <span>Mandi Trends</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="h-48 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={comparisonCrops}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                  <XAxis dataKey="crop" tick={{ fontSize: 11, fill: axisColor }} />
                  <YAxis tick={{ fontSize: 11, fill: axisColor }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="revenueLakhs" name="Est. Revenue (₹ L)" fill="#3B8754" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </section>

      {/* 7-Day Harvest Window Strip */}
      <section className="bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#26332A] rounded-lg p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#E2E6DC] dark:border-[#26332A]">
          <div>
            <h3 className="font-display font-semibold text-base text-[#27332A] dark:text-[#F0F4F0]">
              Optimal Harvest Window Outlook (Next 7 Days · Demo Weather)
            </h3>
            <p className="text-xs text-[#778477]">
              Green days offer low rain probability (&le;25%) ideal for clean cutting, pod lifting, threshing & sun drying.
            </p>
          </div>
          <button
            type="button"
            onClick={() => openEquipmentForStage('harvest', 'harvester')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md bg-[#245B36] text-white hover:bg-[#1D4A2C] shrink-0"
          >
            <Tractor className="w-3.5 h-3.5" />
            <span>Reserve Harvester</span>
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {weather.forecast.map((d) => {
            const ideal = d.rainfall_probability <= 25;
            const caution = d.rainfall_probability > 25 && d.rainfall_probability < 55;
            return (
              <div
                key={d.date}
                className={`p-3 rounded-lg border text-center space-y-1.5 ${
                  ideal
                    ? 'bg-[#245B36]/10 border-[#245B36]/35'
                    : caution
                    ? 'bg-[#E9A23B]/10 border-[#E9A23B]/35'
                    : 'bg-[#D65B52]/10 border-[#D65B52]/30'
                }`}
              >
                <div className="text-xs font-semibold text-[#27332A] dark:text-[#F0F4F0]">
                  {d.day} · {d.date}
                </div>
                {ideal ? (
                  <Sun className="w-5 h-5 text-[#245B36] dark:text-[#89C474] mx-auto" />
                ) : (
                  <CloudRain
                    className={`w-5 h-5 mx-auto ${
                      caution ? 'text-[#C78A28]' : 'text-[#D65B52]'
                    }`}
                  />
                )}
                <div className="font-mono text-xs font-bold tabular-nums text-[#27332A] dark:text-[#F0F4F0]">
                  {d.rainfall_probability}% rain
                </div>
                <div
                  className={`text-[10px] font-semibold uppercase tracking-wide ${
                    ideal
                      ? 'text-[#245B36] dark:text-[#89C474]'
                      : caution
                      ? 'text-[#9A6311] dark:text-[#F5C065]'
                      : 'text-[#D65B52]'
                  }`}
                >
                  {ideal ? 'Ideal Window' : caution ? 'Watch Clouds' : 'Hold Harvest'}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
