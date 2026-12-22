export type Language = 'en' | 'ta' | 'hi' | 'te' | 'kn' | 'ml';

export type NavPage =
  | 'overview'
  | 'soil'
  | 'crops'
  | 'calendar'
  | 'yield'
  | 'weather'
  | 'disease'
  | 'market'
  | 'schemes'
  | 'equipment'
  | 'forum'
  | 'assistant'
  | 'reports'
  | 'settings';

export type SoilType =
  | 'Red Loam'
  | 'Alluvial Clay Loam'
  | 'Black Cotton Soil'
  | 'Sandy Loam'
  | 'Laterite Loam';

export type ReadingSource = 'MANUAL' | 'SIMULATED' | 'HARDWARE_ESP32' | 'OCR_EXTRACTED';

export interface SimulationLogRecord {
  id?: string;
  farm_id: string;
  event_type:
    | 'SENSOR_TICK'
    | 'AUTO_STREAM_TICK'
    | 'MANUAL_ENTRY'
    | 'HARDWARE_READING'
    | 'YIELD_SIMULATION'
    | 'SOIL_OCR'
    | 'DISEASE_SCREEN'
    | 'VOICE_ACTION';
  title: string;
  payload: Record<string, unknown>;
  created_at?: string;
}

export interface Farm {
  farm_id: string;
  farmer_name: string;
  farm_name: string;
  location: string;
  district?: string;
  state?: string;
  area_acres: number;
  soil_type: SoilType;
  primary_crops: string[];
  device_id: string;
  sensor_mode: 'MANUAL_ONLY' | 'SIMULATION' | 'LIVE_HARDWARE';
  connection_status: 'MANUAL_READY' | 'SIMULATED_CONNECTED' | 'LIVE_CONNECTED' | 'AWAITING_HARDWARE';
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
  source: ReadingSource;
}

export interface SensorHistoryPoint {
  label: string;
  timestamp: string;
  nitrogen: number;
  phosphorus: number;
  potassium: number;
  ph: number;
  moisture: number;
  source?: ReadingSource;
}

export interface CropInputParams {
  nitrogen: number;
  phosphorus: number;
  potassium: number;
  ph: number;
  moisture: number;
  humidity?: number;
  rainfall?: number; // mm/season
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
  resolved_name?: string;
  source: 'LIVE_OPEN_METEO' | 'UNAVAILABLE';
  status: 'idle' | 'loading' | 'loaded' | 'unavailable';
  error?: string;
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
  price_date: string;
  source_label: string;
  source: 'LIVE_API' | 'REFERENCE_SAMPLE' | 'FARMER_ENTRY';
  history: MarketTrendPoint[];
}

export interface ActivityLog {
  id: string;
  type: 'sensor' | 'analysis' | 'crop' | 'weather' | 'irrigation' | 'booking' | 'voice' | 'report' | 'market';
  title: string;
  title_ta: string;
  detail: string;
  detail_ta: string;
  timestamp: string;
}

export interface AlertItem {
  id: string;
  severity: 'info' | 'warning' | 'danger' | 'success';
  category?: 'sensor' | 'weather' | 'booking' | 'report' | 'market' | 'system';
  title: string;
  title_ta: string;
  description: string;
  description_ta: string;
  target_page: NavPage;
  timestamp: string;
  read?: boolean;
}

export type ThemeMode = 'light' | 'dark';

export interface UserSession {
  isAuthenticated: boolean;
  mode: 'guest' | 'farmer';
  displayName: string;
  location?: string;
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
  voiceReplyEnabled: boolean;
}

export type CropStageId =
  | 'land_prep'
  | 'sowing'
  | 'irrigation'
  | 'nutrient'
  | 'disease_watch'
  | 'harvest';

export type EquipmentCategory =
  | 'tractor'
  | 'rotavator'
  | 'seeder'
  | 'sprayer_drone'
  | 'irrigation'
  | 'harvester';

