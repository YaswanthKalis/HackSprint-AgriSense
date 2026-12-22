import {
  ActivityLog,
  AlertItem,
  AppPreferences,
  Farm,
  MarketPriceEntry,
  SensorHistoryPoint,
  SensorReading,
  WeatherData,
} from '../types/agrisense';

export const POPULAR_LOCATIONS: Array<{ label: string; district: string; state: string }> = [
  { label: 'Namakkal, Tamil Nadu', district: 'Namakkal', state: 'Tamil Nadu' },
  { label: 'Rasipuram, Namakkal, TN', district: 'Namakkal', state: 'Tamil Nadu' },
  { label: 'Tiruchengode, Namakkal, TN', district: 'Namakkal', state: 'Tamil Nadu' },
  { label: 'Erode, Tamil Nadu', district: 'Erode', state: 'Tamil Nadu' },
  { label: 'Salem, Tamil Nadu', district: 'Salem', state: 'Tamil Nadu' },
  { label: 'Coimbatore, Tamil Nadu', district: 'Coimbatore', state: 'Tamil Nadu' },
  { label: 'Madurai, Tamil Nadu', district: 'Madurai', state: 'Tamil Nadu' },
  { label: 'Karur, Tamil Nadu', district: 'Karur', state: 'Tamil Nadu' },
  { label: 'Tiruchirappalli, Tamil Nadu', district: 'Tiruchirappalli', state: 'Tamil Nadu' },
  { label: 'Dindigul, Tamil Nadu', district: 'Dindigul', state: 'Tamil Nadu' },
];

export const DEFAULT_FARMS: Farm[] = [
  {
    farm_id: 'farm-namakkal-01',
    farmer_name: '',
    farm_name: 'Primary Farm Plot',
    location: '',
    district: 'Namakkal',
    state: 'Tamil Nadu',
    area_acres: 0,
    soil_type: 'Red Loam',
    primary_crops: [],
    device_id: 'AGRI-NODE-01',
    sensor_mode: 'MANUAL_ONLY',
    connection_status: 'MANUAL_READY',
  },
];

export const EMPTY_WEATHER = (farmId: string, location: string): WeatherData => ({
  farm_id: farmId,
  location,
  source: 'UNAVAILABLE',
  status: location.trim() ? 'idle' : 'unavailable',
  error: location.trim()
    ? undefined
    : 'Set your farm location in Profile or Settings to fetch live weather.',
  updated_at: new Date().toISOString(),
  temperature: 0,
  humidity: 0,
  rainfall_probability: 0,
  wind_speed: 0,
  condition: 'Unavailable',
  condition_ta: 'கிடைக்கவில்லை',
  forecast: [],
});

export function generateSimulatedReading(
  farmId: string,
  deviceId: string,
  previous?: SensorReading | null
): SensorReading {
  const base = previous ?? {
    nitrogen: 58,
    phosphorus: 36,
    potassium: 124,
    ph: 6.6,
    moisture: 44,
  };

  const step = (val: number, maxSwing: number, min: number, max: number, decimals = 0) => {
    const drift = (Math.random() - 0.5) * 2 * maxSwing;
    const next = Math.max(min, Math.min(max, val + drift));
    return decimals === 0 ? Math.round(next) : Number(next.toFixed(decimals));
  };

  return {
    id: `sim-${Date.now()}-${Math.floor(Math.random() * 9999)}`,
    device_id: deviceId || 'AGRI-SIM-01',
    farm_id: farmId,
    timestamp: new Date().toISOString(),
    nitrogen: step(base.nitrogen, 7, 18, 160),
    phosphorus: step(base.phosphorus, 4, 12, 95),
    potassium: step(base.potassium, 12, 55, 260),
    ph: step(base.ph, 0.22, 4.8, 8.4, 2),
    moisture: step(base.moisture, 5, 16, 88),
    source: 'SIMULATED',
  };
}

