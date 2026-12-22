import React, { useEffect, useState } from 'react';
import {
  Bookmark,
  Check,
  Download,
  GitCompare,
  Info,
  MapPin,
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
import { parseJsonSafe } from '../lib/apiClient';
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

  const [inputMode, setInputMode] = useState<'sensor' | 'manual'>(
    latestReading ? 'sensor' : 'manual'
  );
  const [nitrogen, setNitrogen] = useState<string>(
    latestReading ? String(latestReading.nitrogen) : ''
  );
  const [phosphorus, setPhosphorus] = useState<string>(
    latestReading ? String(latestReading.phosphorus) : ''
  );
  const [potassium, setPotassium] = useState<string>(
    latestReading ? String(latestReading.potassium) : ''
  );
  const [ph, setPh] = useState<string>(latestReading ? String(latestReading.ph) : '6.5');
  const [moisture, setMoisture] = useState<string>(
    latestReading ? String(latestReading.moisture) : ''
  );
  const [rainfall, setRainfall] = useState<string>('720');
  const [soilType, setSoilType] = useState<SoilType>(activeFarm.soil_type);
  const [location, setLocation] = useState<string>(activeFarm.location);

  const [results, setResults] = useState<CropRecommendation[]>(() =>
    latestReading
      ? recommendCrops(
          {
            nitrogen: latestReading.nitrogen,
            phosphorus: latestReading.phosphorus,
            potassium: latestReading.potassium,
            ph: latestReading.ph,
            moisture: latestReading.moisture,
            humidity: weather.status === 'loaded' ? weather.humidity : undefined,
            rainfall: 720,
            soil_type: activeFarm.soil_type,
            location: activeFarm.location,
          },
          5
        )
      : []
  );

  const [selectedCompareIds, setSelectedCompareIds] = useState<string[]>([]);
  const [detailCrop, setDetailCrop] = useState<CropRecommendation | null>(null);
  const [loading, setLoading] = useState(false);
  const [inputError, setInputError] = useState<string | null>(null);

  useEffect(() => {
    setLocation(activeFarm.location);
    setSoilType(activeFarm.soil_type);
  }, [activeFarm.location, activeFarm.soil_type]);

  useEffect(() => {
    if (inputMode !== 'sensor' || !latestReading) return;
    setNitrogen(String(latestReading.nitrogen));
    setPhosphorus(String(latestReading.phosphorus));
    setPotassium(String(latestReading.potassium));
    setPh(String(latestReading.ph));
    setMoisture(String(latestReading.moisture));
    setResults(
      recommendCrops(
        {
          nitrogen: latestReading.nitrogen,
          phosphorus: latestReading.phosphorus,
          potassium: latestReading.potassium,
          ph: latestReading.ph,
          moisture: latestReading.moisture,
          humidity: weather.status === 'loaded' ? weather.humidity : undefined,
          rainfall: Number(rainfall) || 720,
          soil_type: soilType,
          location,
        },
        5
      )
    );
  }, [latestReading, inputMode, soilType, location, weather.status, weather.humidity, rainfall]);

  const syncFromSensors = () => {
    if (!latestReading) {
      setInputError('No active soil reading is recorded yet. Enter values manually below or start Simulation on the Soil page.');
      setInputMode('manual');
      return;
    }
    setInputError(null);
    setInputMode('sensor');
    setNitrogen(String(latestReading.nitrogen));
    setPhosphorus(String(latestReading.phosphorus));
    setPotassium(String(latestReading.potassium));
    setPh(String(latestReading.ph));
    setMoisture(String(latestReading.moisture));
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    const n = Number(nitrogen);
    const p = Number(phosphorus);
    const k = Number(potassium);
    const phVal = Number(ph);
    const moist = Number(moisture);
    const rain = Number(rainfall) || 720;

    if (
      nitrogen.trim() === '' ||
      phosphorus.trim() === '' ||
      potassium.trim() === '' ||
      moisture.trim() === '' ||
      !Number.isFinite(n) ||
      !Number.isFinite(p) ||
      !Number.isFinite(k) ||
      !Number.isFinite(phVal) ||
      !Number.isFinite(moist)
    ) {
      setInputError('Please enter Nitrogen (N), Phosphorus (P), Potassium (K), pH, and Soil Moisture to generate crop recommendations.');
      return;
    }

    setInputError(null);
    const payload: CropInputParams = {
      nitrogen: n,
      phosphorus: p,
      potassium: k,
      ph: phVal,
      moisture: moist,
      humidity: weather.status === 'loaded' ? weather.humidity : undefined,
      rainfall: rain,
      soil_type: soilType,
      location: location.trim() || activeFarm.location,
    };

    setLoading(true);
    try {
      const res = await fetch('/api/crops/recommend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = res.ok ? await parseJsonSafe<any>(res) : null;
      if (data?.recommendations) {
        setResults(data.recommendations);
      } else {
        setResults(recommendCrops(payload, 5));
      }
      addActivity({
        type: 'crop',
        title: `Generated crop recommendations for ${payload.location || 'farm'}`,
        title_ta: 'சிறந்த 5 பயிர் பரிந்துரைகள் உருவாக்கப்பட்டன',
        detail: `${payload.soil_type}, N:${n} P:${p} K:${k}, pH ${phVal}, Moisture ${moist}%.`,
        detail_ta: `${payload.soil_type}, pH ${phVal}, ஈரப்பதம் ${moist}% அடிப்படையில்.`,
      });
    } catch {
      setResults(recommendCrops(payload, 5));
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
    if (results.length === 0) return;
    const lines = [
      'AgriSense – Crop Recommendation Summary',
      `Generated: ${new Date().toLocaleString()}`,
      `Location: ${location || activeFarm.location || 'Not set'}`,
      `Inputs: N: ${nitrogen} mg/kg | P: ${phosphorus} mg/kg | K: ${potassium} mg/kg | pH: ${ph} | Moisture: ${moisture}% | Soil: ${soilType}`,
      '',
      'Recommended Crops:',
      ...results.map(
        (c, i) =>
          `${i + 1}. ${c.crop_name} (${c.suitability_score}% suitability) - ${c.growing_duration}, ${c.water_requirement} water, Season: ${c.ideal_season}\n   Reason: ${c.explanation}`
      ),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `agrisense-crop-recommendations.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <section className="agri-card p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-semibold text-[#245B36] dark:text-[#7BB466] flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5" />
            <span>{location || activeFarm.location || 'Location not set'} · {copy.ruleBasedTag}</span>
          </div>
          <h2 className="font-display text-xl font-bold text-[#27332A] dark:text-[#F0F4F0] mt-1">
            {NAV_LABELS.crops[lang]}
          </h2>
          <p className="text-xs text-[#778477] dark:text-[#96A596] mt-1">
            Recommendations are computed strictly from your location, soil type, NPK, pH, and moisture inputs.
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadReport}
          disabled={results.length === 0}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg border border-[#E2E6DC] dark:border-[#2A382E] bg-[#F7F8F3] dark:bg-[#1B251E] disabled:opacity-40 whitespace-nowrap shrink-0"
        >
          <Download className="w-4 h-4" />
          <span>{copy.downloadReport}</span>
        </button>
      </section>

      <section className="agri-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E2E6DC] dark:border-[#26332A]">
          <div className="inline-flex items-center p-1 bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-lg">
            <button
              type="button"
              onClick={syncFromSensors}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                inputMode === 'sensor'
                  ? 'bg-[#1E5231] text-white'
                  : 'text-[#27332A] dark:text-[#D5DFD5]'
              }`}
            >
              {copy.useSensorReadings}
            </button>
            <button
              type="button"
              onClick={() => setInputMode('manual')}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                inputMode === 'manual'
                  ? 'bg-[#1E5231] text-white'
                  : 'text-[#27332A] dark:text-[#D5DFD5]'
              }`}
            >
              {copy.enterManually}
            </button>
          </div>
          <span className="text-xs text-[#778477] dark:text-[#96A596]">
            {inputMode === 'sensor' && latestReading
              ? `Synced from ${latestReading.device_id} (${latestReading.source})`
              : 'Manual Soil & Location Input'}
          </span>
        </div>

        <form onSubmit={handleGenerate} className="mt-4 space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            <label className="block">
              <span className="text-xs font-medium text-[#778477]">Nitrogen (mg/kg)</span>
              <input
                type="number"
                min="0"
                max="500"
                value={nitrogen}
                onChange={(e) => {
                  setInputMode('manual');
                  setNitrogen(e.target.value);
                }}
                placeholder="e.g., 55"
                className="mt-1 w-full px-3 py-2 text-sm font-mono bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-lg"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[#778477]">Phosphorus (mg/kg)</span>
              <input
                type="number"
                min="0"
                max="500"
                value={phosphorus}
                onChange={(e) => {
                  setInputMode('manual');
                  setPhosphorus(e.target.value);
                }}
                placeholder="e.g., 38"
                className="mt-1 w-full px-3 py-2 text-sm font-mono bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-lg"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[#778477]">Potassium (mg/kg)</span>
              <input
                type="number"
                min="0"
                max="1000"
                value={potassium}
                onChange={(e) => {
                  setInputMode('manual');
                  setPotassium(e.target.value);
                }}
                placeholder="e.g., 125"
                className="mt-1 w-full px-3 py-2 text-sm font-mono bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-lg"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[#778477]">Soil Moisture (%)</span>
              <input
                type="number"
                min="0"
                max="100"
                value={moisture}
                onChange={(e) => {
                  setInputMode('manual');
                  setMoisture(e.target.value);
                }}
                placeholder="e.g., 45"
                className="mt-1 w-full px-3 py-2 text-sm font-mono bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-lg"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[#778477]">Soil pH</span>
              <input
                type="number"
                min="2"
                max="11"
                step="0.1"
                value={ph}
                onChange={(e) => {
                  setInputMode('manual');
                  setPh(e.target.value);
                }}
                className="mt-1 w-full px-3 py-2 text-sm font-mono bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-lg"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[#778477]">Seasonal Rain (mm)</span>
              <input
                type="number"
                min="100"
                max="3000"
                step="10"
                value={rainfall}
                onChange={(e) => {
                  setInputMode('manual');
                  setRainfall(e.target.value);
                }}
                className="mt-1 w-full px-3 py-2 text-sm font-mono bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-lg"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[#778477]">Soil Type</span>
              <select
                value={soilType}
                onChange={(e) => {
                  setInputMode('manual');
                  setSoilType(e.target.value as SoilType);
                }}
                className="mt-1 w-full px-3 py-2 text-sm bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-lg"
              >
                {SOIL_TYPES.map((s) => (
                  <option key={s} value={s}>
                    {SOIL_TYPES_I18N[s]?.[lang] || s}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="text-xs font-medium text-[#778477]">Location</span>
              <input
                type="text"
                value={location}
                onChange={(e) => {
                  setInputMode('manual');
                  setLocation(e.target.value);
                }}
                placeholder="e.g., Namakkal, Tamil Nadu"
                className="mt-1 w-full px-3 py-2 text-sm bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-lg"
              />
            </label>
          </div>

          {inputError && <div className="text-xs font-medium text-[#D04F47]">{inputError}</div>}

          <div className="flex items-center justify-end">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-[#1E5231] text-white hover:bg-[#174026] disabled:opacity-60"
            >
              <Sprout className="w-4 h-4" />
              <span>{loading ? 'Analyzing...' : copy.generateRecommendation}</span>
            </button>
          </div>
        </form>
      </section>

      {results.length === 0 ? (
        <section className="agri-card p-10 text-center space-y-2">
          <Sprout className="w-8 h-8 text-[#1E5231] dark:text-[#7CD397] mx-auto opacity-80" />
          <h3 className="font-display text-base font-bold text-[#1F2B22] dark:text-[#F0F4F0]">
            Enter Soil Data to See Recommended Crops
          </h3>
          <p className="text-xs text-[#667568] dark:text-[#96A596] max-w-md mx-auto">
            No generic default crops are shown without your soil inputs. Fill in your N, P, K, pH, and moisture values above and click "{copy.generateRecommendation}".
          </p>
        </section>
      ) : (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-lg font-semibold text-[#27332A] dark:text-[#F0F4F0]">
              {copy.top5CropsTitle} {location ? `· ${location}` : ''}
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
                  className="agri-card overflow-hidden flex flex-col sm:flex-row"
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
                          <div className="text-[11px] text-[#778477]">Match</div>
                        </div>
                      </div>

                      <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-[#778477] dark:text-[#96A596]">
                        <span className="text-[#27332A] dark:text-[#EDF2ED] font-medium">
                          {lang === 'ta' ? crop.growing_duration_ta : crop.growing_duration}
                        </span>
                        <span>·</span>
                        <span className="text-[#27332A] dark:text-[#EDF2ED] font-medium">
                          {waterLabel}
                        </span>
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
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-[#E2E6DC] dark:border-[#2A382E] bg-[#F7F8F3] dark:bg-[#1B251E]"
                      >
                        <Info className="w-3.5 h-3.5" />
                        <span>{copy.details}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleCompare(crop.crop_id)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border ${
                          isCompared
                            ? 'bg-[#245B36] text-white border-[#245B36]'
                            : 'border-[#E2E6DC] dark:border-[#2A382E]'
                        }`}
                      >
                        <GitCompare className="w-3.5 h-3.5" />
                        <span>{isCompared ? copy.selected : copy.compare}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          isSaved ? removeSavedRecommendation(crop.crop_id) : saveRecommendation(crop)
                        }
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border ${
                          isSaved
                            ? 'border-[#245B36] bg-[#245B36]/10 text-[#245B36] dark:text-[#7BB466]'
                            : 'border-[#E2E6DC] dark:border-[#2A382E]'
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
      )}

      {comparedCrops.length >= 2 && (
        <section className="agri-card p-5">
          <div className="flex items-center justify-between pb-3 border-b border-[#E2E6DC] dark:border-[#26332A]">
            <h3 className="font-display font-semibold text-base text-[#27332A] dark:text-[#F0F4F0]">
              {copy.compareCrops} ({comparedCrops.length})
            </h3>
            <button
              type="button"
              onClick={() => setSelectedCompareIds([])}
              className="text-xs text-[#778477] hover:text-[#27332A]"
            >
              Clear comparison
            </button>
          </div>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E6DC] dark:border-[#26332A] text-xs text-[#778477]">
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
                  <td className="py-2.5 pr-4 text-[#778477]">Suitability Score</td>
                  {comparedCrops.map((c) => (
                    <td key={c.crop_id} className="py-2.5 px-4 font-mono font-semibold text-[#245B36] dark:text-[#7BB466]">
                      {c.suitability_score}%
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 text-[#778477]">Water Requirement</td>
                  {comparedCrops.map((c) => (
                    <td key={c.crop_id} className="py-2.5 px-4">
                      {WATER_REQ_I18N[c.water_requirement]?.[lang] || c.water_requirement}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 text-[#778477]">Growing Duration</td>
                  {comparedCrops.map((c) => (
                    <td key={c.crop_id} className="py-2.5 px-4">
                      {lang === 'ta' ? c.growing_duration_ta : c.growing_duration}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-2.5 pr-4 text-[#778477]">Suitable Soils</td>
                  {comparedCrops.map((c) => (
                    <td key={c.crop_id} className="py-2.5 px-4">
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
        <section className="agri-card p-5">
          <h3 className="font-display font-semibold text-base text-[#27332A] dark:text-[#F0F4F0]">
            {copy.saved} ({savedRecommendations.length})
          </h3>
          <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {savedRecommendations.map((crop) => (
              <div
                key={crop.crop_id}
                className="p-3 bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-lg flex items-center justify-between gap-2"
              >
                <div>
                  <div className="text-sm font-semibold text-[#27332A] dark:text-[#F0F4F0]">
                    {CROP_NAMES_I18N[crop.crop_id]?.[lang] || crop.crop_name}
                  </div>
                  <div className="text-xs text-[#778477] tabular-nums">
                    {crop.suitability_score}% · {crop.growing_duration}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => removeSavedRecommendation(crop.crop_id)}
                  aria-label="Remove saved crop"
                  className="p-1.5 text-[#778477] hover:text-[#D04F47]"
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
          <div className="bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#2A382E] rounded-xl max-w-2xl w-full max-h-[85vh] overflow-y-auto shadow-xl">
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
                className="p-2 rounded hover:bg-[#F7F8F3] dark:hover:bg-[#1B251E] text-[#778477]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-5">
              <p className="text-sm text-[#27332A] dark:text-[#DCE5DC] leading-relaxed">
                {lang === 'ta' ? detailCrop.explanation_ta : detailCrop.explanation}
              </p>

              <div>
                <h4 className="text-xs font-semibold text-[#778477] mb-2">
                  Parameter-by-Parameter Scoring Breakdown
                </h4>
                <div className="border border-[#E2E6DC] dark:border-[#26332A] rounded-lg overflow-hidden">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-[#F7F8F3] dark:bg-[#1B251E] border-b border-[#E2E6DC] dark:border-[#26332A] text-[#778477]">
                      <tr>
                        <th className="py-2 px-3">Parameter</th>
                        <th className="py-2 px-3">Your Input</th>
                        <th className="py-2 px-3">Suitable Range</th>
                        <th className="py-2 px-3 text-right">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E2E6DC] dark:divide-[#26332A]">
                      {detailCrop.parameter_matches.map((pm) => (
                        <tr key={pm.parameter}>
                          <td className="py-2 px-3 font-medium">{pm.parameter}</td>
                          <td className="py-2 px-3 font-mono tabular-nums">{pm.actualValue}</td>
                          <td className="py-2 px-3 font-mono tabular-nums text-[#778477]">{pm.idealRange}</td>
                          <td
                            className={`py-2 px-3 text-right font-semibold ${
                              pm.status === 'optimal'
                                ? 'text-[#245B36] dark:text-[#7BB466]'
                                : pm.status === 'acceptable'
                                ? 'text-[#E9A23B]'
                                : 'text-[#D65B52]'
                            }`}
                          >
                            {pm.status === 'optimal' ? 'Optimal' : pm.status === 'acceptable' ? 'Acceptable' : 'Outside'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div>
                <h4 className="text-xs font-semibold text-[#778477] mb-2">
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
