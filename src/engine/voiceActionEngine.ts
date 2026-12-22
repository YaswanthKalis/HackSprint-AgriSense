import { EquipmentCategory, Language } from '../types/agrisense';

export type VoiceIntentType =
  | 'show_soil'
  | 'simulate_sensor'
  | 'show_crops'
  | 'check_prices'
  | 'show_weather'
  | 'generate_report'
  | 'book_equipment'
  | 'open_equipment'
  | 'open_forum'
  | 'open_schemes'
  | 'open_calendar'
  | 'open_settings'
  | 'change_location'
  | 'confirm_action'
  | 'cancel_action'
  | 'ask_ai';

export interface ParsedVoiceIntent {
  type: VoiceIntentType;
  equipmentCategory?: EquipmentCategory;
  locationTarget?: string;
  rawText: string;
}

const CONFIRM_PATTERNS = [
  /^(yes|confirm|ok|okay|sure|proceed|book it|do it)\b/i,
  /(ஆம்|ஆமா|சரி|உறுதி|புக் செய்|பதிவு செய்)/,
  /(हाँ|हां|ठीक है|पुष्टि|कर दो)/,
  /(అవును|సరే|నిర్ధారించు)/,
  /(ಹೌದು|ಸರಿ|ದೃಢೀಕರಿಸಿ)/,
  /(അതെ|ശരി|സ്ഥിരീകരിക്കുക)/,
];

const CANCEL_PATTERNS = [
  /^(no|cancel|stop|never mind|abort)\b/i,
  /(வேண்டாம்|இல்லை|ரத்து|நிறுத்து)/,
  /(नहीं|रद्द|रोको)/,
  /(వద్దు|రద్దు|ఆపు)/,
  /(ಬೇಡ|ರದ್ದು|ನಿಲ್ಲಿಸಿ)/,
  /(വേണ്ട|റദ്ദാക്കുക|നിർത്തുക)/,
];

function detectEquipmentCategory(text: string): EquipmentCategory | undefined {
  const lower = text.toLowerCase();
  if (/(tractor|டிராக்டர்|ट्रैक्टर|ట్రాక్టర్|ಟ್ರಾಕ್ಟರ್|ട്രാക്ടർ)/.test(lower)) return 'tractor';
  if (/(drone|spray|ட்ரோன்|தெளிப்பான்|ड्रोन|డ్రోన్|ಡ್ರೋನ್|ഡ്രോൺ)/.test(lower)) return 'sprayer_drone';
  if (/(harvester|combine|அறுவடை|हार्वेस्टर|హార్వెస్టర్|ಕೊಯ್ಲು|കൊയ്ത്ത്)/.test(lower)) return 'harvester';
  if (/(rotavator|tiller|plough|ரோட்டாவேட்டர்|उழவு|रोटावेटर|రోటావేటర్)/.test(lower)) return 'rotavator';
  if (/(seeder|seed drill|planter|விதைப்பு|सीडर|విత్తన)/.test(lower)) return 'seeder';
  if (/(pump|irrigation pump|பம்பு|मोटर|పంపు)/.test(lower)) return 'irrigation';
  return undefined;
}