export function generateSimulatedHistory(
  base: SensorReading,
  range: '24h' | '7d' | '30d'
): SensorHistoryPoint[] {
  const count = range === '24h' ? 12 : range === '7d' ? 7 : 10;
  const points: SensorHistoryPoint[] = [];
  const now = Date.now();

  for (let i = count - 1; i >= 0; i--) {
    const offsetMs =
      range === '24h'
        ? i * 2 * 60 * 60 * 1000
        : range === '7d'
        ? i * 24 * 60 * 60 * 1000
        : i * 3 * 24 * 60 * 60 * 1000;
    const d = new Date(now - offsetMs);
    const wave = Math.sin(i * 0.75);
    const cosWave = Math.cos(i * 0.55);

    const label =
      range === '24h'
        ? d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        : d.toLocaleDateString([], { month: 'short', day: 'numeric' });

    points.push({
      label,
      timestamp: d.toISOString(),
      nitrogen: Math.max(15, Math.round(base.nitrogen + wave * 6)),
      phosphorus: Math.max(12, Math.round(base.phosphorus + cosWave * 4)),
      potassium: Math.max(40, Math.round(base.potassium + wave * 11)),
      ph: Number(Math.max(4.8, Math.min(8.6, base.ph + cosWave * 0.18)).toFixed(2)),
      moisture: Math.max(15, Math.min(95, Math.round(base.moisture + wave * 5 + (i > 4 ? 2 : 0)))),
      source: base.source,
    });
  }

  return points;
}

const REFERENCE_DATE = new Date().toISOString().slice(0, 10);

