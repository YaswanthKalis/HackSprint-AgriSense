import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
dotenv.config();
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import { recommendCrops } from './src/engine/cropRecommender.ts';
import type { CropInputParams, ForecastDay, SensorReading } from './src/types/agrisense.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

// In-memory store for optional real ESP32 hardware ingestion
const hardwareReadingsStore = new Map<string, SensorReading[]>();

function isFiniteInRange(val: unknown, min: number, max: number): val is number {
  return typeof val === 'number' && Number.isFinite(val) && val >= min && val <= max;
}

function mapWmoCodeToCondition(code: number): {
  condition: ForecastDay['condition'];
  condition_ta: string;
} {
  if (code === 0 || code === 1) {
    return { condition: 'Sunny', condition_ta: 'வெயில்' };
  }
  if (code === 2) {
    return { condition: 'Partly Cloudy', condition_ta: 'பகுதி மேகமூட்டம்' };
  }
  if (code === 3 || code === 45 || code === 48) {
    return { condition: 'Overcast', condition_ta: 'மேகமூட்டம்' };
  }
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) {
    return code >= 61 || code >= 81
      ? { condition: 'Scattered Showers', condition_ta: 'பரவலான மழை' }
      : { condition: 'Light Rain', condition_ta: 'லேசான மழை' };
  }
  if (code >= 95) {
    return { condition: 'Scattered Showers', condition_ta: 'இடியுடன் மழை' };
  }
  return { condition: 'Partly Cloudy', condition_ta: 'பகுதி மேகமூட்டம்' };
}

const TAMIL_DAYS = ['ஞாயிறு', 'திங்கள்', 'செவ்வாய்', 'புதன்', 'வியாழன்', 'வெள்ளி', 'சனி'];
const SHORT_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

async function fetchJsonWithTimeout(url: string, timeoutMs = 8000): Promise<any> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

