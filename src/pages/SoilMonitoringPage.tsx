import React, { useEffect, useState } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  AreaChart,
  Area,
} from 'recharts';
import {
  CheckCircle2,
  Code2,
  Cpu,
  Pause,
  Play,
  RefreshCw,
  Save,
  SlidersHorizontal,
  Trash2,
  Wifi,
} from 'lucide-react';
import { useAgriSense } from '../context/AgriSenseContext';
import { sourceLabelForReading } from '../data/agrisenseData';
import { UI_COPY } from '../i18n/translations';
import { SoilReportOcrPanel } from '../components/Common/SoilReportOcrPanel';

export const SoilMonitoringPage: React.FC = () => {
  const {
    activeFarm,
    latestReading,
    sensorHistory24h,
    sensorHistory7d,
    sensorHistory30d,
    saveManualReading,
    clearCurrentReading,
    simulateNewReading,
    autoSimEnabled,
    toggleAutoSim,
    autoSimIntervalSec,
    setAutoSimIntervalSec,
    preferences,
  } = useAgriSense();

  const lang = preferences.language;
  const isDark = preferences.theme === 'dark';
  const copy = UI_COPY[lang];

  const [inputMode, setInputMode] = useState<'manual' | 'sensor'>('manual');
  const [timeRange, setTimeRange] = useState<'24h' | '7d' | '30d'>('24h');
  const [showPayload, setShowPayload] = useState(false);

  // Manual NPK & Moisture form (works independently without any physical sensor)
  const [nitrogenInput, setNitrogenInput] = useState<string>(
    latestReading ? String(latestReading.nitrogen) : ''
  );
  const [phosphorusInput, setPhosphorusInput] = useState<string>(
    latestReading ? String(latestReading.phosphorus) : ''
  );
  const [potassiumInput, setPotassiumInput] = useState<string>(
    latestReading ? String(latestReading.potassium) : ''
  );
  const [moistureInput, setMoistureInput] = useState<string>(
    latestReading ? String(latestReading.moisture) : ''
  );
  const [phInput, setPhInput] = useState<string>(
    latestReading ? String(latestReading.ph) : '6.5'
  );
  const [manualSaved, setManualSaved] = useState(false);
  const [manualError, setManualError] = useState<string | null>(null);

  useEffect(() => {
    if (latestReading && latestReading.source !== 'MANUAL') {
      setNitrogenInput(String(latestReading.nitrogen));
      setPhosphorusInput(String(latestReading.phosphorus));
      setPotassiumInput(String(latestReading.potassium));
      setMoistureInput(String(latestReading.moisture));
      setPhInput(String(latestReading.ph));
    }
  }, [latestReading]);

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const n = Number(nitrogenInput);
    const p = Number(phosphorusInput);
    const k = Number(potassiumInput);
    const m = Number(moistureInput);
    const ph = phInput.trim() === '' ? 6.5 : Number(phInput);

    if (
      nitrogenInput.trim() === '' ||
      phosphorusInput.trim() === '' ||
      potassiumInput.trim() === '' ||
      moistureInput.trim() === '' ||
      !Number.isFinite(n) ||
      !Number.isFinite(p) ||
      !Number.isFinite(k) ||
      !Number.isFinite(m) ||
      !Number.isFinite(ph)
    ) {
      setManualError('Please enter valid numeric values for Nitrogen (N), Phosphorus (P), Potassium (K), and Soil Moisture.');
      return;
    }

    if (n < 0 || n > 500 || p < 0 || p > 500 || k < 0 || k > 1000 || m < 0 || m > 100 || ph < 2 || ph > 11) {
      setManualError('Values are out of valid agronomic bounds (N/P: 0–500, K: 0–1000, Moisture: 0–100%, pH: 2–11).');
      return;
    }

    setManualError(null);
    saveManualReading({
      nitrogen: n,
      phosphorus: p,
      potassium: k,
      moisture: m,
      ph,
    });
    setManualSaved(true);
    setTimeout(() => setManualSaved(false), 3000);
  };

  const chartData =
    timeRange === '24h'
      ? sensorHistory24h
      : timeRange === '7d'
      ? sensorHistory7d
      : sensorHistory30d;

  const gridStroke = isDark ? '#26332A' : '#E2E6DC';
  const axisColor = isDark ? '#96A596' : '#778477';
  const tooltipStyle = {
    backgroundColor: isDark ? '#161E19' : '#FFFFFF',
    borderColor: isDark ? '#2A382E' : '#E2E6DC',
    color: isDark ? '#EDF2ED' : '#27332A',
    fontSize: '12px',
    borderRadius: '6px',
  };

  const sourceMeta = latestReading ? sourceLabelForReading(latestReading.source) : null;

  const parameters = latestReading
    ? [
        {
          label: copy.nitrogen,
          value: `${latestReading.nitrogen}`,
          unit: 'mg/kg',
          note: latestReading.nitrogen < 40 ? copy.statusLow : copy.statusAdequate,
        },
        {
          label: copy.phosphorus,
          value: `${latestReading.phosphorus}`,
          unit: 'mg/kg',
          note: latestReading.phosphorus < 25 ? copy.statusLow : copy.statusAdequate,
        },
        {
          label: copy.potassium,
          value: `${latestReading.potassium}`,
          unit: 'mg/kg',
          note: latestReading.potassium < 110 ? copy.statusWatchRange : copy.statusAdequate,
        },
        {
          label: copy.soilMoisture,
          value: `${latestReading.moisture}`,
          unit: '%',
          note:
            latestReading.moisture < preferences.moistureAlertThreshold
              ? copy.statusBelowTarget
              : copy.statusNominal,
        },
        {
          label: copy.soilPh,
          value: `${latestReading.ph.toFixed(2)}`,
          unit: 'pH',
          note:
            latestReading.ph < 6.0 || latestReading.ph > 7.6
              ? copy.statusWatchRange
              : copy.statusBalanced,
        },
      ]
    : [];

  const samplePayload = JSON.stringify(
    {
      device_id: activeFarm.device_id,
      farm_id: activeFarm.farm_id,
      nitrogen: latestReading?.nitrogen ?? 58,
      phosphorus: latestReading?.phosphorus ?? 36,
      potassium: latestReading?.potassium ?? 124,
      ph: latestReading?.ph ?? 6.6,
      moisture: latestReading?.moisture ?? 44,
    },
    null,
    2
  );

  return (
    <div className="space-y-6">
      {/* Header & Input Method Switcher */}
      <section className="agri-card p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-semibold text-[#245B36] dark:text-[#7BB466]">
            {sourceMeta
              ? `ACTIVE SOURCE: ${(lang === 'ta' ? sourceMeta.label_ta : sourceMeta.label).toUpperCase()}`
              : 'NO SOIL DATA RECORDED YET'}
          </div>
          <h2 className="font-display text-xl font-bold text-[#27332A] dark:text-[#F0F4F0] mt-1">
            Soil Parameters &amp; Sensor Input
          </h2>
          <p className="text-xs text-[#778477] dark:text-[#96A596] mt-1">
            Enter NPK &amp; Soil Moisture manually (no physical sensor required), scan a Soil Health Card, or stream simulated/hardware sensor readings.
          </p>
        </div>

        <div className="inline-flex p-1 bg-[#F3F5F0] dark:bg-[#19231C] border border-[#E0E5DA] dark:border-[#28372D] rounded-lg shrink-0">
          <button
            type="button"
            onClick={() => setInputMode('manual')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md transition-colors ${
              inputMode === 'manual'
                ? 'bg-[#1E5231] text-white shadow-sm'
                : 'text-[#2B382E] dark:text-[#CFD9D0]'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Manual Entry (Optional)</span>
          </button>
          <button
            type="button"
            onClick={() => setInputMode('sensor')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md transition-colors ${
              inputMode === 'sensor'
                ? 'bg-[#1E5231] text-white shadow-sm'
                : 'text-[#2B382E] dark:text-[#CFD9D0]'
            }`}
          >
            <Cpu className="w-3.5 h-3.5" />
            <span>Sensor &amp; Simulation</span>
          </button>
        </div>
      </section>

      {/* Input Panel: Manual OR Sensor/Simulation */}
      {inputMode === 'manual' ? (
        <form onSubmit={handleManualSubmit} className="agri-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E2E6DC] dark:border-[#26332A]">
            <div>
              <h3 className="font-display font-semibold text-base text-[#27332A] dark:text-[#F0F4F0]">
                Manual Soil Parameter Entry
              </h3>
              <p className="text-xs text-[#778477] dark:text-[#96A596] mt-0.5">
                Works independently even when no physical sensor is connected. Values are marked as Manually Entered.
              </p>
            </div>
            {latestReading && (
              <button
                type="button"
                onClick={clearCurrentReading}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-[#E2E6DC] dark:border-[#2A382E] text-[#778477] hover:text-[#D04F47]"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear Active</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            <label className="block">
              <span className="text-xs font-medium text-[#667568]">Nitrogen (N) mg/kg</span>
              <input
                type="number"
                min="0"
                max="500"
                step="0.5"
                value={nitrogenInput}
                onChange={(e) => setNitrogenInput(e.target.value)}
                placeholder="e.g., 55"
                className="mt-1 w-full px-3 py-2 text-sm font-mono bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-lg"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[#667568]">Phosphorus (P) mg/kg</span>
              <input
                type="number"
                min="0"
                max="500"
                step="0.5"
                value={phosphorusInput}
                onChange={(e) => setPhosphorusInput(e.target.value)}
                placeholder="e.g., 38"
                className="mt-1 w-full px-3 py-2 text-sm font-mono bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-lg"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[#667568]">Potassium (K) mg/kg</span>
              <input
                type="number"
                min="0"
                max="1000"
                step="0.5"
                value={potassiumInput}
                onChange={(e) => setPotassiumInput(e.target.value)}
                placeholder="e.g., 125"
                className="mt-1 w-full px-3 py-2 text-sm font-mono bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-lg"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[#667568]">Soil Moisture (%)</span>
              <input
                type="number"
                min="0"
                max="100"
                step="0.5"
                value={moistureInput}
                onChange={(e) => setMoistureInput(e.target.value)}
                placeholder="e.g., 45"
                className="mt-1 w-full px-3 py-2 text-sm font-mono bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-lg"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[#667568]">Soil pH (optional)</span>
              <input
                type="number"
                min="2"
                max="11"
                step="0.1"
                value={phInput}
                onChange={(e) => setPhInput(e.target.value)}
                placeholder="6.5"
                className="mt-1 w-full px-3 py-2 text-sm font-mono bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-lg"
              />
            </label>
          </div>

          {manualError && <div className="text-xs font-medium text-[#D04F47]">{manualError}</div>}
          {manualSaved && (
            <div className="text-xs font-semibold text-[#1E5231] dark:text-[#7CD397] flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              <span>Saved as Manually Entered soil data!</span>
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-xs sm:text-sm font-semibold rounded-lg bg-[#1E5231] text-white hover:bg-[#174026]"
            >
              <Save className="w-4 h-4" />
              <span>Save Manual Soil Reading</span>
            </button>
          </div>
        </form>
      ) : (
        <section className="agri-card p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-3 border-b border-[#E2E6DC] dark:border-[#26332A]">
            <div>
              <h3 className="font-display font-semibold text-base text-[#27332A] dark:text-[#F0F4F0]">
                Simulated &amp; Hardware Sensor Control ({activeFarm.device_id})
              </h3>
              <p className="text-xs text-[#778477] dark:text-[#96A596] mt-0.5">
                Simulated readings are dynamically generated and clearly labeled as Simulated — never presented as physical sensor measurements.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <select
                value={autoSimIntervalSec}
                onChange={(e) => setAutoSimIntervalSec(Number(e.target.value))}
                aria-label="Simulation interval"
                className="px-2.5 py-2 text-xs font-semibold bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-lg"
              >
                <option value={3}>Every 3s</option>
                <option value={6}>Every 6s</option>
                <option value={10}>Every 10s</option>
                <option value={20}>Every 20s</option>
              </select>

              <button
                type="button"
                onClick={() => simulateNewReading(false)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg border border-[#E2E6DC] dark:border-[#2A382E] bg-[#F7F8F3] dark:bg-[#1B251E] hover:border-[#1E5231]"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Generate 1 Reading</span>
              </button>

              <button
                type="button"
                onClick={toggleAutoSim}
                className={`inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg ${
                  autoSimEnabled
                    ? 'bg-[#D99026] text-[#1D1302]'
                    : 'bg-[#1E5231] text-white'
                }`}
              >
                {autoSimEnabled ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{autoSimEnabled ? 'Pause Auto-Stream' : 'Start Auto-Stream'}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowPayload((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-[#E2E6DC] dark:border-[#2A382E]"
              >
                <Code2 className="w-3.5 h-3.5" />
                <span>{showPayload ? 'Hide Hardware JSON' : 'Hardware JSON'}</span>
              </button>
            </div>
          </div>

          {showPayload && (
            <div className="bg-[#1B251E] dark:bg-[#0B100D] text-[#F7F8F3] rounded-lg p-4 border border-[#2A382E]">
              <div className="flex items-center justify-between text-xs text-[#A3B1A3] mb-2">
                <span className="flex items-center gap-1.5">
                  <Wifi className="w-3.5 h-3.5" /> POST /api/sensors/ingest — Physical ESP32 Payload
                </span>
                <span className="font-mono">application/json</span>
              </div>
              <pre className="font-mono text-xs overflow-x-auto leading-relaxed">{samplePayload}</pre>
            </div>
          )}
        </section>
      )}

      {/* Optional Soil Report OCR */}
      <SoilReportOcrPanel />

      {/* Current Recorded Parameters (N, P, K, Moisture, pH — NO Soil Temperature) */}
      {latestReading && (
        <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {parameters.map((param) => (
            <div key={param.label} className="agri-card p-4">
              <div className="flex items-center justify-between text-xs text-[#778477] dark:text-[#96A596]">
                <span>{param.label}</span>
                <span className="text-[10px] font-semibold text-[#1E5231] dark:text-[#7CD397]">
                  {sourceMeta?.label}
                </span>
              </div>
              <div className="mt-2 flex items-baseline justify-between gap-2">
                <div className="font-mono text-2xl font-semibold text-[#27332A] dark:text-[#F0F4F0] tabular-nums">
                  {param.value}{' '}
                  {param.unit && (
                    <span className="text-xs font-normal text-[#778477]">{param.unit}</span>
                  )}
                </div>
              </div>
              <div className="mt-1 text-xs font-medium text-[#245B36] dark:text-[#7BB466]">
                {param.note}
              </div>
            </div>
          ))}
        </section>
      )}

      {/* Trend Charts (Moisture & NPK & pH — NO Soil Temperature) */}
      <section className="agri-card p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E2E6DC] dark:border-[#26332A]">
          <div>
            <h3 className="font-display font-semibold text-base text-[#27332A] dark:text-[#F0F4F0]">
              {copy.sensorTrendTitle}
            </h3>
            <p className="text-xs text-[#778477] dark:text-[#96A596] mt-0.5">
              {sourceMeta ? `${sourceMeta.label} · ${copy.soilBarsSub}` : 'Record or simulate readings to view trends'}
            </p>
          </div>

          <div className="inline-flex items-center p-1 bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md shrink-0">
            {(['24h', '7d', '30d'] as const).map((range) => (
              <button
                key={range}
                type="button"
                onClick={() => setTimeRange(range)}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  timeRange === range
                    ? 'bg-[#245B36] text-white'
                    : 'text-[#27332A] dark:text-[#D5DFD5] hover:text-[#245B36]'
                }`}
              >
                {range === '24h' ? copy.last24h : range === '7d' ? copy.last7d : copy.last30d}
              </button>
            ))}
          </div>
        </div>

        {chartData.length === 0 ? (
          <div className="py-12 text-center text-xs text-[#778477] dark:text-[#96A596]">
            No trend points recorded yet. Enter multiple manual readings or start Sensor Simulation to plot live trends.
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div>
              <h4 className="text-sm font-semibold text-[#27332A] dark:text-[#EDF2ED] mb-3">
                Soil Moisture (%)
              </h4>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: axisColor }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: axisColor }} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Area
                      type="monotone"
                      dataKey="moisture"
                      name="Moisture (%)"
                      stroke="#2B6E8C"
                      fill="#2B6E8C"
                      fillOpacity={0.18}
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div>
              <h4 className="text-sm font-semibold text-[#27332A] dark:text-[#EDF2ED] mb-3">
                NPK Nutrient Variations (mg/kg)
              </h4>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                    <XAxis dataKey="label" tick={{ fontSize: 11, fill: axisColor }} />
                    <YAxis tick={{ fontSize: 11, fill: axisColor }} />
                    <Tooltip contentStyle={tooltipStyle} />
                    <Legend wrapperStyle={{ fontSize: '12px' }} />
                    <Line type="monotone" dataKey="nitrogen" name="Nitrogen (N)" stroke="#3B8754" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="phosphorus" name="Phosphorus (P)" stroke="#8BC374" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="potassium" name="Potassium (K)" stroke="#E9A23B" strokeWidth={2} dot={false} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
