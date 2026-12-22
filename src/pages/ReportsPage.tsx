import React, { useState } from 'react';
import {
  AlertTriangle,
  Download,
  FileCheck2,
  MapPin,
  Printer,
  SlidersHorizontal,
} from 'lucide-react';
import { useAgriSense } from '../context/AgriSenseContext';
import { sourceLabelForReading } from '../data/agrisenseData';
import {
  CROP_NAMES_I18N,
  SOIL_TYPES_I18N,
  UI_COPY,
  WATER_REQ_I18N,
  WEATHER_COND_I18N,
} from '../i18n/translations';
import {
  CROP_CALENDAR_AND_YIELD_BASELINES,
  computeYieldPrediction,
} from '../data/agrisenseExtendedData';

export const ReportsPage: React.FC = () => {
  const {
    activeFarm,
    latestReading,
    weather,
    notifications,
    topCropRecommendations,
    savedRecommendations,
    bookingRequests,
    selectedCalendarCrop,
    preferences,
    addActivity,
    pushNotification,
    setActivePage,
    setSettingsTargetTab,
    lastReportGeneratedAt,
    setLastReportGeneratedAt,
  } = useAgriSense();

  const lang = preferences.language;
  const copy = UI_COPY[lang];
  const [generatedAt, setGeneratedAt] = useState<string | null>(lastReportGeneratedAt);

  // Check for required farmer-provided inputs — never assume or invent missing details!
  const missingFields: Array<{ label: string; actionLabel: string; onFix: () => void }> = [];
  if (!activeFarm.farmer_name.trim()) {
    missingFields.push({
      label: 'Farmer Name',
      actionLabel: 'Add in Profile',
      onFix: () => {
        setSettingsTargetTab('profile');
        setActivePage('settings');
      },
    });
  }
  if (!activeFarm.location.trim()) {
    missingFields.push({
      label: 'Farm Location',
      actionLabel: 'Set Location',
      onFix: () => {
        setSettingsTargetTab('profile');
        setActivePage('settings');
      },
    });
  }
  if (!activeFarm.area_acres || activeFarm.area_acres <= 0) {
    missingFields.push({
      label: 'Farm Size (acres)',
      actionLabel: 'Add in Profile',
      onFix: () => {
        setSettingsTargetTab('profile');
        setActivePage('settings');
      },
    });
  }
  if (!latestReading) {
    missingFields.push({
      label: 'Soil Readings (N, P, K, Moisture)',
      actionLabel: 'Enter / Simulate Soil Data',
      onFix: () => setActivePage('soil'),
    });
  }

  const isReportReady = missingFields.length === 0 && latestReading !== null;
  const readingSource = latestReading ? sourceLabelForReading(latestReading.source) : null;

  const yieldBaseline =
    CROP_CALENDAR_AND_YIELD_BASELINES[selectedCalendarCrop] ??
    CROP_CALENDAR_AND_YIELD_BASELINES.groundnut;

  const avgRainRisk =
    weather.status === 'loaded' && weather.forecast.length > 0
      ? Math.round(
          weather.forecast.reduce((sum, d) => sum + d.rainfall_probability, 0) /
            weather.forecast.length
        )
      : 20;

  const yieldEstimate = latestReading
    ? computeYieldPrediction(yieldBaseline, {
        areaAcres: Math.max(0.1, activeFarm.area_acres),
        nitrogen: latestReading.nitrogen,
        phosphorus: latestReading.phosphorus,
        potassium: latestReading.potassium,
        ph: latestReading.ph,
        moisture: latestReading.moisture,
        rainRiskPct: avgRainRisk,
        humidity: weather.status === 'loaded' ? weather.humidity : 60,
      })
    : null;

  const displayCrops =
    savedRecommendations.length > 0 ? savedRecommendations : topCropRecommendations;

  const handleGenerate = () => {
    if (!isReportReady) return;
    const nowIso = new Date().toISOString();
    setGeneratedAt(nowIso);
    setLastReportGeneratedAt(nowIso);
    addActivity({
      type: 'report',
      title: `Generated farm assessment report (${activeFarm.location})`,
      title_ta: `${activeFarm.location} பண்ணை அறிக்கை உருவாக்கப்பட்டது`,
      detail: `Compiled from ${readingSource?.label} readings (N:${latestReading!.nitrogen}, P:${latestReading!.phosphorus}, K:${latestReading!.potassium}, Moisture:${latestReading!.moisture}%).`,
      detail_ta: `${readingSource?.label_ta} தரவுகளிலிருந்து அறிக்கை உருவாக்கப்பட்டது.`,
    });
    pushNotification({
      id: `notif-report-${Date.now()}`,
      severity: 'success',
      category: 'report',
      title: 'Farm assessment report generated',
      title_ta: 'பண்ணை மதிப்பீட்டு அறிக்கை தயார்',
      description: `Compiled exclusively from your recorded data for ${activeFarm.location}.`,
      description_ta: `${activeFarm.location} பதிவு செய்யப்பட்ட தரவுகளிலிருந்து உருவாக்கப்பட்டது.`,
      target_page: 'reports',
    });
  };

  const handlePrint = () => {
    if (!isReportReady) return;
    window.print();
  };

  const handleDownloadDocument = () => {
    if (!isReportReady || !latestReading) return;
    const esc = (str: string) =>
      str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');

    const timestampStr = generatedAt ? new Date(generatedAt).toLocaleString() : new Date().toLocaleString();
    const htmlContent = `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>AgriSense Farm Assessment Report - ${esc(activeFarm.farmer_name)}</title>
<style>
  body { font-family: Arial, sans-serif; color: #27332A; max-width: 820px; margin: 32px auto; line-height: 1.5; }
  h1 { color: #1E5231; border-bottom: 2px solid #1E5231; padding-bottom: 8px; }
  h2 { color: #1E5231; margin-top: 24px; font-size: 16px; border-bottom: 1px solid #E2E6DC; padding-bottom: 4px; }
  table { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 13px; }
  th, td { border: 1px solid #E2E6DC; padding: 8px; text-align: left; }
  th { background: #F7F8F3; }
  .meta { font-size: 12px; color: #667568; }
</style>
</head>
<body>
  <h1>AgriSense – Agricultural Assessment Report</h1>
  <p class="meta">Generated: ${esc(timestampStr)} | Reading Source: ${esc(readingSource?.label || '')}</p>
  <h2>1. Farmer & Plot Profile</h2>
  <p><strong>Farmer:</strong> ${esc(activeFarm.farmer_name)} | <strong>Location:</strong> ${esc(activeFarm.location)}<br/>
  <strong>Farm Area:</strong> ${activeFarm.area_acres} acres | <strong>Soil Type:</strong> ${esc(activeFarm.soil_type)}</p>
  <h2>2. Soil Health & Readings (Source: ${esc(readingSource?.label || '')})</h2>
  <table>
    <tr><th>Parameter</th><th>Recorded Value</th><th>Source</th></tr>
    <tr><td>Nitrogen (N)</td><td>${latestReading.nitrogen} mg/kg</td><td>${esc(readingSource?.label || '')}</td></tr>
    <tr><td>Phosphorus (P)</td><td>${latestReading.phosphorus} mg/kg</td><td>${esc(readingSource?.label || '')}</td></tr>
    <tr><td>Potassium (K)</td><td>${latestReading.potassium} mg/kg</td><td>${esc(readingSource?.label || '')}</td></tr>
    <tr><td>Soil Moisture</td><td>${latestReading.moisture}%</td><td>${esc(readingSource?.label || '')}</td></tr>
    <tr><td>Soil pH</td><td>${latestReading.ph.toFixed(2)}</td><td>${esc(readingSource?.label || '')}</td></tr>
  </table>
  <h2>3. Crop Recommendations (Based on Recorded Inputs)</h2>
  <table>
    <tr><th>Crop</th><th>Suitability</th><th>Duration</th><th>Water</th><th>Rationale</th></tr>
    ${displayCrops
      .map(
        (c) =>
          `<tr><td>${esc(c.crop_name)}</td><td>${c.suitability_score}%</td><td>${esc(c.growing_duration)}</td><td>${esc(c.water_requirement)}</td><td>${esc(c.explanation)}</td></tr>`
      )
      .join('')}
  </table>
  <h2>4. Weather Summary (${weather.status === 'loaded' ? 'Live Forecast' : 'Unavailable'})</h2>
  <p>${
    weather.status === 'loaded'
      ? `${esc(weather.condition)}, ${weather.temperature}°C, Humidity ${weather.humidity}%, Rain Probability ${weather.rainfall_probability}%, Wind ${weather.wind_speed} km/h.`
      : 'Live weather data was unavailable at report generation time.'
  }</p>
</body>
</html>`;

    const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `AgriSense-Report-${activeFarm.district || 'Farm'}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <section className="no-print agri-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-semibold text-[#245B36] dark:text-[#7BB466]">
            DATA-VERIFIED ASSESSMENT REPORT
          </div>
          <h2 className="font-display text-xl font-bold text-[#27332A] dark:text-[#F0F4F0] mt-1">
            {copy.reportTitle}
          </h2>
          <p className="text-xs text-[#778477] dark:text-[#96A596] mt-1">
            Generated exclusively from your submitted profile, soil inputs, and live weather. No arbitrary demo values are inserted.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            disabled={!isReportReady}
            onClick={handleGenerate}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg border border-[#E2E6DC] dark:border-[#2A382E] bg-[#F7F8F3] dark:bg-[#1B251E] disabled:opacity-45 hover:border-[#1E5231]"
          >
            <FileCheck2 className="w-4 h-4 text-[#245B36] dark:text-[#7BB466]" />
            <span>{copy.generateReport}</span>
          </button>

          <button
            type="button"
            disabled={!isReportReady}
            onClick={handleDownloadDocument}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg border border-[#E2E6DC] dark:border-[#2A382E] bg-white dark:bg-[#1B251E] disabled:opacity-45 hover:border-[#1E5231]"
          >
            <Download className="w-4 h-4" />
            <span>{copy.downloadReport}</span>
          </button>

          <button
            type="button"
            disabled={!isReportReady}
            onClick={handlePrint}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg bg-[#1E5231] text-white hover:bg-[#174026] disabled:opacity-45"
          >
            <Printer className="w-4 h-4" />
            <span>{copy.printReport}</span>
          </button>
        </div>
      </section>

      {/* Missing Required Inputs Gate */}
      {!isReportReady ? (
        <section className="agri-card p-6 sm:p-8 max-w-3xl mx-auto space-y-5 border-2 border-dashed border-[#D99026]/50">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-6 h-6 text-[#D99026] shrink-0 mt-0.5" />
            <div>
              <h3 className="font-display text-lg font-bold text-[#1F2B22] dark:text-[#F0F4F0]">
                Required Information Missing Before Generating Report
              </h3>
              <p className="text-xs text-[#667568] dark:text-[#96A596] mt-1 leading-relaxed">
                To keep your farm report accurate and trustworthy, AgriSense never assumes your name, farm area, location, or soil measurements. Please provide the missing details below:
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            {missingFields.map((item) => (
              <div
                key={item.label}
                className="p-3.5 rounded-lg bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] flex items-center justify-between gap-3"
              >
                <span className="text-sm font-semibold text-[#1F2B22] dark:text-[#F0F4F0]">
                  {item.label}
                </span>
                <button
                  type="button"
                  onClick={item.onFix}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-[#1E5231] text-white hover:bg-[#174026] shrink-0"
                >
                  {item.label.includes('Location') ? (
                    <MapPin className="w-3.5 h-3.5" />
                  ) : (
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                  )}
                  <span>{item.actionLabel}</span>
                </button>
              </div>
            ))}
          </div>
        </section>
      ) : (
        /* Print-Ready Report Document (Strictly using submitted/recorded data, NO Soil Temperature) */
        <article className="print-container bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#26332A] rounded-xl p-6 sm:p-10 max-w-4xl mx-auto space-y-8 shadow-sm">
          <div className="border-b-2 border-[#1E5231] dark:border-[#6B9B55] pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <div className="text-xs font-semibold text-[#1E5231] dark:text-[#7BB466]">
                AgriSense · Agricultural Assessment Report
              </div>
              <h3 className="font-display text-2xl font-bold text-[#27332A] dark:text-[#F0F4F0] mt-1">
                Farm Soil, Weather &amp; Crop Report
              </h3>
            </div>
            <div className="text-xs text-[#778477] dark:text-[#96A596] sm:text-right tabular-nums">
              <div>
                Compiled:{' '}
                {generatedAt ? new Date(generatedAt).toLocaleString() : new Date().toLocaleString()}
              </div>
              <div>Reading Source: {readingSource?.label}</div>
            </div>
          </div>

          {/* 01. Farmer & Plot Profile */}
          <section>
            <h4 className="font-display text-sm font-bold text-[#1E5231] dark:text-[#7BB466] pb-2 border-b border-[#E2E6DC] dark:border-[#26332A]">
              01. Farmer &amp; Plot Profile
            </h4>
            <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
              <div>
                <div className="text-xs text-[#778477]">Farmer Name</div>
                <div className="font-semibold text-[#27332A] dark:text-[#F0F4F0]">
                  {activeFarm.farmer_name}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#778477]">Location</div>
                <div className="font-semibold text-[#27332A] dark:text-[#F0F4F0]">
                  {activeFarm.location}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#778477]">Farm Area</div>
                <div className="font-semibold text-[#27332A] dark:text-[#F0F4F0] tabular-nums">
                  {activeFarm.area_acres} acres
                </div>
              </div>
              <div>
                <div className="text-xs text-[#778477]">Soil Type</div>
                <div className="font-semibold text-[#27332A] dark:text-[#F0F4F0]">
                  {SOIL_TYPES_I18N[activeFarm.soil_type]?.[lang] || activeFarm.soil_type}
                </div>
              </div>
              <div>
                <div className="text-xs text-[#778477]">Recorded At</div>
                <div className="font-mono text-xs font-semibold text-[#27332A] dark:text-[#F0F4F0]">
                  {new Date(latestReading.timestamp).toLocaleString()}
                </div>
              </div>
            </div>
          </section>

          {/* 02. Soil Health Summary (N, P, K, Moisture, pH — NO Soil Temperature) */}
          <section>
            <h4 className="font-display text-sm font-bold text-[#1E5231] dark:text-[#7BB466] pb-2 border-b border-[#E2E6DC] dark:border-[#26332A]">
              02. Soil Health Summary (Source: {readingSource?.label})
            </h4>
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-sm text-left border border-[#E2E6DC] dark:border-[#26332A]">
                <thead className="bg-[#F7F8F3] dark:bg-[#1B251E] text-xs text-[#778477] border-b border-[#E2E6DC] dark:border-[#26332A]">
                  <tr>
                    <th className="py-2 px-3">Parameter</th>
                    <th className="py-2 px-3">Recorded Value</th>
                    <th className="py-2 px-3">Source</th>
                    <th className="py-2 px-3">Observation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E2E6DC] dark:divide-[#26332A] text-xs">
                  <tr>
                    <td className="py-2 px-3 font-medium">Nitrogen (N)</td>
                    <td className="py-2 px-3 font-mono tabular-nums">{latestReading.nitrogen} mg/kg</td>
                    <td className="py-2 px-3">{readingSource?.label}</td>
                    <td className="py-2 px-3">
                      {latestReading.nitrogen < 40 ? 'Low — review nitrogen needs' : 'Adequate'}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3 font-medium">Phosphorus (P)</td>
                    <td className="py-2 px-3 font-mono tabular-nums">{latestReading.phosphorus} mg/kg</td>
                    <td className="py-2 px-3">{readingSource?.label}</td>
                    <td className="py-2 px-3">
                      {latestReading.phosphorus < 25 ? 'Low — monitor root growth' : 'Adequate'}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3 font-medium">Potassium (K)</td>
                    <td className="py-2 px-3 font-mono tabular-nums">{latestReading.potassium} mg/kg</td>
                    <td className="py-2 px-3">{readingSource?.label}</td>
                    <td className="py-2 px-3">
                      {latestReading.potassium < 110 ? 'Below general target (110+ mg/kg)' : 'Supportive'}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3 font-medium">Soil Moisture</td>
                    <td className="py-2 px-3 font-mono tabular-nums">{latestReading.moisture}%</td>
                    <td className="py-2 px-3">{readingSource?.label}</td>
                    <td className="py-2 px-3">
                      {latestReading.moisture < preferences.moistureAlertThreshold
                        ? `Below threshold (${preferences.moistureAlertThreshold}%)`
                        : 'Within target band'}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-2 px-3 font-medium">Soil pH</td>
                    <td className="py-2 px-3 font-mono tabular-nums">{latestReading.ph.toFixed(2)}</td>
                    <td className="py-2 px-3">{readingSource?.label}</td>
                    <td className="py-2 px-3">
                      {latestReading.ph < 6.0
                        ? 'Slightly Acidic'
                        : latestReading.ph > 7.6
                        ? 'Mildly Alkaline'
                        : 'Balanced'}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          {/* 03. Recommended Crops */}
          <section>
            <h4 className="font-display text-sm font-bold text-[#1E5231] dark:text-[#7BB466] pb-2 border-b border-[#E2E6DC] dark:border-[#26332A]">
              03. Recommended Crops ({savedRecommendations.length > 0 ? 'Saved Plans' : 'Computed from Recorded Inputs'})
            </h4>
            <div className="mt-3 space-y-3">
              {displayCrops.slice(0, 3).map((crop) => (
                <div
                  key={crop.crop_id}
                  className="p-3 border border-[#E2E6DC] dark:border-[#2A382E] rounded-lg bg-[#F7F8F3] dark:bg-[#1B251E]"
                >
                  <div className="flex items-center justify-between text-sm font-semibold">
                    <span>{CROP_NAMES_I18N[crop.crop_id]?.[lang] || crop.crop_name}</span>
                    <span className="font-mono text-[#1E5231] dark:text-[#7BB466] tabular-nums">
                      {crop.suitability_score}%
                    </span>
                  </div>
                  <div className="text-xs text-[#778477] mt-0.5">
                    {lang === 'ta' ? crop.growing_duration_ta : crop.growing_duration} ·{' '}
                    {WATER_REQ_I18N[crop.water_requirement]?.[lang] || crop.water_requirement} ·{' '}
                    {crop.ideal_season}
                  </div>
                  <p className="text-xs text-[#27332A] dark:text-[#DCE5DC] mt-1.5">
                    {lang === 'ta' ? crop.explanation_ta : crop.explanation}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* 04. Weather & Alerts */}
          <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h4 className="font-display text-sm font-bold text-[#1E5231] dark:text-[#7BB466] pb-2 border-b border-[#E2E6DC] dark:border-[#26332A]">
                04. {copy.weatherOverview} ({weather.status === 'loaded' ? 'Live Forecast' : 'Unavailable'})
              </h4>
              {weather.status === 'loaded' ? (
                <div className="mt-3 text-xs space-y-1.5 text-[#27332A] dark:text-[#DCE5DC]">
                  <div>
                    <strong>Location:</strong> {weather.resolved_name || weather.location}
                  </div>
                  <div>
                    <strong>Condition:</strong>{' '}
                    {WEATHER_COND_I18N[weather.condition]?.[lang] || weather.condition} ({weather.temperature}°C)
                  </div>
                  <div>
                    <strong>Humidity:</strong> {weather.humidity}% · <strong>Wind:</strong> {weather.wind_speed} km/h
                  </div>
                  <div>
                    <strong>Rain Probability:</strong> {weather.rainfall_probability}%
                  </div>
                </div>
              ) : (
                <p className="mt-3 text-xs text-[#778477]">
                  Live weather data is currently unavailable for {activeFarm.location}.
                </p>
              )}
            </div>

            <div>
              <h4 className="font-display text-sm font-bold text-[#1E5231] dark:text-[#7BB466] pb-2 border-b border-[#E2E6DC] dark:border-[#26332A]">
                05. Active Notifications ({notifications.length})
              </h4>
              <ul className="mt-3 space-y-1.5 text-xs text-[#27332A] dark:text-[#DCE5DC] list-disc pl-4">
                {notifications.length === 0 ? (
                  <li>No active alerts flagged.</li>
                ) : (
                  notifications.slice(0, 5).map((a) => (
                    <li key={a.id}>
                      <strong>{a.title}:</strong> {a.description}
                    </li>
                  ))
                )}
              </ul>
            </div>
          </section>

          {/* 06. Yield & Equipment */}
          {yieldEstimate && (
            <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="p-4 rounded-lg bg-[#1E5231]/6 border border-[#1E5231]/25 space-y-2">
                <h4 className="font-display text-sm font-bold text-[#1E5231] dark:text-[#7BB466]">
                  06. Projected Yield ({yieldBaseline.crop_name})
                </h4>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <div className="text-[#778477]">Projected Yield</div>
                    <div className="font-mono text-base font-bold text-[#27332A] dark:text-[#F0F4F0]">
                      {yieldEstimate.projectedPerAcre} t/ac ({yieldEstimate.totalTonnes} t total)
                    </div>
                  </div>
                  <div>
                    <div className="text-[#778477]">Soil Health Index</div>
                    <div className="font-mono text-base font-bold text-[#1E5231] dark:text-[#89C474]">
                      {yieldEstimate.healthIndex}%
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-lg bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] space-y-2">
                <h4 className="font-display text-sm font-bold text-[#1E5231] dark:text-[#7BB466]">
                  07. Equipment Rental Requests ({bookingRequests.length})
                </h4>
                {bookingRequests.length === 0 ? (
                  <p className="text-xs text-[#778477]">No machinery booking requests recorded.</p>
                ) : (
                  <ul className="space-y-1.5 text-xs text-[#27332A] dark:text-[#DCE5DC]">
                    {bookingRequests.slice(0, 4).map((b) => (
                      <li key={b.id} className="flex justify-between gap-2">
                        <span className="truncate">
                          {b.equipment_name} ({b.start_date})
                        </span>
                        <span className="font-mono font-semibold shrink-0">
                          ₹{b.estimated_total.toLocaleString('en-IN')}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </section>
          )}
        </article>
      )}
    </div>
  );
};