export function parseVoiceIntent(rawText: string): ParsedVoiceIntent {
  const text = rawText.trim();
  const lower = text.toLowerCase();

  if (CONFIRM_PATTERNS.some((re) => re.test(text))) {
    return { type: 'confirm_action', rawText: text };
  }
  if (CANCEL_PATTERNS.some((re) => re.test(text))) {
    return { type: 'cancel_action', rawText: text };
  }

  // Change location intent
  const locMatch = text.match(
    /(?:change|set|update|switch)\s+(?:my\s+)?location\s+(?:to|as)\s+(.+)/i
  );
  if (locMatch?.[1]) {
    return {
      type: 'change_location',
      locationTarget: locMatch[1].replace(/[.?]/g, '').trim(),
      rawText: text,
    };
  }
  const tamilLocMatch = text.match(/(.+?)\s*(?:என|க்கு|இடத்திற்கு)\s*இடத்தை\s*மாற்று/);
  if (tamilLocMatch?.[1]) {
    return {
      type: 'change_location',
      locationTarget: tamilLocMatch[1].trim(),
      rawText: text,
    };
  }

  // Book equipment intent (consequential -> requires confirmation!)
  if (
    /(book|reserve|rent|hire)\b/.test(lower) &&
    /(equip|machin|tractor|drone|harvester|rotavator|seeder|pump|this|that)/.test(lower)
  ) {
    return {
      type: 'book_equipment',
      equipmentCategory: detectEquipmentCategory(text),
      rawText: text,
    };
  }
  if (
    /(பதிவு|புக்|வாடகைக்கு|வாடகை|बुक|किराए|బుక్|ಅದ್ದె|ಬುಕ್|ബുക്ക്)/.test(text) &&
    /(கருவி|டிராக்டர்|ட்ரோன்|அறுவடை|ரோட்டாவேட்டர்|இதை|उपकरण|ट्रैक्टर|ड्रोन|పరికరం|ಟ್ರಾಕ್ಟರ್|ഉപകരണം)/.test(text)
  ) {
    return {
      type: 'book_equipment',
      equipmentCategory: detectEquipmentCategory(text),
      rawText: text,
    };
  }

  // Generate farm report
  if (
    /(report|summary pdf|assessment|அறிக்கை|रिपोर्ट|నివేదిక|ವರದಿ|റിപ്പോർട്ട്)/.test(lower) &&
    /(generate|create|make|show|open|download|build|உருவாக்கு|காட்டு|தயார்|बनाएं|दिखाएं|తయారు|ರಚಿಸಿ|ഉണ്ടാക്കുക|)/.test(lower)
  ) {
    return { type: 'generate_report', rawText: text };
  }

  // Simulate sensor reading
  if (
    /(simulate|new reading|refresh sensor|மாதிரி சென்சார்|புதிய அளவீடு|सिमुलेट|సిమ్యులేట్|ಸಿಮ್ಯುಲೇಟ್|സിമുലേറ്റ്)/.test(lower)
  ) {
    return { type: 'simulate_sensor', rawText: text };
  }

  // Show soil readings
  if (
    /(soil|npk|nitrogen|phosphorus|potassium|moisture|sensor|மண்|ஈரப்பதம்|தழைச்சத்து|சென்சார்|मिट्टी|नमी|మట్టి|తేమ|ಮಣ್ಣು|ತೇವಾಂಶ|മണ്ണ്|ഈർപ്പം)/.test(lower) &&
    !/(suitable crop|which crop|பயிர்|फसल|పంట|ಬೆಳೆ|വിള)/.test(lower)
  ) {
    return { type: 'show_soil', rawText: text };
  }

  // Check crop prices / market
  if (
    /(price|rate|market|mandi|sell|விலை|சந்தை|விற்க|भाव|बाजार|मंडी|बेच|ధర|మార్కెట్|బేరం|ಬೆಲೆ|ಮಾರುಕಟ್ಟೆ|വില|വിപണി)/.test(lower)
  ) {
    return { type: 'check_prices', rawText: text };
  }

  // Show suitable crops / recommendations
  if (
    /(suitable crop|recommend|which crop|best crop|crops for|பயிர்|பரிந்துரை|ஏற்ற பயிர்|फसल|सुझाव|పంట|సిఫార్సు|ಬೆಳೆ|ಶಿಫಾರಸು|വിള|നിർദ്ദേശം)/.test(lower)
  ) {
    return { type: 'show_crops', rawText: text };
  }

  // Weather
  if (
    /(weather|rain|forecast|climate|வானிலை|மழை|मौसम|बारिश|వాతావరణం|వర్షం|ಹವಾಮಾನ|ಮಳೆ|കാലാവസ്ഥ|മഴ)/.test(lower)
  ) {
    return { type: 'show_weather', rawText: text };
  }

  // Open forum
  if (/(forum|community|discussion|மன்றம்|சமூகம்|मंच|వేదిక|ವೇದಿಕೆ|വേദി)/.test(lower)) {
    return { type: 'open_forum', rawText: text };
  }

  // Open equipment page
  if (/(equipment|machinery|rental|கருவி|இயந்திரம்|उपकरण|పరికరం|ಉಪಕರಣ|ഉപകരണം)/.test(lower)) {
    return { type: 'open_equipment', equipmentCategory: detectEquipmentCategory(text), rawText: text };
  }

  // Schemes
  if (/(scheme|subsidy|pm.?kisan|திட்டம்|மானியம்|योजना|పథకం|ಯೋಜನೆ|പദ്ധതി)/.test(lower)) {
    return { type: 'open_schemes', rawText: text };
  }

  // Calendar
  if (/(calendar|schedule|நாட்காட்டி|कैलेंडर|క్యాలెండర్|ಕ್ಯಾಲೆಂಡರ್|കലണ്ടർ)/.test(lower)) {
    return { type: 'open_calendar', rawText: text };
  }

  // Settings
  if (/(setting|profile|அமைப்பு|सेटिंग|సెట్టింగ్|ಸೆಟ್ಟಿಂಗ್|ക്രമീകരണം)/.test(lower)) {
    return { type: 'open_settings', rawText: text };
  }

  return { type: 'ask_ai', rawText: text };
}

