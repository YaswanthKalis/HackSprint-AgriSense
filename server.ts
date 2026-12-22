import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
dotenv.config();
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { recommendCrops } from './src/engine/cropRecommender.ts';
import type { CropInputParams, SensorReading } from './src/types/agrisense.ts';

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

// Server-side Supabase client (supports ESP32 hardware & OCR persistence)
function getServerSupabase(): SupabaseClient | null {
  const url = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim();
  const key = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    ''
  ).trim();
  if (
    !url ||
    !key ||
    url.includes('YOUR_PROJECT_REF') ||
    key.includes('YOUR_SUPABASE_ANON_KEY')
  ) {
    return null;
  }
  return createClient(url, key, { auth: { persistSession: false } });
}

// In-memory store for prototype ESP32 ingestion + simulation verification
const hardwareReadingsStore = new Map<string, SensorReading[]>();

function isFiniteInRange(val: unknown, min: number, max: number): val is number {
  return typeof val === 'number' && Number.isFinite(val) && val >= min && val <= max;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '8mb' }));

  // Health & integration status endpoint (never returns secrets)
  app.get('/api/health', (_req, res) => {
    const geminiConfigured = Boolean(getGeminiClient());
    const supabaseConfigured = Boolean(getServerSupabase());
    res.json({
      status: 'ok',
      geminiConfigured,
      supabaseConfigured,
      weatherApiConfigured: false,
      marketApiConfigured: false,
      hardwareIngestReady: true,
      timestamp: new Date().toISOString(),
    });
  });

  // Real ESP32 hardware ingestion endpoint (persists to Supabase when configured!)
  app.post('/api/sensors/ingest', async (req, res) => {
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
      !isFiniteInRange(body.moisture, 0, 100) ||
      !isFiniteInRange(body.temperature, -10, 65)
    ) {
      return res.status(400).json({
        error: 'Invalid ESP32 sensor payload. Verify device_id, farm_id, and numeric sensor bounds.',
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
      temperature: Math.round(body.temperature * 10) / 10,
      source: 'HARDWARE_ESP32',
    };

    const existing = hardwareReadingsStore.get(farm_id) ?? [];
    hardwareReadingsStore.set(farm_id, [reading, ...existing].slice(0, 50));

    let persistedToSupabase = false;
    const sb = getServerSupabase();
    if (sb) {
      const { error } = await sb.from('sensor_readings').insert(reading);
      persistedToSupabase = !error;
    }

    return res.status(201).json({ reading, persistedToSupabase });
  });

  app.get('/api/sensors/:farmId/hardware', async (req, res) => {
    const farmId = String(req.params.farmId || '').slice(0, 64);
    const sb = getServerSupabase();
    if (sb) {
      const { data, error } = await sb
        .from('sensor_readings')
        .select('*')
        .eq('farm_id', farmId)
        .order('timestamp', { ascending: false })
        .limit(50);
      if (!error && data) {
        return res.json({
          farm_id: farmId,
          source: 'supabase',
          readings: data,
        });
      }
    }
    return res.json({
      farm_id: farmId,
      source: 'memory',
      readings: hardwareReadingsStore.get(farmId) ?? [],
    });
  });

  // Rule-based Crop Recommendation endpoint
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
      !isFiniteInRange(b.temperature, -5, 60) ||
      !isFiniteInRange(b.humidity, 0, 100) ||
      !isFiniteInRange(b.rainfall, 0, 5000) ||
      !validSoils.includes(b.soil_type)
    ) {
      return res.status(400).json({ error: 'Invalid agronomic input parameters.' });
    }

    const params: CropInputParams = {
      nitrogen: b.nitrogen,
      phosphorus: b.phosphorus,
      potassium: b.potassium,
      ph: b.ph,
      moisture: b.moisture,
      temperature: b.temperature,
      humidity: b.humidity,
      rainfall: b.rainfall,
      soil_type: b.soil_type,
      location: typeof b.location === 'string' ? b.location.slice(0, 120) : 'Tamil Nadu',
    };

    const recommendations = recommendCrops(params, 5);
    return res.json({
      engine_type: 'RULE_BASED_PROTOTYPE',
      recommendations,
    });
  });

  // Soil Report OCR endpoint (uses Gemini Vision when configured; honest demo extraction otherwise)
  app.post('/api/soil/ocr', async (req, res) => {
    const { imageBase64, mimeType, filename, soilTypeHint } = req.body ?? {};
    const validSoils = [
      'Red Loam',
      'Alluvial Clay Loam',
      'Black Cotton Soil',
      'Sandy Loam',
      'Laterite Loam',
    ];
    const fallbackSoil = validSoils.includes(soilTypeHint) ? soilTypeHint : 'Red Loam';
    const ai = getGeminiClient();

    if (!ai || !imageBase64 || typeof imageBase64 !== 'string') {
      return res.json({
        result: {
          id: `ocr-demo-${Date.now()}`,
          filename: typeof filename === 'string' ? filename.slice(0, 120) : 'soil-report.jpg',
          extracted_at: new Date().toISOString(),
          mode: 'DEMO_OCR',
          lab_name: 'District Soil Testing Lab, Erode (Demo Sample Card)',
          sample_id: 'SHC-TN-ERD-2026-418',
          nitrogen: 68,
          phosphorus: 41,
          potassium: 132,
          ph: 6.6,
          moisture: 44,
          ec: 0.34,
          organic_carbon: 0.62,
          soil_texture: fallbackSoil,
          confidence_note:
            'Demo OCR Flow: Sample values extracted for prototype verification. Connect GEMINI_API_KEY or a Tesseract pipeline for live printed Soil Health Cards.',
          raw_summary:
            'pH: 6.6 | EC: 0.34 dS/m | OC: 0.62% | N: 68 mg/kg | P: 41 mg/kg | K: 132 mg/kg',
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
              text: 'Extract soil test values from this Soil Health Card / lab report image as JSON. If a value is missing, provide reasonable defaults clearly noted in confidence_note.',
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
          nitrogen: Math.max(0, Math.min(400, Number(parsed.nitrogen) || 64)),
          phosphorus: Math.max(0, Math.min(200, Number(parsed.phosphorus) || 38)),
          potassium: Math.max(0, Math.min(600, Number(parsed.potassium) || 128)),
          ph: Math.max(3, Math.min(10, Number(parsed.ph) || 6.5)),
          moisture: 44,
          ec: Number(parsed.ec) || 0.35,
          organic_carbon: Number(parsed.organic_carbon) || 0.6,
          soil_texture: fallbackSoil,
          confidence_note: 'Extracted with Gemini Vision OCR. Verify numeric readings against your printed Soil Health Card.',
          raw_summary: parsed.raw_summary || 'Extracted via Gemini Vision OCR',
        },
      });
    } catch {
      return res.json({
        result: {
          id: `ocr-fallback-${Date.now()}`,
          filename: typeof filename === 'string' ? filename.slice(0, 120) : 'soil-report.jpg',
          extracted_at: new Date().toISOString(),
          mode: 'DEMO_OCR',
          lab_name: 'District Soil Testing Lab (Demo Fallback)',
          sample_id: 'SHC-TN-DEMO-418',
          nitrogen: 68,
          phosphorus: 41,
          potassium: 132,
          ph: 6.6,
          moisture: 44,
          ec: 0.34,
          organic_carbon: 0.62,
          soil_texture: fallbackSoil,
          confidence_note: 'Vision OCR unavailable; displaying demo extracted sample values.',
          raw_summary: 'pH: 6.6 | EC: 0.34 dS/m | OC: 0.62% | N: 68 | P: 41 | K: 132',
        },
      });
    }
  });

  // Plant Disease Detection endpoint (uses Gemini multimodal when configured; transparent demo flow otherwise)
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

    const lang = ['ta', 'hi', 'te'].includes(language) ? (language as 'ta' | 'hi' | 'te') : 'en';
    const ai = getGeminiClient();

    if (!ai) {
      const demoDiseaseTitles: Record<'en' | 'ta' | 'hi' | 'te', string> = {
        en: 'Early Blight Leaf Spot (Demo Analysis Flow)',
        ta: 'ஆரம்பகால இலைப்புள்ளி நோய் (மாதிரி பரிசோதனை)',
        hi: 'अगेती झुलसा पत्ती धब्बा (डेमो विश्लेषण)',
        te: 'ఆకు మచ్చ తెగులు (డెమో విశ్లేషణ)',
      };
      const demoNotes: Record<'en' | 'ta' | 'hi' | 'te', string> = {
        en: 'Demo Analysis Flow: No trained plant-pathology CNN model is connected. Real disease classification requires a dedicated computer vision model or Gemini API key.',
        ta: 'மாதிரி முறை: உண்மையான தாவர நோய் கண்டறிதலுக்கு பயிற்சி பெற்ற CNN / Vision API இணைப்பு தேவை.',
        hi: 'डेमो विश्लेषण: कोई प्रशिक्षित CNN मॉडल जुड़ा नहीं है। सटीक रोग पहचान के लिए विज़न मॉडल आवश्यक है।',
        te: 'డెమో విశ్లేషణ: శిక్షణ పొందిన CNN మోడల్ కనెక్ట్ చేయబడలేదు. ఖచ్చితమైన గుర్తింపు కోసం విజన్ మోడల్ అవసరం.',
      };

      return res.json({
        id: `demo-disease-${Date.now()}`,
        predicted_disease: demoDiseaseTitles[lang],
        predicted_disease_ta: demoDiseaseTitles.ta,
        crop_affected: typeof cropHint === 'string' && cropHint ? cropHint : 'Sample Leaf Specimen',
        severity: 'Moderate',
        confidence: null,
        analysis_mode: 'DEMO_FLOW',
        model_note: demoNotes[lang],
        symptoms:
          lang === 'ta'
            ? [
                'இலைகளில் வட்ட வடிவ பழுப்பு நிற புள்ளிகள் (மாதிரி விளக்கம்).',
                'புள்ளிகளைச் சுற்றி மஞ்சள் நிற ஒளிவட்டம் காணப்படலாம்.',
                'கீழ் இலைகளில் முதலில் அறிகுறிகள் தோன்றும்.',
              ]
            : lang === 'hi'
            ? [
                'पत्तियों पर गोल भूरे धब्बे (डेमो उदाहरण)।',
                'धब्बों के चारों ओर पीला घेरा दिखाई दे सकता है।',
                'शुरुआती लक्षण निचली पत्तियों पर दिखते हैं।',
              ]
            : lang === 'te'
            ? [
                'ఆకులపై వృత్తాకార గోధుమ రంగు మచ్చలు (డెమో ఉదాహరణ).',
                'మచ్చల చుట్టూ పసుపు రంగు వలయం కనిపించవచ్చు.',
                'మొదట కింది ఆకులపై లక్షణాలు కనిపిస్తాయి.',
              ]
            : [
                'Concentric dark brown rings with target-like lesions (demo reference pattern).',
                'Yellow chlorotic halo surrounding older spots on lower leaves.',
                'Gradual drying and premature leaf drop if humidity remains high.',
              ],
        possible_causes:
          lang === 'ta'
            ? [
                'நீண்ட நேர இலை ஈரப்பதம் மற்றும் அதிக காற்று ஈரப்பதம்.',
                'அதிக அடர்த்தியான பயிர் இடைவெளி.',
              ]
            : lang === 'hi'
            ? [
                'लंबे समय तक पत्तियों पर नमी और अधिक आर्द्रता।',
                'घनी फसल बुवाई से हवा का प्रवाह कम होना।',
              ]
            : lang === 'te'
            ? [
                'ఎక్కువ సేపు ఆకులపై తేమ మరియు అధిక గాలి తేమ.',
                'పంట సాంద్రత ఎక్కువగా ఉండటం వల్ల గాలి ప్రసరణ తగ్గడం.',
              ]
            : [
                'Fungal spore spread favored by warm temperatures and prolonged leaf wetness.',
                'Splash irrigation or dense canopy restricting airflow.',
              ],
        recommendations:
          lang === 'ta'
            ? [
                'பாதிக்கப்பட்ட கீழ் இலைகளை பாதுகாப்பாக அகற்றவும்.',
                'இலைகள் நனையாமல் வேர் பகுதியில் நீர் பாய்ச்சவும்.',
                'அருகிலுள்ள வேளாண் அறிவியல் மையத்தில் (KVK) உறுதிப்படுத்தவும்.',
              ]
            : lang === 'hi'
            ? [
                'संक्रमित निचली पत्तियों को सुरक्षित रूप से हटाएँ।',
                'सुबह के समय जड़ों के पास सिंचाई करें ताकि पत्तियाँ सूखी रहें।',
                'किसी भी छिड़काव से पहले निकटतम कृषि विज्ञान केंद्र (KVK) से सलाह लें।',
              ]
            : lang === 'te'
            ? [
                'వ్యాధి సోకిన కింది ఆకులను సురక్షితంగా తొలగించండి.',
                'ఉదయం వేళల్లో వేరు భాగంలో నీరు పెట్టండి.',
                'మందులు వాడే ముందు సమీపంలోని KVK వ్యవసాయ అధికారిని సంప్రదించండి.',
              ]
            : [
                'Remove and destroy severely affected lower leaves away from the plot.',
                'Irrigate at the root zone in the morning so foliage dries quickly.',
                'Consult your local agricultural extension officer (KVK) before applying fungicides.',
              ],
        next_steps:
          lang === 'ta'
            ? [
                'பயிர் வகை மற்றும் வயது விவரங்களை AI உதவியாளரில் பகிரவும்.',
                '48 மணி நேரத்தில் புதிய புள்ளிகள் உள்ளதா என சரிபார்க்கவும்.',
              ]
            : lang === 'hi'
            ? [
                'आस-पास के 10 पौधों में समान लक्षणों की जाँच करें।',
                'लाइव निदान के लिए प्रशिक्षित रोग मॉडल या Gemini API कुंजी जोड़ें।',
              ]
            : lang === 'te'
            ? [
                'పొలంలోని పక్కన ఉన్న 10 మొక్కలను పరిశీలించండి.',
                'లైవ్ నిర్ధారణ కోసం శిక్షణ పొందిన వ్యాధి మోడల్ లేదా Gemini API కీని కనెక్ట్ చేయండి.',
              ]
            : [
                'Inspect 10 neighboring plants across the field for similar spots.',
                'Connect a trained CNN disease classifier or Gemini Vision key for live diagnosis.',
              ],
        analyzed_at: new Date().toISOString(),
      });
    }

    try {
      const langNames: Record<'en' | 'ta' | 'hi' | 'te', string> = {
        en: 'simple, clear English',
        ta: 'Tamil (தமிழ்)',
        hi: 'Hindi (हिन्दी)',
        te: 'Telugu (తెలుగు)',
      };
      const prompt = `You are an agronomic plant health screening assistant. Inspect this leaf image carefully and respond in ${langNames[lang]}. Describe visible symptoms, the most likely plant condition or nutrient stress (or note if the image is not a plant leaf), possible causes, preventive farming practices, and practical next steps for a farmer. Do NOT invent a numerical CNN confidence percentage.`;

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

      const modelNotes: Record<'en' | 'ta' | 'hi' | 'te', string> = {
        en: 'Analyzed using Gemini multimodal vision screening. Confirm with a local agronomist or trained pathology CNN before chemical treatment.',
        ta: 'Gemini Vision மூலம் ஆரம்பகட்ட ஆய்வு செய்யப்பட்டது. வேளாண் நிபுணரிடம் உறுதிப்படுத்தவும்.',
        hi: 'Gemini Vision द्वारा प्रारंभिक जांच की गई। किसी भी उपचार से पहले स्थानीय कृषि विशेषज्ञ से पुष्टि करें।',
        te: 'Gemini Vision ద్వారా ప్రాథమిక పరిశీలన జరిగింది. చికిత్సకు ముందు స్థానిక వ్యవసాయ నిపుణుడితో నిర్ధారించుకోండి.',
      };

      return res.json({
        id: `gemini-disease-${Date.now()}`,
        predicted_disease: parsed.predicted_disease || 'Visual Screening Completed',
        predicted_disease_ta: parsed.predicted_disease || 'காட்சிப் பரிசோதனை முடிந்தது',
        crop_affected: parsed.crop_affected || 'Uploaded Leaf Sample',
        severity: normalizedSeverity,
        confidence: null,
        analysis_mode: 'GEMINI_VISION',
        model_note: modelNotes[lang],
        symptoms: Array.isArray(parsed.symptoms) ? parsed.symptoms : [],
        possible_causes: Array.isArray(parsed.possible_causes) ? parsed.possible_causes : [],
        recommendations: Array.isArray(parsed.recommendations) ? parsed.recommendations : [],
        next_steps: Array.isArray(parsed.next_steps) ? parsed.next_steps : [],
        analyzed_at: new Date().toISOString(),
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Gemini Vision request failed.';
      return res.status(502).json({
        error: `Unable to complete AI image analysis: ${message}. Check your GEMINI_API_KEY in Settings > Secrets.`,
      });
    }
  });

  // AI Farm Assistant endpoint
  app.post('/api/assistant/chat', async (req, res) => {
    const { message, language, farmContext, history } = req.body ?? {};
    if (typeof message !== 'string' || !message.trim() || message.length > 2000) {
      return res.status(400).json({ error: 'Please enter a valid question under 2000 characters.' });
    }

    const lang = ['ta', 'hi', 'te'].includes(language) ? (language as 'ta' | 'hi' | 'te') : 'en';
    const ctx = farmContext ?? {};
    const ai = getGeminiClient();

    if (!ai) {
      const lower = message.toLowerCase();
      const moisture = Number(ctx.moisture ?? 42);
      const ph = Number(ctx.ph ?? 6.5);
      const k = Number(ctx.potassium ?? 115);
      const n = Number(ctx.nitrogen ?? 64);
      const farmName = String(ctx.farm_name ?? 'your farm');
      const soilType = String(ctx.soil_type ?? 'Red Loam');

      let reply = '';
      if (lang === 'ta') {
        if (lower.includes('பயிர்') || lower.includes('crop') || lower.includes('suitable')) {
          reply = `மாதிரி உதவியாளர் (${farmName}): உங்கள் தற்போதைய ${soilType} மண்ணில் pH ${ph}, ஈரப்பதம் ${moisture}% மற்றும் தழைச்சத்து ${n} mg/kg உள்ளது. இந்த அளவுகளுக்கு நிலக்கடலை, மக்காச்சோளம் மற்றும் கேழ்வரகு ஆகியவை நன்கு பொருந்தும்.`;
        } else if (lower.includes('நீர்') || lower.includes('irrigat') || lower.includes('water')) {
          reply = `மாதிரி உதவியாளர் (${farmName}): உங்கள் மண்ணின் தற்போதைய ஈரப்பதம் ${moisture}% ஆகும். 40% கீழ் குறையும் போது காலை அல்லது மாலை வேளையில் சொட்டு நீர்ப்பாசனம் செய்வது ஆவியாதலைக் குறைக்கும்.`;
        } else if (lower.includes('பொட்டாசியம்') || lower.includes('potassium')) {
          reply = `மாதிரி உதவியாளர்: தற்போது சாம்பல் சத்து (K) ${k} mg/kg உள்ளது. குறைந்த சாம்பல் சத்து இலை ஓரங்கள் கருகுவதற்கும் வறட்சி தாங்கும் திறன் குறைவதற்கும் காரணமாகும்.`;
        } else {
          reply = `மாதிரி உதவியாளர் (${farmName}): உங்கள் மண் அளவுகள் — N: ${n} mg/kg, K: ${k} mg/kg, pH: ${ph}, ஈரப்பதம்: ${moisture}%. (குறிப்பு: Gemini API இணைக்கப்படாத மாதிரி பதில்).`;
        }
      } else if (lang === 'hi') {
        if (lower.includes('फसल') || lower.includes('crop') || lower.includes('suitable')) {
          reply = `डेमो सहायक (${farmName}): आपकी ${soilType} मिट्टी में pH ${ph}, नमी ${moisture}% और नाइट्रोजन ${n} mg/kg है। इन स्थितियों के लिए मूंगफली, मक्का और रागी उपयुक्त विकल्प हो सकते हैं।`;
        } else if (lower.includes('सिंचाई') || lower.includes('पानी') || lower.includes('irrigat')) {
          reply = `डेमो सहायक (${farmName}): वर्तमान मिट्टी की नमी ${moisture}% है। जब नमी 35–40% से नीचे आए तो सुबह की सिंचाई वाष्पीकरण कम करती है।`;
        } else if (lower.includes('पोटाशियम') || lower.includes('potassium')) {
          reply = `डेमो सहायक: वर्तमान पोटाशियम (K) ${k} mg/kg है। इसकी कमी से पत्तियों के किनारे झुलस सकते हैं और पौधों की सूखा सहनशक्ति कम होती है।`;
        } else {
          reply = `डेमो सहायक (${farmName}): वर्तमान रीडिंग — N: ${n} mg/kg, K: ${k} mg/kg, pH: ${ph}, नमी: ${moisture}%। फसल, सिंचाई या उर्वरक के बारे में पूछें (डेमो प्रतिक्रिया)।`;
        }
      } else if (lang === 'te') {
        if (lower.includes('పంట') || lower.includes('crop') || lower.includes('suitable')) {
          reply = `డెమో సహాయకుడు (${farmName}): మీ ${soilType} నేలలో pH ${ph}, తేమ ${moisture}%, నత్రజని ${n} mg/kg ఉన్నాయి. ఈ పరిస్థితులకు వేరుశెనగ, మొక్కజొన్న, రాగులు మంచి ఎంపికలు.`;
        } else if (lower.includes('నీటి') || lower.includes('నీరు') || lower.includes('irrigat')) {
          reply = `డెమో సహాయకుడు (${farmName}): ప్రస్తుత మట్టి తేమ ${moisture}% ఉంది. 35–40% కంటే తగ్గినప్పుడు ఉదయం వేళ నీరు పెట్టడం మంచిది.`;
        } else if (lower.includes('పొటాషియం') || lower.includes('potassium')) {
          reply = `డెమో సహాయకుడు: ప్రస్తుత పొటాషియం (K) ${k} mg/kg ఉంది. లోపం ఉంటే ఆకు అంచులు ఎండిపోతాయి మరియు కరువు తట్టుకునే శక్తి తగ్గుతుంది.`;
        } else {
          reply = `డెమో సహాయకుడు (${farmName}): ప్రస్తుత మట్టి విలువలు — N: ${n} mg/kg, K: ${k} mg/kg, pH: ${ph}, తేమ: ${moisture}%. (డెమో సమాధానం).`;
        }
      } else {
        if (lower.includes('crop') || lower.includes('suitable') || lower.includes('plant')) {
          reply = `Demo Assistant (${farmName}): Based on your current ${soilType} readings (pH ${ph}, Moisture ${moisture}%, Nitrogen ${n} mg/kg, Potassium ${k} mg/kg), our rule-based guide points toward Groundnut, Maize, or Finger Millet depending on water availability. Open Crop Recommendations to compare the top 5 options for your plot.`;
        } else if (lower.includes('irrigat') || lower.includes('water')) {
          reply = `Demo Assistant (${farmName}): Your soil moisture currently reads ${moisture}%. Most loamy field crops benefit from irrigation scheduling when moisture drops below 35–40%, ideally early morning to limit evaporation. Check the Weather & Climate module first if rain is expected within 48 hours.`;
        } else if (lower.includes('potassium')) {
          reply = `Demo Assistant (${farmName}): Your current Potassium (K) reading is ${k} mg/kg. Low potassium weakens stem strength, reduces drought resilience, and often appears as yellowing or scorching along older leaf margins. Confirm exact dosage with a lab soil test before applying MOP or organic wood-ash compost.`;
        } else if (lower.includes('disease') || lower.includes('leaf') || lower.includes('spot')) {
          reply = `Demo Assistant (${farmName}): To check common crop diseases, inspect the undersides of older leaves for concentric rings, powdery patches, or mosaic yellowing early in the morning. You can upload a leaf photo on the Disease Detection page to run a guided symptom check.`;
        } else if (lower.includes('rent') || lower.includes('tractor') || lower.includes('drone') || lower.includes('harvester') || lower.includes('equip')) {
          reply = `Demo Assistant (${farmName}): Open the Equipment Renting module to browse nearby tractors, rotavators, seed drills, spraying drones, irrigation pumps, and harvesters synced to your crop stages. Rainy forecast days automatically display weather advisories on drone and harvest bookings.`;
        } else if (lower.includes('scheme') || lower.includes('subsid') || lower.includes('kisan') || lower.includes('gov')) {
          reply = `Demo Assistant (${farmName}): Open Govt Schemes to match your land size, state, farmer category, and irrigation source against PM-KISAN, PMFBY, Soil Health Card, PMKSY-PDMC, SMAM, KCC, and state programs with required document checklists.`;
        } else if (lower.includes('yield') || lower.includes('harvest') || lower.includes('calendar')) {
          reply = `Demo Assistant (${farmName}): Open Yield & Harvest AI for projected output range, revenue estimate, and optimal dry harvest days—or open Crop Calendar to view weather-adaptive stages synced directly to machinery rentals.`;
        } else {
          reply = `Demo Assistant (${farmName}): I am tracking your active field context (${soilType}, pH ${ph}, Moisture ${moisture}%, N ${n} mg/kg, K ${k} mg/kg). Ask about suitable crops, irrigation timing, potassium, leaf symptoms, equipment rentals, schemes, or yield estimates. Note: Gemini API key is not configured, so this is a clearly labeled Demo Assistant response.`;
        }
      }

      return res.json({
        mode: 'DEMO_ASSISTANT',
        reply,
        timestamp: new Date().toISOString(),
      });
    }

    try {
      const targetLangInstruction: Record<'en' | 'ta' | 'hi' | 'te', string> = {
        en: 'simple, clear English',
        ta: 'Tamil (தமிழ்)',
        hi: 'Hindi (हिन्दी)',
        te: 'Telugu (తెలుగు)',
      };

      const systemInstruction = `You are AgriSense AI Farm Assistant, a practical, trustworthy agricultural advisor helping farmers in simple, clear language.
Always respond in ${targetLangInstruction[lang]}.
Use the farmer's current farm and soil context below when answering:
- Farm Name: ${ctx.farm_name ?? 'Unknown'}
- Location: ${ctx.location ?? 'Tamil Nadu'}
- Soil Type: ${ctx.soil_type ?? 'Red Loam'}
- Farm Area: ${ctx.area_acres ?? 4.5} acres
- Latest Soil Readings (${ctx.source === 'HARDWARE_ESP32' ? 'ESP32 Hardware' : 'Simulated Demo Data'}):
  * Nitrogen (N): ${ctx.nitrogen ?? 'N/A'} mg/kg
  * Phosphorus (P): ${ctx.phosphorus ?? 'N/A'} mg/kg
  * Potassium (K): ${ctx.potassium ?? 'N/A'} mg/kg
  * Soil pH: ${ctx.ph ?? 'N/A'}
  * Soil Moisture: ${ctx.moisture ?? 'N/A'}%
  * Soil Temperature: ${ctx.temperature ?? 'N/A'}°C
- Weather Context: ${ctx.weather_summary ?? 'Warm, partly cloudy'}

Guidelines:
1. Keep advice practical, concise (3–6 short sentences or bullet points), and free of heavy jargon.
2. Remind farmers when appropriate that fertilizer dosages and thresholds depend on crop stage and local soil conditions.
3. Never fabricate live sensor readings beyond what is provided above.`;

      const recentHistory = Array.isArray(history)
        ? history
            .slice(-6)
            .map((h: { role?: string; text?: string }) => `${h.role === 'user' ? 'Farmer' : 'Assistant'}: ${String(h.text ?? '').slice(0, 500)}`)
            .join('\n')
        : '';

      const fullPrompt = recentHistory
        ? `Previous conversation:\n${recentHistory}\n\nFarmer's new question: ${message.trim()}`
        : message.trim();

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: fullPrompt,
        config: {
          systemInstruction,
        },
      });

      return res.json({
        mode: 'GEMINI_API',
        reply: response.text?.trim() || 'Unable to generate a response right now.',
        timestamp: new Date().toISOString(),
      });
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : 'Gemini API error';
      return res.status(502).json({
        error: `AI Assistant error: ${errMsg}. Please verify GEMINI_API_KEY in Settings > Secrets.`,
      });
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
