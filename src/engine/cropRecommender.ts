import {
  CropInputParams,
  CropRecommendation,
  ParameterMatch,
  SoilType,
} from '../types/agrisense';

interface CropKnowledgeEntry {
  crop_id: string;
  crop_name: string;
  crop_name_ta: string;
  image_url: string | null;
  water_requirement: 'Low' | 'Moderate' | 'High';
  water_requirement_ta: string;
  growing_duration: string;
  growing_duration_ta: string;
  ideal_season: string;
  ideal_season_ta: string;
  suitable_soils: SoilType[];
  ranges: {
    nitrogen: [number, number];
    phosphorus: [number, number];
    potassium: [number, number];
    ph: [number, number];
    moisture: [number, number];
    temperature: [number, number];
    rainfall: [number, number];
  };
  considerations: string[];
  considerations_ta: string[];
}

export const CROP_KNOWLEDGE_BASE: CropKnowledgeEntry[] = [
  {
    crop_id: 'groundnut',
    crop_name: 'Groundnut',
    crop_name_ta: 'நிலக்கடலை',
    image_url: '/src/assets/images/crop_groundnut_1796295527858.jpg',
    water_requirement: 'Moderate',
    water_requirement_ta: 'மிதமான நீர்',
    growing_duration: '105 – 120 days',
    growing_duration_ta: '105 – 120 நாட்கள்',
    ideal_season: 'Kharif (Jun–Jul) & Rabi (Dec–Jan)',
    ideal_season_ta: 'காரீப் (ஜூன்–ஜூலை) & ரபி (டிசம்பர்–ஜனவரி)',
    suitable_soils: ['Red Loam', 'Sandy Loam'],
    ranges: {
      nitrogen: [30, 85],
      phosphorus: [25, 65],
      potassium: [80, 190],
      ph: [6.0, 7.2],
      moisture: [35, 62],
      temperature: [24, 34],
      rainfall: [500, 950],
    },
    considerations: [
      'Ensure friable topsoil for peg penetration and pod development.',
      'Apply gypsum (200 kg/acre) at flowering stage if calcium is low.',
      'Avoid waterlogging during pegging and pod maturation.',
    ],
    considerations_ta: [
      'காய் பிடிக்கும் பருவத்தில் மேல் மண் தளர்வாக இருப்பதை உறுதிசெய்யவும்.',
      'பூக்கும் தருணத்தில் கால்சியம் குறைந்தால் ஜிப்சம் இடவும்.',
      'நீர் தேங்காமல் வடிகால் வசதி அமைக்கவும்.',
    ],
  },
  {
    crop_id: 'paddy',
    crop_name: 'Paddy (Rice)',
    crop_name_ta: 'நெல்',
    image_url: '/src/assets/images/crop_paddy_1796295527876.jpg',
    water_requirement: 'High',
    water_requirement_ta: 'அதிக நீர்',
    growing_duration: '115 – 135 days',
    growing_duration_ta: '115 – 135 நாட்கள்',
    ideal_season: 'Kuruvai (Jun–Jul) & Samba (Aug–Sep)',
    ideal_season_ta: 'குறுவை (ஜூன்–ஜூலை) & சம்பா (ஆகஸ்ட்–செப்டம்பர்)',
    suitable_soils: ['Alluvial Clay Loam', 'Black Cotton Soil'],
    ranges: {
      nitrogen: [60, 140],
      phosphorus: [25, 70],
      potassium: [110, 240],
      ph: [5.5, 7.2],
      moisture: [62, 92],
      temperature: [22, 34],
      rainfall: [950, 1800],
    },
    considerations: [
      'Maintain 2–5 cm standing water during active tillering; drain before harvest.',
      'Split nitrogen application across basal, tillering, and panicle initiation.',
      'Monitor leaf folder and brown planthopper under high humidity.',
    ],
    considerations_ta: [
      'தூர் கட்டும் பருவத்தில் 2–5 செ.மீ நீர் தேக்கி அறுவடைக்கு முன் வடிக்கவும்.',
      'தழைச்சத்தை அடியுரம் மற்றும் மேலுரமாக பிரித்து இடவும்.',
      'அதிக ஈரப்பதத்தில் இலை சுருட்டுப் புழுவை கண்காணிக்கவும்.',
    ],
  },
  {
    crop_id: 'maize',
    crop_name: 'Maize',
    crop_name_ta: 'மக்காச்சோளம்',
    image_url: '/src/assets/images/crop_maize_1796295529215.jpg',
    water_requirement: 'Moderate',
    water_requirement_ta: 'மிதமான நீர்',
    growing_duration: '95 – 110 days',
    growing_duration_ta: '95 – 110 நாட்கள்',
    ideal_season: 'Kharif (Jun–Jul) & Thaipattam (Jan–Feb)',
    ideal_season_ta: 'காரீப் (ஜூன்–ஜூலை) & தைப்பட்டம் (ஜன–பிப்)',
    suitable_soils: ['Red Loam', 'Alluvial Clay Loam', 'Sandy Loam'],
    ranges: {
      nitrogen: [70, 150],
      phosphorus: [30, 75],
      potassium: [100, 220],
      ph: [5.8, 7.5],
      moisture: [42, 70],
      temperature: [20, 32],
      rainfall: [550, 1050],
    },
    considerations: [
      'Critical irrigation stages are knee-high, tasseling, and silking.',
      'Scout early for fall armyworm in whorl leaves.',
      'Requires good drainage; sensitive to prolonged water stagnation.',
    ],
    considerations_ta: [
      'முழங்கால் உயரம் மற்றும் பூக்கும் தருணங்களில் தவறாமல் நீர்ப்பாய்ச்சவும்.',
      'படைப்புழு தாக்குதலை ஆரம்ப நிலையில் கண்காணிக்கவும்.',
      'வடிகால் வசதி மிக அவசியம்.',
    ],
  },
  {
    crop_id: 'cotton',
    crop_name: 'Cotton',
    crop_name_ta: 'பருத்தி',
    image_url: '/src/assets/images/crop_cotton_1796295528813.jpg',
    water_requirement: 'Moderate',
    water_requirement_ta: 'மிதமான நீர்',
    growing_duration: '150 – 175 days',
    growing_duration_ta: '150 – 175 நாட்கள்',
    ideal_season: 'Winter Irrigated (Aug–Sep) & Summer (Feb–Mar)',
    ideal_season_ta: 'மழைக்காலம் (ஆகஸ்ட்–செப்) & கோடை (பிப்–மார்ச்)',
    suitable_soils: ['Black Cotton Soil', 'Red Loam'],
    ranges: {
      nitrogen: [50, 120],
      phosphorus: [25, 65],
      potassium: [120, 260],
      ph: [6.2, 8.2],
      moisture: [35, 60],
      temperature: [24, 36],
      rainfall: [500, 950],
    },
    considerations: [
      'Deep root system tolerates moderate dry spells between irrigations.',
      'Adequate potassium supports boll size and fiber strength.',
      'Install pheromone traps for pink bollworm monitoring.',
    ],
    considerations_ta: [
      'ஆழமான வேர் அமைப்பு மிதமான வறட்சியை தாங்கும்.',
      'போதுமான சாம்பல் சத்து (K) காய் மற்றும் பஞ்சு தரத்தை உயர்த்தும்.',
      'இளஞ்சிவப்பு காய்ப்புழுவை இனக்கவர்ச்சிப் பொறி மூலம் கண்காணிக்கவும்.',
    ],
  },
  {
    crop_id: 'ragi',
    crop_name: 'Finger Millet (Ragi)',
    crop_name_ta: 'கேழ்வரகு (ராகி)',
    image_url: '/src/assets/images/crop_ragi_1796295528380.jpg',
    water_requirement: 'Low',
    water_requirement_ta: 'குறைந்த நீர்',
    growing_duration: '95 – 115 days',
    growing_duration_ta: '95 – 115 நாட்கள்',
    ideal_season: 'Adi Pattam (Jun–Jul) & Purattasi (Sep–Oct)',
    ideal_season_ta: 'ஆடிப்பட்டம் (ஜூன்–ஜூலை) & புரட்டாசி (செப்–அக்)',
    suitable_soils: ['Red Loam', 'Sandy Loam', 'Laterite Loam'],
    ranges: {
      nitrogen: [25, 75],
      phosphorus: [18, 55],
      potassium: [70, 170],
      ph: [5.5, 7.6],
      moisture: [25, 52],
      temperature: [22, 35],
      rainfall: [350, 800],
    },
    considerations: [
      'Well suited for low-moisture rainfed and protective-irrigation plots.',
      'Responds strongly to organic manure / compost incorporation.',
      'Harvest earheads when 80% turn brown to reduce shattering loss.',
    ],
    considerations_ta: [
      'குறைந்த மழை மற்றும் வறட்சி பகுதிகளுக்கு மிகவும் ஏற்றது.',
      'மக்கிய தொழுவுரம் இடுவது விளைச்சலை அதிகரிக்கும்.',
      '80% கதிர்கள் பழுப்பு நிறமாக மாறியதும் அறுவடை செய்யவும்.',
    ],
  },
  {
    crop_id: 'blackgram',
    crop_name: 'Black Gram',
    crop_name_ta: 'உளுந்து',
    image_url: null,
    water_requirement: 'Low',
    water_requirement_ta: 'குறைந்த நீர்',
    growing_duration: '70 – 80 days',
    growing_duration_ta: '70 – 80 நாட்கள்',
    ideal_season: 'Rice-fallow (Jan–Feb) & Kharif (Jul–Aug)',
    ideal_season_ta: 'நெல் தரிசு (ஜன–பிப்) & காரீப் (ஜூலை–ஆக)',
    suitable_soils: ['Alluvial Clay Loam', 'Red Loam', 'Black Cotton Soil'],
    ranges: {
      nitrogen: [20, 65],
      phosphorus: [25, 65],
      potassium: [80, 180],
      ph: [6.0, 7.5],
      moisture: [30, 58],
      temperature: [24, 34],
      rainfall: [400, 750],
    },
    considerations: [
      'Fixes atmospheric nitrogen; useful in rotation after paddy or maize.',
      'Treat seeds with Rhizobium culture before sowing.',
      'Avoid overhead irrigation during peak flowering.',
    ],
    considerations_ta: [
      'காற்றிலுள்ள தழைச்சத்தை மண்ணில் நிலைநிறுத்தும்; நெல்லுக்குப் பின் பயிரிட சிறந்தது.',
      'விதைப்பதற்கு முன் ரைசோபியம் விதை நேர்த்தி செய்யவும்.',
      'பூக்கும் தருணத்தில் அதிக நீர் தேங்காமல் பார்த்துக் கொள்ளவும்.',
    ],
  },
  {
    crop_id: 'sorghum',
    crop_name: 'Sorghum (Jowar)',
    crop_name_ta: 'சோளம்',
    image_url: null,
    water_requirement: 'Low',
    water_requirement_ta: 'குறைந்த நீர்',
    growing_duration: '95 – 110 days',
    growing_duration_ta: '95 – 110 நாட்கள்',
    ideal_season: 'Kharif (Jun–Jul) & Rabi (Oct–Nov)',
    ideal_season_ta: 'காரீப் (ஜூன்–ஜூலை) & ரபி (அக்–நவ)',
    suitable_soils: ['Black Cotton Soil', 'Red Loam', 'Sandy Loam'],
    ranges: {
      nitrogen: [30, 90],
      phosphorus: [20, 60],
      potassium: [85, 200],
      ph: [6.0, 8.0],
      moisture: [24, 52],
      temperature: [24, 37],
      rainfall: [350, 750],
    },
    considerations: [
      'High drought tolerance makes it reliable when soil moisture drops below 40%.',
      'Watch for shoot fly in late-sown crops.',
      'Dual-purpose crop providing both grain and livestock fodder.',
    ],
    considerations_ta: [
      'மண் ஈரப்பதம் 40% கீழ் குறையும் போதும் நன்கு வளரும்.',
      'தாமத விதைப்பில் குருத்து ஈ தாக்குதலை கண்காணிக்கவும்.',
      'தானியம் மற்றும் கால்நடை தீவனமாக பயன்படும்.',
    ],
  },
  {
    crop_id: 'turmeric',
    crop_name: 'Turmeric',
    crop_name_ta: 'மஞ்சள்',
    image_url: null,
    water_requirement: 'High',
    water_requirement_ta: 'அதிக நீர்',
    growing_duration: '240 – 270 days',
    growing_duration_ta: '240 – 270 நாட்கள்',
    ideal_season: 'Vaikasi Pattam (May–Jun)',
    ideal_season_ta: 'வைகாசிப்பட்டம் (மே–ஜூன்)',
    suitable_soils: ['Red Loam', 'Alluvial Clay Loam'],
    ranges: {
      nitrogen: [60, 130],
      phosphorus: [30, 70],
      potassium: [140, 260],
      ph: [5.5, 7.2],
      moisture: [52, 76],
      temperature: [22, 32],
      rainfall: [900, 1600],
    },
    considerations: [
      'Requires raised beds and drip irrigation for healthy rhizome growth.',
      'High potassium demand during rhizome bulking phase.',
      'Mulch beds after planting to conserve soil moisture and suppress weeds.',
    ],
    considerations_ta: [
      'நல்ல கிழங்கு வளர்ச்சிக்கு மேட்டுப்பாத்தி மற்றும் சொட்டு நீர்ப்பாசனம் சிறந்தது.',
      'கிழங்கு பெருக்கும் பருவத்தில் சாம்பல் சத்து அதிகம் தேவை.',
      'களை கட்டுப்படுத்த மற்றும் ஈரப்பதம் காக்க மூடாக்கு இடவும்.',
    ],
  },
  {
    crop_id: 'sugarcane',
    crop_name: 'Sugarcane',
    crop_name_ta: 'கரும்பு',
    image_url: null,
    water_requirement: 'High',
    water_requirement_ta: 'அதிக நீர்',
    growing_duration: '300 – 360 days',
    growing_duration_ta: '300 – 360 நாட்கள்',
    ideal_season: 'Early Season (Dec–Jan) & Mid Season (Feb–Mar)',
    ideal_season_ta: 'முன் பட்டம் (டிச–ஜன) & நடுப் பட்டம் (பிப்–மார்ச்)',
    suitable_soils: ['Alluvial Clay Loam', 'Black Cotton Soil', 'Red Loam'],
    ranges: {
      nitrogen: [90, 175],
      phosphorus: [35, 85],
      potassium: [150, 280],
      ph: [6.0, 7.8],
      moisture: [58, 82],
      temperature: [24, 35],
      rainfall: [1000, 1700],
    },
    considerations: [
      'Long-duration crop requiring reliable irrigation throughout dry months.',
      'Trash mulching in alternate furrows reduces evaporation loss.',
      'Earthing up at 90 and 120 days prevents lodging.',
    ],
    considerations_ta: [
      'நீண்ட காலப் பயிர்; கோடையில் தொடர் நீர்ப்பாசனம் தேவை.',
      'சோகை மூடாக்கு இடுவதன் மூலம் நீர் ஆவியாவதை குறைக்கலாம்.',
      '90 மற்றும் 120 நாட்களில் மண் அணைப்பது சாய்வதை தடுக்கும்.',
    ],
  },
  {
    crop_id: 'chickpea',
    crop_name: 'Chickpea (Bengal Gram)',
    crop_name_ta: 'கொண்டைக்கடலை',
    image_url: null,
    water_requirement: 'Low',
    water_requirement_ta: 'குறைந்த நீர்',
    growing_duration: '90 – 105 days',
    growing_duration_ta: '90 – 105 நாட்கள்',
    ideal_season: 'Rabi (Oct–Nov)',
    ideal_season_ta: 'ரபி (அக்–நவ)',
    suitable_soils: ['Black Cotton Soil', 'Red Loam'],
    ranges: {
      nitrogen: [20, 60],
      phosphorus: [25, 65],
      potassium: [80, 175],
      ph: [6.0, 7.8],
      moisture: [26, 50],
      temperature: [18, 29],
      rainfall: [350, 700],
    },
    considerations: [
      'Thrives on residual moisture in black cotton and clay-loam soils.',
      'Avoid excess irrigation during vegetative stage to prevent wilt.',
      'Use bird perches and pheromone traps to manage pod borer.',
    ],
    considerations_ta: [
      'கரிசல் மண்ணில் உள்ள எஞ்சிய ஈரப்பதத்திலேயே நன்கு வளரும்.',
      'வாடல் நோயை தவிர்க்க அதிகப்படியான நீர்ப்பாசனத்தை தவிர்க்கவும்.',
      'காய்ப்புழுவை கட்டுப்படுத்த இனக்கவர்ச்சிப் பொறி பயன்படுத்தவும்.',
    ],
  },
];

