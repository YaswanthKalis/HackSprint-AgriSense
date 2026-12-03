export type Language = 'en' | 'ta' | 'hi' | 'te';

export type NavPage =
  | 'overview'
  | 'soil'
  | 'crops'
  | 'weather'
  | 'disease'
  | 'market'
  | 'assistant'
  | 'reports'
  | 'settings';

export type SoilType =
  | 'Red Loam'
  | 'Alluvial Clay Loam'
  | 'Black Cotton Soil'
  | 'Sandy Loam'
  | 'Laterite Loam';

export interface Farm {
  farm_id: string;
  farmer_name: string;
  farm_name: string;
  location: string;
  area_acres: number;
  soil_type: SoilType;
  primary_crops: string[];
  device_id: string;
  sensor_mode: 'DEMO_MODE' | 'LIVE_HARDWARE';
  connection_status: 'SIMULATED_CONNECTED' | 'LIVE_CONNECTED' | 'AWAITING_HARDWARE';
}

export interface SensorReading {
  id: string;
  device_id: string;
  farm_id: string;
  timestamp: string;
  nitrogen: number; // mg/kg
  phosphorus: number; // mg/kg
  potassium: number; // mg/kg
  ph: number;
  moisture: number; // %
  temperature: number; // °C
  source: 'DEMO_SIMULATED' | 'HARDWARE_ESP32';
}

export interface SensorHistoryPoint {
  label: string;
  timestamp: string;
  nitrogen: number;
  phosphorus: number;
  potassium: number;
  ph: number;
  moisture: number;
  temperature: number;
}

export interface CropInputParams {
  nitrogen: number;
  phosphorus: number;
  potassium: number;
  ph: number;
  moisture: number;
  temperature: number;
  humidity: number;
  rainfall: number; // mm/season
  soil_type: SoilType;
  location: string;
}

export interface ParameterMatch {
  parameter: string;
  actualValue: string;
  idealRange: string;
  status: 'optimal' | 'acceptable' | 'outside';
  score: number;
}

export interface CropRecommendation {
  crop_id: string;
  crop_name: string;
  crop_name_ta: string;
  suitability_score: number;
  water_requirement: 'Low' | 'Moderate' | 'High';
  water_requirement_ta: string;
  growing_duration: string;
  growing_duration_ta: string;
  ideal_season: string;
  ideal_season_ta: string;
  suitable_soils: SoilType[];
  image_url: string | null;
  explanation: string;
  explanation_ta: string;
  considerations: string[];
  considerations_ta: string[];
  parameter_matches: ParameterMatch[];
  engine_type: 'RULE_BASED_PROTOTYPE';
  saved_at?: string;
}

export interface ForecastDay {
  day: string;
  day_ta: string;
  date: string;
  condition: 'Sunny' | 'Partly Cloudy' | 'Light Rain' | 'Scattered Showers' | 'Overcast';
  condition_ta: string;
  temp_max: number;
  temp_min: number;
  humidity: number;
  rainfall_probability: number;
  expected_rain_mm: number;
  wind_speed: number;
}

export interface WeatherData {
  farm_id: string;
  location: string;
  source: 'DEMO_DATA' | 'LIVE_API';
  updated_at: string;
  temperature: number;
  humidity: number;
  rainfall_probability: number;
  wind_speed: number;
  condition: string;
  condition_ta: string;
  forecast: ForecastDay[];
}

export interface DiseaseResult {
  id: string;
  image_preview: string;
  predicted_disease: string;
  predicted_disease_ta: string;
  crop_affected: string;
  severity: 'Low' | 'Moderate' | 'High' | 'Healthy / Screening';
  confidence: number | null; // null unless returned by a real calibrated model
  analysis_mode: 'GEMINI_VISION' | 'DEMO_FLOW';
  model_note: string;
  symptoms: string[];
  possible_causes: string[];
  recommendations: string[];
  next_steps: string[];
  analyzed_at: string;
}

export interface MarketTrendPoint {
  month: string;
  price_per_quintal: number;
}

export interface MarketPriceEntry {
  id: string;
  crop_name: string;
  crop_name_ta: string;
  variety: string;
  market_name: string;
  district: string;
  latest_price_quintal: number;
  previous_price_quintal: number;
  change_percent: number;
  arrival_tonnes: number;
  updated_at: string;
  source: 'DEMO_DATA';
  history: MarketTrendPoint[];
}

export interface ActivityLog {
  id: string;
  type: 'sensor' | 'analysis' | 'crop' | 'weather' | 'irrigation';
  title: string;
  title_ta: string;
  detail: string;
  detail_ta: string;
  timestamp: string;
}

export interface AlertItem {
  id: string;
  severity: 'info' | 'warning' | 'danger';
  title: string;
  title_ta: string;
  description: string;
  description_ta: string;
  target_page: NavPage;
  timestamp: string;
}

export type ThemeMode = 'light' | 'dark';

export interface UserSession {
  isAuthenticated: boolean;
  mode: 'guest' | 'farmer';
  displayName: string;
  email?: string;
  signedInAt: string;
}

export interface AppPreferences {
  language: Language;
  theme: ThemeMode;
  temperatureUnit: 'C' | 'F';
  areaUnit: 'acres' | 'hectares';
  moistureAlertThreshold: number;
  enableWeatherAlerts: boolean;
  enableSoilAlerts: boolean;
}