export interface EquipmentListing {
  id: string;
  name: string;
  name_ta: string;
  category: EquipmentCategory;
  stage_tags: CropStageId[];
  district: string;
  town: string;
  distance_km: number;
  owner_name: string;
  owner_verified: boolean;
  phone_masked: string;
  hourly_rate: number;
  daily_rate: number;
  operator_rate_per_day: number;
  operator_included: boolean;
  power_hp?: number;
  specs: string[];
  description: string;
  rating: number;
  trips_completed: number;
  availability_status: 'available' | 'limited' | 'booked';
  image_url: string;
  source: 'DEMO_DATA' | 'USER_LISTED';
  booked_days_offset: number[]; // offsets from today (0..13) that are already booked
}

export interface EquipmentBookingRequest {
  id: string;
  equipment_id: string;
  equipment_name: string;
  owner_name: string;
  district: string;
  start_date: string;
  duration_count: number;
  duration_unit: 'hours' | 'days';
  with_operator: boolean;
  delivery_option: 'pickup' | 'field_delivery';
  estimated_total: number;
  crop_stage: CropStageId;
  notes: string;
  status: 'requested' | 'confirmed_demo' | 'cancelled';
  created_at: string;
}

export type ForumCategory =
  | 'weather'
  | 'crops'
  | 'disease'
  | 'market'
  | 'practices'
  | 'equipment';

export type ForumScope = 'district' | 'state' | 'global';

export interface ForumReply {
  id: string;
  author: string;
  district: string;
  role_tag: 'Farmer' | 'Equipment Owner' | 'Agronomy Student' | 'KVK Volunteer';
  body: string;
  created_at: string;
  helpful_count: number;
  user_marked_helpful?: boolean;
}

export interface ForumPost {
  id: string;
  title: string;
  body: string;
  category: ForumCategory;
  scope: ForumScope;
  state: string;
  district: string;
  crop_tag: string;
  author: string;
  author_initials: string;
  role_tag: 'Farmer' | 'Equipment Owner' | 'Agronomy Student' | 'KVK Volunteer';
  created_at: string;
  helpful_count: number;
  user_marked_helpful?: boolean;
  views: number;
  pinned?: boolean;
  linked_equipment_category?: EquipmentCategory;
  replies: ForumReply[];
}

export interface SchemeProfile {
  state: string;
  land_acres: number;
  farmer_category: 'small_marginal' | 'medium' | 'large' | 'sc_st' | 'women';
  crop_focus: 'food_grains' | 'oilseeds' | 'cotton_commercial' | 'horticulture' | 'mixed';
  irrigation_source: 'rainfed' | 'borewell_drip' | 'canal' | 'tank';
  has_kcc: boolean;
}

export interface GovernmentScheme {
  id: string;
  name: string;
  short_name: string;
  ministry: string;
  category: 'Income Support' | 'Crop Insurance' | 'Irrigation' | 'Soil & Inputs' | 'Mechanization' | 'Credit & Market';
  max_benefit_summary: string;
  description: string;
  official_portal_url: string;
  documents: string[];
  next_steps: string[];
  all_states: boolean;
  states?: string[];
  max_land_acres?: number;
  preferred_categories: Array<SchemeProfile['farmer_category']>;
  preferred_irrigation?: Array<SchemeProfile['irrigation_source']>;
  preferred_crops?: Array<SchemeProfile['crop_focus']>;
}

export interface SoilOcrResult {
  id: string;
  filename: string;
  extracted_at: string;
  mode: 'GEMINI_VISION' | 'DEMO_OCR';
  lab_name: string;
  sample_id: string;
  nitrogen: number;
  phosphorus: number;
  potassium: number;
  ph: number;
  moisture: number;
  ec: number;
  organic_carbon: number;
  soil_texture: SoilType;
  confidence_note: string;
  raw_summary: string;
}
