import {
  CropStageId,
  EquipmentBookingRequest,
  EquipmentCategory,
  EquipmentListing,
  ForumCategory,
  ForumPost,
  GovernmentScheme,
  SchemeProfile,
} from '../types/agrisense';

export const CROP_STAGES_META: Record<
  CropStageId,
  { label: string; label_ta: string; equipmentCategories: EquipmentCategory[]; color: string }
> = {
  land_prep: {
    label: 'Land Preparation',
    label_ta: 'நிலம் தயாரித்தல்',
    equipmentCategories: ['tractor', 'rotavator'],
    color: '#6B7D4F',
  },
  sowing: {
    label: 'Sowing & Planting',
    label_ta: 'விதைப்பு',
    equipmentCategories: ['seeder', 'tractor'],
    color: '#245B36',
  },
  irrigation: {
    label: 'Irrigation',
    label_ta: 'நீர்ப்பாசனம்',
    equipmentCategories: ['irrigation'],
    color: '#2B6E8C',
  },
  nutrient: {
    label: 'Nutrient & Spray Care',
    label_ta: 'ஊட்டச்சத்து & தெளிப்பு',
    equipmentCategories: ['sprayer_drone'],
    color: '#4F7E3D',
  },
  disease_watch: {
    label: 'Disease Monitoring',
    label_ta: 'நோய் கண்காணிப்பு',
    equipmentCategories: ['sprayer_drone'],
    color: '#C78A28',
  },
  harvest: {
    label: 'Harvest & Threshing',
    label_ta: 'அறுவடை',
    equipmentCategories: ['harvester', 'tractor'],
    color: '#B85D3B',
  },
};

export const EQUIPMENT_CATEGORY_LABELS: Record<
  EquipmentCategory,
  { label: string; label_ta: string }
> = {
  tractor: { label: 'Tractors', label_ta: 'டிராக்டர்' },
  rotavator: { label: 'Rotavators & Tillers', label_ta: 'ரோட்டாவேட்டர்' },
  seeder: { label: 'Seed Drills & Planters', label_ta: 'விதைப்புக் கருவி' },
  sprayer_drone: { label: 'Agri Drones & Sprayers', label_ta: 'ட்ரோன் & தெளிப்பான்' },
  irrigation: { label: 'Irrigation Pumps', label_ta: 'நீர்ப்பாசன பம்பு' },
  harvester: { label: 'Harvesters & Threshers', label_ta: 'அறுவடை இயந்திரம்' },
};