export const REFERENCE_MARKET_PRICES: MarketPriceEntry[] = [
  {
    id: 'mkt-1',
    crop_name: 'Groundnut',
    crop_name_ta: 'நிலக்கடலை',
    variety: 'TMV-7 Pod',
    market_name: 'Namakkal Regulated Market',
    district: 'Namakkal',
    latest_price_quintal: 6480,
    previous_price_quintal: 6210,
    change_percent: 4.3,
    arrival_tonnes: 52,
    updated_at: `${REFERENCE_DATE} (Reference Dataset)`,
    price_date: REFERENCE_DATE,
    source_label: 'Reference Historical Series (Not Live Mandi Feed)',
    source: 'REFERENCE_SAMPLE',
    history: [
      { month: 'Jul', price_per_quintal: 5840 },
      { month: 'Aug', price_per_quintal: 5950 },
      { month: 'Sep', price_per_quintal: 6080 },
      { month: 'Oct', price_per_quintal: 6150 },
      { month: 'Nov', price_per_quintal: 6210 },
      { month: 'Dec', price_per_quintal: 6480 },
    ],
  },
  {
    id: 'mkt-2',
    crop_name: 'Paddy (Rice)',
    crop_name_ta: 'நெல்',
    variety: 'ADT-45 Fine',
    market_name: 'Namakkal Regulated Market',
    district: 'Namakkal',
    latest_price_quintal: 2360,
    previous_price_quintal: 2310,
    change_percent: 2.2,
    arrival_tonnes: 120,
    updated_at: `${REFERENCE_DATE} (Reference Dataset)`,
    price_date: REFERENCE_DATE,
    source_label: 'Reference Historical Series (Not Live Mandi Feed)',
    source: 'REFERENCE_SAMPLE',
    history: [
      { month: 'Jul', price_per_quintal: 2180 },
      { month: 'Aug', price_per_quintal: 2210 },
      { month: 'Sep', price_per_quintal: 2240 },
      { month: 'Oct', price_per_quintal: 2290 },
      { month: 'Nov', price_per_quintal: 2310 },
      { month: 'Dec', price_per_quintal: 2360 },
    ],
  },
  {
    id: 'mkt-3',
    crop_name: 'Maize',
    crop_name_ta: 'மக்காச்சோளம்',
    variety: 'Hybrid Yellow',
    market_name: 'Salem Farmers Market',
    district: 'Salem',
    latest_price_quintal: 2240,
    previous_price_quintal: 2295,
    change_percent: -2.4,
    arrival_tonnes: 92,
    updated_at: `${REFERENCE_DATE} (Reference Dataset)`,
    price_date: REFERENCE_DATE,
    source_label: 'Reference Historical Series (Not Live Mandi Feed)',
    source: 'REFERENCE_SAMPLE',
    history: [
      { month: 'Jul', price_per_quintal: 2150 },
      { month: 'Aug', price_per_quintal: 2260 },
      { month: 'Sep', price_per_quintal: 2360 },
      { month: 'Oct', price_per_quintal: 2310 },
      { month: 'Nov', price_per_quintal: 2295 },
      { month: 'Dec', price_per_quintal: 2240 },
    ],
  },
  {
    id: 'mkt-4',
    crop_name: 'Cotton',
    crop_name_ta: 'பருத்தி',
    variety: 'MCU-5 Long Staple',
    market_name: 'Tiruchengode Market Yard',
    district: 'Namakkal',
    latest_price_quintal: 7210,
    previous_price_quintal: 6990,
    change_percent: 3.1,
    arrival_tonnes: 58,
    updated_at: `${REFERENCE_DATE} (Reference Dataset)`,
    price_date: REFERENCE_DATE,
    source_label: 'Reference Historical Series (Not Live Mandi Feed)',
    source: 'REFERENCE_SAMPLE',
    history: [
      { month: 'Jul', price_per_quintal: 6680 },
      { month: 'Aug', price_per_quintal: 6790 },
      { month: 'Sep', price_per_quintal: 6850 },
      { month: 'Oct', price_per_quintal: 6910 },
      { month: 'Nov', price_per_quintal: 6990 },
      { month: 'Dec', price_per_quintal: 7210 },
    ],
  },
  {
    id: 'mkt-5',
    crop_name: 'Turmeric',
    crop_name_ta: 'மஞ்சள்',
    variety: 'Erode Finger Bulb',
    market_name: 'Erode Regulated Market',
    district: 'Erode',
    latest_price_quintal: 14250,
    previous_price_quintal: 13800,
    change_percent: 3.3,
    arrival_tonnes: 38,
    updated_at: `${REFERENCE_DATE} (Reference Dataset)`,
    price_date: REFERENCE_DATE,
    source_label: 'Reference Historical Series (Not Live Mandi Feed)',
    source: 'REFERENCE_SAMPLE',
    history: [
      { month: 'Jul', price_per_quintal: 12600 },
      { month: 'Aug', price_per_quintal: 12950 },
      { month: 'Sep', price_per_quintal: 13200 },
      { month: 'Oct', price_per_quintal: 13540 },
      { month: 'Nov', price_per_quintal: 13800 },
      { month: 'Dec', price_per_quintal: 14250 },
    ],
  },
  {
    id: 'mkt-6',
    crop_name: 'Finger Millet (Ragi)',
    crop_name_ta: 'கேழ்வரகு (ராகி)',
    variety: 'CO-14 Red',
    market_name: 'Coimbatore Grain Yard',
    district: 'Coimbatore',
    latest_price_quintal: 3890,
    previous_price_quintal: 3820,
    change_percent: 1.8,
    arrival_tonnes: 27,
    updated_at: `${REFERENCE_DATE} (Reference Dataset)`,
    price_date: REFERENCE_DATE,
    source_label: 'Reference Historical Series (Not Live Mandi Feed)',
    source: 'REFERENCE_SAMPLE',
    history: [
      { month: 'Jul', price_per_quintal: 3560 },
      { month: 'Aug', price_per_quintal: 3640 },
      { month: 'Sep', price_per_quintal: 3710 },
      { month: 'Oct', price_per_quintal: 3780 },
      { month: 'Nov', price_per_quintal: 3820 },
      { month: 'Dec', price_per_quintal: 3890 },
    ],
  },
  {
    id: 'mkt-7',
    crop_name: 'Black Gram',
    crop_name_ta: 'உளுந்து',
    variety: 'VBN-8 FAQ',
    market_name: 'Namakkal Regulated Market',
    district: 'Namakkal',
    latest_price_quintal: 7650,
    previous_price_quintal: 7740,
    change_percent: -1.2,
    arrival_tonnes: 31,
    updated_at: `${REFERENCE_DATE} (Reference Dataset)`,
    price_date: REFERENCE_DATE,
    source_label: 'Reference Historical Series (Not Live Mandi Feed)',
    source: 'REFERENCE_SAMPLE',
    history: [
      { month: 'Jul', price_per_quintal: 7400 },
      { month: 'Aug', price_per_quintal: 7520 },
      { month: 'Sep', price_per_quintal: 7690 },
      { month: 'Oct', price_per_quintal: 7810 },
      { month: 'Nov', price_per_quintal: 7740 },
      { month: 'Dec', price_per_quintal: 7650 },
    ],
  },
  {
    id: 'mkt-8',
    crop_name: 'Sorghum (Jowar)',
    crop_name_ta: 'சோளம்',
    variety: 'CO-30 White',
    market_name: 'Rasipuram Agri Yard',
    district: 'Namakkal',
    latest_price_quintal: 3120,
    previous_price_quintal: 3060,
    change_percent: 2.0,
    arrival_tonnes: 41,
    updated_at: `${REFERENCE_DATE} (Reference Dataset)`,
    price_date: REFERENCE_DATE,
    source_label: 'Reference Historical Series (Not Live Mandi Feed)',
    source: 'REFERENCE_SAMPLE',
    history: [
      { month: 'Jul', price_per_quintal: 2880 },
      { month: 'Aug', price_per_quintal: 2920 },
      { month: 'Sep', price_per_quintal: 2990 },
      { month: 'Oct', price_per_quintal: 3010 },
      { month: 'Nov', price_per_quintal: 3060 },
      { month: 'Dec', price_per_quintal: 3120 },
    ],
  },
];

