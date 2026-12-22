import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  ImagePlus,
  RotateCcw,
  ScanSearch,
} from 'lucide-react';
import { useAgriSense } from '../context/AgriSenseContext';
import { UI_COPY } from '../i18n/translations';
import { DiseaseResult } from '../types/agrisense';
import { buildDemoDiseaseResult, parseJsonSafe } from '../lib/apiClient';

const SAMPLE_LEAF_URL = '/src/assets/images/leaf_sample_blight_1796295529142.jpg';

export const DiseaseDetectionPage: React.FC = () => {
  const { preferences, systemHealth, addActivity, activeFarm, logSimulationEvent } = useAgriSense();
  const lang = preferences.language;
  const copy = UI_COPY[lang];

  const fileInputRef = useRef<HTMLInputElement>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<string>('image/jpeg');
  const [cropHint, setCropHint] = useState<string>('');
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<DiseaseResult | null>(null);

  const handleFileChange = (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setResult(null);

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Please select a JPG, PNG, or WebP leaf image.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Image size must be under 5 MB.');
      return;
    }

    setMimeType(file.type);
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      setImagePreview(dataUrl);
      const base64 = dataUrl.split(',')[1] ?? '';
      setImageBase64(base64);
    };
    reader.readAsDataURL(file);
  };

  const handleLoadSample = async () => {
    setError(null);
    setResult(null);
    try {
      const res = await fetch(SAMPLE_LEAF_URL);
      const blob = await res.blob();
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = String(reader.result || '');
        setImagePreview(dataUrl);
        setMimeType(blob.type || 'image/jpeg');
        setImageBase64(dataUrl.split(',')[1] ?? '');
        setCropHint('Tomato / Solanaceous Leaf Specimen');
      };
      reader.readAsDataURL(blob);
    } catch {
      setError('Unable to load the built-in sample leaf image.');
    }
  };

  const handleAnalyze = async () => {
    if (!imageBase64) return;
    setAnalyzing(true);
    setError(null);
    try {
      const res = await fetch('/api/disease/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64,
          mimeType,
          language: lang,
          cropHint,
        }),
      });
      const data = await parseJsonSafe<any>(res);
      if (res.ok && data?.predicted_disease) {
        setResult({
          ...data,
          image_preview: imagePreview || '',
        });
        logSimulationEvent({
          farm_id: activeFarm.farm_id,
          event_type: 'DISEASE_SCREEN',
          title: `Leaf screen: ${data.predicted_disease} (${data.analysis_mode})`,
          payload: { crop: data.crop_affected, severity: data.severity, mode: data.analysis_mode },
        });
        addActivity({
          type: 'analysis',
          title: `Leaf inspection: ${data.predicted_disease}`,
          title_ta: `இலைப் பரிசோதனை: ${data.predicted_disease}`,
          detail:
            data.analysis_mode === 'GEMINI_VISION'
              ? 'Screened with Gemini Vision prototype.'
              : 'Completed using clearly labeled Demo Analysis Flow.',
          detail_ta:
            data.analysis_mode === 'GEMINI_VISION'
              ? 'Gemini Vision மூலம் ஆரம்பகட்ட ஆய்வு செய்யப்பட்டது.'
              : 'மாதிரி பரிசோதனை முறையில் முடிக்கப்பட்டது.',
        });
      } else if (data?.error) {
        setError(data.error);
      } else {
        const fallback = buildDemoDiseaseResult(lang, cropHint, imagePreview || '');
        setResult(fallback);
        addActivity({
          type: 'analysis',
          title: `Leaf inspection: ${fallback.predicted_disease}`,
          title_ta: `இலைப் பரிசோதனை: ${fallback.predicted_disease}`,
          detail: 'Completed using offline Demo Screening Flow.',
          detail_ta: 'மாதிரி பரிசோதனை முறையில் முடிக்கப்பட்டது.',
        });
      }
    } catch {
      const fallback = buildDemoDiseaseResult(lang, cropHint, imagePreview || '');
      setResult(fallback);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleReset = () => {
    setImagePreview(null);
    setImageBase64(null);
    setResult(null);
    setError(null);
    setCropHint('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="space-y-6">
      <section className="bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#26332A] rounded-lg p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-semibold text-[#245B36] dark:text-[#7BB466]">
            {systemHealth.geminiConfigured
              ? 'GEMINI VISION SCREENING · PROTOTYPE'
              : 'DEMO ANALYSIS FLOW · CNN MODEL INTEGRATION READY'}
          </div>
          <h2 className="font-display text-xl font-bold text-[#27332A] dark:text-[#F0F4F0] mt-1">
            {copy.diseaseTitle}
          </h2>
          <p className="text-xs text-[#778477] dark:text-[#96A596] mt-1">
            {systemHealth.geminiConfigured
              ? 'Uses Gemini Vision for visual symptom screening without fabricating CNN accuracy scores. Ready to swap in a trained PlantVillage CNN classifier.'
              : 'No trained plant-pathology CNN model is connected yet. Running a clearly labeled Demo Analysis Flow structured for future computer-vision API integration.'}
          </p>
        </div>

        <button
          type="button"
          onClick={handleLoadSample}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-md border border-[#E2E6DC] dark:border-[#2A382E] bg-[#F7F8F3] dark:bg-[#1B251E] text-[#27332A] dark:text-[#EDF2ED] hover:border-[#245B36] dark:hover:border-[#6B9B55] whitespace-nowrap shrink-0"
        >
          <Camera className="w-4 h-4 text-[#245B36] dark:text-[#7BB466]" />
          <span>{copy.loadSampleLeaf}</span>
        </button>
      </section>

      {/* PPT Slide 6 Detection Pipeline Architecture Strip */}
      <section className="bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#26332A] rounded-lg p-4">
        <div className="text-[11px] font-semibold text-[#778477] dark:text-[#96A596] mb-3">
          EXPLAINABLE DETECTION PIPELINE (SEPARATING ML INFERENCE FROM CURATED KNOWLEDGE BASE)
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-center">
          {[
            { step: '01', title: 'Image Upload', active: true },
            { step: '02', title: 'Quality Check', active: Boolean(imagePreview) },
            { step: '03', title: 'CV Model', active: analyzing || Boolean(result) },
            { step: '04', title: 'Disease + Score', active: Boolean(result) },
            { step: '05', title: 'Knowledge Base', active: Boolean(result) },
          ].map((s) => (
            <div
              key={s.step}
              className={`p-2.5 rounded-md border text-xs transition-colors ${
                s.active
                  ? 'bg-[#245B36]/10 border-[#245B36]/40 text-[#245B36] dark:text-[#89C474]'
                  : 'bg-[#F7F8F3] dark:bg-[#1B251E] border-[#E2E6DC] dark:border-[#2A382E] text-[#778477]'
              }`}
            >
              <div className="font-mono text-[10px] font-bold">{s.step}</div>
              <div className="font-semibold mt-0.5">{s.title}</div>
            </div>
          ))}
        </div>
      </section>

      {!result ? (
        <section className="bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#26332A] rounded-lg p-6">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="hidden"
            onChange={(e) => handleFileChange(e.target.files?.[0])}
          />

          {!imagePreview ? (
            <div
              onClick={() => fileInputRef.current?.click()}
              className="border-2 border-dashed border-[#D3DACD] dark:border-[#2E4034] hover:border-[#245B36] dark:hover:border-[#6B9B55] bg-[#F7F8F3] dark:bg-[#1B251E] rounded-lg p-10 text-center cursor-pointer transition-colors"
            >
              <ImagePlus className="w-10 h-10 text-[#245B36] dark:text-[#7BB466] mx-auto mb-3" />
              <div className="font-display text-base font-semibold text-[#27332A] dark:text-[#F0F4F0]">
                {copy.uploadLeafPrompt}
              </div>
              <p className="text-xs text-[#778477] dark:text-[#96A596] mt-1">
                JPG, PNG, or WebP up to 5 MB · Clear daylight photos of affected leaves work best
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
                <span className="px-4 py-2 text-xs font-medium rounded-md bg-[#245B36] text-white">
                  {copy.selectLeafBtn}
                </span>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-5">
                <div className="border border-[#E2E6DC] dark:border-[#26332A] rounded-md overflow-hidden bg-[#F7F8F3] dark:bg-[#1B251E]">
                  <img
                    src={imagePreview}
                    alt="Uploaded crop leaf preview"
                    className="w-full h-72 object-cover"
                  />
                </div>
              </div>

              <div className="lg:col-span-7 space-y-4">
                <div>
                  <h3 className="font-display text-lg font-semibold text-[#27332A] dark:text-[#F0F4F0]">
                    {lang === 'ta' ? 'ஆய்வுக்குத் தயார்' : 'Ready for Leaf Inspection'}
                  </h3>
                  <p className="text-xs text-[#778477] dark:text-[#96A596] mt-1">
                    Optional: specify the crop name to give better agronomic context.
                  </p>
                </div>

                <label className="block">
                  <span className="text-xs font-medium text-[#778477] dark:text-[#96A596]">
                    {lang === 'ta' ? 'பயிர் பெயர் (விருப்பத்தேர்வு)' : 'Crop Name (Optional)'}
                  </span>
                  <input
                    type="text"
                    value={cropHint}
                    onChange={(e) => setCropHint(e.target.value)}
                    placeholder="e.g., Groundnut, Paddy, Tomato, Cotton"
                    className="mt-1 w-full px-3 py-2 text-sm bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md text-[#27332A] dark:text-[#F0F4F0] focus:outline-none focus:border-[#245B36]"
                  />
                </label>

                {error && (
                  <div className="p-3 rounded-md bg-[#D65B52]/10 border border-[#D65B52]/30 text-xs text-[#D65B52] flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={handleAnalyze}
                    disabled={analyzing}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-md bg-[#245B36] text-white hover:bg-[#1D4A2C] disabled:opacity-60 transition-colors"
                  >
                    <ScanSearch className="w-4 h-4" />
                    <span>
                      {analyzing
                        ? lang === 'ta'
                          ? 'ஆய்வு செய்யப்படுகிறது...'
                          : 'Analyzing Leaf...'
                        : copy.analyzeImage}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={handleReset}
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-md border border-[#E2E6DC] dark:border-[#2A382E] bg-white dark:bg-[#1B251E] text-[#27332A] dark:text-[#EDF2ED] hover:bg-[#F7F8F3] dark:hover:bg-[#222E26]"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>{copy.uploadAnother}</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </section>
      ) : (
        <section className="bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#26332A] rounded-lg p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E2E6DC] dark:border-[#26332A]">
            <div>
              <div className="text-xs font-semibold text-[#245B36] dark:text-[#7BB466]">
                {result.analysis_mode === 'GEMINI_VISION'
                  ? 'GEMINI VISION SCREENING'
                  : 'DEMO ANALYSIS FLOW · NO TRAINED CNN CONNECTED'}
              </div>
              <h3 className="font-display text-xl font-bold text-[#27332A] dark:text-[#F0F4F0] mt-1">
                {result.predicted_disease}
              </h3>
              <p className="text-xs text-[#778477] dark:text-[#96A596] mt-1">
                {result.model_note}
              </p>
            </div>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-md border border-[#E2E6DC] dark:border-[#2A382E] bg-[#F7F8F3] dark:bg-[#1B251E] text-[#27332A] dark:text-[#EDF2ED] hover:border-[#245B36] whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-4 h-4" />
              <span>{copy.uploadAnother}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-4 space-y-3">
              <div className="border border-[#E2E6DC] dark:border-[#26332A] rounded-md overflow-hidden bg-[#F7F8F3] dark:bg-[#1B251E]">
                <img
                  src={result.image_preview}
                  alt="Analyzed crop leaf"
                  className="w-full h-64 object-cover"
                />
              </div>

              <div className="p-3 bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md space-y-2 text-xs">
                <div className="flex justify-between">
                  <span className="text-[#778477] dark:text-[#96A596]">Crop / Specimen</span>
                  <span className="font-medium text-[#27332A] dark:text-[#F0F4F0]">
                    {result.crop_affected}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#778477] dark:text-[#96A596]">Severity Indicator</span>
                  <span className="font-semibold text-[#E9A23B]">{result.severity}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#778477] dark:text-[#96A596]">Model Confidence</span>
                  <span className="font-mono text-[#27332A] dark:text-[#F0F4F0]">
                    {result.confidence !== null
                      ? `${result.confidence}%`
                      : 'N/A (Requires trained CNN)'}
                  </span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md">
                <h4 className="text-sm font-semibold text-[#27332A] dark:text-[#F0F4F0]">
                  {copy.observedSymptoms}
                </h4>
                <ul className="mt-2 list-disc pl-4 space-y-1.5 text-xs text-[#27332A] dark:text-[#DCE5DC] leading-relaxed">
                  {result.symptoms.map((s, idx) => (
                    <li key={idx}>{s}</li>
                  ))}
                </ul>
              </div>

              <div className="p-4 bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md">
                <h4 className="text-sm font-semibold text-[#27332A] dark:text-[#F0F4F0]">
                  {copy.possibleCauses}
                </h4>
                <ul className="mt-2 list-disc pl-4 space-y-1.5 text-xs text-[#27332A] dark:text-[#DCE5DC] leading-relaxed">
                  {result.possible_causes.map((c, idx) => (
                    <li key={idx}>{c}</li>
                  ))}
                </ul>
              </div>

              <div className="p-4 bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md">
                <h4 className="text-sm font-semibold text-[#245B36] dark:text-[#7BB466]">
                  {copy.preventiveMeasures}
                </h4>
                <ul className="mt-2 space-y-1.5 text-xs text-[#27332A] dark:text-[#DCE5DC] leading-relaxed">
                  {result.recommendations.map((r, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#245B36] dark:text-[#7BB466] shrink-0 mt-0.5" />
                      <span>{r}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="p-4 bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md">
                <h4 className="text-sm font-semibold text-[#27332A] dark:text-[#F0F4F0]">
                  {copy.nextSteps}
                </h4>
                <ul className="mt-2 list-disc pl-4 space-y-1.5 text-xs text-[#27332A] dark:text-[#DCE5DC] leading-relaxed">
                  {result.next_steps.map((n, idx) => (
                    <li key={idx}>{n}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