export const DEFAULT_EQUIPMENT_LISTINGS: EquipmentListing[] = [
  {
    id: 'eq-tractor-erode-1',
    name: 'Mahindra 575 DI XP Plus (47 HP)',
    name_ta: 'மஹிந்திரா 575 DI XP பிளஸ் (47 HP)',
    category: 'tractor',
    stage_tags: ['land_prep', 'sowing', 'harvest'],
    district: 'Erode',
    town: 'Gobichettipalayam',
    distance_km: 4.2,
    owner_name: 'Senthil Kumar K.',
    owner_verified: true,
    phone_masked: '+91 98422 •••41',
    hourly_rate: 750,
    daily_rate: 4800,
    operator_rate_per_day: 600,
    operator_included: true,
    power_hp: 47,
    specs: ['47 HP 4-Cylinder', '1500 kg Lift', 'Dual Clutch', 'Power Steering'],
    description:
      'Well-maintained utility tractor ideal for red-loam ploughing, ridging, trailer haulage, and turmeric/groundnut field preparation across Gobichettipalayam.',
    rating: 4.8,
    trips_completed: 64,
    availability_status: 'available',
    image_url: '/src/assets/images/equip_tractor.jpg',
    source: 'DEMO_DATA',
    booked_days_offset: [2, 6, 7],
  },
  {
    id: 'eq-rotavator-erode-2',
    name: 'Shaktiman Semi-Champion 6 ft Rotavator',
    name_ta: 'சக்திமான் 6 அடி ரோட்டாவேட்டர்',
    category: 'rotavator',
    stage_tags: ['land_prep'],
    district: 'Erode',
    town: 'Sathyamangalam',
    distance_km: 8.6,
    owner_name: 'Muthusamy Agro Services',
    owner_verified: true,
    phone_masked: '+91 94430 •••19',
    hourly_rate: 520,
    daily_rate: 3100,
    operator_rate_per_day: 500,
    operator_included: false,
    power_hp: 45,
    specs: ['6 ft Working Width', '42 L-Type Blades', 'Heavy Gearbox', 'Tractor Hitch Ready'],
    description:
      'Fast single-pass seedbed preparation for groundnut, maize, and millet plots. Reduces clods cleanly after light showers.',
    rating: 4.7,
    trips_completed: 41,
    availability_status: 'available',
    image_url: '/src/assets/images/equip_rotavator.jpg',
    source: 'DEMO_DATA',
    booked_days_offset: [1, 5],
  },
  {
    id: 'eq-drone-erode-3',
    name: '10L Agri Spraying Drone (DGCA Certified Pilot)',
    name_ta: '10லி வேளாண் தெளிப்பு ட்ரோன்',
    category: 'sprayer_drone',
    stage_tags: ['nutrient', 'disease_watch'],
    district: 'Erode',
    town: 'Perundurai',
    distance_km: 11.4,
    owner_name: 'Kongu Precision AeroFarm',
    owner_verified: true,
    phone_masked: '+91 97901 •••88',
    hourly_rate: 950,
    daily_rate: 5500,
    operator_rate_per_day: 0,
    operator_included: true,
    specs: ['10 L Tank Capacity', '1 Acre / 7 Mins', 'RTK GPS Path', 'Licensed Pilot Included'],
    description:
      'Targeted foliar nutrient and fungicide spraying with 90% less water use. Automatically scheduled outside high-wind (>15 km/h) or rain windows.',
    rating: 4.9,
    trips_completed: 118,
    availability_status: 'available',
    image_url: '/src/assets/images/equip_drone.jpg',
    source: 'DEMO_DATA',
    booked_days_offset: [1, 2, 8],
  },
  {
    id: 'eq-harvester-thanjavur-4',
    name: 'Kubota DC-68G Tracked Combine Harvester',
    name_ta: 'குபோட்டா DC-68G அறுவடை இயந்திரம்',
    category: 'harvester',
    stage_tags: ['harvest'],
    district: 'Thanjavur',
    town: 'Papanasam',
    distance_km: 5.1,
    owner_name: 'Kaveri Custom Hiring Centre',
    owner_verified: true,
    phone_masked: '+91 98431 •••62',
    hourly_rate: 2200,
    daily_rate: 14500,
    operator_rate_per_day: 0,
    operator_included: true,
    power_hp: 68,
    specs: ['Rubber Crawler Track', 'Wet-Field Capable', '1.98 m Cut Width', 'Operator + Helper'],
    description:
      'Low grain-loss paddy harvesting ideal for Kaveri delta alluvial clay fields, even under mildly damp field conditions.',
    rating: 4.9,
    trips_completed: 92,
    availability_status: 'limited',
    image_url: '/src/assets/images/equip_harvester.jpg',
    source: 'DEMO_DATA',
    booked_days_offset: [0, 1, 4, 5, 9],
  },
  {
    id: 'eq-seeder-madurai-5',
    name: '9-Tyne Precision Seed-cum-Fertilizer Drill',
    name_ta: '9-வரிசை துல்லிய விதைப்புக் கருவி',
    category: 'seeder',
    stage_tags: ['sowing'],
    district: 'Madurai',
    town: 'Melur',
    distance_km: 6.3,
    owner_name: 'Vaigai Farmers Producer Co.',
    owner_verified: true,
    phone_masked: '+91 96290 •••54',
    hourly_rate: 480,
    daily_rate: 2800,
    operator_rate_per_day: 450,
    operator_included: false,
    specs: ['9 Adjustable Rows', 'Dual Seed + Basal NPK Box', 'Suitable for Groundnut / Maize / Cotton'],
    description:
      'Uniform row spacing and depth placement cuts seed waste by 18–22% and places basal fertilizer directly beneath the seed zone.',
    rating: 4.6,
    trips_completed: 37,
    availability_status: 'available',
    image_url: '/src/assets/images/equip_seeddrill.jpg',
    source: 'DEMO_DATA',
    booked_days_offset: [3, 10],
  },
  {
    id: 'eq-pump-madurai-6',
    name: '5 HP Portable Solar Irrigation Pump Set',
    name_ta: '5 HP நடமாடும் சூரிய நீர் பம்பு',
    category: 'irrigation',
    stage_tags: ['irrigation'],
    district: 'Madurai',
    town: 'Thirumangalam',
    distance_km: 14.0,
    owner_name: 'Pandiya Green Energy Rentals',
    owner_verified: false,
    phone_masked: '+91 99442 •••07',
    hourly_rate: 260,
    daily_rate: 1400,
    operator_rate_per_day: 300,
    operator_included: false,
    specs: ['5 HP DC Brushless', 'Zero Diesel Cost', 'Drip / Sprinkler Compatible', 'Quick-Couple Hose'],
    description:
      'Clean daytime pumping unit for dryland parcels needing supplemental morning irrigation when soil moisture drops below 40%.',
    rating: 4.5,
    trips_completed: 29,
    availability_status: 'available',
    image_url: '/src/assets/images/equip_pump.jpg',
    source: 'DEMO_DATA',
    booked_days_offset: [4, 11],
  },
  {
    id: 'eq-tractor-thanjavur-7',
    name: 'John Deere 5050D 4WD Tractor (50 HP)',
    name_ta: 'ஜான் டீர் 5050D 4WD டிராக்டர்',
    category: 'tractor',
    stage_tags: ['land_prep', 'sowing', 'harvest'],
    district: 'Thanjavur',
    town: 'Kumbakonam',
    distance_km: 12.8,
    owner_name: 'Delta Mechanization Hub',
    owner_verified: true,
    phone_masked: '+91 94421 •••73',
    hourly_rate: 880,
    daily_rate: 5400,
    operator_rate_per_day: 650,
    operator_included: true,
    power_hp: 50,
    specs: ['50 HP 4WD', '1600 kg Lift', 'Wetland Cage Wheel Option', 'Hydraulic PTO'],
    description:
      'High-torque 4WD tractor built for wetland puddling, deep tillage, and heavy grain trolley transport.',
    rating: 4.8,
    trips_completed: 77,
    availability_status: 'available',
    image_url: '/src/assets/images/equip_tractor.jpg',
    source: 'DEMO_DATA',
    booked_days_offset: [2, 3, 9],
  },
  {
    id: 'eq-drone-coimbatore-8',
    name: '16L Heavy-Duty Bio-Sprayer Drone',
    name_ta: '16லி பயோ-தெளிப்பு ட்ரோன்',
    category: 'sprayer_drone',
    stage_tags: ['nutrient', 'disease_watch'],
    district: 'Coimbatore',
    town: 'Pollachi',
    distance_km: 19.5,
    owner_name: 'Western Ghats AgroTech',
    owner_verified: true,
    phone_masked: '+91 98940 •••32',
    hourly_rate: 1150,
    daily_rate: 6900,
    operator_rate_per_day: 0,
    operator_included: true,
    specs: ['16 L Tank', 'Obstacle Radar', 'Neem / Micronutrient Ready', 'Night LED'],
    description:
      'Suited for larger maize, cotton, and orchard blocks needing rapid preventive spraying ahead of humid weather spells.',
    rating: 4.8,
    trips_completed: 53,
    availability_status: 'booked',
    image_url: '/src/assets/images/equip_drone.jpg',
    source: 'DEMO_DATA',
    booked_days_offset: [0, 1, 2, 3, 4],
  },
];