// Keep alias so any search/reference finds clean data
export const DEMO_MARKET_PRICES = REFERENCE_MARKET_PRICES;

export const DEFAULT_ACTIVITY: ActivityLog[] = [];

export const DEFAULT_PREFERENCES: AppPreferences = {
  language: 'en',
  theme: 'light',
  temperatureUnit: 'C',
  areaUnit: 'acres',
  moistureAlertThreshold: 40,
  enableWeatherAlerts: true,
  enableSoilAlerts: true,
  voiceReplyEnabled: true,
};

export function sourceLabelForReading(source: SensorReading['source']): {
  label: string;
  label_ta: string;
  tone: 'manual' | 'simulated' | 'hardware' | 'ocr';
} {
  switch (source) {
    case 'MANUAL':
      return { label: 'Manually Entered', label_ta: 'கைமுறை உள்ளீடு', tone: 'manual' };
    case 'SIMULATED':
      return { label: 'Simulated Sensor', label_ta: 'மாதிரி சென்சார்', tone: 'simulated' };
    case 'HARDWARE_ESP32':
      return { label: 'Live Sensor Hardware', label_ta: 'நேரடி சென்சார்', tone: 'hardware' };
    case 'OCR_EXTRACTED':
      return { label: 'Lab Report OCR', label_ta: 'மண் அறிக்கை OCR', tone: 'ocr' };
  }
}

