import React, { useState } from 'react';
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
  ArrowRight,
  Cpu,
  Database,
  RefreshCw,
  Server,
  Wifi,
  LayoutDashboard,
  Code2,
} from 'lucide-react';
import { useAgriSense } from '../context/AgriSenseContext';
import { UI_COPY } from '../i18n/translations';
import { SoilReportOcrPanel } from '../components/Common/SoilReportOcrPanel';

export const SoilMonitoringPage: React.FC = () => {
  const {
    activeFarm,
    latestReading,
    sensorHistory24h,
    sensorHistory7d,
    sensorHistory30d,
    simulateNewReading,
    preferences,
  } = useAgriSense();

  const lang = preferences.language;
  const isDark = preferences.theme === 'dark';
  const copy = UI_COPY[lang];
  const [timeRange, setTimeRange] = useState<'24h' | '7d' | '30d'>('24h');
  const [showPayload, setShowPayload] = useState(false);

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

  const formatTemp = (c: number) =>
    preferences.temperatureUnit === 'F'
      ? `${((c * 9) / 5 + 32).toFixed(1)}°F`
      : `${c.toFixed(1)}°C`;

  const parameters = [
    {
      label: copy.nitrogen,
      value: `${latestReading.nitrogen}`,
      unit: 'mg/kg',
      sensor: 'RS485 NPK Probe',
      note: latestReading.nitrogen < 40 ? copy.statusLow : copy.statusAdequate,
    },
    {
      label: copy.phosphorus,
      value: `${latestReading.phosphorus}`,
      unit: 'mg/kg',
      sensor: 'RS485 NPK Probe',
      note: latestReading.phosphorus < 25 ? copy.statusLow : copy.statusAdequate,
    },
    {
      label: copy.potassium,
      value: `${latestReading.potassium}`,
      unit: 'mg/kg',
      sensor: 'RS485 NPK Probe',
      note: latestReading.potassium < 110 ? copy.statusWatchRange : copy.statusAdequate,
    },
    {
      label: copy.soilPh,
      value: `${latestReading.ph.toFixed(2)}`,
      unit: 'pH',
      sensor: 'Industrial Soil pH Probe',
      note:
        latestReading.ph < 6.0 || latestReading.ph > 7.6
          ? copy.statusWatchRange
          : copy.statusBalanced,
    },
    {
      label: copy.soilMoisture,
      value: `${latestReading.moisture}`,
      unit: '%',
      sensor: 'Capacitive Moisture v1.2',
      note:
        latestReading.moisture < preferences.moistureAlertThreshold
          ? copy.statusBelowTarget
          : copy.statusNominal,
    },
    {
      label: copy.soilTemp,
      value: formatTemp(latestReading.temperature),
      unit: '',
      sensor: 'DS18B20 / Integrated',
      note: latestReading.temperature > 34 ? copy.statusWarm : copy.statusNormal,
    },
  ];

  const interpretationNotes = [
    latestReading.moisture < preferences.moistureAlertThreshold
      ? lang === 'ta'
        ? `உங்கள் மண் ஈரப்பதம் (${latestReading.moisture}%) அமைக்கப்பட்ட இலக்கு வரம்பை (${preferences.moistureAlertThreshold}%) விடக் குறைவாக உள்ளது. நீர்ப்பாசனத் தேவையைச் சரிபார்க்கவும்.`
        : `Your soil moisture (${latestReading.moisture}%) is currently below the configured target range (${preferences.moistureAlertThreshold}%). Consider checking root-zone irrigation requirements.`
      : lang === 'ta'
      ? `மண் ஈரப்பதம் (${latestReading.moisture}%) தற்போதைய இலக்கு வரம்பிற்குள் உள்ளது.`
      : `Soil moisture (${latestReading.moisture}%) is currently within your configured target range.`,
    latestReading.potassium < 110
      ? lang === 'ta'
        ? `பொட்டாசியம் (${latestReading.potassium} mg/kg) பொதுவான வயல் வரம்பை விட சற்று குறைவாக உள்ளது. பயிர் வகைக்கு ஏற்ப உரத் திட்டத்தை சரிபார்க்கவும்.`
        : `Potassium (${latestReading.potassium} mg/kg) is lower than typical field crop targets. Review potassium needs for your intended crop.`
      : lang === 'ta'
      ? `பொட்டாசியம் (${latestReading.potassium} mg/kg) போதுமான அளவில் உள்ளது.`
      : `Potassium (${latestReading.potassium} mg/kg) is in a supportive range for general field crops.`,
  ];

  const samplePayload = JSON.stringify(
    {
      device_id: activeFarm.device_id,
      farm_id: activeFarm.farm_id,
      nitrogen: latestReading.nitrogen,
      phosphorus: latestReading.phosphorus,
      potassium: latestReading.potassium,
      ph: latestReading.ph,
      moisture: latestReading.moisture,
      temperature: latestReading.temperature,
    },
    null,
    2
  );

  return (
    <div className="space-y-6">
      <section className="bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#26332A] rounded-lg p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <div className="text-xs font-semibold text-[#245B36] dark:text-[#7BB466]">
            {latestReading.source === 'HARDWARE_ESP32'
              ? 'LIVE HARDWARE STREAM'
              : 'DEMO MODE · SIMULATED ESP32 TELEMETRY'}
          </div>
          <h2 className="font-display text-xl font-bold text-[#27332A] dark:text-[#F0F4F0] mt-1">
            {activeFarm.farm_name} — {activeFarm.device_id}
          </h2>
          <p className="text-xs text-[#778477] dark:text-[#96A596] mt-1 tabular-nums">
            {lang === 'ta' ? 'கடைசி தொடர்பு:' : 'Last communication:'}{' '}
            {new Date(latestReading.timestamp).toLocaleString()} ·{' '}
            {latestReading.source === 'HARDWARE_ESP32'
              ? copy.hardwareConnected
              : copy.simulatedConnected}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => setShowPayload((prev) => !prev)}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-md border border-[#E2E6DC] dark:border-[#2A382E] bg-[#F7F8F3] dark:bg-[#1B251E] text-[#27332A] dark:text-[#EDF2ED] hover:border-[#245B36] dark:hover:border-[#6B9B55] whitespace-nowrap shrink-0"
          >
            <Code2 className="w-4 h-4" />
            <span>{showPayload ? 'Hide ESP32 JSON' : 'Inspect ESP32 JSON'}</span>
          </button>

          <button
            type="button"
            onClick={() => simulateNewReading(false)}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md bg-[#245B36] text-white hover:bg-[#1D4A2C] transition-colors whitespace-nowrap shrink-0"
          >
            <RefreshCw className="w-4 h-4" />
            <span>{copy.simulateReading}</span>
          </button>
        </div>
      </section>

      {showPayload && (
        <section className="bg-[#1B251E] dark:bg-[#0B100D] text-[#F7F8F3] rounded-lg p-4 border border-[#2A382E]">
          <div className="flex items-center justify-between text-xs text-[#A3B1A3] mb-2">
            <span>POST /api/sensors/ingest — Hardware Integration Contract</span>
            <span className="font-mono">Content-Type: application/json</span>
          </div>
          <pre className="font-mono text-xs overflow-x-auto leading-relaxed">{samplePayload}</pre>
        </section>
      )}

      <SoilReportOcrPanel />

      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {parameters.map((param) => (
          <div
            key={param.label}
            className="bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#26332A] rounded-lg p-4"
          >
            <div className="flex items-center justify-between text-xs text-[#778477] dark:text-[#96A596]">
              <span>{param.label}</span>
              <span>{param.sensor}</span>
            </div>
            <div className="mt-2 flex items-baseline justify-between">
              <div className="font-mono text-2xl font-semibold text-[#27332A] dark:text-[#F0F4F0] tabular-nums">
                {param.value}{' '}
                {param.unit && (
                  <span className="text-xs font-normal text-[#778477] dark:text-[#96A596]">
                    {param.unit}
                  </span>
                )}
              </div>
              <span className="text-xs font-medium text-[#245B36] dark:text-[#7BB466]">
                {param.note}
              </span>
            </div>
          </div>
        ))}
      </section>

      <section className="bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#26332A] rounded-lg p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E2E6DC] dark:border-[#26332A]">
          <div>
            <h3 className="font-display font-semibold text-base text-[#27332A] dark:text-[#F0F4F0]">
              {copy.sensorTrendTitle}
            </h3>
            <p className="text-xs text-[#778477] dark:text-[#96A596] mt-0.5">
              {copy.demoDataTag} · {copy.soilBarsSub}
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
                {range === '24h'
                  ? copy.last24h
                  : range === '7d'
                  ? copy.last7d
                  : copy.last30d}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div>
            <h4 className="text-sm font-semibold text-[#27332A] dark:text-[#EDF2ED] mb-3">
              {lang === 'ta'
                ? 'மண் ஈரப்பதம் (%) & வெப்பநிலை (°C)'
                : 'Soil Moisture (%) & Temperature (°C)'}
            </h4>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: axisColor }} />
                  <YAxis tick={{ fontSize: 11, fill: axisColor }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Area
                    type="monotone"
                    dataKey="moisture"
                    name="Moisture (%)"
                    stroke="#6B9B55"
                    fill="#6B9B55"
                    fillOpacity={0.18}
                    strokeWidth={2}
                  />
                  <Area
                    type="monotone"
                    dataKey="temperature"
                    name="Temp (°C)"
                    stroke="#E9A23B"
                    fill="#E9A23B"
                    fillOpacity={0.1}
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-[#27332A] dark:text-[#EDF2ED] mb-3">
              {lang === 'ta' ? 'NPK சத்து மாறுபாடுகள் (mg/kg)' : 'NPK Nutrient Variations (mg/kg)'}
            </h4>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: axisColor }} />
                  <YAxis tick={{ fontSize: 11, fill: axisColor }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Line
                    type="monotone"
                    dataKey="nitrogen"
                    name="Nitrogen (N)"
                    stroke="#3B8754"
                    strokeWidth={2}
                    dot={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="phosphorus"
                    name="Phosphorus (P)"
                    stroke="#8BC374"
                    strokeWidth={2}
                    dot={false}
                  />
                  <Line
                    type="monotone"
                    dataKey="potassium"
                    name="Potassium (K)"
                    stroke="#E9A23B"
                    strokeWidth={2}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-2">
            <h4 className="text-sm font-semibold text-[#27332A] dark:text-[#EDF2ED] mb-3">
              {lang === 'ta' ? 'மண் pH மாறுபாடு' : 'Soil pH Stability'}
            </h4>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: axisColor }} />
                  <YAxis domain={[4.5, 8.5]} tick={{ fontSize: 11, fill: axisColor }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Line
                    type="monotone"
                    dataKey="ph"
                    name="Soil pH"
                    stroke="#6B9B55"
                    strokeWidth={2}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#26332A] rounded-lg p-5">
          <h3 className="font-display font-semibold text-base text-[#27332A] dark:text-[#F0F4F0]">
            {copy.hardwareArchTitle}
          </h3>
          <p className="text-xs text-[#778477] dark:text-[#96A596] mt-1">
            ESP32 · RS485 NPK · MAX485 · pH · Capacitive Moisture
          </p>

          <div className="mt-4 grid grid-cols-2 sm:grid-cols-5 gap-2 items-center">
            {[
              { icon: Cpu, title: 'Soil Sensors', sub: 'RS485 NPK · pH · Moisture' },
              { icon: Wifi, title: 'ESP32 + MAX485', sub: 'Wi-Fi Telemetry Node' },
              { icon: Server, title: 'Backend API', sub: '/api/sensors/ingest' },
              { icon: Database, title: 'Storage', sub: 'Time-series log' },
              { icon: LayoutDashboard, title: 'Dashboard', sub: 'AgriSense UI' },
            ].map((step, i) => (
              <div
                key={step.title}
                className="relative bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md p-3 text-center"
              >
                <step.icon className="w-4 h-4 text-[#245B36] dark:text-[#7BB466] mx-auto mb-1.5" />
                <div className="text-xs font-semibold text-[#27332A] dark:text-[#F0F4F0]">
                  {step.title}
                </div>
                <div className="text-[11px] text-[#778477] dark:text-[#96A596] mt-0.5 leading-tight">
                  {step.sub}
                </div>
                {i < 4 && (
                  <ArrowRight className="hidden sm:block w-3.5 h-3.5 text-[#778477] dark:text-[#96A596] absolute -right-2.5 top-1/2 -translate-y-1/2 z-10 bg-white dark:bg-[#161E19] rounded-full" />
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#26332A] rounded-lg p-5">
          <h3 className="font-display font-semibold text-base text-[#27332A] dark:text-[#F0F4F0]">
            {copy.soilInterpTitle}
          </h3>
          <div className="mt-3 space-y-2.5">
            {interpretationNotes.map((note, i) => (
              <p key={i} className="text-sm text-[#27332A] dark:text-[#DCE5DC] leading-relaxed">
                {note}
              </p>
            ))}
          </div>
          <div className="mt-4 pt-3 border-t border-[#E2E6DC] dark:border-[#26332A] text-xs text-[#778477] dark:text-[#96A596] leading-relaxed">
            {copy.soilInterpNote}
          </div>
        </div>
      </section>
    </div>
  );
};
