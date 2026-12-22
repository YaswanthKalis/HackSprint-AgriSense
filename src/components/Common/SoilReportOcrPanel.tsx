import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  FileScan,
  FileText,
  Sparkles,
  Upload,
} from 'lucide-react';
import { useAgriSense } from '../../context/AgriSenseContext';
import { SoilOcrResult } from '../../types/agrisense';
import { parseJsonSafe } from '../../lib/apiClient';

export const SoilReportOcrPanel: React.FC<{ onApplied?: () => void }> = ({ onApplied }) => {
  const { activeFarm, applySoilOcrReading, setActivePage } = useAgriSense();
  const fileRef = useRef<HTMLInputElement>(null);

  const [previewName, setPreviewName] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<string>('image/jpeg');
  const [scanning, setScanning] = useState(false);
  const [result, setResult] = useState<SoilOcrResult | null>(null);
  const [applied, setApplied] = useState(false);

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    setResult(null);
    setApplied(false);
    setPreviewName(file.name);
    setMimeType(file.type || 'image/jpeg');
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      setImageBase64(dataUrl.split(',')[1] ?? null);
    };
    reader.readAsDataURL(file);
  };

  const runOcr = async (sampleMode = false) => {
    setScanning(true);
    setApplied(false);
    try {
      const res = await fetch('/api/soil/ocr', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          filename: sampleMode ? 'TN-Soil-Health-Card-Sample.jpg' : previewName || 'soil-report.jpg',
          mimeType,
          imageBase64: sampleMode ? null : imageBase64,
          soilTypeHint: activeFarm.soil_type,
          locationHint: activeFarm.district || activeFarm.location,
        }),
      });
      const data = res.ok ? await parseJsonSafe<any>(res) : null;
      if (data?.result) {
        setResult(data.result);
      } else {
        throw new Error('fallback');
      }
    } catch {
      // Honest offline demo fallback
      setResult({
        id: `ocr-demo-${Date.now()}`,
        filename: sampleMode ? 'TN-Soil-Health-Card-Sample.jpg' : previewName || 'soil-report.jpg',
        extracted_at: new Date().toISOString(),
        mode: 'DEMO_OCR',
        lab_name: `District Soil Testing Lab, ${activeFarm.district || 'Namakkal'} (Sample Card)`,
        sample_id: 'SHC-TN-NMK-2026-418',
        nitrogen: 68,
        phosphorus: 41,
        potassium: 132,
        ph: 6.6,
        moisture: 44,
        ec: 0.34,
        organic_carbon: 0.62,
        soil_texture: activeFarm.soil_type,
        confidence_note:
          'Demo OCR Flow: Sample values extracted for prototype verification. Connect a real OCR/Vision engine (Tesseract / Gemini Vision) for live lab cards.',
        raw_summary:
          'pH: 6.6 (Neutral) | EC: 0.34 dS/m | OC: 0.62% | N: 68 mg/kg | P: 41 mg/kg | K: 132 mg/kg',
      });
    } finally {
      setScanning(false);
    }
  };

  const handleApply = () => {
    if (!result) return;
    applySoilOcrReading({
      nitrogen: result.nitrogen,
      phosphorus: result.phosphorus,
      potassium: result.potassium,
      ph: result.ph,
      moisture: result.moisture,
      lab_name: result.lab_name,
      report: result,
    });
    setApplied(true);
    onApplied?.();
  };

  return (
    <section className="bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#26332A] rounded-lg p-5 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E2E6DC] dark:border-[#26332A]">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#245B36] dark:text-[#7BB466]">
            <FileScan className="w-4 h-4" />
            <span>SOIL REPORT OCR · NO IoT HARDWARE REQUIRED</span>
          </div>
          <h3 className="font-display text-lg font-bold text-[#27332A] dark:text-[#F0F4F0] mt-0.5">
            Extract NPK &amp; pH from Soil Health Card
          </h3>
          <p className="text-xs text-[#778477] dark:text-[#96A596] mt-0.5">
            Upload a printed lab report photo or load a sample Soil Health Card to populate your farm parameters instantly.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setPreviewName('TN-Soil-Health-Card-Sample.jpg');
            runOcr(true);
          }}
          disabled={scanning}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md border border-[#245B36]/35 bg-[#F7F8F3] dark:bg-[#1B251E] text-[#245B36] dark:text-[#89C474] hover:bg-[#245B36] hover:text-white transition-colors shrink-0"
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Load &amp; Scan Sample Lab Card</span>
        </button>
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => handleFile(e.target.files?.[0])}
      />

      {!result ? (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
          <div
            onClick={() => fileRef.current?.click()}
            className="md:col-span-8 border-2 border-dashed border-[#D3DACD] dark:border-[#2E4034] hover:border-[#245B36] bg-[#F7F8F3] dark:bg-[#1B251E] rounded-lg p-8 text-center cursor-pointer transition-colors"
          >
            <Upload className="w-8 h-8 text-[#245B36] dark:text-[#7BB466] mx-auto mb-2" />
            <div className="text-sm font-semibold text-[#27332A] dark:text-[#F0F4F0]">
              {previewName ? `Selected: ${previewName}` : 'Upload Soil Test Report / Health Card Photo'}
            </div>
            <p className="text-xs text-[#778477] mt-1">
              JPG, PNG, or WebP · Automatically parses N, P, K, pH, EC, and Organic Carbon
            </p>
          </div>

          <div className="md:col-span-4 space-y-2.5">
            <button
              type="button"
              disabled={!imageBase64 || scanning}
              onClick={() => runOcr(false)}
              className="w-full px-4 py-2.5 text-sm font-semibold rounded-md bg-[#245B36] text-white hover:bg-[#1D4A2C] disabled:opacity-50"
            >
              {scanning ? 'Extracting Fields...' : 'Extract Soil Values (OCR)'}
            </button>
            <p className="text-[11px] text-[#778477] leading-relaxed">
              Matches PPT Slide 11 feasibility: farmers without ESP32 probes can onboard soil data straight from printed government lab cards.
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="p-3 rounded-md bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#245B36] dark:text-[#7BB466]" />
              <span>
                <strong>{result.lab_name}</strong> · ID:{' '}
                <span className="font-mono">{result.sample_id}</span>
              </span>
            </div>
            <span className="px-2 py-0.5 rounded bg-[#245B36]/10 text-[#245B36] dark:text-[#89C474] font-semibold text-[11px]">
              {result.mode === 'GEMINI_VISION' ? 'GEMINI OCR' : 'DEMO OCR FLOW'}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'Nitrogen (N)', value: `${result.nitrogen} mg/kg` },
              { label: 'Phosphorus (P)', value: `${result.phosphorus} mg/kg` },
              { label: 'Potassium (K)', value: `${result.potassium} mg/kg` },
              { label: 'Soil pH', value: result.ph.toFixed(1) },
              { label: 'Moisture', value: `${result.moisture}%` },
              { label: 'EC', value: `${result.ec} dS/m` },
              { label: 'Organic Carbon', value: `${result.organic_carbon}%` },
              { label: 'Soil Texture', value: result.soil_texture },
            ].map((f) => (
              <div
                key={f.label}
                className="p-3 rounded-md bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E]"
              >
                <div className="text-[11px] text-[#778477]">{f.label}</div>
                <div className="font-mono text-sm font-bold text-[#27332A] dark:text-[#F0F4F0] mt-0.5">
                  {f.value}
                </div>
              </div>
            ))}
          </div>

          <p className="text-xs text-[#778477] dark:text-[#96A596]">{result.confidence_note}</p>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E2E6DC] dark:border-[#26332A]">
            <button
              type="button"
              onClick={() => {
                setResult(null);
                setPreviewName(null);
                setImageBase64(null);
                setApplied(false);
              }}
              className="text-xs font-medium text-[#778477] hover:text-[#27332A]"
            >
              Scan Another Report
            </button>

            <div className="flex flex-wrap items-center gap-2.5">
              {applied ? (
                <>
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#245B36] dark:text-[#89C474]">
                    <CheckCircle2 className="w-4 h-4" /> Applied to {activeFarm.farm_name}
                  </span>
                  <button
                    type="button"
                    onClick={() => setActivePage('crops')}
                    className="px-3.5 py-2 text-xs font-semibold rounded-md bg-[#245B36] text-white hover:bg-[#1D4A2C]"
                  >
                    View Updated Crop Matches →
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={handleApply}
                  className="px-4 py-2 text-xs font-semibold rounded-md bg-[#245B36] text-white hover:bg-[#1D4A2C]"
                >
                  Apply to Farm &amp; Crop Engine
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