export const DEFAULT_BOOKING_REQUESTS: EquipmentBookingRequest[] = [
  {
    id: 'req-demo-101',
    equipment_id: 'eq-drone-erode-3',
    equipment_name: '10L Agri Spraying Drone (DGCA Certified Pilot)',
    owner_name: 'Kongu Precision AeroFarm',
    district: 'Erode',
    start_date: new Date(Date.now() + 4 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
    duration_count: 2,
    duration_unit: 'hours',
    with_operator: true,
    delivery_option: 'field_delivery',
    estimated_total: 1900,
    crop_stage: 'nutrient',
    notes: 'Waiting for Saturday clear window after expected Thu-Fri rain.',
    status: 'confirmed_demo',
    created_at: new Date(Date.now() - 20 * 60 * 60 * 1000).toISOString(),
  },
];

export const FORUM_CATEGORIES_META: Record<
  ForumCategory,
  { label: string; label_ta: string }
> = {
  weather: { label: 'Local Weather', label_ta: 'உள்ளூர் வானிலை' },
  crops: { label: 'Crop Problems', label_ta: 'பயிர் பிரச்சனைகள்' },
  disease: { label: 'Disease Experiences', label_ta: 'நோய் அனுபவங்கள்' },
  market: { label: 'Market Conditions', label_ta: 'சந்தை நிலவரம்' },
  practices: { label: 'Farming Practices', label_ta: 'விவசாய முறைகள்' },
  equipment: { label: 'Equipment Availability', label_ta: 'கருவி கிடைப்புத்தன்மை' },
};

export const DEFAULT_FORUM_POSTS: ForumPost[] = [
  {
    id: 'post-1',
    title: 'Delaying Thursday irrigation in Gobichettipalayam ahead of expected showers?',
    body: 'Weather outlook shows light rain (~14 mm) around Thursday and Friday in Erode belt. My groundnut plot moisture is at 36% right now. Are neighboring farmers holding drip irrigation until Friday evening or giving a light 20-minute cycle tomorrow morning?',
    category: 'weather',
    scope: 'district',
    state: 'Tamil Nadu',
    district: 'Erode',
    crop_tag: 'Groundnut',
    author: 'Ramesh Natarajan',
    author_initials: 'RN',
    role_tag: 'Farmer',
    created_at: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
    helpful_count: 14,
    views: 87,
    pinned: true,
    replies: [
      {
        id: 'rep-1',
        author: 'Kavitha M.',
        district: 'Erode',
        role_tag: 'Farmer',
        body: 'In our 3-acre red loam plot we paused foliar spray and are holding irrigation for 48 hours. If Thursday evening stays dry by 6 PM, we will run a short root-zone cycle.',
        created_at: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
        helpful_count: 6,
      },
      {
        id: 'rep-2',
        author: 'Senthil Kumar K.',
        district: 'Erode',
        role_tag: 'Equipment Owner',
        body: 'Good call waiting — our spraying drone bookings for Thu morning are all shifting to Saturday morning to avoid chemical wash-off.',
        created_at: new Date(Date.now() - 75 * 60 * 1000).toISOString(),
        helpful_count: 4,
      },
    ],
  },
  {
    id: 'post-2',
    title: 'Sharing rotavator & seed-drill booking slots near Erode / Sathyamangalam',
    body: 'We have a 6 ft semi-champion rotavator free on Sunday and Monday before afternoon. If 2–3 small farms in Gobichettipalayam want to pool transport cost, we can reduce delivery charges per acre. Let me know here or check the Equipment Renting tab.',
    category: 'equipment',
    scope: 'district',
    state: 'Tamil Nadu',
    district: 'Erode',
    crop_tag: 'Maize / Groundnut',
    author: 'Muthusamy Agro Services',
    author_initials: 'MA',
    role_tag: 'Equipment Owner',
    created_at: new Date(Date.now() - 9 * 60 * 60 * 1000).toISOString(),
    helpful_count: 19,
    views: 112,
    linked_equipment_category: 'rotavator',
    replies: [
      {
        id: 'rep-3',
        author: 'Arjun P.',
        district: 'Erode',
        role_tag: 'Farmer',
        body: 'Interested for 2.2 acres on Sunday morning near Nambiyur road. Sent a check via the Equipment Renting module.',
        created_at: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
        helpful_count: 3,
      },
    ],
  },
  {
    id: 'post-3',
    title: 'Concentric brown leaf spots after morning dew — early blight or leaf spot?',
    body: 'Noticed target-ring brown spots with yellow halos on the lower older leaves of our 40-day tomato rows. Removed the bottom leaves and checked airflow. Planning to visit the local KVK office tomorrow with leaf photos—has anyone else seen similar spread this week?',
    category: 'disease',
    scope: 'state',
    state: 'Tamil Nadu',
    district: 'Madurai',
    crop_tag: 'Tomato / Vegetables',
    author: 'Selvamani V.',
    author_initials: 'SV',
    role_tag: 'Farmer',
    created_at: new Date(Date.now() - 22 * 60 * 60 * 1000).toISOString(),
    helpful_count: 23,
    views: 164,
    replies: [
      {
        id: 'rep-4',
        author: 'Dr. Priya (Volunteer)',
        district: 'Coimbatore',
        role_tag: 'KVK Volunteer',
        body: 'Please verify at KVK before spraying fungicides. Avoiding overhead watering and destroying dropped leaves immediately helps slow fungal spore buildup during humid mornings.',
        created_at: new Date(Date.now() - 18 * 60 * 60 * 1000).toISOString(),
        helpful_count: 15,
      },
    ],
  },
  {
    id: 'post-4',
    title: 'Comparing Erode Regulated Market vs Salem rates for Groundnut & Turmeric',
    body: 'This week arrivals at Erode regulated yard feel moderate and TMV-7 pods are quoting better than last month in local sample trades. Anyone who visited Coimbatore or Salem yards recently—are drying moisture deductions stricter right now?',
    category: 'market',
    scope: 'state',
    state: 'Tamil Nadu',
    district: 'Erode',
    crop_tag: 'Turmeric / Groundnut',
    author: 'Deepa Sundaram',
    author_initials: 'DS',
    role_tag: 'Farmer',
    created_at: new Date(Date.now() - 30 * 60 * 60 * 1000).toISOString(),
    helpful_count: 16,
    views: 141,
    replies: [
      {
        id: 'rep-5',
        author: 'Ganesh Moorthy',
        district: 'Salem',
        role_tag: 'Farmer',
        body: 'Sun-drying to ~8–9% moisture before bagging made a noticeable difference in grading at Salem yard last Tuesday.',
        created_at: new Date(Date.now() - 26 * 60 * 60 * 1000).toISOString(),
        helpful_count: 9,
      },
    ],
  },
  {
    id: 'post-5',
    title: 'Low-cost organic mulching between maize rows to preserve moisture below 40%',
    body: 'Sharing our experience from Madurai dryland black cotton soil: spreading chopped sorghum stalk residue between maize rows kept topsoil cooler by ~3°C and reduced irrigation frequency during sunny stretches.',
    category: 'practices',
    scope: 'global',
    state: 'Tamil Nadu',
    district: 'Madurai',
    crop_tag: 'Maize',
    author: 'Prakash R.',
    author_initials: 'PR',
    role_tag: 'Agronomy Student',
    created_at: new Date(Date.now() - 46 * 60 * 60 * 1000).toISOString(),
    helpful_count: 31,
    views: 215,
    replies: [],
  },
  {
    id: 'post-6',
    title: 'Combined harvester availability window in Papanasam / Kumbakonam belt',
    body: 'Our paddy crop hits physiological maturity in about 10 days. Looking for recommendations on tracked harvesters that handle slightly damp alluvial clay cleanly without sinking.',
    category: 'crops',
    scope: 'district',
    state: 'Tamil Nadu',
    district: 'Thanjavur',
    crop_tag: 'Paddy (Rice)',
    author: 'Murugesan T.',
    author_initials: 'MT',
    role_tag: 'Farmer',
    created_at: new Date(Date.now() - 52 * 60 * 60 * 1000).toISOString(),
    helpful_count: 11,
    views: 74,
    linked_equipment_category: 'harvester',
    replies: [
      {
        id: 'rep-6',
        author: 'Kaveri Custom Hiring Centre',
        district: 'Thanjavur',
        role_tag: 'Equipment Owner',
        body: 'Our Kubota DC-68G rubber crawler machine works well on damp alluvial clay. Dates around next weekend have limited slots—reserve early if dry weather holds.',
        created_at: new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString(),
        helpful_count: 5,
      },
    ],
  },
];

export const DEFAULT_SCHEME_PROFILE: SchemeProfile = {
  state: 'Tamil Nadu',
  land_acres: 4.5,
  farmer_category: 'small_marginal',
  crop_focus: 'oilseeds',
  irrigation_source: 'borewell_drip',
  has_kcc: false,
};

export const GOVERNMENT_SCHEMES: GovernmentScheme[] = [
  {
    id: 'pm-kisan',
    name: 'PM-KISAN (Pradhan Mantri Kisan Samman Nidhi)',
    short_name: 'PM-KISAN',
    ministry: 'Ministry of Agriculture & Farmers Welfare',
    category: 'Income Support',
    max_benefit_summary: 'Direct income support of ₹6,000/year in 3 equal installments (DBT)',
    description:
      'Provides supplemental financial assistance directly to eligible landholding farmer families to meet agricultural input and household needs.',
    official_portal_url: 'https://pmkisan.gov.in/',
    documents: ['Aadhaar Card', 'Land Ownership Record (Patta / Chitta / RoR)', 'Bank Account Passbook (DBT linked)'],
    next_steps: [
      'Complete e-KYC on the official PM-KISAN portal or nearest CSC centre.',
      'Confirm bank account is Aadhaar-seeded for Direct Benefit Transfer.',
      'Verify land record synchronization with state revenue database.',
    ],
    all_states: true,
    preferred_categories: ['small_marginal', 'medium', 'sc_st', 'women'],
  },
  {
    id: 'pmfby',
    name: 'Pradhan Mantri Fasal Bima Yojana (PMFBY)',
    short_name: 'PMFBY',
    ministry: 'Ministry of Agriculture & Farmers Welfare',
    category: 'Crop Insurance',
    max_benefit_summary: 'Subsidized crop insurance (2% Kharif, 1.5% Rabi, 5% Commercial/Horticulture)',
    description:
      'Protects notified crops against yield losses caused by natural calamities, pests, unseasonal rainfall, and prevented sowing.',
    official_portal_url: 'https://pmfby.gov.in/',
    documents: ['Aadhaar Card', 'Sowing Certificate / Crop Declaration', 'Land Record or Lease Agreement', 'Bank Details'],
    next_steps: [
      'Check notified crops and cut-off date for your district and season.',
      'Apply online via pmfby.gov.in, bank branch, or CSC before enrollment deadline.',
      'Retain policy receipt for localized calamity reporting within 72 hours.',
    ],
    all_states: true,
    preferred_categories: ['small_marginal', 'medium', 'large', 'sc_st', 'women'],
    preferred_crops: ['food_grains', 'oilseeds', 'cotton_commercial', 'horticulture', 'mixed'],
  },
  {
    id: 'shc',
    name: 'Soil Health Card Scheme (SHC)',
    short_name: 'Soil Health Card',
    ministry: 'Department of Agriculture & Farmers Welfare',
    category: 'Soil & Inputs',
    max_benefit_summary: 'Free/subsidized soil NPK, pH, EC & micronutrient testing + advisory card',
    description:
      'Provides farm-level soil testing reports and crop-wise fertilizer dosage advisories to avoid overuse of chemical fertilizers and improve soil balance.',
    official_portal_url: 'https://soilhealth.dac.gov.in/',
    documents: ['Aadhaar / Farmer ID', 'Plot Survey Number / GPS Location', 'Mobile Number'],
    next_steps: [
      'Submit soil sample via your local agricultural extension office or soil lab.',
      'Receive official report card covering N, P, K, pH, EC, OC, and micronutrients.',
      'Upload your printed card into AgriSense Soil Report OCR for instant tracking.',
    ],
    all_states: true,
    preferred_categories: ['small_marginal', 'medium', 'large', 'sc_st', 'women'],
  },
  {
    id: 'pmksy',
    name: 'PMKSY – Per Drop More Crop (Micro-Irrigation)',
    short_name: 'PMKSY-PDMC',
    ministry: 'Ministry of Agriculture & Farmers Welfare',
    category: 'Irrigation',
    max_benefit_summary: 'Up to 55% subsidy for small/marginal & 45% for others on drip/sprinkler systems',
    description:
      'Supports water-use efficiency through subsidized drip and sprinkler irrigation installations. Many states add top-up subsidies for SC/ST and small farmers.',
    official_portal_url: 'https://pmksy.gov.in/',
    documents: ['Land Record (Patta/Adangal)', 'Soil & Water Test Note', 'Aadhaar Card', 'Field Map & Bank Passbook'],
    next_steps: [
      'Register through your State Horticulture / Agriculture micro-irrigation portal.',
      'Choose an empanelled drip or sprinkler system vendor for site layout.',
      'Keep installation invoice for field verification before subsidy release.',
    ],
    all_states: true,
    max_land_acres: 12.5,
    preferred_categories: ['small_marginal', 'sc_st', 'women', 'medium'],
    preferred_irrigation: ['borewell_drip', 'rainfed', 'tank'],
    preferred_crops: ['horticulture', 'oilseeds', 'cotton_commercial', 'mixed'],
  },
  {
    id: 'smam',
    name: 'Sub-Mission on Agricultural Mechanization (SMAM)',
    short_name: 'SMAM',
    ministry: 'Ministry of Agriculture & Farmers Welfare',
    category: 'Mechanization',
    max_benefit_summary: 'Subsidy assistance on tractors, tillers, drones & Custom Hiring Centres',
    description:
      'Promotes farm mechanization through individual equipment purchase subsidies and community-level Custom Hiring Centres (CHCs) for affordable machinery rental.',
    official_portal_url: 'https://agrimachinery.nic.in/',
    documents: ['Aadhaar Card', 'Land Record', 'Bank Passbook', 'Caste Certificate (if claiming SC/ST slab)'],
    next_steps: [
      'Apply on the DBT Agriculture Machinery portal (agrimachinery.nic.in).',
      'Compare Custom Hiring Centre rental availability or individual purchase subsidy.',
      'Confirm approved dealer quotation before purchase.',
    ],
    all_states: true,
    preferred_categories: ['small_marginal', 'sc_st', 'women', 'medium', 'large'],
  },
  {
    id: 'kcc',
    name: 'Kisan Credit Card (KCC) & Short-Term Crop Credit',
    short_name: 'KCC',
    ministry: 'Ministry of Finance / NABARD / Participating Banks',
    category: 'Credit & Market',
    max_benefit_summary: 'Affordable short-term crop credit with interest subvention for prompt repayment',
    description:
      'Offers timely working capital for seeds, fertilizers, equipment rental, and post-harvest storage needs through nationalized, cooperative, and rural banks.',
    official_portal_url: 'https://www.myscheme.gov.in/',
    documents: ['KCC Application Form', 'Identity & Address Proof', 'Land Holding / Cultivation Certificate', 'Passport Photo'],
    next_steps: [
      'Check eligibility with your nearest PACS, Rural Bank, or SBI/public-sector branch.',
      'Verify applicable interest subvention rules for timely annual repayment.',
    ],
    all_states: true,
    preferred_categories: ['small_marginal', 'medium', 'large', 'sc_st', 'women'],
  },
  {
    id: 'enam',
    name: 'e-NAM (National Agriculture Market)',
    short_name: 'e-NAM',
    ministry: 'Small Farmers Agribusiness Consortium (SFAC)',
    category: 'Credit & Market',
    max_benefit_summary: 'Transparent online bidding across integrated APMC mandis & direct settlement',
    description:
      'Connects APMC mandis digitally for competitive price discovery, quality assaying, and bank-linked payment settlement.',
    official_portal_url: 'https://enam.gov.in/',
    documents: ['Aadhaar / Voter ID', 'Bank Passbook with IFSC', 'Mobile Number for OTP Registration'],
    next_steps: [
      'Register online at enam.gov.in or at your nearest integrated mandi gate.',
      'Bring properly graded and dried produce for transparent electronic auction.',
    ],
    all_states: true,
    preferred_categories: ['small_marginal', 'medium', 'large', 'sc_st', 'women'],
  },
  {
    id: 'tn-uzhavan-scheme',
    name: 'Tamil Nadu Kalaignar All Village Integrated Agriculture Development',
    short_name: 'TN Village Agri',
    ministry: 'Department of Agriculture, Government of Tamil Nadu',
    category: 'Soil & Inputs',
    max_benefit_summary: 'State-level support for fallow-land revival, inputs & farm ponds (verify block list)',
    description:
      'Focused state initiative coordinating village-level water harvesting, soil enrichment, horticultural kits, and group farming support in selected panchayats.',
    official_portal_url: 'https://www.tnagrisnet.tn.gov.in/',
    documents: ['Uzhavan App Registration / Aadhaar', 'Patta / Chitta', 'Panchayat Eligibility Confirmation'],
    next_steps: [
      'Check active village panchayat inclusion via the local Agricultural Extension Centre (AEC).',
      'Register or verify farm profile through the official Tamil Nadu Uzhavan portal.',
    ],
    all_states: false,
    states: ['Tamil Nadu'],
    preferred_categories: ['small_marginal', 'sc_st', 'women', 'medium'],
  },
];

export interface CropYieldBaseline {
  crop_id: string;
  crop_name: string;
  crop_name_ta: string;
  base_yield_tonnes_per_acre: number;
  duration_days: number;
  optimal_moisture: [number, number];
  optimal_ph: [number, number];
  optimal_n: number;
  optimal_p: number;
  optimal_k: number;
  sample_price_per_quintal: number;
  harvest_sensitivity: 'High' | 'Moderate' | 'Low';
  calendar_stages: Array<{
    stage_id: CropStageId;
    title: string;
    title_ta: string;
    day_start: number;
    day_end: number;
    task_summary: string;
    weather_rule: string;
  }>;
}

export const CROP_CALENDAR_AND_YIELD_BASELINES: Record<string, CropYieldBaseline> = {
  groundnut: {
    crop_id: 'groundnut',
    crop_name: 'Groundnut',
    crop_name_ta: 'நிலக்கடலை',
    base_yield_tonnes_per_acre: 1.15,
    duration_days: 105,
    optimal_moisture: [38, 60],
    optimal_ph: [6.0, 7.2],
    optimal_n: 45,
    optimal_p: 40,
    optimal_k: 115,
    sample_price_per_quintal: 6420,
    harvest_sensitivity: 'High',
    calendar_stages: [
      {
        stage_id: 'land_prep',
        title: 'Deep Ploughing & Clod Crushing',
        title_ta: 'ஆழமான உழவு & மண் பண்படுத்துதல்',
        day_start: 1,
        day_end: 10,
        task_summary: 'Two passes with rotavator and basal FYM incorporation for loose pod-zone soil.',
        weather_rule: 'Best performed on dry-to-moist soil prior to sowing showers.',
      },
      {
        stage_id: 'sowing',
        title: 'Line Sowing & Seed Treatment',
        title_ta: 'வரிசை விதைப்பு & விதை நேர்த்தி',
        day_start: 11,
        day_end: 18,
        task_summary: 'Sow treated TMV-7 / VRI-8 pods at 30 × 10 cm spacing using precision seed drill.',
        weather_rule: 'Optimal window: wind < 15 km/h and rain probability < 35%.',
      },
      {
        stage_id: 'irrigation',
        title: 'Flowering & Pegging Irrigation',
        title_ta: 'பூக்கும் & விழுது இறங்கும் நீர்ப்பாசனம்',
        day_start: 28,
        day_end: 55,
        task_summary: 'Keep root-zone moist without standing water during critical flowering and pegging.',
        weather_rule: 'Auto-postpone cycle if rainfall ≥ 55% or expected rain ≥ 8 mm.',
      },
      {
        stage_id: 'nutrient',
        title: 'Gypsum & Foliar Nutrient Support',
        title_ta: 'ஜிப்சம் & இலைவழி ஊட்டச்சத்து',
        day_start: 42,
        day_end: 65,
        task_summary: 'Apply gypsum along pegs and check potassium / micronutrient balance for pod fill.',
        weather_rule: 'Delay foliar spraying when rain probability ≥ 50% or wind > 15 km/h.',
      },
      {
        stage_id: 'disease_watch',
        title: 'Tikka Leaf Spot Scouting',
        title_ta: 'டிக்கா இலைப்புள்ளி நோய் கண்காணிப்பு',
        day_start: 50,
        day_end: 80,
        task_summary: 'Inspect lower leaves after humid mornings; upload leaf photos in Disease Detection.',
        weather_rule: 'Elevated fungal risk when relative humidity ≥ 75%.',
      },
      {
        stage_id: 'harvest',
        title: 'Maturity Check, Lifting & Drying',
        title_ta: 'அறுவடை & காயவைத்தல்',
        day_start: 98,
        day_end: 108,
        task_summary: 'Harvest when inner pod shells darken; sun-dry pods to ~8–9% moisture before sale.',
        weather_rule: 'Requires 3–5 consecutive dry days (<25% rain probability) to prevent pod rot.',
      },
    ],
  },
  paddy: {
    crop_id: 'paddy',
    crop_name: 'Paddy (Rice)',
    crop_name_ta: 'நெல்',
    base_yield_tonnes_per_acre: 2.35,
    duration_days: 120,
    optimal_moisture: [60, 88],
    optimal_ph: [5.5, 6.8],
    optimal_n: 90,
    optimal_p: 42,
    optimal_k: 140,
    sample_price_per_quintal: 2360,
    harvest_sensitivity: 'High',
    calendar_stages: [
      {
        stage_id: 'land_prep',
        title: 'Wetland Puddling & Bund Repair',
        title_ta: 'வயல் சேறடித்தல் & வரப்பு சீரமைப்பு',
        day_start: 1,
        day_end: 12,
        task_summary: 'Puddle and level alluvial field evenly for uniform water retention and weed suppression.',
        weather_rule: 'Can proceed under light overcast conditions.',
      },
      {
        stage_id: 'sowing',
        title: 'Transplanting / Direct Drum Seeding',
        title_ta: 'நடவு / நேரடி விதைப்பு',
        day_start: 13,
        day_end: 22,
        task_summary: 'Transplant healthy 21-day seedlings maintaining proper row aeration.',
        weather_rule: 'Avoid transplanting during heavy storm alerts.',
      },
      {
        stage_id: 'irrigation',
        title: 'Active Tillering Water Management',
        title_ta: 'தூர் கட்டும் நீர் மேலாண்மை',
        day_start: 25,
        day_end: 65,
        task_summary: 'Maintain shallow 2–5 cm water film; adopt alternate wetting and drying where practical.',
        weather_rule: 'Skip pumping during rainfall windows ≥ 55%.',
      },
      {
        stage_id: 'nutrient',
        title: 'Split Top-Dressing (N & K)',
        title_ta: 'மேலுரம் இடுதல் (N & K)',
        day_start: 35,
        day_end: 68,
        task_summary: 'Apply split nitrogen/potash at active tillering and panicle initiation milestones.',
        weather_rule: 'Hold broadcasting right before heavy rain to limit runoff.',
      },
      {
        stage_id: 'disease_watch',
        title: 'Blast & Sheath Blight Monitoring',
        title_ta: 'குலை நோய் & உறை கருகல் கண்காணிப்பு',
        day_start: 55,
        day_end: 95,
        task_summary: 'Watch shaded lower sheaths closely whenever humidity crosses 78%.',
        weather_rule: 'High risk alert during back-to-back rainy/humid days.',
      },
      {
        stage_id: 'harvest',
        title: 'Drainage & Combine Harvesting',
        title_ta: 'நீர் வடித்தல் & இயந்திர அறுவடை',
        day_start: 112,
        day_end: 124,
        task_summary: 'Drain standing water 7–10 days before harvest; book tracked combine harvester early.',
        weather_rule: 'Schedule harvesting during low-rain sunny stretch.',
      },
    ],
  },
  maize: {
    crop_id: 'maize',
    crop_name: 'Maize',
    crop_name_ta: 'மக்காச்சோளம்',
    base_yield_tonnes_per_acre: 2.1,
    duration_days: 100,
    optimal_moisture: [40, 65],
    optimal_ph: [5.8, 7.2],
    optimal_n: 80,
    optimal_p: 38,
    optimal_k: 125,
    sample_price_per_quintal: 2240,
    harvest_sensitivity: 'Moderate',
    calendar_stages: [
      {
        stage_id: 'land_prep',
        title: 'Ridge & Furrow Tillage',
        title_ta: 'பார் & சால் அமைத்தல்',
        day_start: 1,
        day_end: 8,
        task_summary: 'Break hardpan and form well-drained ridges for healthy root depth.',
        weather_rule: 'Dry soil preferred for clean ridge shaping.',
      },
      {
        stage_id: 'sowing',
        title: 'Hybrid Maize Precision Sowing',
        title_ta: 'வீரிய மக்காச்சோள விதைப்பு',
        day_start: 9,
        day_end: 14,
        task_summary: 'Use precision seed drill at 60 × 20 cm spacing with basal NPK placement.',
        weather_rule: 'Calm wind and light topsoil moisture recommended.',
      },
      {
        stage_id: 'irrigation',
        title: 'Knee-High & Tasseling Irrigation',
        title_ta: 'முழங்கால் & பூக்கும் நிலை நீர்ப்பாசனம்',
        day_start: 28,
        day_end: 65,
        task_summary: 'Prevent moisture stress during tasseling and silking for full cob grain set.',
        weather_rule: 'Auto-postpone irrigation when rain probability ≥ 55%.',
      },
      {
        stage_id: 'nutrient',
        title: 'Nitrogen Top-Dress & Micronutrients',
        title_ta: 'தழைச்சத்து & நுண்ணூட்டம்',
        day_start: 30,
        day_end: 50,
        task_summary: 'Split N application supports rapid vegetative growth; check Zn/K levels.',
        weather_rule: 'Avoid foliar spray ahead of showers.',
      },
      {
        stage_id: 'disease_watch',
        title: 'Fall Armyworm & Leaf Blight Check',
        title_ta: 'படைப்புழு & இலைக்கருகல் கண்காணிப்பு',
        day_start: 25,
        day_end: 60,
        task_summary: 'Scout central whorls early morning; book drone/sprayer if threshold crossed.',
        weather_rule: 'Inspect closely after warm dry spells followed by humidity.',
      },
      {
        stage_id: 'harvest',
        title: 'Cob Harvest & Shelling',
        title_ta: 'கதிர் அறுவடை & உரித்தல்',
        day_start: 94,
        day_end: 105,
        task_summary: 'Harvest when husks turn papery brown and grain shows black-layer maturity.',
        weather_rule: 'Dry sunny days help lower grain moisture quickly for mandi sale.',
      },
    ],
  },
  cotton: {
    crop_id: 'cotton',
    crop_name: 'Cotton',
    crop_name_ta: 'பருத்தி',
    base_yield_tonnes_per_acre: 0.92,
    duration_days: 150,
    optimal_moisture: [32, 55],
    optimal_ph: [6.2, 8.0],
    optimal_n: 60,
    optimal_p: 35,
    optimal_k: 135,
    sample_price_per_quintal: 7180,
    harvest_sensitivity: 'High',
    calendar_stages: [
      {
        stage_id: 'land_prep',
        title: 'Summer Tillage & Black-Soil Conditioning',
        title_ta: 'கரிசல் மண் பண்படுத்துதல்',
        day_start: 1,
        day_end: 12,
        task_summary: 'Chisel/plough to improve aeration in heavy black cotton soil.',
        weather_rule: 'Complete prior to heavy onset rains.',
      },
      {
        stage_id: 'sowing',
        title: 'Spacing-Optimized Cotton Dibbling',
        title_ta: 'பருத்தி விதைப்பு',
        day_start: 13,
        day_end: 20,
        task_summary: 'Maintain wide spacing for strong branching and boll aeration.',
        weather_rule: 'Low rain risk window ideal for even germination.',
      },
      {
        stage_id: 'irrigation',
        title: 'Square Formation & Boll Irrigation',
        title_ta: 'காய் பிடிக்கும் நிலை நீர்ப்பாசனம்',
        day_start: 45,
        day_end: 105,
        task_summary: 'Avoid waterlogging in black cotton plots; irrigate strictly on soil deficit.',
        weather_rule: 'Postpone irrigation during expected rain windows.',
      },
      {
        stage_id: 'nutrient',
        title: 'Potassium & Magnesium Foliar Spray',
        title_ta: 'பொட்டாசியம் & மெக்னீசியம் தெளிப்பு',
        day_start: 60,
        day_end: 100,
        task_summary: 'Boosts boll weight and reduces leaf reddening during peak fruiting.',
        weather_rule: 'Low wind (<15 km/h) and dry canopy required.',
      },
      {
        stage_id: 'disease_watch',
        title: 'Bollworm & Whitefly Scouting',
        title_ta: 'காய்ப்புழு & வெள்ளை ஈ கண்காணிப்பு',
        day_start: 55,
        day_end: 120,
        task_summary: 'Install pheromone traps and inspect lower leaf surfaces weekly.',
        weather_rule: 'High humidity or cloudy spells can trigger pest spikes.',
      },
      {
        stage_id: 'harvest',
        title: 'Clean Dry-Boll Picking',
        title_ta: 'பருத்தி எடுத்தல்',
        day_start: 135,
        day_end: 155,
        task_summary: 'Pick fully opened dry bolls mid-morning after dew evaporates for better grade.',
        weather_rule: 'Critical dry window needed to prevent fiber staining.',
      },
    ],
  },
  ragi: {
    crop_id: 'ragi',
    crop_name: 'Finger Millet (Ragi)',
    crop_name_ta: 'கேழ்வரகு (ராகி)',
    base_yield_tonnes_per_acre: 1.05,
    duration_days: 95,
    optimal_moisture: [30, 55],
    optimal_ph: [5.5, 7.2],
    optimal_n: 45,
    optimal_p: 28,
    optimal_k: 95,
    sample_price_per_quintal: 3890,
    harvest_sensitivity: 'Low',
    calendar_stages: [
      {
        stage_id: 'land_prep',
        title: 'Light Rotavator Pass & Compost',
        title_ta: 'மண் உழவு & தொழுவுரம்',
        day_start: 1,
        day_end: 7,
        task_summary: 'Fine tilth seedbed with organic compost to support shallow millet roots.',
        weather_rule: 'Flexible under mild weather.',
      },
      {
        stage_id: 'sowing',
        title: 'Line Sowing / Direct Drilling',
        title_ta: 'வரிசை விதைப்பு',
        day_start: 8,
        day_end: 14,
        task_summary: 'Sow thinly with seed drill to simplify inter-row weeding later.',
        weather_rule: 'Avoid heavy rain washout.',
      },
      {
        stage_id: 'irrigation',
        title: 'Supplemental Earhead Irrigation',
        title_ta: 'கதிர் நிலை நீர்ப்பாசனம்',
        day_start: 35,
        day_end: 65,
        task_summary: 'Drought-resilient crop; prioritize moisture during flowering and grain filling.',
        weather_rule: 'Natural rainfall often meets requirement during monsoon.',
      },
      {
        stage_id: 'nutrient',
        title: 'Organic Top-Dress / Split N',
        title_ta: 'இயற்கை & தழைச்சத்து மேலாண்மை',
        day_start: 28,
        day_end: 45,
        task_summary: 'Modest nutrient demand—avoid excess N which promotes lodging.',
        weather_rule: 'Apply on moist soil after light showers.',
      },
      {
        stage_id: 'disease_watch',
        title: 'Finger Blast Inspection',
        title_ta: 'குலை நோய் கண்காணிப்பு',
        day_start: 55,
        day_end: 78,
        task_summary: 'Check neck/earhead regions during prolonged cloudy humidity.',
        weather_rule: 'Monitor closely if humidity > 78%.',
      },
      {
        stage_id: 'harvest',
        title: 'Earhead Harvest & Threshing',
        title_ta: 'கதிர் அறுவடை',
        day_start: 90,
        day_end: 98,
        task_summary: 'Harvest golden brown earheads, dry cleanly, and thresh for storage.',
        weather_rule: 'Moderate sensitivity; sunny afternoon threshing ideal.',
      },
    ],
  },
};

export function computeYieldPrediction(
  baseline: CropYieldBaseline,
  params: {
    areaAcres: number;
    nitrogen: number;
    phosphorus: number;
    potassium: number;
    ph: number;
    moisture: number;
    rainRiskPct: number;
    humidity: number;
  }
) {
  const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

  // Transparent soil nutrient factor (0.72 – 1.16)
  const nScore = clamp(1 - Math.abs(params.nitrogen - baseline.optimal_n) / 140, 0.72, 1.12);
  const pScore = clamp(1 - Math.abs(params.phosphorus - baseline.optimal_p) / 90, 0.78, 1.08);
  const kScore = clamp(1 - Math.abs(params.potassium - baseline.optimal_k) / 180, 0.76, 1.1);
  const nutrientFactor = (nScore * 0.45 + pScore * 0.25 + kScore * 0.3);

  // pH factor (0.78 – 1.06)
  const [phMin, phMax] = baseline.optimal_ph;
  let phFactor = 1.04;
  if (params.ph < phMin) phFactor = clamp(1.0 - (phMin - params.ph) * 0.14, 0.74, 1.0);
  if (params.ph > phMax) phFactor = clamp(1.0 - (params.ph - phMax) * 0.14, 0.74, 1.0);

  // Moisture factor (0.75 – 1.08)
  const [mMin, mMax] = baseline.optimal_moisture;
  let moistureFactor = 1.05;
  if (params.moisture < mMin) moistureFactor = clamp(1.0 - (mMin - params.moisture) * 0.012, 0.72, 1.0);
  if (params.moisture > mMax) moistureFactor = clamp(1.0 - (params.moisture - mMax) * 0.011, 0.76, 1.0);

  // Weather risk adjustment (-8% to +4%)
  const rainPenalty =
    baseline.harvest_sensitivity === 'High' && params.rainRiskPct > 55
      ? -0.06
      : params.rainRiskPct > 70
      ? -0.04
      : 0.02;
  const weatherFactor = clamp(1 + rainPenalty + (params.humidity > 82 ? -0.02 : 0.01), 0.85, 1.06);

  const combinedMultiplier = nutrientFactor * phFactor * moistureFactor * weatherFactor;
  const projectedPerAcre = Number((baseline.base_yield_tonnes_per_acre * combinedMultiplier).toFixed(2));
  const lowPerAcre = Number((projectedPerAcre * 0.9).toFixed(2));
  const highPerAcre = Number((projectedPerAcre * 1.1).toFixed(2));

  const totalTonnes = Number((projectedPerAcre * params.areaAcres).toFixed(2));
  const totalQuintals = totalTonnes * 10;
  const estRevenueMid = Math.round(totalQuintals * baseline.sample_price_per_quintal);
  const estRevenueLow = Math.round(estRevenueMid * 0.9);
  const estRevenueHigh = Math.round(estRevenueMid * 1.1);

  return {
    projectedPerAcre,
    lowPerAcre,
    highPerAcre,
    totalTonnes,
    totalLow: Number((lowPerAcre * params.areaAcres).toFixed(2)),
    totalHigh: Number((highPerAcre * params.areaAcres).toFixed(2)),
    estRevenueLow,
    estRevenueMid,
    estRevenueHigh,
    nutrientFactor: Math.round(nutrientFactor * 100),
    phFactor: Math.round(phFactor * 100),
    moistureFactor: Math.round(moistureFactor * 100),
    weatherFactor: Math.round(weatherFactor * 100),
    healthIndex: clamp(Math.round(combinedMultiplier * 86), 45, 96),
  };
}
