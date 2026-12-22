import { Language, NavPage, SoilType } from '../types/agrisense';

export const LANGUAGE_OPTIONS: { code: Language; label: string; nativeLabel: string }[] = [
  { code: 'en', label: 'English', nativeLabel: 'English' },
  { code: 'ta', label: 'Tamil', nativeLabel: 'தமிழ்' },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी' },
  { code: 'te', label: 'Telugu', nativeLabel: 'తెలుగు' },
];

export const NAV_LABELS: Record<NavPage, Record<Language, string>> = {
  overview: { en: 'Overview', ta: 'முகப்பு', hi: 'सारांश', te: 'అవలోకనం' },
  soil: { en: 'Soil & Lab OCR', ta: 'மண் & அறிக்கை OCR', hi: 'मृदा और OCR', te: 'మట్టి & OCR' },
  crops: { en: 'Crop Recommendations', ta: 'பயிர் பரிந்துரைகள்', hi: 'फसल सुझाव', te: 'పంట సిఫార్సులు' },
  calendar: { en: 'Crop Calendar', ta: 'பயிர் நாட்காட்டி', hi: 'फसल कैलेंडर', te: 'పంట క్యాలెండర్' },
  yield: { en: 'Yield & Harvest AI', ta: 'விளைச்சல் & அறுவடை', hi: 'उपज व कटाई अनुमान', te: 'దిగుబడి & కోత AI' },
  weather: { en: 'Weather & Climate', ta: 'வானிலை மற்றும் காலநிலை', hi: 'मौसम और जलवायु', te: 'వాతావరణం' },
  disease: { en: 'Disease Detection', ta: 'நோய் கண்டறிதல்', hi: 'रोग पहचान', te: 'వ్యాధి నిర్ధారణ' },
  market: { en: 'Market Intelligence', ta: 'சந்தை நிலவரம்', hi: 'बाजार भाव', te: 'మార్కెట్ సమాచారం' },
  schemes: { en: 'Govt Schemes', ta: 'அரசு திட்டங்கள்', hi: 'सरकारी योजनाएं', te: 'ప్రభుత్వ పథకాలు' },
  equipment: { en: 'Equipment Renting', ta: 'கருவி வாடகை', hi: 'उपकरण किराया', te: 'పరికరాల అద్దె' },
  forum: { en: 'Community Forum', ta: 'விவசாயிகள் மன்றம்', hi: 'किसान मंच', te: 'రైతుల వేదిక' },
  assistant: { en: 'AI Farm Assistant', ta: 'AI வேளாண் உதவியாளர்', hi: 'AI कृषि सहायक', te: 'AI వ్యవసాయ సహాయకుడు' },
  reports: { en: 'Reports', ta: 'அறிக்கைகள்', hi: 'रिपोर्ट', te: 'నివేదికలు' },
  settings: { en: 'Settings', ta: 'அமைப்புகள்', hi: 'सेटिंग्स', te: 'సెట్టింగులు' },
};

export const CROP_NAMES_I18N: Record<string, Record<Language, string>> = {
  groundnut: { en: 'Groundnut', ta: 'நிலக்கடலை', hi: 'मूंगफली', te: 'వేరుశెనగ' },
  paddy: { en: 'Paddy (Rice)', ta: 'நெல்', hi: 'धान (चावल)', te: 'వరి' },
  maize: { en: 'Maize', ta: 'மக்காச்சோளம்', hi: 'मक्का', te: 'మొక్కజొన్న' },
  cotton: { en: 'Cotton', ta: 'பருத்தி', hi: 'कपास', te: 'పత్తి' },
  ragi: { en: 'Finger Millet (Ragi)', ta: 'கேழ்வரகு (ராகி)', hi: 'रागी', te: 'రాగులు' },
  blackgram: { en: 'Black Gram', ta: 'உளுந்து', hi: 'उड़द', te: 'మినుములు' },
  sorghum: { en: 'Sorghum (Jowar)', ta: 'சோளம்', hi: 'ज्वार', te: 'జొన్నలు' },
  turmeric: { en: 'Turmeric', ta: 'மஞ்சள்', hi: 'हल्दी', te: 'పసుపు' },
  sugarcane: { en: 'Sugarcane', ta: 'கரும்பு', hi: 'गन्ना', te: 'చెరకు' },
  chickpea: { en: 'Chickpea (Bengal Gram)', ta: 'கொண்டைக்கடலை', hi: 'चना', te: 'శనగలు' },
};

export const SOIL_TYPES_I18N: Record<SoilType, Record<Language, string>> = {
  'Red Loam': { en: 'Red Loam', ta: 'செம்மண்', hi: 'लाल दोमट', te: 'ఎర్ర నేల' },
  'Alluvial Clay Loam': { en: 'Alluvial Clay Loam', ta: 'வண்டல் களிமண்', hi: 'जलोढ़ दोमट', te: 'ఒండ్రు నేల' },
  'Black Cotton Soil': { en: 'Black Cotton Soil', ta: 'கரிசல் மண்', hi: 'काली मिट्टी', te: 'నల్ల రేగడి నేల' },
  'Sandy Loam': { en: 'Sandy Loam', ta: 'மணல் கலந்த செம்மண்', hi: 'बलुई दोमट', te: 'ఇసుక నేల' },
  'Laterite Loam': { en: 'Laterite Loam', ta: 'செம்புரை மண்', hi: 'लैटेराइट मिट्टी', te: 'లాటరైట్ నేల' },
};

