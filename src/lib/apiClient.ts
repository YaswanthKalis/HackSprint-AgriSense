import type { DiseaseResult, ForecastDay, Language } from '../types/agrisense';

export async function parseJsonSafe<T = any>(res: Response): Promise<T | null> {
  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    return null;
  }
  try {
    const text = await res.text();
    if (!text.trim()) return null;
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

function mapWmoCodeToCondition(code: number): {
  condition: ForecastDay['condition'];
  condition_ta: string;
} {
  if (code === 0 || code === 1) return { condition: 'Sunny', condition_ta: 'வெயில்' };
  if (code === 2) return { condition: 'Partly Cloudy', condition_ta: 'பகுதி மேகமூட்டம்' };
  if (code === 3 || code === 45 || code === 48) return { condition: 'Overcast', condition_ta: 'மேகமூட்டம்' };
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) {
    return code >= 61 || code >= 81
      ? { condition: 'Scattered Showers', condition_ta: 'பரவலான மழை' }
      : { condition: 'Light Rain', condition_ta: 'லேசான மழை' };
  }
  if (code >= 95) return { condition: 'Scattered Showers', condition_ta: 'இடியுடன் மழை' };
  return { condition: 'Partly Cloudy', condition_ta: 'பகுதி மேகமூட்டம்' };
}

const TAMIL_DAYS = ['ஞாயிறு', 'திங்கள்', 'செவ்வாய்', 'புதன்', 'வியாழன்', 'வெள்ளி', 'சனி'];
const SHORT_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export async function fetchWeatherDirect(locationQuery: string): Promise<{
  location: string;
  resolved_name: string;
  source: 'LIVE_OPEN_METEO';
  status: 'loaded';
  updated_at: string;
  temperature: number;
  humidity: number;
  rainfall_probability: number;
  wind_speed: number;
  condition: string;
  condition_ta: string;
  forecast: ForecastDay[];
} | null> {
  const cleaned = locationQuery.trim();
  if (!cleaned) return null;

  const parts = cleaned
    .split(',')
    .map((p) => p.trim())
    .filter((p) => p && p.toUpperCase() !== 'TN' && p.toLowerCase() !== 'india');
  const candidates = Array.from(new Set([cleaned, ...parts]));

  let geo: { lat: number; lon: number; displayName: string } | null = null;
  for (const q of candidates) {
    try {
      const res = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=5&language=en&format=json`
      );
      if (!res.ok) continue;
      const data = await parseJsonSafe<any>(res);
      const results: any[] = Array.isArray(data?.results) ? data.results : [];
      if (results.length === 0) continue;
      const match = results.find((r) => r.country_code === 'IN') ?? results[0];
      geo = {
        lat: Number(match.latitude),
        lon: Number(match.longitude),
        displayName: [match.name, match.admin1, match.country].filter(Boolean).join(', '),
      };
      break;
    } catch {
      continue;
    }
  }

  if (!geo) return null;

  try {
    const wxRes = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${geo.lat}&longitude=${geo.lon}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m,precipitation&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum,wind_speed_10m_max&timezone=auto&forecast_days=7`
    );
    if (!wxRes.ok) return null;
    const wx = await parseJsonSafe<any>(wxRes);
    if (!wx) return null;

    const cur = wx.current ?? {};
    const daily = wx.daily ?? {};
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

    return {
      location: cleaned,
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
    };
  } catch {
    return null;
  }
}

