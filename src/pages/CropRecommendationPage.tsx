import React, { useEffect, useState } from 'react';
import {
  Bookmark,
  Check,
  Download,
  GitCompare,
  Info,
  Sprout,
  X,
} from 'lucide-react';
import { useAgriSense } from '../context/AgriSenseContext';
import {
  CROP_NAMES_I18N,
  NAV_LABELS,
  SOIL_TYPES_I18N,
  UI_COPY,
  WATER_REQ_I18N,
} from '../i18n/translations';
import { recommendCrops } from '../engine/cropRecommender';
import { CropInputParams, CropRecommendation, SoilType } from '../types/agrisense';
import { CropVisual } from '../components/Common/CropVisual';

const SOIL_TYPES: SoilType[] = [
  'Red Loam',
  'Alluvial Clay Loam',
  'Black Cotton Soil',
  'Sandy Loam',
  'Laterite Loam',
];

export const CropRecommendationPage: React.FC = () => {
  const {
    activeFarm,
    latestReading,
    weather,
    preferences,
    savedRecommendations,
    saveRecommendation,
    removeSavedRecommendation,
    addActivity,
  } = useAgriSense();

  const lang = preferences.language;
  const copy = UI_COPY[lang];

  const [inputMode, setInputMode] = useState<'sensor' | 'manual'>('sensor');
  const [formState, setFormState] = useState<CropInputParams>({
    nitrogen: latestReading.nitrogen,
    phosphorus: latestReading.phosphorus,
    potassium: latestReading.potassium,
    ph: latestReading.ph,
    moisture: latestReading.moisture,
    temperature: latestReading.temperature,
    humidity: weather.humidity,
    rainfall: activeFarm.soil_type === 'Alluvial Clay Loam' ? 1150 : 720,
    soil_type: activeFarm.soil_type,
    location: activeFarm.location,
  });

  const [results, setResults] = useState<CropRecommendation[]>(() =>
    recommendCrops(
      {
        nitrogen: latestReading.nitrogen,
        phosphorus: latestReading.phosphorus,
        potassium: latestReading.potassium,
        ph: latestReading.ph,
        moisture: latestReading.moisture,
        temperature: latestReading.temperature,
        humidity: weather.humidity,
        rainfall: activeFarm.soil_type === 'Alluvial Clay Loam' ? 1150 : 720,
        soil_type: activeFarm.soil_type,
        location: activeFarm.location,
      },
      5
    )
  );

  const [selectedCompareIds, setSelectedCompareIds] = useState<string[]>([]);
  const [detailCrop, setDetailCrop] = useState<CropRecommendation | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (inputMode !== 'sensor') return;
    const synced: CropInputParams = {
      nitrogen: latestReading.nitrogen,
      phosphorus: latestReading.phosphorus,
      potassium: latestReading.potassium,
      ph: latestReading.ph,
      moisture: latestReading.moisture,
      temperature: latestReading.temperature,
      humidity: weather.humidity,
      rainfall: activeFarm.soil_type === 'Alluvial Clay Loam' ? 1150 : 720,
      soil_type: activeFarm.soil_type,
      location: activeFarm.location,
    };
    setFormState(synced);
    setResults(recommendCrops(synced, 5));
  }, [activeFarm.farm_id, activeFarm.soil_type, activeFarm.location, latestReading, weather.humidity, inputMode]);

  const syncFromSensors = () => {
    setInputMode('sensor');
    setFormState({
      nitrogen: latestReading.nitrogen,
      phosphorus: latestReading.phosphorus,
      potassium: latestReading.potassium,
      ph: latestReading.ph,
      moisture: latestReading.moisture,
      temperature: latestReading.temperature,
      humidity: weather.humidity,
      rainfall: activeFarm.soil_type === 'Alluvial Clay Loam' ? 1150 : 720,
      soil_type: activeFarm.soil_type,
      location: activeFarm.location,
    });
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch('/api/crops/recommend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formState),
      });
      if (res.ok) {
        const data = await res.json();
        setResults(data.recommendations);
      } else {
        setResults(recommendCrops(formState, 5));
      }
      addActivity({
        type: 'crop',
        title: 'Generated top 5 crop recommendations',
        title_ta: 'சிறந்த 5 பயிர் பரிந்துரைகள் உருவாக்கப்பட்டன',
        detail: `Rule-based scoring for ${formState.soil_type}, pH ${formState.ph}, moisture ${formState.moisture}%.`,
        detail_ta: `${formState.soil_type}, pH ${formState.ph}, ஈரப்பதம் ${formState.moisture}% அடிப்படையில்.`,
      });
    } catch {
      setResults(recommendCrops(formState, 5));
    } finally {
      setLoading(false);
    }
  };

  const toggleCompare = (cropId: string) => {
    setSelectedCompareIds((prev) =>
      prev.includes(cropId)
        ? prev.filter((id) => id !== cropId)
        : prev.length < 3
        ? [...prev, cropId]
        : prev
    );
  };

  const comparedCrops = results.filter((c) => selectedCompareIds.includes(c.crop_id));

  const handleDownloadReport = () => {
    const lines = [
      'AgriSense – Rule-Based Crop Recommendation Summary',
      `Generated: ${new Date().toLocaleString()}`,
      `Farm: ${activeFarm.farm_name} (${formState.location})`,
      `Engine: Prototype Rule-Based Suitability Scoring (Not a trained ML model)`,
      '',
      'Input Parameters:',
      `N: ${formState.nitrogen} mg/kg | P: ${formState.phosphorus} mg/kg | K: ${formState.potassium} mg/kg`,
      `pH: ${formState.ph} | Moisture: ${formState.moisture}% | Temp: ${formState.temperature}°C | Rainfall: ${formState.rainfall} mm | Soil: ${formState.soil_type}`,
      '',
      'Top 5 Recommended Crops:',
      ...results.map(
        (c, i) =>
          `${i + 1}. ${c.crop_name} (${c.suitability_score}% suitability) - ${c.growing_duration}, ${c.water_requirement} water, Season: ${c.ideal_season}\n   Why: ${c.explanation}`
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `agrisense-crop-recommendations-${activeFarm.farm_id}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <section className="bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#26332A] rounded-lg p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-semibold text-[#245B36] dark:text-[#7BB466]">
            {copy.ruleBasedTag}
          </div>
          <h2 className="font-display text-xl font-bold text-[#27332A] dark:text-[#F0F4F0] mt-1">
            {NAV_LABELS.crops[lang]}
          </h2>
          <p className="text-xs text-[#778477] dark:text-[#96A596] mt-1">
            {copy.cropPreviewSub}
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadReport}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-md border border-[#E2E6DC] dark:border-[#2A382E] bg-[#F7F8F3] dark:bg-[#1B251E] text-[#27332A] dark:text-[#EDF2ED] hover:border-[#245B36] dark:hover:border-[#6B9B55] whitespace-nowrap shrink-0"
        >
          <Download className="w-4 h-4" />
          <span>{copy.downloadReport}</span>
        </button>
      </section>

      <section className="bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#26332A] rounded-lg p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E2E6DC] dark:border-[#26332A]">
          <div className="inline-flex items-center p-1 bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md">
            <button
              type="button"
              onClick={syncFromSensors}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors ${
                inputMode === 'sensor'
                  ? 'bg-[#245B36] text-white'
                  : 'text-[#27332A] dark:text-[#D5DFD5] hover:text-[#245B36]'
              }`}
            >
              {copy.useSensorReadings}
            </button>
            <button
              type="button"
              onClick={() => setInputMode('manual')}
              className={`px-3 py-1.5 text-xs font-medium rounded transition-colors ${
                inputMode === 'manual'
                  ? 'bg-[#245B36] text-white'
                  : 'text-[#27332A] dark:text-[#D5DFD5] hover:text-[#245B36]'
              }`}
            >
              {copy.enterManually}
            </button>
          </div>
          <span className="text-xs text-[#778477] dark:text-[#96A596]">
            {inputMode === 'sensor'
              ? `Synced from ${activeFarm.device_id} (Demo)`
              : 'Manual Parameter Entry'}
          </span>
        </div>

        <form onSubmit={handleGenerate} className="mt-4 space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            {[
              { key: 'nitrogen', label: 'Nitrogen (mg/kg)', min: 0, max: 300, step: 1 },
              { key: 'phosphorus', label: 'Phosphorus (mg/kg)', min: 0, max: 200, step: 1 },
              { key: 'potassium', label: 'Potassium (mg/kg)', min: 0, max: 400, step: 1 },
              { key: 'ph', label: 'Soil pH', min: 3.5, max: 9.5, step: 0.1 },
              { key: 'moisture', label: 'Moisture (%)', min: 5, max: 100, step: 1 },
              { key: 'temperature', label: 'Temperature (°C)', min: 5, max: 50, step: 0.5 },
              { key: 'humidity', label: 'Humidity (%)', min: 10, max: 100, step: 1 },
              { key: 'rainfall', label: 'Seasonal Rain (mm)', min: 100, max: 3000, step: 10 },
            ].map((field) => (
              <label key={field.key} className="block">
                <span className="text-xs font-medium text-[#778477] dark:text-[#96A596]">
                  {field.label}
                </span>
                <input
                  type="number"
                  min={field.min}
                  max={field.max}
                  step={field.step}
                  value={formState[field.key as keyof CropInputParams] as number}
                  onChange={(e) => {
                    setInputMode('manual');
                    setFormState((prev) => ({
                      ...prev,
                      [field.key]: Number(e.target.value),
                    }));
                  }}
                  className="mt-1 w-full px-3 py-2 text-sm font-mono bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md text-[#27332A] dark:text-[#F0F4F0] focus:outline-none focus:border-[#245B36] dark:focus:border-[#6B9B55]"
                />
              </label>
            ))}

            <label className="block">
              <span className="text-xs font-medium text-[#778477] dark:text-[#96A596]">
                Soil Type
              </span>
              <select
                value={formState.soil_type}
                onChange={(e) => {
                  setInputMode('manual');
                  setFormState((prev) => ({
                    ...prev,
                    soil_type: e.target.value as SoilType,
                  }));
                }}
                className="mt-1 w-full px-3 py-2 text-sm bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md text-[#27332A] dark:text-[#F0F4F0] focus:outline-none focus:border-[#245B36]"
              >
                {SOIL_TYPES.map((s) => (
                  <option key={s} value={s}>
                    {SOIL_TYPES_I18N[s]?.[lang] || s}
                  </option>
                ))}
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-medium text-[#778477] dark:text-[#96A596]">
                Location
              </span>
              <input
                type="text"
                value={formState.location}
                onChange={(e) => {
                  setInputMode('manual');
                  setFormState((prev) => ({ ...prev, location: e.target.value }));
                }}
                className="mt-1 w-full px-3 py-2 text-sm bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md text-[#27332A] dark:text-[#F0F4F0] focus:outline-none focus:border-[#245B36]"
              />
            </label>
          </div>

          <div className="flex items-center justify-end">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-md bg-[#245B36] text-white hover:bg-[#1D4A2C] disabled:opacity-60 transition-colors"
            >
              <Sprout className="w-4 h-4" />
              <span>{loading ? 'Scoring...' : copy.generateRecommendation}</span>
            </button>
          </div>
        </form>
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-lg font-semibold text-[#27332A] dark:text-[#F0F4F0]">
            {copy.top5CropsTitle}
          </h3>
          <span className="text-xs text-[#778477] dark:text-[#96A596] tabular-nums">
            {copy.compareCrops}: {selectedCompareIds.length}/3
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {results.map((crop, idx) => {
            const isSaved = savedRecommendations.some((s) => s.crop_id === crop.crop_id);
            const isCompared = selectedCompareIds.includes(crop.crop_id);
            const cropLabel = CROP_NAMES_I18N[crop.crop_id]?.[lang] || crop.crop_name;
            const waterLabel = WATER_REQ_I18N[crop.water_requirement]?.[lang] || crop.water_requirement;

            return (
              <div
                key={crop.crop_id}
                className="bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#26332A] rounded-lg overflow-hidden flex flex-col sm:flex-row"
              >
                <div className="sm:w-44 shrink-0">
                  <CropVisual
                    cropName={cropLabel}
                    imageUrl={crop.image_url}
                    className="w-full h-44 sm:h-full"
                  />
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-xs text-[#778477] dark:text-[#96A596] font-mono">
                          #{idx + 1} · {crop.ideal_season}
                        </span>
                        <h4 className="font-display text-lg font-semibold text-[#27332A] dark:text-[#F0F4F0] mt-0.5">
                          {cropLabel}
                        </h4>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-mono text-lg font-bold text-[#245B36] dark:text-[#7BB466] tabular-nums">
                          {crop.suitability_score}%
                        </div>
                        <div className="text-[11px] text-[#778477] dark:text-[#96A596]">
                          Score
                        </div>
                      </div>
                    </div>

                    <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-xs text-[#778477] dark:text-[#96A596]">
                      <div>
                        <span className="text-[#27332A] dark:text-[#EDF2ED] font-medium">
                          {lang === 'ta' ? crop.growing_duration_ta : crop.growing_duration}
                        </span>
                      </div>
                      <div>
                        <span className="text-[#27332A] dark:text-[#EDF2ED] font-medium">
                          {waterLabel}
                        </span>
                      </div>
                    </div>

                    <div className="mt-3 pt-3 border-t border-[#E2E6DC] dark:border-[#26332A]">
                      <div className="text-xs font-semibold text-[#245B36] dark:text-[#7BB466]">
                        {copy.whyThisCrop}
                      </div>
                      <p className="text-xs text-[#27332A] dark:text-[#DCE5DC] mt-1 leading-relaxed">
                        {lang === 'ta' ? crop.explanation_ta : crop.explanation}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-[#E2E6DC] dark:border-[#26332A] flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setDetailCrop(crop)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded border border-[#E2E6DC] dark:border-[#2A382E] bg-[#F7F8F3] dark:bg-[#1B251E] text-[#27332A] dark:text-[#EDF2ED] hover:border-[#245B36] dark:hover:border-[#6B9B55]"
                    >
                      <Info className="w-3.5 h-3.5" />
                      <span>{copy.details}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleCompare(crop.crop_id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded border transition-colors ${
                        isCompared
                          ? 'bg-[#245B36] text-white border-[#245B36]'
                          : 'border-[#E2E6DC] dark:border-[#2A382E] bg-white dark:bg-[#161E19] text-[#27332A] dark:text-[#EDF2ED] hover:border-[#245B36]'
                      }`}
                    >
                      <GitCompare className="w-3.5 h-3.5" />
                      <span>{isCompared ? copy.selected : copy.compare}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        isSaved
                          ? removeSavedRecommendation(crop.crop_id)
                          : saveRecommendation(crop)
                      }
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded border transition-colors ${
                        isSaved
                          ? 'border-[#245B36] dark:border-[#6B9B55] bg-[#245B36]/10 dark:bg-[#6B9B55]/15 text-[#245B36] dark:text-[#7BB466]'
                          : 'border-[#E2E6DC] dark:border-[#2A382E] bg-white dark:bg-[#161E19] text-[#27332A] dark:text-[#EDF2ED] hover:border-[#245B36]'
                      }`}
                    >
                      {isSaved ? <Check className="w-3.5 h-3.5" /> : <Bookmark className="w-3.5 h-3.5" />}
                      <span>{isSaved ? copy.saved : copy.saveRecommendation}</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {comparedCrops.length >= 2 && (
        <section className="bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#26332A] rounded-lg p-5">
          <div className="flex items-center justify-between pb-3 border-b border-[#E2E6DC] dark:border-[#26332A]">
            <h3 className="font-display font-semibold text-base text-[#27332A] dark:text-[#F0F4F0]">
              {copy.compareCrops} ({comparedCrops.length})
            </h3>
            <button
              type="button"
              onClick={() => setSelectedCompareIds([])}
              className="text-xs text-[#778477] dark:text-[#96A596] hover:text-[#27332A] dark:hover:text-white"
            >
              Clear comparison
            </button>
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E6DC] dark:border-[#26332A] text-xs text-[#778477] dark:text-[#96A596]">
                  <th className="py-2 pr-4 font-medium">Attribute</th>
                  {comparedCrops.map((c) => (
                    <th key={c.crop_id} className="py-2 px-4 font-semibold text-[#27332A] dark:text-[#F0F4F0]">
                      {CROP_NAMES_I18N[c.crop_id]?.[lang] || c.crop_name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E6DC] dark:divide-[#26332A] text-xs">
                <tr>
                  <td className="py-2.5 pr-4 text-[#778477] dark:text-[#96A596]">Suitability Score</td>
                  {comparedCrops.map((c) => (
                    <td key={c.crop_id} className="py-2.5 px-4 font-mono font-semibold text-[#245B36] dark:text-[#7BB466]">
                      {c.suitability_score}%
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 text-[#778477] dark:text-[#96A596]">Water Requirement</td>
                  {comparedCrops.map((c) => (
                    <td key={c.crop_id} className="py-2.5 px-4 text-[#27332A] dark:text-[#EDF2ED]">
                      {WATER_REQ_I18N[c.water_requirement]?.[lang] || c.water_requirement}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 text-[#778477] dark:text-[#96A596]">Growing Duration</td>
                  {comparedCrops.map((c) => (
                    <td key={c.crop_id} className="py-2.5 px-4 text-[#27332A] dark:text-[#EDF2ED]">
                      {lang === 'ta' ? c.growing_duration_ta : c.growing_duration}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 text-[#778477] dark:text-[#96A596]">Ideal Season</td>
                  {comparedCrops.map((c) => (
                    <td key={c.crop_id} className="py-2.5 px-4 text-[#27332A] dark:text-[#EDF2ED]">
                      {lang === 'ta' ? c.ideal_season_ta : c.ideal_season}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 text-[#778477] dark:text-[#96A596]">Suitable Soils</td>
                  {comparedCrops.map((c) => (
                    <td key={c.crop_id} className="py-2.5 px-4 text-[#27332A] dark:text-[#EDF2ED]">
                      {c.suitable_soils.map((s) => SOIL_TYPES_I18N[s]?.[lang] || s).join(', ')}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      )}

      {savedRecommendations.length > 0 && (
        <section className="bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#26332A] rounded-lg p-5">
          <h3 className="font-display font-semibold text-base text-[#27332A] dark:text-[#F0F4F0]">
            {copy.saved} ({savedRecommendations.length})
          </h3>
          <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {savedRecommendations.map((crop) => (
              <div
                key={crop.crop_id}
                className="p-3 bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md flex items-center justify-between gap-2"
              >
                <div>
                  <div className="text-sm font-semibold text-[#27332A] dark:text-[#F0F4F0]">
                    {CROP_NAMES_I18N[crop.crop_id]?.[lang] || crop.crop_name}
                  </div>
                  <div className="text-xs text-[#778477] dark:text-[#96A596] tabular-nums">
                    {crop.suitability_score}% · {crop.growing_duration}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => removeSavedRecommendation(crop.crop_id)}
                  aria-label="Remove saved crop"
                  className="p-1.5 text-[#778477] dark:text-[#96A596] hover:text-[#D65B52]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {detailCrop && (
        <div className="fixed inset-0 z-50 bg-[#0F1511]/65 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#2A382E] rounded-lg max-w-2xl w-full max-h-[85vh] overflow-y-auto shadow-xl">
            <div className="p-5 border-b border-[#E2E6DC] dark:border-[#26332A] flex items-center justify-between">
              <div>
                <div className="text-xs text-[#245B36] dark:text-[#7BB466] font-semibold">
                  {copy.ruleBasedTag} · {detailCrop.suitability_score}%
                </div>
                <h3 className="font-display text-xl font-bold text-[#27332A] dark:text-[#F0F4F0] mt-0.5">
                  {CROP_NAMES_I18N[detailCrop.crop_id]?.[lang] || detailCrop.crop_name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDetailCrop(null)}
                aria-label="Close modal"
                className="p-2 rounded hover:bg-[#F7F8F3] dark:hover:bg-[#1B251E] text-[#778477] dark:text-[#96A596]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-5">
              <p className="text-sm text-[#27332A] dark:text-[#DCE5DC] leading-relaxed">
                {lang === 'ta' ? detailCrop.explanation_ta : detailCrop.explanation}
              </p>

              <div>
                <h4 className="text-xs font-semibold text-[#778477] dark:text-[#96A596] mb-2">
                  Parameter-by-Parameter Scoring Breakdown
                </h4>
                <div className="border border-[#E2E6DC] dark:border-[#26332A] rounded-md overflow-hidden">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-[#F7F8F3] dark:bg-[#1B251E] border-b border-[#E2E6DC] dark:border-[#26332A] text-[#778477] dark:text-[#96A596]">
                      <tr>
                        <th className="py-2 px-3">Parameter</th>
                        <th className="py-2 px-3">Entered</th>
                        <th className="py-2 px-3">Configured Range</th>
                        <th className="py-2 px-3 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E6DC] dark:divide-[#26332A]">
                      {detailCrop.parameter_matches.map((pm) => (
                        <tr key={pm.parameter}>
                          <td className="py-2 px-3 font-medium text-[#27332A] dark:text-[#F0F4F0]">
                            {pm.parameter}
                          </td>
                          <td className="py-2 px-3 font-mono tabular-nums text-[#27332A] dark:text-[#EDF2ED]">
                            {pm.actualValue}
                          </td>
                          <td className="py-2 px-3 font-mono tabular-nums text-[#778477] dark:text-[#96A596]">
                            {pm.idealRange}
                          </td>
                          <td
                            className={`py-2 px-3 text-right font-semibold ${
                              pm.status === 'optimal'
                                ? 'text-[#245B36] dark:text-[#7BB466]'
                                : pm.status === 'acceptable'
                                ? 'text-[#E9A23B]'
                                : 'text-[#D65B52]'
                            }`}
                          >
                            {pm.status === 'optimal'
                              ? 'Optimal'
                              : pm.status === 'acceptable'
                              ? 'Acceptable'
                              : 'Outside'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-semibold text-[#778477] dark:text-[#96A596] mb-2">
                  {lang === 'ta' ? 'முக்கிய வேளாண் குறிப்புகள்' : 'Important Farming Considerations'}
                </h4>
                <ul className="list-disc pl-5 space-y-1.5 text-sm text-[#27332A] dark:text-[#DCE5DC]">
                  {(lang === 'ta' ? detailCrop.considerations_ta : detailCrop.considerations).map(
                    (tip, idx) => (
                      <li key={idx}>{tip}</li>
                    )
                  )}
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