export function deriveConditionAlerts(
  reading: SensorReading | null,
  weather: WeatherData,
  prefs: AppPreferences
): AlertItem[] {
  const alerts: AlertItem[] = [];

  if (reading && prefs.enableSoilAlerts) {
    const srcText = sourceLabelForReading(reading.source).label;
    if (reading.moisture < prefs.moistureAlertThreshold) {
      alerts.push({
        id: 'alert-moisture-low',
        severity: reading.moisture < 30 ? 'danger' : 'warning',
        category: 'sensor',
        title: `Soil moisture is below ${prefs.moistureAlertThreshold}%`,
        title_ta: `மண் ஈரப்பதம் ${prefs.moistureAlertThreshold}% கீழ் குறைந்துள்ளது`,
        description: `${srcText} reading is ${reading.moisture}%. Check root-zone moisture before scheduling irrigation.`,
        description_ta: `${reading.moisture}% ஈரப்பதம் (${sourceLabelForReading(reading.source).label_ta}). நீர்ப்பாசனத் தேவையைச் சரிபார்க்கவும்.`,
        target_page: 'soil',
        timestamp: reading.timestamp,
      });
    }

    if (reading.potassium < 110) {
      alerts.push({
        id: 'alert-potassium-low',
        severity: 'warning',
        category: 'sensor',
        title: 'Potassium (K) level requires attention',
        title_ta: 'பொட்டாசியம் (K) அளவைக் கவனிக்கவும்',
        description: `${srcText}: ${reading.potassium} mg/kg. Typical field crops benefit from 110–220 mg/kg depending on crop stage.`,
        description_ta: `தற்போது ${reading.potassium} mg/kg உள்ளது. பயிருக்கு ஏற்ப உர மேலாண்மை தேவைப்படலாம்.`,
        target_page: 'soil',
        timestamp: reading.timestamp,
      });
    }

    if (reading.nitrogen < 35) {
      alerts.push({
        id: 'alert-nitrogen-low',
        severity: 'warning',
        category: 'sensor',
        title: 'Nitrogen (N) level is low',
        title_ta: 'தழைச்சத்து (N) குறைவாக உள்ளது',
        description: `${srcText}: ${reading.nitrogen} mg/kg. Consider balanced nitrogen management based on crop need.`,
        description_ta: `தற்போது ${reading.nitrogen} mg/kg உள்ளது. பயிருக்கு ஏற்ப தழைச்சத்து மேலாண்மை தேவை.`,
        target_page: 'soil',
        timestamp: reading.timestamp,
      });
    }

    if (reading.ph < 5.8) {
      alerts.push({
        id: 'alert-ph-acidic',
        severity: 'info',
        category: 'sensor',
        title: 'Soil pH is slightly acidic',
        title_ta: 'மண் pH சற்று அமிலத்தன்மையுடன் உள்ளது',
        description: `${srcText}: pH ${reading.ph.toFixed(1)}. Suitable for paddy or turmeric; legumes prefer 6.2–7.2.`,
        description_ta: `மண் pH ${reading.ph.toFixed(1)} ஆக உள்ளது. பயிர் பொருத்தத்தைச் சரிபார்க்கவும்.`,
        target_page: 'crops',
        timestamp: reading.timestamp,
      });
    } else if (reading.ph > 7.8) {
      alerts.push({
        id: 'alert-ph-alkaline',
        severity: 'warning',
        category: 'sensor',
        title: 'Soil pH is mildly alkaline',
        title_ta: 'மண் pH சற்று காரத்தன்மையுடன் உள்ளது',
        description: `${srcText}: pH ${reading.ph.toFixed(1)}. Organic compost or gypsum helps buffer alkaline plots.`,
        description_ta: `மண் pH ${reading.ph.toFixed(1)} ஆக உள்ளது. தொழுவுரம் அல்லது ஜிப்சம் உதவும்.`,
        target_page: 'soil',
        timestamp: reading.timestamp,
      });
    }
  }

  if (prefs.enableWeatherAlerts && weather.status === 'loaded') {
    const rainyDay = weather.forecast.find((f) => f.rainfall_probability >= 60);
    if (rainyDay) {
      alerts.push({
        id: `alert-weather-rain-${rainyDay.date}`,
        severity: 'info',
        category: 'weather',
        title: `Rain expected on ${rainyDay.day} (${rainyDay.rainfall_probability}%)`,
        title_ta: `${rainyDay.day_ta} அன்று மழை வாய்ப்பு (${rainyDay.rainfall_probability}%)`,
        description: `Live forecast for ${weather.resolved_name || weather.location} shows ~${rainyDay.expected_rain_mm} mm rain. Plan spraying and irrigation accordingly.`,
        description_ta: `${weather.resolved_name || weather.location}: ~${rainyDay.expected_rain_mm} மி.மீ மழை எதிர்பார்க்கப்படுகிறது.`,
        target_page: 'weather',
        timestamp: weather.updated_at,
      });
    }
  }

  return alerts;
}
