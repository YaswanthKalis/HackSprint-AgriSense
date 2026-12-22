import React, { useState } from 'react';
import { Download, FileCheck2, Printer } from 'lucide-react';
import { useAgriSense } from '../context/AgriSenseContext';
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
    alerts,
    topCropRecommendations,
    savedRecommendations,
    bookingRequests,
    selectedCalendarCrop,
    preferences,
    addActivity,
  } = useAgriSense();

  const yieldBaseline =
    CROP_CALENDAR_AND_YIELD_BASELINES[selectedCalendarCrop] ??
    CROP_CALENDAR_AND_YIELD_BASELINES.groundnut;
  const avgRainRisk = Math.round(
    weather.forecast.reduce((sum, d) => sum + d.rainfall_probability, 0) /
      Math.max(1, weather.forecast.length)
  );
  const yieldEstimate = computeYieldPrediction(yieldBaseline, {
    areaAcres: activeFarm.area_acres,
    nitrogen: latestReading.nitrogen,
    phosphorus: latestReading.phosphorus,
    potassium: latestReading.potassium,
    ph: latestReading.ph,
    moisture: latestReading.moisture,
    rainRiskPct: avgRainRisk,
    humidity: weather.humidity,
  });

  const lang = preferences.language;
  const copy = UI_COPY[lang];
  const [generatedAt, setGeneratedAt] = useState<string>(new Date().toLocaleString());

  const handleGenerate = () => {
    setGeneratedAt(new Date().toLocaleString());
    addActivity({
      type: 'analysis',
      title: `Generated farm assessment report for ${activeFarm.farm_name}`,
      title_ta: `${activeFarm.farm_name} பண்ணை அறிக்கை உருவாக்கப்பட்டது`,
      detail: 'Includes latest NPK, moisture, pH, crop matches, and alerts.',
      detail_ta: 'NPK, ஈரப்பதம், pH, பயிர் பரிந்துரைகள் மற்றும் எச்சரிக்கைகள் இணைக்கப்பட்டுள்ளன.',
    });
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadDocument = () => {
    const esc = (str: string) =>
      str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');

    const htmlContent = `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>AgriSense Farm Assessment Report - ${esc(activeFarm.farm_name)}</title>
<style>
  body { font-family: Arial, sans-serif; color: #27332A; max-width: 820px; margin: 32px auto; line-height: 1.5; }
  h1 { color: #245B36; border-bottom: 2px solid #245B36; padding-bottom: 8px; }
  h2 { color: #245B36; margin-top: 24px; font-size: 16px; border-bottom: 1px solid #E2E6DC; padding-bottom: 4px; }
  table { width: 100%; border-collapse: collapse; margin-top: 8px; font-size: 13px; }
  th, td { border: 1px solid #E2E6DC; padding: 8px; text-align: left; }
  th { background: #F7F8F3; }
  .meta { font-size: 12px; color: #778477; }
</style>
</head>
<body>
  <h1>AgriSense – Agricultural Assessment Report</h1>
  <p class="meta">Generated: ${esc(generatedAt)} | Data Source: ${
      latestReading.source === 'HARDWARE_ESP32' ? 'ESP32 Hardware' : 'DEMO MODE (Simulated Sensors & Prototype Rules)'
    }</p>
  <h2>1. Farm Information</h2>
  <p><strong>Farm:</strong> ${esc(activeFarm.farm_name)} | <strong>Farmer:</strong> ${esc(activeFarm.farmer_name)}<br/>
  <strong>Location:</strong> ${esc(activeFarm.location)} | <strong>Area:</strong> ${activeFarm.area_acres} acres | <strong>Soil Type:</strong> ${esc(activeFarm.soil_type)}</p>
  <h2>2. Soil Health & Sensor Readings (${esc(activeFarm.device_id)})</h2>
  <table>
    <tr><th>Parameter</th><th>Measured Value</th><th>Source</th></tr>
    <tr><td>Nitrogen (N)</td><td>${latestReading.nitrogen} mg/kg</td><td>${latestReading.source}</td></tr>
    <tr><td>Phosphorus (P)</td><td>${latestReading.phosphorus} mg/kg</td><td>${latestReading.source}</td></tr>
    <tr><td>Potassium (K)</td><td>${latestReading.potassium} mg/kg</td><td>${latestReading.source}</td></tr>
    <tr><td>Soil pH</td><td>${latestReading.ph.toFixed(2)}</td><td>${latestReading.source}</td></tr>
    <tr><td>Soil Moisture</td><td>${latestReading.moisture}%</td><td>${latestReading.source}</td></tr>
    <tr><td>Soil Temperature</td><td>${latestReading.temperature.toFixed(1)} °C</td><td>${latestReading.source}</td></tr>
  </table>
  <h2>3. Crop Recommendations (Prototype Rule-Based)</h2>
  <table>
    <tr><th>Crop</th><th>Suitability</th><th>Duration</th><th>Water</th><th>Rationale</th></tr>
    ${topCropRecommendations
      .map(
        (c) =>
          `<tr><td>${esc(c.crop_name)}</td><td>${c.suitability_score}%</td><td>${esc(c.growing_duration)}</td><td>${esc(c.water_requirement)}</td><td>${esc(c.explanation)}</td></tr>`
      )
      .join('')}
  </table>
  <h2>4. Weather Summary (${weather.source})</h2>
  <p>${esc(weather.condition)}, ${weather.temperature}°C, Humidity ${weather.humidity}%, Rain Probability ${weather.rainfall_probability}%, Wind ${weather.wind_speed} km/h.</p>
  <h2>5. Active Alerts</h2>
  <ul>${alerts.map((a) => `<li><strong>${esc(a.title)}:</strong> ${esc(a.description)}</li>`).join('')}</ul>
</body>
</html>`;

    const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `AgriSense-Report-${activeFarm.farm_id}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const displayCrops =
    savedRecommendations.length > 0 ? savedRecommendations : topCropRecommendations;

  return (
    <div className="space-y-6">
      <section className="no-print bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#26332A] rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-semibold text-[#245B36] dark:text-[#7BB466]">
            {copy.demoDataTag} · PRINT-READY ASSESSMENT DOCUMENT
          </div>
          <h2 className="font-display text-xl font-bold text-[#27332A] dark:text-[#F0F4F0] mt-1">
            {copy.reportTitle}
          </h2>
          <p className="text-xs text-[#778477] dark:text-[#96A596] mt-1">
            {copy.lastUpdated}: <span className="font-mono">{generatedAt}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleGenerate}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-md border border-[#E2E6DC] dark:border-[#2A382E] bg-[#F7F8F3] dark:bg-[#1B251E] text-[#27332A] dark:text-[#EDF2ED] hover:border-[#245B36]"
          >
            <FileCheck2 className="w-4 h-4 text-[#245B36] dark:text-[#7BB466]" />
            <span>{copy.generateReport}</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadDocument}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-md border border-[#E2E6DC] dark:border-[#2A382E] bg-white dark:bg-[#1B251E] text-[#27332A] dark:text-[#EDF2ED] hover:border-[#245B36]"
          >
            <Download className="w-4 h-4" />
            <span>{copy.downloadReport}</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-md bg-[#245B36] text-white hover:bg-[#1D4A2C]"
          >
            <Printer className="w-4 h-4" />
            <span>{copy.printReport}</span>
          </button>
        </div>
      </section>

      <article className="print-container bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#26332A] rounded-lg p-6 sm:p-10 max-w-4xl mx-auto space-y-8">
        <div className="border-b-2 border-[#245B36] dark:border-[#6B9B55] pb-5 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="text-xs font-semibold text-[#245B36] dark:text-[#7BB466]">
              AgriSense – Smarter Farming. Better Harvests.
            </div>
            <h3 className="font-display text-2xl font-bold text-[#27332A] dark:text-[#F0F4F0] mt-1">
              Agricultural Soil & Crop Assessment
            </h3>
          </div>
          <div className="text-xs text-[#778477] dark:text-[#96A596] sm:text-right tabular-nums">
            <div>Compiled: {generatedAt}</div>
            <div>
              Mode:{' '}
              {latestReading.source === 'HARDWARE_ESP32'
                ? 'ESP32 Hardware'
                : 'DEMO MODE (Simulated Telemetry)'}
            </div>
          </div>
        </div>

        <section>
          <h4 className="font-display text-sm font-bold text-[#245B36] dark:text-[#7BB466] pb-2 border-b border-[#E2E6DC] dark:border-[#26332A]">
            01. Farm & Plot Profile
          </h4>
          <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
            <div>
              <div className="text-xs text-[#778477] dark:text-[#96A596]">Farm Name</div>
              <div className="font-semibold text-[#27332A] dark:text-[#F0F4F0]">
                {activeFarm.farm_name}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#778477] dark:text-[#96A596]">Farmer Name</div>
              <div className="font-semibold text-[#27332A] dark:text-[#F0F4F0]">
                {activeFarm.farmer_name}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#778477] dark:text-[#96A596]">Location</div>
              <div className="font-semibold text-[#27332A] dark:text-[#F0F4F0]">
                {activeFarm.location}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#778477] dark:text-[#96A596]">Farm Size</div>
              <div className="font-semibold text-[#27332A] dark:text-[#F0F4F0] tabular-nums">
                {activeFarm.area_acres} acres
              </div>
            </div>
            <div>
              <div className="text-xs text-[#778477] dark:text-[#96A596]">Soil Classification</div>
              <div className="font-semibold text-[#27332A] dark:text-[#F0F4F0]">
                {SOIL_TYPES_I18N[activeFarm.soil_type]?.[lang] || activeFarm.soil_type}
              </div>
            </div>
            <div>
              <div className="text-xs text-[#778477] dark:text-[#96A596]">Sensor Node</div>
              <div className="font-mono font-semibold text-[#27332A] dark:text-[#F0F4F0]">
                {activeFarm.device_id}
              </div>
            </div>
          </div>
        </section>

        <section>
          <h4 className="font-display text-sm font-bold text-[#245B36] dark:text-[#7BB466] pb-2 border-b border-[#E2E6DC] dark:border-[#26332A]">
            02. Soil Health Summary & Sensor Readings
          </h4>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-sm text-left border border-[#E2E6DC] dark:border-[#26332A]">
              <thead className="bg-[#F7F8F3] dark:bg-[#1B251E] text-xs text-[#778477] dark:text-[#96A596] border-b border-[#E2E6DC] dark:border-[#26332A]">
                <tr>
                  <th className="py-2 px-3">Parameter</th>
                  <th className="py-2 px-3">Measured Value</th>
                  <th className="py-2 px-3">General Observation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E6DC] dark:divide-[#26332A] text-xs">
                <tr>
                  <td className="py-2 px-3 font-medium">Nitrogen (N)</td>
                  <td className="py-2 px-3 font-mono tabular-nums">{latestReading.nitrogen} mg/kg</td>
                  <td className="py-2 px-3">
                    {latestReading.nitrogen < 40 ? 'Low — review basal nitrogen needs' : 'Adequate'}
                  </td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-medium">Phosphorus (P)</td>
                  <td className="py-2 px-3 font-mono tabular-nums">{latestReading.phosphorus} mg/kg</td>
                  <td className="py-2 px-3">
                    {latestReading.phosphorus < 25 ? 'Low — monitor root development' : 'Adequate'}
                  </td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-medium">Potassium (K)</td>
                  <td className="py-2 px-3 font-mono tabular-nums">{latestReading.potassium} mg/kg</td>
                  <td className="py-2 px-3">
                    {latestReading.potassium < 110
                      ? 'Below general target (110+ mg/kg)'
                      : 'Supportive'}
                  </td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-medium">Soil pH</td>
                  <td className="py-2 px-3 font-mono tabular-nums">{latestReading.ph.toFixed(2)}</td>
                  <td className="py-2 px-3">
                    {latestReading.ph < 6.0
                      ? 'Slightly Acidic'
                      : latestReading.ph > 7.6
                      ? 'Mildly Alkaline'
                      : 'Balanced'}
                  </td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-medium">Soil Moisture</td>
                  <td className="py-2 px-3 font-mono tabular-nums">{latestReading.moisture}%</td>
                  <td className="py-2 px-3">
                    {latestReading.moisture < preferences.moistureAlertThreshold
                      ? `Below configured threshold (${preferences.moistureAlertThreshold}%)`
                      : 'Within target band'}
                  </td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-medium">Soil Temperature</td>
                  <td className="py-2 px-3 font-mono tabular-nums">
                    {latestReading.temperature.toFixed(1)} °C
                  </td>
                  <td className="py-2 px-3">Nominal topsoil range</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section>
          <h4 className="font-display text-sm font-bold text-[#245B36] dark:text-[#7BB466] pb-2 border-b border-[#E2E6DC] dark:border-[#26332A]">
            03. Recommended Crops ({savedRecommendations.length > 0 ? 'Saved Plans' : 'Top Matches · Rule-Based Prototype'})
          </h4>
          <div className="mt-3 space-y-3">
            {displayCrops.map((crop) => (
              <div
                key={crop.crop_id}
                className="p-3 border border-[#E2E6DC] dark:border-[#2A382E] rounded-md bg-[#F7F8F3] dark:bg-[#1B251E]"
              >
                <div className="flex items-center justify-between text-sm font-semibold text-[#27332A] dark:text-[#F0F4F0]">
                  <span>{CROP_NAMES_I18N[crop.crop_id]?.[lang] || crop.crop_name}</span>
                  <span className="font-mono text-[#245B36] dark:text-[#7BB466] tabular-nums">
                    {crop.suitability_score}%
                  </span>
                </div>
                <div className="text-xs text-[#778477] dark:text-[#96A596] mt-0.5">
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

        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h4 className="font-display text-sm font-bold text-[#245B36] dark:text-[#7BB466] pb-2 border-b border-[#E2E6DC] dark:border-[#26332A]">
              04. {copy.weatherOverview} ({weather.source})
            </h4>
            <div className="mt-3 text-xs space-y-1.5 text-[#27332A] dark:text-[#DCE5DC]">
              <div>
                <strong>Condition:</strong>{' '}
                {WEATHER_COND_I18N[weather.condition]?.[lang] || weather.condition} ({weather.temperature}°C)
              </div>
              <div>
                <strong>Humidity:</strong> {weather.humidity}% · <strong>Wind:</strong>{' '}
                {weather.wind_speed} km/h
              </div>
              <div>
                <strong>Rain Probability:</strong> {weather.rainfall_probability}%
              </div>
            </div>
          </div>

          <div>
            <h4 className="font-display text-sm font-bold text-[#245B36] dark:text-[#7BB466] pb-2 border-b border-[#E2E6DC] dark:border-[#26332A]">
              05. Important Alerts ({alerts.length})
            </h4>
            <ul className="mt-3 space-y-1.5 text-xs text-[#27332A] dark:text-[#DCE5DC] list-disc pl-4">
              {alerts.length === 0 ? (
                <li>No critical alerts flagged at generation time.</li>
              ) : (
                alerts.map((a) => (
                  <li key={a.id}>
                    <strong>{a.title}:</strong> {a.description}
                  </li>
                ))
              )}
            </ul>
          </div>
        </section>

        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="p-4 rounded-lg bg-[#245B36]/6 border border-[#245B36]/25 space-y-2">
            <h4 className="font-display text-sm font-bold text-[#245B36] dark:text-[#7BB466]">
              06. Highlight: AI Yield Prediction &amp; Harvest Window ({yieldBaseline.crop_name})
            </h4>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <div className="text-[#778477]">Projected Yield</div>
                <div className="font-mono text-base font-bold text-[#27332A] dark:text-[#F0F4F0]">
                  {yieldEstimate.projectedPerAcre} t/ac ({yieldEstimate.totalTonnes} t total)
                </div>
              </div>
              <div>
                <div className="text-[#778477]">Est. Gross Revenue (Demo)</div>
                <div className="font-mono text-base font-bold text-[#245B36] dark:text-[#89C474]">
                  ₹{(yieldEstimate.estRevenueMid / 100000).toFixed(2)} Lakhs
                </div>
              </div>
            </div>
            <p className="text-[11px] text-[#778477]">
              Dry harvest window days in 7-day forecast:{' '}
              <strong>{weather.forecast.filter((d) => d.rainfall_probability <= 25).length}/7 days</strong>{' '}
              (prototype illustrative baseline model).
            </p>
          </div>

          <div className="p-4 rounded-lg bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] space-y-2">
            <h4 className="font-display text-sm font-bold text-[#245B36] dark:text-[#7BB466]">
              07. Equipment Rental Requests ({bookingRequests.length})
            </h4>
            {bookingRequests.length === 0 ? (
              <p className="text-xs text-[#778477]">No active machinery booking requests recorded.</p>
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

        <footer className="pt-4 border-t border-[#E2E6DC] dark:border-[#26332A] text-[11px] text-[#778477] dark:text-[#96A596]">
          Disclaimer: This document is generated from the AgriSense hackathon software prototype.
          Simulated sensor readings and rule-based recommendations should be verified with a local
          soil testing laboratory or agricultural extension officer before large-scale field input
          applications.
        </footer>
      </article>
    </div>
  );
};