export const WATER_REQ_I18N: Record<'Low' | 'Moderate' | 'High', Record<Language, string>> = {
  Low: { en: 'Low water', ta: 'குறைந்த நீர்', hi: 'कम पानी', te: 'తక్కువ నీరు' },
  Moderate: { en: 'Moderate water', ta: 'மிதமான நீர்', hi: 'मध्यम पानी', te: 'మధ్యస్థ నీరు' },
  High: { en: 'High water', ta: 'அதிக நீர்', hi: 'अधिक पानी', te: 'ఎక్కువ నీరు' },
};

export const WEATHER_COND_I18N: Record<string, Record<Language, string>> = {
  Sunny: { en: 'Sunny', ta: 'வெயில்', hi: 'धूप', te: 'ఎండగా ఉంది' },
  'Partly Cloudy': { en: 'Partly Cloudy', ta: 'பகுதி மேகமூட்டம்', hi: 'आंशिक बादल', te: 'పాక్షిక మేఘావృతం' },
  'Light Rain': { en: 'Light Rain', ta: 'லேசான மழை', hi: 'हल्की बारिश', te: 'తేలికపాటి వర్షం' },
  'Scattered Showers': { en: 'Scattered Showers', ta: 'பரவலான மழை', hi: 'छिटपुट बारिश', te: 'చెల్లాచెదురు వర్షాలు' },
  Overcast: { en: 'Overcast', ta: 'மேகமூட்டம்', hi: 'घने बादल', te: 'మబ్బుగా ఉంది' },
};

export interface UiCopyShape {
  tagline: string;
  demoBanner: string;
  goodMorning: string;
  dashboardSubtitle: string;
  searchPlaceholder: string;
  farmLocation: string;
  farmArea: string;
  lastUpdated: string;
  sensorStatus: string;
  simulatedConnected: string;
  hardwareConnected: string;
  soilMoisture: string;
  soilPh: string;
  nitrogen: string;
  phosphorus: string;
  potassium: string;
  soilTemp: string;
  soilHealthSummary: string;
  soilBarsSub: string;
  cropPreviewTitle: string;
  cropPreviewSub: string;
  exploreCrops: string;
  whyThisCrop: string;
  weatherOverview: string;
  weatherDemoSub: string;
  recentActivity: string;
  importantAlerts: string;
  viewAll: string;
  simulateReading: string;
  generateRecommendation: string;
  useSensorReadings: string;
  enterManually: string;
  compareCrops: string;
  saveRecommendation: string;
  saved: string;
  details: string;
  compare: string;
  selected: string;
  downloadReport: string;
  printReport: string;
  generateReport: string;
  saveChanges: string;
  analyzeImage: string;
  uploadAnother: string;
  loadSampleLeaf: string;
  send: string;
  demoDataTag: string;
  ruleBasedTag: string;
  acres: string;
  hectares: string;
  signOutSwitch: string;
  guestViewer: string;
  statusNominal: string;
  statusBelowTarget: string;
  statusBalanced: string;
  statusWatchRange: string;
  statusAdequate: string;
  statusLow: string;
  statusNormal: string;
  statusWarm: string;
  loginTitle: string;
  loginSubtitle: string;
  guestCardTitle: string;
  guestCardDesc: string;
  continueGuestBtn: string;
  orFarmerDivider: string;
  farmerNameLabel: string;
  emailOptionalLabel: string;
  startingPlotLabel: string;
  signInWorkspaceBtn: string;
  loginFootnote: string;
  sensorTrendTitle: string;
  last24h: string;
  last7d: string;
  last30d: string;
  hardwareArchTitle: string;
  soilInterpTitle: string;
  soilInterpNote: string;
  top5CropsTitle: string;
  weeklyForecastTitle: string;
  all7Days: string;
  rainRisk: string;
  sowingWindow: string;
  agriWeatherInsights: string;
  diseaseTitle: string;
  uploadLeafPrompt: string;
  selectLeafBtn: string;
  observedSymptoms: string;
  possibleCauses: string;
  preventiveMeasures: string;
  nextSteps: string;
  marketTitle: string;
  searchCropPlaceholder: string;
  allMarkets: string;
  marketLabel: string;
  priceTrendChartTitle: string;
  assistantTitle: string;
  replyLanguageLabel: string;
  askPlaceholder: string;
  reportTitle: string;
  farmDetailsTitle: string;
  sensorConfigTitle: string;
  preferencesTitle: string;
  languageLabel: string;
  themeModeLabel: string;
}