export const VOICE_SAMPLE_COMMANDS: Record<Language, string[]> = {
  en: [
    'Show my soil readings',
    'Book a tractor',
    'Generate my farm report',
    'Show suitable crops for my location',
    "Check today's crop prices",
    'Show weather forecast',
  ],
  ta: [
    'என் மண் அளவீடுகளைக் காட்டு',
    'டிராக்டர் வாடகைக்கு பதிவு செய்',
    'என் பண்ணை அறிக்கையை உருவாக்கு',
    'என் இடத்திற்கு ஏற்ற பயிர்களைக் காட்டு',
    'இன்றைய பயிர் விலை என்ன?',
    'வானிலை காட்டு',
  ],
  hi: [
    'मेरी मिट्टी की रीडिंग दिखाओ',
    'ट्रैक्टर बुक करो',
    'मेरी फार्म रिपोर्ट बनाओ',
    'मेरे स्थान के लिए सही फसल बताओ',
    'आज के फसल भाव दिखाओ',
    'मौसम बताओ',
  ],
  te: [
    'నా మట్టి రీడింగ్స్ చూపించు',
    'ట్రాక్టర్ బుక్ చేయండి',
    'నా ఫామ్ నివేదిక తయారు చేయి',
    'నా ప్రాంతానికి తగిన పంటలు చూపించు',
    'ఈరోజు పంట ధరలు చెప్పు',
    'వాతావరణం చూపించు',
  ],
  kn: [
    'ನನ್ನ ಮಣ್ಣಿನ ರೀಡಿಂಗ್ ತೋರಿಸಿ',
    'ಟ್ರಾಕ್ಟರ್ ಬುಕ್ ಮಾಡಿ',
    'ನನ್ನ ಫಾರ್ಮ್ ವರದಿ ರಚಿಸಿ',
    'ನನ್ನ ಸ್ಥಳಕ್ಕೆ ಸೂಕ್ತ ಬೆಳೆ ತೋರಿಸಿ',
    'ಇಂದಿನ ಬೆಳೆ ಬೆಲೆ ತೋರಿಸಿ',
  ],
  ml: [
    'എന്റെ മണ്ണ് റീഡിംഗുകൾ കാണിക്കുക',
    'ട്രാക്ടർ ബുക്ക് ചെയ്യുക',
    'എന്റെ ഫാം റിപ്പോർട്ട് ഉണ്ടാക്കുക',
    'എന്റെ സ്ഥലത്തിന് അനുയോജ്യമായ വിളകൾ',
    'ഇന്നത്തെ വിള വില കാണിക്കുക',
  ],
};

let currentAudio: HTMLAudioElement | null = null;

// Warm up browser voices list early
if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  window.speechSynthesis.getVoices();
  window.speechSynthesis.onvoiceschanged = () => {
    window.speechSynthesis.getVoices();
  };
}