async function geocodeLocation(locationQuery: string): Promise<{
  lat: number;
  lon: number;
  displayName: string;
} | null> {
  const cleaned = locationQuery.trim();
  if (!cleaned) return null;

  // Try progressive query fallbacks (e.g. "Rasipuram, Namakkal, TN" -> "Namakkal" -> "Rasipuram")
  const parts = cleaned
    .split(',')
    .map((p) => p.trim())
    .filter((p) => p && p.toUpperCase() !== 'TN' && p.toLowerCase() !== 'india');

  const candidates = Array.from(new Set([cleaned, ...parts]));

  for (const query of candidates) {
    try {
      const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
        query
      )}&count=5&language=en&format=json`;
      const data = await fetchJsonWithTimeout(geoUrl, 7000);
      const results: any[] = Array.isArray(data?.results) ? data.results : [];
      if (results.length === 0) continue;

      // Prefer India match when available
      const match =
        results.find((r) => r.country_code === 'IN') ?? results[0];
      const displayName = [match.name, match.admin1, match.country]
        .filter(Boolean)
        .join(', ');
      return {
        lat: Number(match.latitude),
        lon: Number(match.longitude),
        displayName,
      };
    } catch {
      continue;
    }
  }

  return null;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '8mb' }));

  // Health & capability status endpoint (never returns secrets)
  app.get('/api/health', (_req, res) => {
    const geminiConfigured = Boolean(getGeminiClient());
    const marketApiConfigured = Boolean(process.env.DATA_GOV_API_KEY?.trim());
    res.json({
      status: 'ok',
      geminiConfigured,
      weatherApiConfigured: true, // Open-Meteo requires no API key
      marketApiConfigured,
      hardwareIngestReady: true,
      timestamp: new Date().toISOString(),
    });
  });

  // Live Weather endpoint using Open-Meteo Geocoding + Forecast (real data for farmer's location)
  app.get('/api/weather', async (req, res) => {
    const location = typeof req.query.location === 'string' ? req.query.location.trim().slice(0, 120) : '';
    if (!location) {
      return res.status(400).json({
        error: 'Location is required to fetch weather.',
        source: 'UNAVAILABLE',
      });
    }

    try {
      const geo = await geocodeLocation(location);
      if (!geo) {
        return res.status(404).json({
          error: `Could not find coordinates for "${location}". Try entering your district or nearest town (for example, "Namakkal, Tamil Nadu").`,
          source: 'UNAVAILABLE',
        });
      }

      const forecastUrl = `https://api.open-meteo.com/v1/forecast?latitude=${geo.lat}&longitude=${geo.lon}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m,precipitation&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,wind_speed_10m_max&timezone=auto&forecast_days=7`;
      const wx = await fetchJsonWithTimeout(forecastUrl, 8000);

      const cur = wx?.current ?? {};
      const daily = wx?.daily ?? {};
      const dates: string[] = Array.isArray(daily.time) ? daily.time : [];

      const curCond = mapWmoCodeToCondition(Number(cur.weather_code ?? 1));
      const forecast: ForecastDay[] = dates.slice(0, 7).map((dateStr, idx) => {
        const d = new Date(`${dateStr}T00:00:00`);
        const dayIdx = d.getDay();
        const cond = mapWmoCodeToCondition(Number(daily.weather_code?.[idx] ?? 1));
        const monthShort = d.toLocaleDateString('en-US', { month: 'short', day: '2-digit' });
        return {
          day: idx === 0 ? 'Today' : SHORT_DAYS[dayIdx] ?? 'Day',
          day_ta: idx === 0 ? 'இன்று' : TAMIL_DAYS[dayIdx] ?? 'நாள்',
          date: monthShort,
          condition: cond.condition,
          condition_ta: cond.condition_ta,
          temp_max: Math.round(Number(daily.temperature_2m_max?.[idx] ?? cur.temperature_2m ?? 30)),
          temp_min: Math.round(Number(daily.temperature_2m_min?.[idx] ?? 22)),
          humidity: Math.round(Number(cur.relative_humidity_2m ?? 60)),
          rainfall_probability: Math.round(Number(daily.precipitation_probability_max?.[idx] ?? 0)),
          expected_rain_mm: Number(Number(daily.precipitation_sum?.[idx] ?? 0).toFixed(1)),
          wind_speed: Math.round(Number(daily.wind_speed_10m_max?.[idx] ?? cur.wind_speed_10m ?? 10)),
        };
      });

      return res.json({
        location,
        resolved_name: geo.displayName,
        source: 'LIVE_OPEN_METEO',
        status: 'loaded',
        updated_at: new Date().toISOString(),
        temperature: Number(Number(cur.temperature_2m ?? forecast[0]?.temp_max ?? 0).toFixed(1)),
        humidity: Math.round(Number(cur.relative_humidity_2m ?? 60)),
        rainfall_probability: forecast[0]?.rainfall_probability ?? 0,
        wind_speed: Math.round(Number(cur.wind_speed_10m ?? 0)),
        condition: curCond.condition,
        condition_ta: curCond.condition_ta,
        forecast,
      });
    } catch (err) {
      return res.status(502).json({
        error: `Live weather service unavailable right now (${err instanceof Error ? err.message : 'network error'}). Please try again later.`,
        source: 'UNAVAILABLE',
      });
    }
  });

  // Live Market Prices endpoint (uses data.gov.in Agmarknet API when DATA_GOV_API_KEY is configured)
  app.get('/api/market/prices', async (req, res) => {
    const apiKey = process.env.DATA_GOV_API_KEY?.trim();
    const stateFilter = typeof req.query.state === 'string' && req.query.state.trim() ? req.query.state.trim() : 'Tamil Nadu';
    const districtFilter = typeof req.query.district === 'string' ? req.query.district.trim() : '';

    if (!apiKey) {
      return res.json({
        live: false,
        source: 'UNAVAILABLE',
        message:
          'No live mandi API key is configured on this server. Displaying clearly labeled reference historical data and farmer-entered local prices.',
        records: [],
      });
    }

    try {
      const resourceId = '9ef84268-d588-465a-a308-a864a43d0070'; // Agmarknet current daily price resource
      const url = new URL(`https://api.data.gov.in/resource/${resourceId}`);
      url.searchParams.set('api-key', apiKey);
      url.searchParams.set('format', 'json');
      url.searchParams.set('limit', '40');
      url.searchParams.set('filters[state]', stateFilter);
      if (districtFilter) {
        url.searchParams.set('filters[district]', districtFilter);
      }

      const data = await fetchJsonWithTimeout(url.toString(), 8000);
      const rawRecords: any[] = Array.isArray(data?.records) ? data.records : [];
      const records = rawRecords.map((r, i) => ({
        id: `live-mkt-${i}-${r.market ?? 'yard'}-${r.commodity ?? 'crop'}`,
        crop_name: String(r.commodity || 'Crop'),
        crop_name_ta: String(r.commodity || 'பயிர்'),
        variety: String(r.variety || 'FAQ'),
        market_name: String(r.market || 'APMC Market'),
        district: String(r.district || districtFilter || stateFilter),
        latest_price_quintal: Number(r.modal_price || r.max_price || 0),
        previous_price_quintal: Number(r.min_price || r.modal_price || 0),
        change_percent:
          Number(r.min_price) > 0
            ? Number((((Number(r.modal_price) - Number(r.min_price)) / Number(r.min_price)) * 100).toFixed(1))
            : 0,
        arrival_tonnes: 0,
        updated_at: String(r.arrival_date || new Date().toISOString().slice(0, 10)),
        price_date: String(r.arrival_date || new Date().toISOString().slice(0, 10)),
        source_label: 'Agmarknet / data.gov.in Live API',
        source: 'LIVE_API',
        history: [],
      }));

      return res.json({
        live: records.length > 0,
        source: records.length > 0 ? 'LIVE_API' : 'UNAVAILABLE',
        message:
          records.length > 0
            ? `Fetched ${records.length} live mandi price records.`
            : 'No live mandi records returned for this filter today.',
        records,
      });
    } catch {
      return res.json({
        live: false,
        source: 'UNAVAILABLE',
        message: 'Could not reach the live mandi price feed right now.',
        records: [],
      });
    }
  });

  // Real ESP32 hardware ingestion endpoint (no soil temperature required)
  app.post('/api/sensors/ingest', (req, res) => {
    const body = req.body ?? {};
    const device_id = typeof body.device_id === 'string' ? body.device_id.trim().slice(0, 64) : '';
    const farm_id = typeof body.farm_id === 'string' ? body.farm_id.trim().slice(0, 64) : '';

    if (
      !device_id ||
      !farm_id ||
      !isFiniteInRange(body.nitrogen, 0, 500) ||
      !isFiniteInRange(body.phosphorus, 0, 500) ||
      !isFiniteInRange(body.potassium, 0, 1000) ||
      !isFiniteInRange(body.ph, 2, 11) ||
      !isFiniteInRange(body.moisture, 0, 100)
    ) {
      return res.status(400).json({
        error: 'Invalid sensor payload. Verify device_id, farm_id, nitrogen, phosphorus, potassium, ph, and moisture.',
      });
    }

    const reading: SensorReading = {
      id: `esp32-${Date.now()}`,
      device_id,
      farm_id,
      timestamp: new Date().toISOString(),
      nitrogen: Math.round(body.nitrogen * 10) / 10,
      phosphorus: Math.round(body.phosphorus * 10) / 10,
      potassium: Math.round(body.potassium * 10) / 10,
      ph: Math.round(body.ph * 100) / 100,
      moisture: Math.round(body.moisture * 10) / 10,
      source: 'HARDWARE_ESP32',
    };

    const existing = hardwareReadingsStore.get(farm_id) ?? [];
    hardwareReadingsStore.set(farm_id, [reading, ...existing].slice(0, 50));

    return res.status(201).json({ reading });
  });

  app.get('/api/sensors/:farmId/hardware', (req, res) => {
    const farmId = String(req.params.farmId || '').slice(0, 64);
    return res.json({
      farm_id: farmId,
      source: 'hardware_buffer',
      readings: hardwareReadingsStore.get(farmId) ?? [],
    });
  });

  // Rule-based Crop Recommendation endpoint (no soil temperature required)
  app.post('/api/crops/recommend', (req, res) => {
    const b = req.body ?? {};
    const validSoils = [
      'Red Loam',
      'Alluvial Clay Loam',
      'Black Cotton Soil',
      'Sandy Loam',
      'Laterite Loam',
    ];
    if (
      !isFiniteInRange(b.nitrogen, 0, 500) ||
      !isFiniteInRange(b.phosphorus, 0, 500) ||
      !isFiniteInRange(b.potassium, 0, 1000) ||
      !isFiniteInRange(b.ph, 2, 11) ||
      !isFiniteInRange(b.moisture, 0, 100) ||
      !validSoils.includes(b.soil_type)
    ) {
      return res.status(400).json({ error: 'Invalid agronomic input parameters. Provide N, P, K, pH, moisture, and soil type.' });
    }

    const params: CropInputParams = {
      nitrogen: b.nitrogen,
      phosphorus: b.phosphorus,
      potassium: b.potassium,
      ph: b.ph,
      moisture: b.moisture,
      humidity: isFiniteInRange(b.humidity, 0, 100) ? b.humidity : undefined,
      rainfall: isFiniteInRange(b.rainfall, 0, 5000) ? b.rainfall : undefined,
      soil_type: b.soil_type,
      location: typeof b.location === 'string' ? b.location.slice(0, 120) : '',
    };

    const recommendations = recommendCrops(params, 5);
    return res.json({
      engine_type: 'RULE_BASED_PROTOTYPE',
      recommendations,
    });
  });

  // Soil Report OCR endpoint (uses Gemini Vision when configured; clearly labeled sample extraction otherwise)
  app.post('/api/soil/ocr', async (req, res) => {
    const { imageBase64, mimeType, filename, soilTypeHint, locationHint } = req.body ?? {};
    const validSoils = [
      'Red Loam',
      'Alluvial Clay Loam',
      'Black Cotton Soil',
      'Sandy Loam',
      'Laterite Loam',
    ];
    const fallbackSoil = validSoils.includes(soilTypeHint) ? soilTypeHint : 'Red Loam';
    const districtLabel = typeof locationHint === 'string' && locationHint.trim() ? locationHint.trim() : 'Namakkal';
    const ai = getGeminiClient();

    if (!ai || !imageBase64 || typeof imageBase64 !== 'string') {
      return res.json({
        result: {
          id: `ocr-demo-${Date.now()}`,
          filename: typeof filename === 'string' ? filename.slice(0, 120) : 'soil-report.jpg',
          extracted_at: new Date().toISOString(),
          mode: 'DEMO_OCR',
          lab_name: `District Soil Testing Lab (${districtLabel} — Sample Card)`,
          sample_id: 'SHC-TN-NMK-2026-418',
          nitrogen: 64,
          phosphorus: 39,
          potassium: 132,
          ph: 6.6,
          moisture: 44,
          ec: 0.34,
          organic_carbon: 0.62,
          soil_texture: fallbackSoil,
          confidence_note:
            'Sample OCR preview: Verify against your printed Soil Health Card or configure Gemini Vision for live card scanning.',
          raw_summary:
            'pH: 6.6 | EC: 0.34 dS/m | OC: 0.62% | N: 64 mg/kg | P: 39 mg/kg | K: 132 mg/kg',
        },
      });
    }

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [
            { inlineData: { mimeType: mimeType || 'image/jpeg', data: imageBase64 } },
            {
              text: 'Extract soil test values from this Soil Health Card / lab report image as JSON. Do not invent values silently—note any missing fields in confidence_note.',
            },
          ],
        },
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              lab_name: { type: Type.STRING },
              sample_id: { type: Type.STRING },
              nitrogen: { type: Type.NUMBER },
              phosphorus: { type: Type.NUMBER },
              potassium: { type: Type.NUMBER },
              ph: { type: Type.NUMBER },
              ec: { type: Type.NUMBER },
              organic_carbon: { type: Type.NUMBER },
              raw_summary: { type: Type.STRING },
            },
          },
        },
      });
      const parsed = JSON.parse((response.text ?? '{}').trim());
      return res.json({
        result: {
          id: `ocr-gemini-${Date.now()}`,
          filename: typeof filename === 'string' ? filename.slice(0, 120) : 'soil-report.jpg',
          extracted_at: new Date().toISOString(),
          mode: 'GEMINI_VISION',
          lab_name: parsed.lab_name || 'Uploaded Soil Lab Report',
          sample_id: parsed.sample_id || 'OCR-SCAN',
          nitrogen: Math.max(0, Math.min(400, Number(parsed.nitrogen) || 0)),
          phosphorus: Math.max(0, Math.min(200, Number(parsed.phosphorus) || 0)),
          potassium: Math.max(0, Math.min(600, Number(parsed.potassium) || 0)),
          ph: Math.max(3, Math.min(10, Number(parsed.ph) || 6.5)),
          moisture: 44,
          ec: Number(parsed.ec) || 0,
          organic_carbon: Number(parsed.organic_carbon) || 0,
          soil_texture: fallbackSoil,
          confidence_note: 'Extracted with Vision OCR. Verify numeric readings against your printed Soil Health Card.',
          raw_summary: parsed.raw_summary || 'Extracted via Vision OCR',
        },
      });
    } catch {
      return res.status(502).json({
        error: 'Unable to extract values from this soil report image right now. You can enter NPK, pH, and moisture manually.',
      });
    }
  });

  // Plant Disease Detection endpoint
  app.post('/api/disease/analyze', async (req, res) => {
    const { imageBase64, mimeType, language, cropHint } = req.body ?? {};
    const allowedMimes = ['image/jpeg', 'image/png', 'image/webp'];
    if (
      typeof imageBase64 !== 'string' ||
      !imageBase64 ||
      imageBase64.length > 7_000_000 ||
      typeof mimeType !== 'string' ||
      !allowedMimes.includes(mimeType)
    ) {
      return res.status(400).json({
        error: 'Please upload a valid JPG, PNG, or WebP leaf image under 5 MB.',
      });
    }

    const supportedLangs = ['en', 'ta', 'hi', 'te', 'kn', 'ml'];
    const lang = supportedLangs.includes(language) ? (language as string) : 'en';
    const ai = getGeminiClient();

    if (!ai) {
      return res.json({
        id: `demo-disease-${Date.now()}`,
        predicted_disease:
          lang === 'ta'
            ? 'ஆரம்பகால இலைப்புள்ளி நோய் (மாதிரி பரிசோதனை)'
            : lang === 'hi'
            ? 'अगेती झुलसा पत्ती धब्बा (डेमो विश्लेषण)'
            : 'Early Blight Leaf Spot (Demo Screening Flow)',
        predicted_disease_ta: 'ஆரம்பகால இலைப்புள்ளி நோய் (மாதிரி பரிசோதனை)',
        crop_affected: typeof cropHint === 'string' && cropHint ? cropHint : 'Sample Leaf Specimen',
        severity: 'Moderate',
        confidence: null,
        analysis_mode: 'DEMO_FLOW',
        model_note:
          lang === 'ta'
            ? 'மாதிரி முறை: துல்லியமான தாவர நோய் கண்டறிதலுக்கு Vision API இணைப்பு அல்லது KVK ஆய்வு தேவை.'
            : 'Demo Screening Flow: No live plant-pathology vision key is configured. Verify symptoms with your local KVK officer.',
        symptoms:
          lang === 'ta'
            ? [
                'இலைகளில் வட்ட வடிவ பழுப்பு நிற புள்ளிகள் (மாதிரி விளக்கம்).',
                'புள்ளிகளைச் சுற்றி மஞ்சள் நிற ஒளிவட்டம் காணப்படலாம்.',
              ]
            : [
                'Concentric dark brown rings with target-like lesions (demo reference pattern).',
                'Yellow chlorotic halo surrounding older spots on lower leaves.',
              ],
        possible_causes:
          lang === 'ta'
            ? ['நீண்ட நேர இலை ஈரப்பதம் மற்றும் அதிக காற்று ஈரப்பதம்.']
            : ['Fungal spore spread favored by prolonged leaf wetness and high humidity.'],
        recommendations:
          lang === 'ta'
            ? [
                'பாதிக்கப்பட்ட கீழ் இலைகளை பாதுகாப்பாக அகற்றவும்.',
                'அருகிலுள்ள வேளாண் அறிவியல் மையத்தில் (KVK) உறுதிப்படுத்தவும்.',
              ]
            : [
                'Remove and destroy severely affected lower leaves away from the plot.',
                'Irrigate at the root zone in the morning so foliage dries quickly.',
                'Consult your local KVK officer before applying fungicides.',
              ],
        next_steps:
          lang === 'ta'
            ? ['48 மணி நேரத்தில் புதிய புள்ளிகள் உள்ளதா என சரிபார்க்கவும்.']
            : ['Inspect neighboring plants across the field for similar spots.'],
        analyzed_at: new Date().toISOString(),
      });
    }

    try {
      const langNames: Record<string, string> = {
        en: 'simple, clear English',
        ta: 'Tamil (தமிழ்)',
        hi: 'Hindi (हिन्दी)',
        te: 'Telugu (తెలుగు)',
        kn: 'Kannada (ಕನ್ನಡ)',
        ml: 'Malayalam (മലയാളം)',
      };
      const prompt = `You are an agronomic plant health screening assistant. Inspect this leaf image carefully and respond in ${
        langNames[lang] || 'simple, clear English'
      }. Describe visible symptoms, likely condition or nutrient stress, possible causes, preventive practices, and practical next steps. Do NOT invent a numerical CNN confidence percentage.`;

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [
            { inlineData: { mimeType, data: imageBase64 } },
            { text: prompt },
          ],
        },
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              predicted_disease: { type: Type.STRING },
              crop_affected: { type: Type.STRING },
              severity: { type: Type.STRING },
              symptoms: { type: Type.ARRAY, items: { type: Type.STRING } },
              possible_causes: { type: Type.ARRAY, items: { type: Type.STRING } },
              recommendations: { type: Type.ARRAY, items: { type: Type.STRING } },
              next_steps: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: [
              'predicted_disease',
              'crop_affected',
              'severity',
              'symptoms',
              'possible_causes',
              'recommendations',
              'next_steps',
            ],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim());
      const normalizedSeverity = ['Low', 'Moderate', 'High', 'Healthy / Screening'].includes(
        parsed.severity
      )
        ? parsed.severity
        : 'Moderate';

      return res.json({
        id: `gemini-disease-${Date.now()}`,
        predicted_disease: parsed.predicted_disease || 'Visual Screening Completed',
        predicted_disease_ta: parsed.predicted_disease || 'காட்சிப் பரிசோதனை முடிந்தது',
        crop_affected: parsed.crop_affected || 'Uploaded Leaf Sample',
        severity: normalizedSeverity,
        confidence: null,
        analysis_mode: 'GEMINI_VISION',
        model_note: 'Screened using AI vision analysis. Confirm with a local agronomist before chemical treatment.',
        symptoms: Array.isArray(parsed.symptoms) ? parsed.symptoms : [],
        possible_causes: Array.isArray(parsed.possible_causes) ? parsed.possible_causes : [],
        recommendations: Array.isArray(parsed.recommendations) ? parsed.recommendations : [],
        next_steps: Array.isArray(parsed.next_steps) ? parsed.next_steps : [],
        analyzed_at: new Date().toISOString(),
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Vision analysis failed.';
      return res.status(502).json({
        error: `Unable to complete image analysis: ${message}`,
      });
    }
  });

  // Multilingual AI Farm Assistant endpoint
  app.post('/api/assistant/chat', async (req, res) => {
    const { message, language, farmContext, history } = req.body ?? {};
    if (typeof message !== 'string' || !message.trim() || message.length > 2000) {
      return res.status(400).json({ error: 'Please enter a valid question under 2000 characters.' });
    }

    const supportedLangs = ['en', 'ta', 'hi', 'te', 'kn', 'ml'];
    const lang = supportedLangs.includes(language) ? (language as string) : 'en';
    const ctx = farmContext ?? {};
    const ai = getGeminiClient();

    if (!ai) {
      const lower = message.toLowerCase();
      const loc = String(ctx.location || 'your location');
      const hasSoil = Boolean(ctx.has_soil_data);

      let reply = '';
      if (lang === 'ta') {
        if (lower.includes('பயிர்') || lower.includes('crop') || lower.includes('suitable')) {
          reply = hasSoil
            ? `${loc} மற்றும் உங்கள் மண் உள்ளீடுகளின் அடிப்படையில் (N:${ctx.nitrogen}, P:${ctx.phosphorus}, K:${ctx.potassium}, pH:${ctx.ph}, ஈரப்பதம்:${ctx.moisture}%), பயிர் பரிந்துரைகள் பக்கத்தில் சிறந்த பயிர்களைப் பார்க்கலாம்.`
            : `சிறந்த பயிர்களைப் பரிந்துரைக்க முதலில் மண் கண்காணிப்பு பக்கத்தில் உங்கள் NPK மற்றும் ஈரப்பத மதிப்புகளை உள்ளிடவும்.`;
        } else if (lower.includes('நீர்') || lower.includes('irrigat') || lower.includes('water')) {
          reply = hasSoil
            ? `உங்கள் மண் ஈரப்பதம் ${ctx.moisture}% ஆக உள்ளது (${ctx.source_label || 'தற்போதைய அளவு'}). ஈரப்பதம் குறைவாக இருந்தால் காலை அல்லது மாலையில் சொட்டு நீர்ப்பாசனம் செய்யவும்.`
            : `துல்லியமான நீர்ப்பாசன ஆலோசனைக்கு முதலில் உங்கள் மண் ஈரப்பத அளவை உள்ளிடவும்.`;
        } else if (lower.includes('நோய்') || lower.includes('disease') || lower.includes('இலை')) {
          reply = `பயிர் இலைகளில் புள்ளிகள் அல்லது நிற மாற்றம் இருந்தால், நோய் கண்டறிதல் பக்கத்தில் இலைப் படத்தைப் பதிவேற்றி பரிசோதிக்கவும்.`;
        } else {
          reply = `நான் உங்களுக்கு பயிர் பரிந்துரை, நீர்ப்பாசனம், கருவி வாடகை, சந்தை விலை, அரசு திட்டங்கள் மற்றும் பண்ணை அறிக்கை உருவாக்க உதவ முடியும். "இன்றைய பயிர் விலை", "என் மண் அளவீடுகள்", அல்லது "அறிக்கை உருவாக்கு" எனக் கேட்டுப் பாருங்கள்.`;
        }
      } else if (lang === 'hi') {
        reply = hasSoil
          ? `${loc} के आपके मिट्टी डेटा के आधार पर (N:${ctx.nitrogen}, P:${ctx.phosphorus}, K:${ctx.potassium}, pH:${ctx.ph}, नमी:${ctx.moisture}%), आप फसल सुझाव, सिंचाई, बाजार भाव या रिपोर्ट के बारे में पूछ सकते हैं।`
          : `मैं फसल सुझाव, मौसम, उपकरण किराया, बाजार भाव और रिपोर्ट में मदद कर सकता हूँ। सटीक सुझाव के लिए पहले अपनी मिट्टी के NPK और नमी मान दर्ज करें।`;
      } else if (lang === 'te') {
        reply = hasSoil
          ? `${loc} మీ మట్టి డేటా ఆధారంగా (N:${ctx.nitrogen}, P:${ctx.phosphorus}, K:${ctx.potassium}, pH:${ctx.ph}, తేమ:${ctx.moisture}%), పంట సిఫార్సులు, నీటిపారుదల లేదా మార్కెట్ ధరల గురించి అడగండి.`
          : `నేను పంట సిఫార్సులు, వాతావరణం, పరికరాల అద్దె, మార్కెట్ ధరలు మరియు నివేదికలలో సహాయం చేయగలను. ముందుగా మీ మట్టి విలువలను నమోదు చేయండి.`;
      } else if (lang === 'kn') {
        reply = `ನಾನು ಬೆಳೆ ಶಿಫಾರಸುಗಳು, ಹವಾಮಾನ, ಉಪಕರಣ ಬಾಡಿಗೆ, ಮಾರುಕಟ್ಟೆ ದರಗಳು ಮತ್ತು ವರದಿಗಳಲ್ಲಿ ಸಹಾಯ ಮಾಡಬಲ್ಲೆ. ನಿಖರ ಸಲಹೆಗಾಗಿ ನಿಮ್ಮ ಮಣ್ಣಿನ NPK ಮತ್ತು ತೇವಾಂಶ ವಿವರಗಳನ್ನು ನಮೂದಿಸಿ.`;
      } else if (lang === 'ml') {
        reply = `വിള നിർദ്ദേശങ്ങൾ, കാലാവസ്ഥ, ഉപകരണ വാടക, വിപണി വില, റിപ്പോർട്ടുകൾ എന്നിവയിൽ എനിക്ക് സഹായിക്കാനാകും. കൃത്യമായ നിർദ്ദേശത്തിനായി മണ്ണിന്റെ NPK, ഈർപ്പം എന്നിവ നൽകുക.`;
      } else {
        if (lower.includes('crop') || lower.includes('suitable') || lower.includes('plant')) {
          reply = hasSoil
            ? `Based on your recorded soil inputs for ${loc}, open Crop Recommendations to inspect top matches and see the exact parameter-by-parameter reasons.`
            : `Please enter your soil NPK, pH, and moisture values (or start Sensor Simulation) first so I can give tailored crop recommendations for ${loc}.`;
        } else if (lower.includes('irrigat') || lower.includes('water')) {
          reply = hasSoil
            ? `Your current ${ctx.source_label || 'recorded'} moisture is ${ctx.moisture}%. Most loamy crops benefit from early-morning root-zone irrigation when moisture falls below 35–40%. Check the live Weather forecast before irrigating.`
            : `No soil moisture reading is recorded yet. Enter your moisture value or enable simulation mode on the Soil Monitoring page first.`;
        } else if (lower.includes('price') || lower.includes('sell') || lower.includes('market')) {
          reply = `Open Market Intelligence to compare historical vs current crop prices, inspect trend charts, and view selling window recommendations with market source dates.`;
        } else if (lower.includes('rent') || lower.includes('tractor') || lower.includes('drone') || lower.includes('equip')) {
          reply = `You can ask me directly in voice or text to "Book a tractor" or "Open Equipment Rental" and I will guide you through booking confirmation.`;
        } else {
          reply = `I can help you check soil readings, fetch weather for your location, suggest suitable crops, compare crop prices, book farm equipment, and generate farm reports. Try asking a specific farming question or giving a voice command!`;
        }
      }

      return res.json({
        mode: 'DEMO_ASSISTANT',
        reply,
        timestamp: new Date().toISOString(),
      });
    }

    try {
      const langNames: Record<string, string> = {
        en: 'simple, clear English',
        ta: 'Tamil (தமிழ்)',
        hi: 'Hindi (हिन्दी)',
        te: 'Telugu (తెలుగు)',
        kn: 'Kannada (ಕನ್ನಡ)',
        ml: 'Malayalam (മലയാളം)',
      };

      const soilBlock = ctx.has_soil_data
        ? `Available Soil Readings (${ctx.source_label || 'Recorded'}):
  * Nitrogen (N): ${ctx.nitrogen} mg/kg
  * Phosphorus (P): ${ctx.phosphorus} mg/kg
  * Potassium (K): ${ctx.potassium} mg/kg
  * Soil pH: ${ctx.ph}
  * Soil Moisture: ${ctx.moisture}%`
        : 'Soil Readings: Not yet provided by the farmer. Ask them to enter NPK & moisture if needed. Never fabricate readings.';

      const systemInstruction = `You are AgriSense AI Farm Assistant, a practical, trustworthy agricultural advisor.
Always respond in ${langNames[lang] || 'simple, clear English'}.
Farmer Context:
- Location: ${ctx.location || 'Not set yet'}
- Soil Type: ${ctx.soil_type || 'Not set'}
- Farm Area: ${ctx.area_acres ? `${ctx.area_acres} acres` : 'Not set'}
- ${soilBlock}
- Weather Context: ${ctx.weather_summary || 'Unavailable'}

Guidelines:
1. Keep advice concise (3–5 clear sentences or bullets), practical, and farmer-friendly.
2. Never mention internal databases or cloud providers.
3. Never fabricate sensor readings, soil temperature, or live mandi prices.`;

      const recentHistory = Array.isArray(history)
        ? history
            .slice(-6)
            .map((h: { role?: string; text?: string }) => `${h.role === 'user' ? 'Farmer' : 'Assistant'}: ${String(h.text ?? '').slice(0, 500)}`)
            .join('\n')
        : '';

      const fullPrompt = recentHistory
        ? `Previous conversation:\n${recentHistory}\n\nFarmer's question: ${message.trim()}`
        : message.trim();

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: fullPrompt,
        config: { systemInstruction },
      });

      return res.json({
        mode: 'GEMINI_API',
        reply: response.text?.trim() || 'Unable to generate a response right now.',
        timestamp: new Date().toISOString(),
      });
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : 'Assistant error';
      return res.status(502).json({
        error: `Assistant error: ${errMsg}`,
      });
    }
  });

  // Multilingual TTS audio proxy endpoint (reliable fallback when OS lacks regional voices)
  app.get('/api/tts', async (req, res) => {
    const text = typeof req.query.text === 'string' ? req.query.text.trim().slice(0, 200) : '';
    const lang = typeof req.query.lang === 'string' ? req.query.lang.trim() : 'en';
    const allowed = ['en', 'ta', 'hi', 'te', 'kn', 'ml'];
    const tl = allowed.includes(lang) ? lang : 'en';

    if (!text) {
      return res.status(400).json({ error: 'Missing text parameter.' });
    }

    try {
      const ttsUrl = `https://translate.google.com/translate_tts?ie=UTF-8&q=${encodeURIComponent(
        text
      )}&tl=${tl}&client=tw-ob`;
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 7000);
      const upstream = await fetch(ttsUrl, {
        signal: controller.signal,
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
          Referer: 'https://translate.google.com/',
        },
      });
      clearTimeout(timer);

      if (!upstream.ok) {
        return res.status(502).json({ error: 'TTS upstream unavailable' });
      }
      const buf = Buffer.from(await upstream.arrayBuffer());
      res.setHeader('Content-Type', 'audio/mpeg');
      res.setHeader('Cache-Control', 'no-store');
      return res.send(buf);
    } catch {
      return res.status(502).json({ error: 'TTS fetch failed' });
    }
  });

  // Vite dev middleware or production static serving
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AgriSense server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start AgriSense server:', err);
  process.exit(1);
});