export const UI_COPY: Record<Language, UiCopyShape> = {
  en: {
    tagline: 'Smarter Farming. Better Harvests.',
    demoBanner: 'DEMO MODE · Simulated ESP32 & Sample Prototype Data',
    goodMorning: 'Good morning, Farmer!',
    dashboardSubtitle: "Here is your farm's current health and agricultural overview.",
    searchPlaceholder: 'Search crops, markets, or tools...',
    farmLocation: 'Farm & Location',
    farmArea: 'Farm Area',
    lastUpdated: 'Last Updated',
    sensorStatus: 'Sensor Status',
    simulatedConnected: 'Simulated ESP32 Active (Demo Mode)',
    hardwareConnected: 'ESP32 Hardware Connected',
    soilMoisture: 'Soil Moisture',
    soilPh: 'Soil pH',
    nitrogen: 'Nitrogen (N)',
    phosphorus: 'Phosphorus (P)',
    potassium: 'Potassium (K)',
    soilTemp: 'Soil Temperature',
    soilHealthSummary: 'Soil Health Summary',
    soilBarsSub: 'Simulated sensor bars · Target bands vary by crop and soil type',
    cropPreviewTitle: 'Top Recommended Crops',
    cropPreviewSub: 'Scored transparently from current farm soil parameters',
    exploreCrops: 'Explore & compare crops',
    whyThisCrop: 'Why this crop?',
    weatherOverview: 'Weather Overview',
    weatherDemoSub: 'Simulated demo weather · Live weather API not connected',
    recentActivity: 'Recent Activity',
    importantAlerts: 'Important Alerts',
    viewAll: 'View module',
    simulateReading: 'Simulate New Sensor Reading',
    generateRecommendation: 'Generate Recommendation',
    useSensorReadings: 'Use Latest Soil Sensor Readings',
    enterManually: 'Enter Soil Details Manually',
    compareCrops: 'Compare Selected',
    saveRecommendation: 'Save Plan',
    saved: 'Saved',
    details: 'Details',
    compare: 'Compare',
    selected: 'Selected',
    downloadReport: 'Download Report',
    printReport: 'Print / Save PDF',
    generateReport: 'Generate Report',
    saveChanges: 'Save Changes',
    analyzeImage: 'Analyze Image',
    uploadAnother: 'Upload Another Image',
    loadSampleLeaf: 'Load Sample Leaf Photo',
    send: 'Send',
    demoDataTag: 'DEMO DATA',
    ruleBasedTag: 'RULE-BASED PROTOTYPE',
    acres: 'acres',
    hectares: 'hectares',
    signOutSwitch: 'Sign Out / Switch Viewer',
    guestViewer: 'Guest Viewer',
    statusNominal: 'Nominal',
    statusBelowTarget: 'Below Target',
    statusBalanced: 'Balanced',
    statusWatchRange: 'Watch Range',
    statusAdequate: 'Adequate',
    statusLow: 'Low',
    statusNormal: 'Normal',
    statusWarm: 'Warm',
    loginTitle: 'Sign in to AgriSense',
    loginSubtitle:
      'Demo viewers can enter immediately in Guest Mode, or sign in with a local farmer profile.',
    guestCardTitle: 'Guest Mode for Demo Viewers',
    guestCardDesc:
      'Instant access to all dashboards, simulated ESP32 sensors, crop scoring, and reports.',
    continueGuestBtn: 'Continue as Guest (Demo Viewer)',
    orFarmerDivider: 'or sign in with farmer profile',
    farmerNameLabel: 'Farmer or Team Name',
    emailOptionalLabel: 'Email (Optional)',
    startingPlotLabel: 'Starting Farm Plot',
    signInWorkspaceBtn: 'Sign In to Farm Workspace',
    loginFootnote:
      'Prototype authentication: session state is stored locally in your browser without external OAuth.',
    sensorTrendTitle: 'Sensor Trend Analytics',
    last24h: 'Last 24 hours',
    last7d: 'Last 7 days',
    last30d: 'Last 30 days',
    hardwareArchTitle: 'IoT Hardware Architecture',
    soilInterpTitle: 'Soil Health Interpretation',
    soilInterpNote:
      'Important note: Agricultural thresholds are not universal. Ideal NPK, pH, and moisture ranges depend on your specific crop, soil texture, and local climate conditions.',
    top5CropsTitle: 'Top 5 Recommended Crops',
    weeklyForecastTitle: 'Weekly Weather Forecast',
    all7Days: 'All 7 Days',
    rainRisk: 'Rain Risk (≥45%)',
    sowingWindow: 'Sowing Window',
    agriWeatherInsights: 'Agricultural Weather Insights',
    diseaseTitle: 'Plant Leaf Disease Detection',
    uploadLeafPrompt: 'Upload a crop leaf photograph',
    selectLeafBtn: 'Select Leaf Image',
    observedSymptoms: 'Observed Symptoms',
    possibleCauses: 'Possible Causes',
    preventiveMeasures: 'Recommended Preventive Measures',
    nextSteps: 'Suggested Next Steps',
    marketTitle: 'Agricultural Market Intelligence',
    searchCropPlaceholder: 'Search by crop or variety...',
    allMarkets: 'All Markets',
    marketLabel: 'Market:',
    priceTrendChartTitle: '6-Month Sample Price Trend Comparison (₹ / Quintal)',
    assistantTitle: 'Multilingual Farmer Assistant',
    replyLanguageLabel: 'Reply language:',
    askPlaceholder: 'Ask a question about your soil, crops, irrigation, or diseases...',
    reportTitle: 'Farm Agricultural Assessment Report',
    farmDetailsTitle: 'Farm Details',
    sensorConfigTitle: 'Sensor Configuration',
    preferencesTitle: 'Display, Theme & Alert Preferences',
    languageLabel: 'Language',
    themeModeLabel: 'Theme Mode',
  },
  ta: {
    tagline: 'அறிவார்ந்த விவசாயம். சிறந்த விளைச்சல்.',
    demoBanner: 'மாதிரி முறை · ESP32 மற்றும் மாதிரித் தரவுகள்',
    goodMorning: 'காலை வணக்கம், விவசாயி!',
    dashboardSubtitle: 'உங்கள் பண்ணையின் தற்போதைய மண் நலம் மற்றும் வேளாண் சுருக்கம் இங்கே.',
    searchPlaceholder: 'பயிர், சந்தை அல்லது கருவிகளைத் தேடுங்கள்...',
    farmLocation: 'பண்ணை & இடம்',
    farmArea: 'பண்ணை பரப்பளவு',
    lastUpdated: 'கடைசி புதுப்பிப்பு',
    sensorStatus: 'சென்சார் நிலை',
    simulatedConnected: 'மாதிரி ESP32 இணைப்பு (Demo Mode)',
    hardwareConnected: 'ESP32 வன்பொருள் இணைக்கப்பட்டது',
    soilMoisture: 'மண் ஈரப்பதம்',
    soilPh: 'மண் pH',
    nitrogen: 'தழைச்சத்து (N)',
    phosphorus: 'மணிச்சத்து (P)',
    potassium: 'சாம்பல் சத்து (K)',
    soilTemp: 'மண் வெப்பநிலை',
    soilHealthSummary: 'மண் ஆரோக்கிய சுருக்கம்',
    soilBarsSub: 'மாதிரி சென்சார் அளவுகள் · பயிர் மற்றும் மண் வகையைப் பொறுத்து இலக்குகள் மாறும்',
    cropPreviewTitle: 'சிறந்த பரிந்துரைக்கப்பட்ட பயிர்கள்',
    cropPreviewSub: 'தற்போதைய மண் அளவுகளின் அடிப்படையில் கணக்கிடப்பட்டது',
    exploreCrops: 'அனைத்தையும் ஒப்பிடு',
    whyThisCrop: 'ஏன் இந்தப் பயிர்?',
    weatherOverview: 'வானிலை சுருக்கம்',
    weatherDemoSub: 'மாதிரி வானிலை தரவு · நேரடி API இணைக்கப்படவில்லை',
    recentActivity: 'சமீபத்திய செயல்பாடுகள்',
    importantAlerts: 'முக்கிய எச்சரிக்கைகள்',
    viewAll: 'விரிவாகப் பார்க்க',
    simulateReading: 'புதிய சென்சார் அளவீட்டை எடு',
    generateRecommendation: 'பரிந்துரையை உருவாக்கு',
    useSensorReadings: 'சமீபத்திய சென்சார் அளவுகளைப் பயன்படுத்து',
    enterManually: 'மண் விவரங்களை கைமுறையாக உள்ளிடவும்',
    compareCrops: 'தேர்ந்தெடுத்தவற்றை ஒப்பிடு',
    saveRecommendation: 'சேமிக்கவும்',
    saved: 'சேமிக்கப்பட்டது',
    details: 'விவரங்கள்',
    compare: 'ஒப்பிடு',
    selected: 'தேர்ந்தெடுக்கப்பட்டது',
    downloadReport: 'அறிக்கையைப் பதிவிறக்கு',
    printReport: 'அச்சிடு / PDF சேமி',
    generateReport: 'அறிக்கையைப் புதுப்பி',
    saveChanges: 'மாற்றங்களைச் சேமி',
    analyzeImage: 'படத்தை ஆய்வு செய்',
    uploadAnother: 'மற்றொரு படத்தை பதிவேற்று',
    loadSampleLeaf: 'மாதிரி இலைப் படத்தை ஏற்று',
    send: 'அனுப்பு',
    demoDataTag: 'மாதிரி தரவு',
    ruleBasedTag: 'விதி-அடிப்படையிலான கணிப்பு',
    acres: 'ஏக்கர்',
    hectares: 'ஹெக்டேர்',
    signOutSwitch: 'வெளியேறு / பயனர் மாற்று',
    guestViewer: 'விருந்தினர் பார்வையாளர்',
    statusNominal: 'சீரானது',
    statusBelowTarget: 'குறைவு',
    statusBalanced: 'சமநிலை',
    statusWatchRange: 'கவனம் தேவை',
    statusAdequate: 'போதுமானது',
    statusLow: 'குறைவு',
    statusNormal: 'சீரானது',
    statusWarm: 'உயர்வு',
    loginTitle: 'AgriSense-இல் நுழையவும்',
    loginSubtitle:
      'மதிப்பாய்வாளர்கள் உடனடியாக விருந்தினர் முறையில் நுழையலாம் அல்லது விவசாயி சுயவிவரத்தை உள்ளிடலாம்.',
    guestCardTitle: 'மதிப்பாய்வாளர்களுக்கான விருந்தினர் முறை',
    guestCardDesc:
      'அனைத்து மண், பயிர், வானிலை மற்றும் அறிக்கை கருவிகளை உடனடியாகப் பார்க்கலாம்.',
    continueGuestBtn: 'விருந்தினராகத் தொடரவும் (Demo Mode)',
    orFarmerDivider: 'அல்லது விவசாயி விவரம் மூலம் நுழையவும்',
    farmerNameLabel: 'விவசாயி / குழுவின் பெயர்',
    emailOptionalLabel: 'மின்னஞ்சல் (விருப்பத்தேர்வு)',
    startingPlotLabel: 'தொடக்கப் பண்ணைத் தொகுதி',
    signInWorkspaceBtn: 'பண்ணை தளத்தில் நுழையவும்',
    loginFootnote:
      'மாதிரி அங்கீகாரம்: வெளிப்புற OAuth இல்லாமல் உங்கள் உலாவியில் உள்ளூரில் சேமிக்கப்படுகிறது.',
    sensorTrendTitle: 'மண் அளவீட்டுப் போக்குகள்',
    last24h: '24 மணி',
    last7d: '7 நாட்கள்',
    last30d: '30 நாட்கள்',
    hardwareArchTitle: 'IoT வன்பொருள் கட்டமைப்பு',
    soilInterpTitle: 'மண் நல விளக்கம்',
    soilInterpNote:
      'குறிப்பு: பரிந்துரைக்கப்படும் மண் அளவுகள் பயிர் வகை, மண் தன்மை மற்றும் உள்ளூர் பருவநிலைக்கு ஏற்ப மாறுபடும்.',
    top5CropsTitle: 'சிறந்த 5 பரிந்துரைக்கப்பட்ட பயிர்கள்',
    weeklyForecastTitle: '7-நாள் வானிலை முன்னறிவிப்பு',
    all7Days: 'அனைத்து 7 நாட்கள்',
    rainRisk: 'மழை வாய்ப்பு (≥45%)',
    sowingWindow: 'விதைப்பு நேரம்',
    agriWeatherInsights: 'வானிலை சார்ந்த வேளாண் ஆலோசனைகள்',
    diseaseTitle: 'தாவர இலை நோய் பரிசோதனை',
    uploadLeafPrompt: 'இலைப் படத்தை இங்கே பதிவேற்றவும்',
    selectLeafBtn: 'கோப்பைத் தேர்ந்தெடு',
    observedSymptoms: 'காணப்படும் அறிகுறிகள்',
    possibleCauses: 'சாத்தியமான காரணங்கள்',
    preventiveMeasures: 'தடுப்பு நடவடிக்கைகள்',
    nextSteps: 'அடுத்த கட்ட நடவடிக்கைகள்',
    marketTitle: 'வேளாண் சந்தை விலை நிலவரம்',
    searchCropPlaceholder: 'பயிர் பெயரால் தேடுக...',
    allMarkets: 'அனைத்து சந்தைகள்',
    marketLabel: 'சந்தை:',
    priceTrendChartTitle: '6-மாத விலை ஒப்பீட்டுப் போக்கு (₹ / குவிண்டால்)',
    assistantTitle: 'பன்மொழி வேளாண் உதவியாளர்',
    replyLanguageLabel: 'மொழி:',
    askPlaceholder: 'மண், பயிர் அல்லது நீர்ப்பாசனம் குறித்து கேளுங்கள்...',
    reportTitle: 'பண்ணை மதிப்பீட்டு அறிக்கை',
    farmDetailsTitle: 'பண்ணை விவரங்கள்',
    sensorConfigTitle: 'ESP32 சென்சார் அமைப்பு',
    preferencesTitle: 'காட்சி, தீம் மற்றும் எச்சரிக்கை விருப்பங்கள்',
    languageLabel: 'மொழி',
    themeModeLabel: 'தீம் முறை',
  },
  hi: {
    tagline: 'स्मार्ट खेती। बेहतर उपज।',
    demoBanner: 'डेमो मोड · सिम्युलेटेड ESP32 और नमूना डेटा',
    goodMorning: 'सुप्रभात, किसान जी!',
    dashboardSubtitle: 'यहाँ आपके खेत की वर्तमान मिट्टी और कृषि स्थिति का सारांश है।',
    searchPlaceholder: 'फसल, मंडी या टूल खोजें...',
    farmLocation: 'खेत और स्थान',
    farmArea: 'खेत का क्षेत्रफल',
    lastUpdated: 'अंतिम अपडेट',
    sensorStatus: 'सेंसर स्थिति',
    simulatedConnected: 'सिम्युलेटेड ESP32 सक्रिय (Demo Mode)',
    hardwareConnected: 'ESP32 हार्डवेयर जुड़ा है',
    soilMoisture: 'मिट्टी की नमी',
    soilPh: 'मिट्टी का pH',
    nitrogen: 'नाइट्रोजन (N)',
    phosphorus: 'फास्फोरस (P)',
    potassium: 'पोटाशियम (K)',
    soilTemp: 'मिट्टी का तापमान',
    soilHealthSummary: 'मृदा स्वास्थ्य सारांश',
    soilBarsSub: 'सिम्युलेटेड सेंसर रीडिंग · आदर्श सीमा फसल और मिट्टी पर निर्भर करती है',
    cropPreviewTitle: 'शीर्ष अनुशंसित फसलें',
    cropPreviewSub: 'वर्तमान खेत की मिट्टी के आधार पर पारदर्शी स्कोरिंग',
    exploreCrops: 'सभी फसलें तुलना करें',
    whyThisCrop: 'यह फसल क्यों?',
    weatherOverview: 'मौसम सारांश',
    weatherDemoSub: 'डेमो मौसम डेटा · लाइव मौसम API जुड़ा नहीं है',
    recentActivity: 'हाल की गतिविधि',
    importantAlerts: 'महत्वपूर्ण अलर्ट',
    viewAll: 'मॉड्यूल देखें',
    simulateReading: 'नई सेंसर रीडिंग लें',
    generateRecommendation: 'सुझाव प्राप्त करें',
    useSensorReadings: 'नवीनतम सेंसर डेटा उपयोग करें',
    enterManually: 'मिट्टी विवरण स्वयं दर्ज करें',
    compareCrops: 'चयनित तुलना करें',
    saveRecommendation: 'योजना सहेजें',
    saved: 'सहेजा गया',
    details: 'विवरण',
    compare: 'तुलना करें',
    selected: 'चयनित',
    downloadReport: 'रिपोर्ट डाउनलोड करें',
    printReport: 'प्रिंट / PDF सहेजें',
    generateReport: 'रिपोर्ट अपडेट करें',
    saveChanges: 'परिवर्तन सहेजें',
    analyzeImage: 'छवि का विश्लेषण करें',
    uploadAnother: 'दूसरी छवि अपलोड करें',
    loadSampleLeaf: 'नमूना पत्ती फोटो लोड करें',
    send: 'भेजें',
    demoDataTag: 'डेमो डेटा',
    ruleBasedTag: 'नियम-आधारित प्रोटोटाइप',
    acres: 'एकड़',
    hectares: 'हेक्टेयर',
    signOutSwitch: 'लॉग आउट / उपयोगकर्ता बदलें',
    guestViewer: 'अतिथि दर्शक',
    statusNominal: 'सामान्य',
    statusBelowTarget: 'लक्ष्य से कम',
    statusBalanced: 'संतुलित',
    statusWatchRange: 'ध्यान दें',
    statusAdequate: 'पर्याप्त',
    statusLow: 'कम',
    statusNormal: 'सामान्य',
    statusWarm: 'गर्म',
    loginTitle: 'AgriSense में प्रवेश करें',
    loginSubtitle:
      'डेमो दर्शक सीधे गेस्ट मोड में प्रवेश कर सकते हैं या किसान प्रोफ़ाइल से लॉग इन कर सकते हैं।',
    guestCardTitle: 'डेमो दर्शकों के लिए गेस्ट मोड',
    guestCardDesc:
      'सभी डैशबोर्ड, सिम्युलेटेड ESP32 सेंसर, फसल सुझाव और रिपोर्ट तक तुरंत पहुँच।',
    continueGuestBtn: 'गेस्ट के रूप में आगे बढ़ें (Demo Mode)',
    orFarmerDivider: 'या किसान प्रोफ़ाइल से साइन इन करें',
    farmerNameLabel: 'किसान या टीम का नाम',
    emailOptionalLabel: 'ईमेल (वैकल्पिक)',
    startingPlotLabel: 'प्रारंभिक खेत ब्लॉक',
    signInWorkspaceBtn: 'फार्म वर्कस्पेस में प्रवेश करें',
    loginFootnote:
      'प्रोटोटाइप प्रमाणीकरण: सत्र विवरण बिना बाहरी OAuth के ब्राउज़र में स्थानीय रूप से सहेजा जाता है।',
    sensorTrendTitle: 'सेंसर रुझान विश्लेषण',
    last24h: 'पिछले 24 घंटे',
    last7d: 'पिछले 7 दिन',
    last30d: 'पिछले 30 दिन',
    hardwareArchTitle: 'IoT हार्डवेयर संरचना',
    soilInterpTitle: 'मृदा स्वास्थ्य व्याख्या',
    soilInterpNote:
      'महत्वपूर्ण नोट: कृषि मानक सभी फसलों के लिए समान नहीं होते। आदर्श NPK, pH और नमी फसल, मिट्टी और स्थानीय जलवायु पर निर्भर करते हैं।',
    top5CropsTitle: 'शीर्ष 5 अनुशंसित फसलें',
    weeklyForecastTitle: 'साप्ताहिक मौसम पूर्वानुमान',
    all7Days: 'सभी 7 दिन',
    rainRisk: 'बारिश जोखिम (≥45%)',
    sowingWindow: 'बुवाई का समय',
    agriWeatherInsights: 'मौसम आधारित कृषि सलाह',
    diseaseTitle: 'पत्ती रोग पहचान',
    uploadLeafPrompt: 'फसल की पत्ती की फोटो अपलोड करें',
    selectLeafBtn: 'फोटो चुनें',
    observedSymptoms: 'दिखने वाले लक्षण',
    possibleCauses: 'संभावित कारण',
    preventiveMeasures: 'रोकथाम के उपाय',
    nextSteps: 'अगले कदम',
    marketTitle: 'कृषि मंडी भाव सूचना',
    searchCropPlaceholder: 'फसल या किस्म से खोजें...',
    allMarkets: 'सभी मंडियाँ',
    marketLabel: 'मंडी:',
    priceTrendChartTitle: '6-माह नमूना भाव तुलना (₹ / क्विंटल)',
    assistantTitle: 'बहुभाषी कृषि सहायक',
    replyLanguageLabel: 'भाषा:',
    askPlaceholder: 'मिट्टी, फसल, सिंचाई या रोग के बारे में पूछें...',
    reportTitle: 'कृषि मूल्यांकन रिपोर्ट',
    farmDetailsTitle: 'खेत का विवरण',
    sensorConfigTitle: 'ESP32 सेंसर सेटिंग',
    preferencesTitle: 'डिस्प्ले, थीम और अलर्ट प्राथमिकताएँ',
    languageLabel: 'भाषा',
    themeModeLabel: 'थीम मोड',
  },
  te: {
    tagline: 'తెలివైన వ్యవసాయం. మెరుగైన దిగుబడి.',
    demoBanner: 'డెమో మోడ్ · అనుకరణ ESP32 & నమూనా డేటా',
    goodMorning: 'శుభోదయం, రైతన్నా!',
    dashboardSubtitle: 'మీ పొలం యొక్క ప్రస్తుత మట్టి ఆరోగ్యం మరియు వ్యవసాయ సమాచారం ఇక్కడ ఉంది.',
    searchPlaceholder: 'పంటలు, మార్కెట్లు లేదా టూల్స్ వెతకండి...',
    farmLocation: 'పొలం & ప్రదేశం',
    farmArea: 'పొలం విస్తీర్ణం',
    lastUpdated: 'చివరి అప్‌డేట్',
    sensorStatus: 'సెన్సార్ స్థితి',
    simulatedConnected: 'అనుకరణ ESP32 సక్రియం (Demo Mode)',
    hardwareConnected: 'ESP32 హార్డ్‌వేర్ కనెక్ట్ అయింది',
    soilMoisture: 'మట్టి తేమ',
    soilPh: 'మట్టి pH',
    nitrogen: 'నత్రజని (N)',
    phosphorus: 'భాస్వరం (P)',
    potassium: 'పొటాషియం (K)',
    soilTemp: 'మట్టి ఉష్ణోగ్రత',
    soilHealthSummary: 'మట్టి ఆరోగ్య సారాంశం',
    soilBarsSub: 'అనుకరణ సెన్సార్ రీడింగ్స్ · లక్ష్య పరిధులు పంట మరియు నేల రకాన్ని బట్టి మారుతాయి',
    cropPreviewTitle: 'ఉత్తమ సిఫార్సు పంటలు',
    cropPreviewSub: 'ప్రస్తుత పొలం మట్టి కొలతల ఆధారంగా లెక్కించబడింది',
    exploreCrops: 'అన్ని పంటలను పోల్చండి',
    whyThisCrop: 'ఈ పంట ఎందుకు?',
    weatherOverview: 'వాతావరణ సారాంశం',
    weatherDemoSub: 'నమూనా వాతావరణ డేటా · లైవ్ API కనెక్ట్ కాలేదు',
    recentActivity: 'ఇటీవలి కార్యకలాపాలు',
    importantAlerts: 'ముఖ్య హెచ్చరికలు',
    viewAll: 'పూర్తిగా చూడండి',
    simulateReading: 'కొత్త సెన్సార్ రీడింగ్ తీసుకోండి',
    generateRecommendation: 'సిఫార్సు పొందండి',
    useSensorReadings: 'తాజా సెన్సార్ రీడింగ్స్ ఉపయోగించండి',
    enterManually: 'మట్టి వివరాలు స్వయంగా నమోదు చేయండి',
    compareCrops: 'ఎంచుకున్నవి పోల్చండి',
    saveRecommendation: 'ప్లాన్ సేవ్ చేయండి',
    saved: 'సేవ్ అయింది',
    details: 'వివరాలు',
    compare: 'పోల్చండి',
    selected: 'ఎంచుకున్నారు',
    downloadReport: 'నివేదిక డౌన్‌లోడ్',
    printReport: 'ప్రింట్ / PDF సేవ్',
    generateReport: 'నివేదిక అప్‌డేట్ చేయండి',
    saveChanges: 'మార్పులు సేవ్ చేయండి',
    analyzeImage: 'చిత్రాన్ని విశ్లేషించండి',
    uploadAnother: 'మరొక చిత్రం అప్‌లోడ్ చేయండి',
    loadSampleLeaf: 'నమూనా ఆకు ఫోటో లోడ్ చేయండి',
    send: 'పంపండి',
    demoDataTag: 'డెమో డేటా',
    ruleBasedTag: 'నియమ-ఆధారిత ప్రోటోటైప్',
    acres: 'ఎకరాలు',
    hectares: 'హెక్టార్లు',
    signOutSwitch: 'సైన్ అవుట్ / వినియోగదారు మార్చండి',
    guestViewer: 'అతిథి వీక్షకుడు',
    statusNominal: 'సాధారణం',
    statusBelowTarget: 'లక్ష్యం కంటే తక్కువ',
    statusBalanced: 'సమతుల్యం',
    statusWatchRange: 'గమనించాలి',
    statusAdequate: 'సరిపడా ఉంది',
    statusLow: 'తక్కువ',
    statusNormal: 'సాధారణం',
    statusWarm: 'వేడిగా ఉంది',
    loginTitle: 'AgriSense లోకి ప్రవేశించండి',
    loginSubtitle:
      'డెమో వీక్షకులు గెస్ట్ మోడ్‌లో వెంటనే ప్రవేశించవచ్చు లేదా రైతు ప్రొఫైల్‌తో సైన్ ఇన్ చేయవచ్చు.',
    guestCardTitle: 'డెమో వీక్షకుల కోసం గెస్ట్ మోడ్',
    guestCardDesc:
      'అన్ని డ్యాష్‌బోర్డ్‌లు, ESP32 సెన్సార్లు, పంట సిఫార్సులు మరియు నివేదికలను వెంటనే చూడండి.',
    continueGuestBtn: 'గెస్ట్‌గా కొనసాగండి (Demo Mode)',
    orFarmerDivider: 'లేదా రైతు ప్రొఫైల్‌తో సైన్ ఇన్ చేయండి',
    farmerNameLabel: 'రైతు లేదా బృందం పేరు',
    emailOptionalLabel: 'ఇమెయిల్ (ఐచ్ఛికం)',
    startingPlotLabel: 'ప్రారంభ పొలం బ్లాక్',
    signInWorkspaceBtn: 'ఫार्म వర్క్‌స్పేస్‌లోకి వెళ్ళండి',
    loginFootnote:
      'ప్రోటోటైప్ ప్రామాణీకరణ: బాహ్య OAuth లేకుండా బ్రౌజర్‌లో స్థానికంగా సేవ్ చేయబడుతుంది.',
    sensorTrendTitle: 'సెన్సార్ ధోరణి విశ్లేషణ',
    last24h: 'గత 24 గంటలు',
    last7d: 'గత 7 రోజులు',
    last30d: 'గత 30 రోజులు',
    hardwareArchTitle: 'IoT హార్డ్‌వేర్ నిర్మాణం',
    soilInterpTitle: 'మట్టి ఆరోగ్య వివరణ',
    soilInterpNote:
      'ముఖ్య గమనిక: వ్యవసాయ పరిమితులు అన్ని పంటలకు ఒకేలా ఉండవు. సరైన NPK, pH మరియు తేమ పంట, నేల మరియు స్థానిక వాతావరణంపై ఆధారపడి ఉంటాయి.',
    top5CropsTitle: 'టాప్ 5 సిఫార్సు పంటలు',
    weeklyForecastTitle: 'వారపు వాతావరణ అంచనా',
    all7Days: 'అన్ని 7 రోజులు',
    rainRisk: 'వర్ష సూచన (≥45%)',
    sowingWindow: 'విత్తే సమయం',
    agriWeatherInsights: 'వాతావరణ ఆధారిత వ్యవసాయ సలహాలు',
    diseaseTitle: 'ఆకు వ్యాధి నిర్ధారణ',
    uploadLeafPrompt: 'పంట ఆకు ఫోటోను అప్‌లోడ్ చేయండి',
    selectLeafBtn: 'ఫోటో ఎంచుకోండి',
    observedSymptoms: 'కనిపించిన లక్షణాలు',
    possibleCauses: 'సંભావ్య కారణాలు',
    preventiveMeasures: 'నివారణ చర్యలు',
    nextSteps: 'తదుపరి చర్యలు',
    marketTitle: 'వ్యవసాయ మార్కెట్ ధరలు',
    searchCropPlaceholder: 'పంట లేదా రకం పేరుతో వెతకండి...',
    allMarkets: 'అన్ని మార్కెట్లు',
    marketLabel: 'మార్కెట్:',
    priceTrendChartTitle: '6-నెలల నమూనా ధరల పోలిక (₹ / క్వింటాల్)',
    assistantTitle: 'బహుభాషా వ్యవసాయ సహాయకుడు',
    replyLanguageLabel: 'భాష:',
    askPlaceholder: 'మట్టి, పంటలు, నీటిపారుదల లేదా వ్యాధుల గురించి అడగండి...',
    reportTitle: 'వ్యవసాయ మూల్యాంకన నివేదిక',
    farmDetailsTitle: 'పొలం వివరాలు',
    sensorConfigTitle: 'ESP32 సెన్సార్ సెట్టింగులు',
    preferencesTitle: 'డిస్ప్లే, థీమ్ & అలర్ట్ ప్రాధాన్యతలు',
    languageLabel: 'భాష',
    themeModeLabel: 'థీమ్ మోడ్',
  },
};