export function buildLocalAssistantReply(
  message: string,
  lang: Language,
  ctx: {
    location?: string;
    has_soil_data?: boolean;
    nitrogen?: number;
    phosphorus?: number;
    potassium?: number;
    ph?: number;
    moisture?: number;
    source_label?: string;
  }
): string {
  const lower = message.toLowerCase();
  const loc = ctx.location || 'your location';
  const hasSoil = Boolean(ctx.has_soil_data);

  if (lang === 'ta') {
    if (lower.includes('பயிர்') || lower.includes('crop') || lower.includes('suitable')) {
      return hasSoil
        ? `${loc} மற்றும் உங்கள் மண் உள்ளீடுகளின் அடிப்படையில் (N:${ctx.nitrogen}, P:${ctx.phosphorus}, K:${ctx.potassium}, pH:${ctx.ph}, ஈரப்பதம்:${ctx.moisture}%), பயிர் பரிந்துரைகள் பக்கத்தில் சிறந்த பயிர்களைப் பார்க்கலாம்.`
        : `சிறந்த பயிர்களைப் பரிந்துரைக்க முதலில் மண் கண்காணிப்பு பக்கத்தில் உங்கள் NPK மற்றும் ஈரப்பத மதிப்புகளை உள்ளிடவும்.`;
    }
    if (lower.includes('நீர்') || lower.includes('irrigat') || lower.includes('water')) {
      return hasSoil
        ? `உங்கள் மண் ஈரப்பதம் ${ctx.moisture}% ஆக உள்ளது. ஈரப்பதம் குறைவாக இருந்தால் காலை அல்லது மாலையில் சொட்டு நீர்ப்பாசனம் செய்யவும்.`
        : `துல்லியமான நீர்ப்பாசன ஆலோசனைக்கு முதலில் உங்கள் மண் ஈரப்பத அளவை உள்ளிடவும்.`;
    }
    return `நான் உங்களுக்கு பயிர் பரிந்துரை, நீர்ப்பாசனம், கருவி வாடகை, சந்தை விலை, அரசு திட்டங்கள் மற்றும் பண்ணை அறிக்கை உருவாக்க உதவ முடியும்.`;
  }
  if (lang === 'hi') {
    return hasSoil
      ? `${loc} के आपके मिट्टी डेटा के आधार पर (N:${ctx.nitrogen}, P:${ctx.phosphorus}, K:${ctx.potassium}, pH:${ctx.ph}, नमी:${ctx.moisture}%), आप फसल सुझाव, सिंचाई, बाजार भाव या रिपोर्ट के बारे में पूछ सकते हैं।`
      : `मैं फसल सुझाव, मौसम, उपकरण किराया, बाजार भाव और रिपोर्ट में मदद कर सकता हूँ। सटीक सुझाव के लिए पहले अपनी मिट्टी के NPK और नमी मान दर्ज करें।`;
  }
  if (lang === 'te') {
    return hasSoil
      ? `${loc} మీ మట్టి డేటా ఆధారంగా (N:${ctx.nitrogen}, P:${ctx.phosphorus}, K:${ctx.potassium}, pH:${ctx.ph}, తేమ:${ctx.moisture}%), పంట సిఫార్సులు, నీటిపారుదల లేదా మార్కెట్ ధరల గురించి అడగండి.`
      : `నేను పంట సిఫార్సులు, వాతావరణం, పరికరాల అద్దె, మార్కెట్ ధరలు మరియు నివేదికలలో సహాయం చేయగలను. ముందుగా మీ మట్టి విలువలను నమోదు చేయండి.`;
  }
  if (lang === 'kn') {
    return `ನಾನು ಬೆಳೆ ಶಿಫಾರಸುಗಳು, ಹವಾಮಾನ, ಉಪಕರಣ ಬಾಡಿಗೆ, ಮಾರುಕಟ್ಟೆ ದರಗಳು ಮತ್ತು ವರದಿಗಳಲ್ಲಿ ಸಹಾಯ ಮಾಡಬಲ್ಲೆ. ನಿಖರ ಸಲಹೆಗಾಗಿ ನಿಮ್ಮ ಮಣ್ಣಿನ NPK ಮತ್ತು ತೇವಾಂಶ ವಿವರಗಳನ್ನು ನಮೂದಿಸಿ.`;
  }
  if (lang === 'ml') {
    return `വിള നിർദ്ദേശങ്ങൾ, കാലാവസ്ഥ, ഉപകരണ വാടക, വിപണി വില, റിപ്പോർട്ടുകൾ എന്നിവയിൽ എനിക്ക് സഹായിക്കാനാകും. കൃത്യമായ നിർദ്ദേശത്തിനായി മണ്ണിന്റെ NPK, ഈർപ്പം എന്നിവ നൽകുക.`;
  }
  if (lower.includes('crop') || lower.includes('suitable') || lower.includes('plant')) {
    return hasSoil
      ? `Based on your recorded soil inputs for ${loc}, open Crop Recommendations to inspect top matches and see the exact parameter-by-parameter reasons.`
      : `Please enter your soil NPK, pH, and moisture values (or start Sensor Simulation) first so I can give tailored crop recommendations for ${loc}.`;
  }
  if (lower.includes('irrigat') || lower.includes('water')) {
    return hasSoil
      ? `Your current ${ctx.source_label || 'recorded'} moisture is ${ctx.moisture}%. Most loamy crops benefit from early-morning root-zone irrigation when moisture falls below 35–40%. Check the live Weather forecast before irrigating.`
      : `No soil moisture reading is recorded yet. Enter your moisture value or enable simulation mode on the Soil Monitoring page first.`;
  }
  if (lower.includes('price') || lower.includes('sell') || lower.includes('market')) {
    return `Open Market Intelligence to compare historical vs current crop prices, inspect trend charts, and view selling window recommendations with market source dates.`;
  }
  return `I can help you check soil readings, fetch live weather for ${loc}, suggest suitable crops, compare crop prices, book farm equipment, and generate farm reports.`;
}

export function buildDemoDiseaseResult(
  lang: Language,
  cropHint: string,
  imagePreview: string
): DiseaseResult {
  return {
    id: `demo-disease-${Date.now()}`,
    image_preview: imagePreview,
    predicted_disease:
      lang === 'ta'
        ? 'ஆரம்பகால இலைப்புள்ளி நோய் (மாதிரி பரிசோதனை)'
        : lang === 'hi'
        ? 'अगेती झुलसा पत्ती धब्बा (डेमो विश्लेषण)'
        : 'Early Blight Leaf Spot (Demo Screening Flow)',
    predicted_disease_ta: 'ஆரம்பகால இலைப்புள்ளி நோய் (மாதிரி பரிசோதனை)',
    crop_affected: cropHint || 'Sample Leaf Specimen',
    severity: 'Moderate',
    confidence: null,
    analysis_mode: 'DEMO_FLOW',
    model_note:
      lang === 'ta'
        ? 'மாதிரி முறை: துல்லியமான தாவர நோய் கண்டறிதலுக்கு KVK ஆய்வு தேவை.'
        : 'Demo Screening Flow: Running offline/static mode without a live vision backend. Verify symptoms with your local KVK officer.',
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
  };
}