// Call synchronously inside click/submit handlers so async TTS audio.play() is never blocked by autoplay policy
export function unlockAudioPlayback() {
  if (typeof window === 'undefined') return;
  try {
    if (!currentAudio) {
      currentAudio = new Audio();
    }
    if ('speechSynthesis' in window) {
      window.speechSynthesis.resume();
    }
  } catch {
    // ignore
  }
}

function splitForTts(text: string, maxLen = 180): string[] {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return [];
  if (cleaned.length <= maxLen) return [cleaned];

  const parts: string[] = [];
  let remaining = cleaned;
  while (remaining.length > maxLen) {
    let cut = remaining.lastIndexOf('.', maxLen);
    if (cut < 40) cut = remaining.lastIndexOf(' ', maxLen);
    if (cut < 40) cut = maxLen;
    parts.push(remaining.slice(0, cut + 1).trim());
    remaining = remaining.slice(cut + 1).trim();
  }
  if (remaining) parts.push(remaining);
  return parts.slice(0, 4);
}

async function playServerTts(text: string, lang: Language): Promise<boolean> {
  try {
    const chunks = splitForTts(text, 180);
    if (chunks.length === 0) return false;
    if (currentAudio) {
      currentAudio.pause();
    } else {
      currentAudio = new Audio();
    }

    for (const chunk of chunks) {
      const url = `/api/tts?lang=${encodeURIComponent(lang)}&text=${encodeURIComponent(chunk)}`;
      const audio = currentAudio;
      audio.preload = 'auto';
      audio.src = url;
      audio.load();
      await new Promise<void>((resolve, reject) => {
        const timeout = window.setTimeout(() => reject(new Error('Audio timeout')), 12000);
        audio.onended = () => {
          window.clearTimeout(timeout);
          resolve();
        };
        audio.onerror = () => {
          window.clearTimeout(timeout);
          reject(new Error('Audio playback failed'));
        };
        audio.play().catch((err) => {
          window.clearTimeout(timeout);
          reject(err);
        });
      });
    }
    return true;
  } catch {
    return false;
  }
}

export function stopSpeaking() {
  if (currentAudio) {
    currentAudio.pause();
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}

function speakNative(text: string, langCode: string, matchedVoice?: SpeechSynthesisVoice) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    window.setTimeout(() => {
      try {
        window.speechSynthesis.resume();
        const utter = new SpeechSynthesisUtterance(text);
        if (matchedVoice) {
          utter.voice = matchedVoice;
          utter.lang = matchedVoice.lang;
        } else {
          utter.lang = langCode;
        }
        utter.rate = 0.96;
        window.speechSynthesis.speak(utter);
      } catch {
        // ignore
      }
    }, 50);
  } catch {
    // ignore
  }
}

export function speakText(text: string, lang: Language, enabled = true) {
  if (!enabled || typeof window === 'undefined' || !text.trim()) return;
  stopSpeaking();

  const codeMap: Record<Language, string> = {
    en: 'en-IN',
    ta: 'ta-IN',
    hi: 'hi-IN',
    te: 'te-IN',
    kn: 'kn-IN',
    ml: 'ml-IN',
  };
  const targetCode = codeMap[lang] || 'en-IN';

  // For regional Indian languages, prefer our server TTS first if available, or native voice when present
  const voices =
    'speechSynthesis' in window ? window.speechSynthesis.getVoices() : [];
  const matchedVoice = voices.find(
    (v) =>
      v.lang.toLowerCase() === targetCode.toLowerCase() ||
      v.lang.toLowerCase().startsWith(`${lang.toLowerCase()}-`) ||
      v.lang.toLowerCase() === lang.toLowerCase()
  );

  if (matchedVoice && lang === 'en') {
    speakNative(text, targetCode, matchedVoice);
    return;
  }

  // Try server TTS first for reliable pronunciation across Tamil, Hindi, Telugu, Kannada, Malayalam
  void playServerTts(text, lang).then((ok) => {
    if (!ok) {
      speakNative(text, targetCode, matchedVoice);
    }
  });
}