function scoreRange(
  value: number,
  [min, max]: [number, number],
  tolerance: number
): { score: number; status: 'optimal' | 'acceptable' | 'outside' } {
  if (value >= min && value <= max) {
    return { score: 100, status: 'optimal' };
  }
  const distance = value < min ? min - value : value - max;
  if (distance <= tolerance) {
    const ratio = 1 - distance / tolerance;
    return { score: Math.round(62 + ratio * 30), status: 'acceptable' };
  }
  const excess = distance - tolerance;
  const penalty = Math.min(55, Math.round((excess / Math.max(tolerance, 1)) * 45));
  return { score: Math.max(12, 55 - penalty), status: 'outside' };
}

export function recommendCrops(
  params: CropInputParams,
  limit = 5
): CropRecommendation[] {
  const results = CROP_KNOWLEDGE_BASE.map((crop) => {
    const phMatch = scoreRange(params.ph, crop.ranges.ph, 0.8);
    const moistureMatch = scoreRange(params.moisture, crop.ranges.moisture, 14);
    const nMatch = scoreRange(params.nitrogen, crop.ranges.nitrogen, 25);
    const pMatch = scoreRange(params.phosphorus, crop.ranges.phosphorus, 18);
    const kMatch = scoreRange(params.potassium, crop.ranges.potassium, 45);
    const soilMatched = crop.suitable_soils.includes(params.soil_type);
    const soilScore = soilMatched ? 100 : 52;

    const hasRainfall = typeof params.rainfall === 'number' && Number.isFinite(params.rainfall) && params.rainfall > 0;
    const rainMatch = hasRainfall
      ? scoreRange(params.rainfall!, crop.ranges.rainfall, 280)
      : null;

    // Regional suitability bonus when Namakkal or user location is noted
    const weightedScore = hasRainfall && rainMatch
      ? phMatch.score * 0.22 +
        moistureMatch.score * 0.2 +
        nMatch.score * 0.14 +
        pMatch.score * 0.11 +
        kMatch.score * 0.13 +
        rainMatch.score * 0.1 +
        soilScore * 0.1
      : phMatch.score * 0.24 +
        moistureMatch.score * 0.22 +
        nMatch.score * 0.16 +
        pMatch.score * 0.12 +
        kMatch.score * 0.15 +
        soilScore * 0.11;

    const suitability_score = Math.min(98, Math.max(25, Math.round(weightedScore)));

    const parameter_matches: ParameterMatch[] = [
      {
        parameter: 'Nitrogen (N)',
        actualValue: `${Math.round(params.nitrogen)} mg/kg`,
        idealRange: `${crop.ranges.nitrogen[0]} – ${crop.ranges.nitrogen[1]} mg/kg`,
        status: nMatch.status,
        score: nMatch.score,
      },
      {
        parameter: 'Phosphorus (P)',
        actualValue: `${Math.round(params.phosphorus)} mg/kg`,
        idealRange: `${crop.ranges.phosphorus[0]} – ${crop.ranges.phosphorus[1]} mg/kg`,
        status: pMatch.status,
        score: pMatch.score,
      },
      {
        parameter: 'Potassium (K)',
        actualValue: `${Math.round(params.potassium)} mg/kg`,
        idealRange: `${crop.ranges.potassium[0]} – ${crop.ranges.potassium[1]} mg/kg`,
        status: kMatch.status,
        score: kMatch.score,
      },
      {
        parameter: 'Soil pH',
        actualValue: `${params.ph.toFixed(1)}`,
        idealRange: `${crop.ranges.ph[0].toFixed(1)} – ${crop.ranges.ph[1].toFixed(1)}`,
        status: phMatch.status,
        score: phMatch.score,
      },
      {
        parameter: 'Soil Moisture',
        actualValue: `${Math.round(params.moisture)}%`,
        idealRange: `${crop.ranges.moisture[0]}% – ${crop.ranges.moisture[1]}%`,
        status: moistureMatch.status,
        score: moistureMatch.score,
      },
      {
        parameter: 'Soil Type',
        actualValue: params.soil_type,
        idealRange: crop.suitable_soils.join(', '),
        status: soilMatched ? 'optimal' : 'acceptable',
        score: soilScore,
      },
    ];

    if (hasRainfall && rainMatch) {
      parameter_matches.push({
        parameter: 'Seasonal Rainfall',
        actualValue: `${Math.round(params.rainfall!)} mm`,
        idealRange: `${crop.ranges.rainfall[0]} – ${crop.ranges.rainfall[1]} mm`,
        status: rainMatch.status,
        score: rainMatch.score,
      });
    }

    const optimalFactors = parameter_matches
      .filter((m) => m.status === 'optimal')
      .map((m) => m.parameter.toLowerCase());
    const attentionFactors = parameter_matches
      .filter((m) => m.status === 'outside')
      .map((m) => m.parameter.toLowerCase());

    const locationNote = params.location ? ` for ${params.location}` : '';
    const explanation =
      optimalFactors.length > 0
        ? `${crop.crop_name} scores ${suitability_score}%${locationNote} because your ${optimalFactors
            .slice(0, 3)
            .join(', ')} fall within its suitable range${
            attentionFactors.length > 0
              ? `, though ${attentionFactors.slice(0, 2).join(' and ')} may need adjustment.`
              : '.'
          }`
        : `${crop.crop_name} shows moderate compatibility (${suitability_score}%) for ${params.soil_type}${locationNote}; review ${attentionFactors
            .slice(0, 2)
            .join(' and ')} before sowing.`;

    const explanation_ta = `${crop.crop_name_ta} உங்கள் மண் மற்றும் இருப்பிட (${params.location || 'உங்கள் பகுதி'}) அளவுகளின்படி ${suitability_score}% பொருத்தம் கொண்டுள்ளது. pH (${params.ph.toFixed(
      1
    )}), ஈரப்பதம் (${Math.round(params.moisture)}%), N/P/K மற்றும் ${params.soil_type} மண் வகை அடிப்படையில் இது கணக்கிடப்பட்டது.`;

    return {
      crop_id: crop.crop_id,
      crop_name: crop.crop_name,
      crop_name_ta: crop.crop_name_ta,
      suitability_score,
      water_requirement: crop.water_requirement,
      water_requirement_ta: crop.water_requirement_ta,
      growing_duration: crop.growing_duration,
      growing_duration_ta: crop.growing_duration_ta,
      ideal_season: crop.ideal_season,
      ideal_season_ta: crop.ideal_season_ta,
      suitable_soils: crop.suitable_soils,
      image_url: crop.image_url,
      explanation,
      explanation_ta,
      considerations: crop.considerations,
      considerations_ta: crop.considerations_ta,
      parameter_matches,
      engine_type: 'RULE_BASED_PROTOTYPE' as const,
    };
  });

  return results
    .sort((a, b) => b.suitability_score - a.suitability_score)
    .slice(0, limit);
}
