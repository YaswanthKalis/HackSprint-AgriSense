import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Globe,
  Keyboard,
  Mic,
  MicOff,
  Send,
  Volume2,
  VolumeX,
  X,
  AlertCircle,
} from 'lucide-react';
import { useAgriSense } from '../../context/AgriSenseContext';
import { REFERENCE_MARKET_PRICES, sourceLabelForReading } from '../../data/agrisenseData';
import { buildLocalAssistantReply, parseJsonSafe } from '../../lib/apiClient';
import { LANGUAGE_OPTIONS } from '../../i18n/translations';
import {
  VOICE_SAMPLE_COMMANDS,
  parseVoiceIntent,
  speakText,
  stopSpeaking,
  unlockAudioPlayback,
} from '../../engine/voiceActionEngine';
import { EquipmentListing, Language } from '../../types/agrisense';

interface VoiceMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  status?: 'success' | 'error' | 'info';
  timestamp: string;
}

interface PendingBookingConfirm {
  equipment: EquipmentListing;
  startDate: string;
  durationCount: number;
  durationUnit: 'hours' | 'days';
  estimatedTotal: number;
}

declare global {
  interface Window {
    SpeechRecognition?: any;
    webkitSpeechRecognition?: any;
  }
}

const L = (lang: Language, map: Partial<Record<Language, string>> & { en: string }): string =>
  map[lang] ?? map.en;

export const VoiceAssistantWidget: React.FC = () => {
  const {
    activePage,
    voiceDrawerOpen,
    setVoiceDrawerOpen,
    preferences,
    setLanguage,
    updatePreferences,
    activeFarm,
    latestReading,
    weather,
    equipmentListings,
    createBookingRequest,
    setActivePage,
    syncFromSupabase,
    updateFarmLocation,
    pushNotification,
    topCropRecommendations,
    farmerMarketPrices,
    logSimulationEvent,
  } = useAgriSense();

  const lang = preferences.language;
  const voiceEnabled = preferences.voiceReplyEnabled;

  const [inputMode, setInputMode] = useState<'voice' | 'text'>('voice');
  const [listening, setListening] = useState(false);
  const [textInput, setTextInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [pendingBooking, setPendingBooking] = useState<PendingBookingConfirm | null>(null);
  const [messages, setMessages] = useState<VoiceMessage[]>([
    {
      id: 'voice-welcome',
      role: 'assistant',
      text:
        lang === 'ta'
          ? 'வணக்கம்! மைக்ரோஃபோனை அழுத்தி தமிழ் அல்லது உங்கள் விருப்ப மொழியில் கட்டளைகளைக் கூறுங்கள்.'
          : 'Hello! Tap the mic or type a command in Tamil, English, Hindi, Telugu, Kannada, or Malayalam.',
      status: 'info',
      timestamp: new Date().toISOString(),
    },
  ]);

  const recognitionRef = useRef<any>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === 'voice-welcome'
          ? {
              ...m,
              text: L(lang, {
                en: 'Hello! Tap the mic or type a command in Tamil, English, Hindi, Telugu, Kannada, or Malayalam.',
                ta: 'வணக்கம்! மைக்ரோஃபோனை அழுத்தி தமிழ் அல்லது உங்கள் விருப்ப மொழியில் கட்டளைகளைக் கூறுங்கள்.',
                hi: 'नमस्ते! माइक दबाएं और अपनी भाषा में बोलें या टाइप करें।',
                te: 'నమస్కారం! మైక్ నొక్కి మీ భాషలో మాట్లాడండి లేదా టైప్ చేయండి.',
                kn: 'ನಮಸ್ಕಾರ! ಮೈಕ್ ಒತ್ತಿ ನಿಮ್ಮ ಭಾಷೆಯಲ್ಲಿ ಮಾತನಾಡಿ ಅಥವಾ ಟೈಪ್ ಮಾಡಿ.',
                ml: 'നമസ്കാരം! മൈക്ക് അമർത്തി നിങ്ങളുടെ ഭാഷയിൽ സംസാരിക്കുകയോ ടൈപ്പ് ചെയ്യുകയോ ചെയ്യുക.',
              }),
            }
          : m
      )
    );
  }, [lang]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, pendingBooking]);

  const addAssistantReply = (text: string, status: VoiceMessage['status'] = 'success') => {
    setMessages((prev) => [
      ...prev,
      { id: `va-${Date.now()}`, role: 'assistant', text, status, timestamp: new Date().toISOString() },
    ]);
    speakText(text, lang, voiceEnabled);
  };

  const confirmEquipmentBooking = (booking: PendingBookingConfirm) => {
    createBookingRequest({
      equipment_id: booking.equipment.id,
      equipment_name: booking.equipment.name,
      owner_name: booking.equipment.owner_name,
      district: booking.equipment.district,
      start_date: booking.startDate,
      duration_count: booking.durationCount,
      duration_unit: booking.durationUnit,
      with_operator: booking.equipment.operator_included,
      delivery_option: 'field_delivery',
      estimated_total: booking.estimatedTotal,
      crop_stage: booking.equipment.stage_tags[0] ?? 'land_prep',
      notes: 'Requested via Voice Assistant',
    });
    logSimulationEvent({
      farm_id: activeFarm.farm_id,
      event_type: 'VOICE_ACTION',
      title: `Voice confirmed booking: ${booking.equipment.name}`,
      payload: { equipment_id: booking.equipment.id, start_date: booking.startDate },
    });
    setPendingBooking(null);
    setActivePage('equipment');
    const msg = L(lang, {
      en: `Confirmed! Rental request submitted for ${booking.equipment.name} on ${booking.startDate} (Est. ₹${booking.estimatedTotal.toLocaleString('en-IN')}).`,
      ta: `${booking.equipment.name_ta} வெற்றிகரமாக ${booking.startDate} அன்று பதிவு செய்யப்பட்டது. மதிப்பிடப்பட்ட கட்டணம் ₹${booking.estimatedTotal}.`,
      hi: `पुष्टि हो गई! ${booking.equipment.name} के लिए ${booking.startDate} की बुकिंग दर्ज की गई (अनुमानित ₹${booking.estimatedTotal.toLocaleString('en-IN')})।`,
      te: `నిర్ధారించబడింది! ${booking.equipment.name} కోసం ${booking.startDate} బుకింగ్ నమోదు చేయబడింది (అంచనా ₹${booking.estimatedTotal.toLocaleString('en-IN')}).`,
      kn: `ದೃಢೀಕರಿಸಲಾಗಿದೆ! ${booking.equipment.name} ಅನ್ನು ${booking.startDate} ಕ್ಕೆ ಬುಕ್ ಮಾಡಲಾಗಿದೆ (ಅಂದಾಜು ₹${booking.estimatedTotal.toLocaleString('en-IN')}).`,
      ml: `സ്ഥിരീകരിച്ചു! ${booking.equipment.name} ${booking.startDate}-ന് ബുക്ക് ചെയ്തു (ഏകദേശം ₹${booking.estimatedTotal.toLocaleString('en-IN')}).`,
    });
    addAssistantReply(msg, 'success');
  };

  const executeCommand = async (rawText: string) => {
    unlockAudioPlayback();
    const clean = rawText.trim();
    if (!clean) return;
    setErrorMsg(null);
    setMessages((prev) => [
      ...prev,
      { id: `vu-${Date.now()}`, role: 'user', text: clean, timestamp: new Date().toISOString() },
    ]);
    setTextInput('');

    const intent = parseVoiceIntent(clean);

    // Handle pending confirmation first
    if (intent.type === 'confirm_action' && pendingBooking) {
      confirmEquipmentBooking(pendingBooking);
      return;
    }
    if (intent.type === 'cancel_action' && pendingBooking) {
      setPendingBooking(null);
      addAssistantReply(
        lang === 'ta' ? 'கருவி முன்பதிவு ரத்து செய்யப்பட்டது.' : 'Booking request cancelled.',
        'info'
      );
      return;
    }

    switch (intent.type) {
      case 'show_soil': {
        setActivePage('soil');
        if (!latestReading) {
          addAssistantReply(
            L(lang, {
              en: 'No soil readings recorded yet. Please enter your NPK, pH, and moisture values manually or start Sensor Simulation on the Soil page.',
              ta: 'தற்போது மண் அளவுகள் இல்லை. மண் பக்கத்தில் கைமுறையாக NPK & ஈரப்பதத்தை உள்ளிடவும் அல்லது மாதிரி சென்சார் தொடங்கவும்.',
              hi: 'अभी तक कोई मिट्टी रीडिंग दर्ज नहीं है। कृपया मृदा पृष्ठ पर NPK और नमी दर्ज करें या सिमुलेशन शुरू करें।',
              te: 'ఇంకా మట్టి రీడింగ్స్ నమోదు కాలేదు. దయచేసి మట్టి పేజీలో NPK మరియు తేమను నమోదు చేయండి.',
              kn: 'ಇನ್ನೂ ಮಣ್ಣಿನ ರೀಡಿಂಗ್ ದಾಖಲಾಗಿಲ್ಲ. ದಯವಿಟ್ಟು NPK ಮತ್ತು ತೇವಾಂಶವನ್ನು ನಮೂದಿಸಿ.',
              ml: 'മണ്ണ് റീഡിംഗുകൾ ഇതുവരെ നൽകിയിട്ടില്ല. ദയവായി NPK, ഈർപ്പം എന്നിവ നൽകുക.',
            }),
            'info'
          );
        } else {
          const src = sourceLabelForReading(latestReading.source);
          addAssistantReply(
            L(lang, {
              en: `Showing your soil readings (${src.label}): Nitrogen ${latestReading.nitrogen}, Phosphorus ${latestReading.phosphorus}, Potassium ${latestReading.potassium} mg/kg, pH ${latestReading.ph.toFixed(1)}, Moisture ${latestReading.moisture}%.`,
              ta: `உங்கள் மண் அளவுகள் (${src.label_ta}): N ${latestReading.nitrogen}, P ${latestReading.phosphorus}, K ${latestReading.potassium} mg/kg, pH ${latestReading.ph.toFixed(1)}, ஈரப்பதம் ${latestReading.moisture}%.`,
              hi: `आपकी मिट्टी की रीडिंग: नाइट्रोजन ${latestReading.nitrogen}, फॉस्फोरस ${latestReading.phosphorus}, पोटाशियम ${latestReading.potassium} mg/kg, pH ${latestReading.ph.toFixed(1)}, नमी ${latestReading.moisture}%।`,
              te: `మీ మట్టి రీడింగ్స్: N ${latestReading.nitrogen}, P ${latestReading.phosphorus}, K ${latestReading.potassium} mg/kg, pH ${latestReading.ph.toFixed(1)}, తేమ ${latestReading.moisture}%.`,
              kn: `ನಿಮ್ಮ ಮಣ್ಣಿನ ರೀಡಿಂಗ್: N ${latestReading.nitrogen}, P ${latestReading.phosphorus}, K ${latestReading.potassium} mg/kg, pH ${latestReading.ph.toFixed(1)}, ತೇವಾಂಶ ${latestReading.moisture}%.`,
              ml: `നിങ്ങളുടെ മണ്ണ് റീഡിംഗുകൾ: N ${latestReading.nitrogen}, P ${latestReading.phosphorus}, K ${latestReading.potassium} mg/kg, pH ${latestReading.ph.toFixed(1)}, ഈർപ്പം ${latestReading.moisture}%.`,
            }),
            'success'
          );
        }
        return;
      }

      case 'sync_sensor': {
        void syncFromSupabase(false);
        setActivePage('overview');
        addAssistantReply(
          L(lang, {
            en: 'Syncing the latest live sensor reading from Supabase and updating Overview.',
            ta: 'Supabase-இல் இருந்து நேரடி சென்சார் அளவீடு ஒத்திசைக்கப்படுகிறது.',
            hi: 'Supabase से नवीनतम सेंसर रीडिंग सिंक की जा रही है।',
            te: 'Supabase నుండి తాజా సెన్సార్ రీడింగ్ సమకాలీకరించబడుతోంది.',
            kn: 'Supabase ನಿಂದ ಇತ್ತೀಚಿನ ಸೆನ್ಸಾರ್ ರೀಡಿಂಗ್ ಸಿಂಕ್ ಮಾಡಲಾಗುತ್ತಿದೆ.',
            ml: 'Supabase-ൽ നിന്ന് ഏറ്റവും പുതിയ സെൻസർ റീഡിംഗ് സിങ്ക് ചെയ്യുന്നു.',
          }),
          'success'
        );
        return;
      }

      case 'show_crops': {
        setActivePage('crops');
        if (!latestReading || topCropRecommendations.length === 0) {
          addAssistantReply(
            L(lang, {
              en: 'Opened Crop Recommendations. Please enter your soil NPK, pH, and moisture values first to generate tailored crop matches.',
              ta: 'பயிர் பரிந்துரைகள் திறக்கப்பட்டது. முதலில் உங்கள் NPK மற்றும் ஈரப்பத மதிப்புகளை உள்ளிடவும்.',
              hi: 'फसल सुझाव खोले गए हैं। सटीक सुझाव के लिए कृपया पहले मिट्टी के NPK और नमी के मान दर्ज करें।',
              te: 'పంట సిఫార్సులు తెరవబడ్డాయి. దయచేసి ముందుగా మట్టి NPK మరియు తేమ విలువలను నమోదు చేయండి.',
              kn: 'ಬೆಳೆ ಶಿಫಾರಸುಗಳನ್ನು ತೆರೆಯಲಾಗಿದೆ. ದಯವಿಟ್ಟು ಮೊದಲು ಮಣ್ಣಿನ NPK ಮತ್ತು ತೇವಾಂಶವನ್ನು ನಮೂದಿಸಿ.',
              ml: 'വിള നിർദ്ദേശങ്ങൾ തുറന്നു. ദയവായി ആദ്യം മണ്ണിന്റെ NPK, ഈർപ്പം എന്നിവ നൽകുക.',
            }),
            'info'
          );
        } else {
          const topNames = topCropRecommendations
            .slice(0, 3)
            .map((c) => (lang === 'ta' ? c.crop_name_ta : c.crop_name))
            .join(', ');
          addAssistantReply(
            L(lang, {
              en: `Top suitable crops for ${activeFarm.location || 'your location'} based on your soil inputs: ${topNames}.`,
              ta: `உங்கள் ${activeFarm.location || 'பகுதி'} மற்றும் மண் அளவுகளுக்கு ஏற்ற சிறந்த பயிர்கள்: ${topNames}.`,
              hi: `${activeFarm.location || 'आपके स्थान'} के लिए उपयुक्त प्रमुख फसलें: ${topNames}।`,
              te: `${activeFarm.location || 'మీ ప్రాంతానికి'} తగిన ప్రధాన పంటలు: ${topNames}.`,
              kn: `${activeFarm.location || 'ನಿಮ್ಮ ಸ್ಥಳಕ್ಕೆ'} ಸೂಕ್ತವಾದ ಪ್ರಮುಖ ಬೆಳೆಗಳು: ${topNames}.`,
              ml: `${activeFarm.location || 'നിങ്ങളുടെ സ്ഥലത്തിന്'} അനുയോജ്യമായ പ്രധാന വിളകൾ: ${topNames}.`,
            }),
            'success'
          );
        }
        return;
      }

      case 'check_prices': {
        setActivePage('market');
        const allPrices = [...farmerMarketPrices, ...REFERENCE_MARKET_PRICES];
        const sample = allPrices[0];
        if (!sample) {
          addAssistantReply(
            lang === 'ta'
              ? 'தற்போது நம்பகமான சந்தை விலை தரவு கிடைக்கவில்லை.'
              : 'Market page opened, but no reliable price records are currently available.',
            'info'
          );
        } else {
          const srcNote =
            sample.source === 'FARMER_ENTRY'
              ? 'your recorded local rate'
              : sample.source === 'LIVE_API'
              ? 'live mandi feed'
              : 'reference historical dataset';
          addAssistantReply(
            lang === 'ta'
              ? `சந்தை விலை பகுப்பாய்வு திறக்கப்பட்டது. உதாரணம்: ${sample.crop_name_ta} (${sample.market_name}) ₹${sample.latest_price_quintal}/குவிண்டால் (${sample.price_date}).`
              : `Opened Market Prices (${srcNote}). For example, ${sample.crop_name} at ${sample.market_name} is ₹${sample.latest_price_quintal.toLocaleString('en-IN')}/quintal as of ${sample.price_date}.`,
            'success'
          );
        }
        return;
      }

      case 'show_weather': {
        setActivePage('weather');
        if (weather.status === 'loaded') {
          addAssistantReply(
            lang === 'ta'
              ? `${weather.resolved_name || weather.location}: ${weather.temperature}°C, ஈரப்பதம் ${weather.humidity}%, மழை வாய்ப்பு ${weather.rainfall_probability}%.`
              : `Live weather for ${weather.resolved_name || weather.location}: ${weather.temperature}°C, ${weather.condition}, Humidity ${weather.humidity}%, Rain chance ${weather.rainfall_probability}%.`,
            'success'
          );
        } else {
          addAssistantReply(
            lang === 'ta'
              ? 'வானிலை தரவு தற்போது கிடைக்கவில்லை. உங்கள் இருப்பிடத்தைச் சரிபார்க்கவும்.'
              : 'Weather page opened. Live weather data is currently unavailable for this location.',
            'info'
          );
        }
        return;
      }

      case 'generate_report': {
        setActivePage('reports');
        const missing: string[] = [];
        if (!activeFarm.farmer_name.trim()) missing.push('Farmer Name');
        if (!activeFarm.location.trim()) missing.push('Location');
        if (!activeFarm.area_acres || activeFarm.area_acres <= 0) missing.push('Farm Area');
        if (!latestReading) missing.push('Soil Readings (N, P, K, Moisture)');

        if (missing.length > 0) {
          addAssistantReply(
            lang === 'ta'
              ? `அறிக்கை உருவாக்க இன்னும் சில விவரங்கள் தேவை: ${missing.join(', ')}. அறிக்கைகள் பக்கத்தில் அவற்றை நிரப்பவும்.`
              : `Opened Reports. Before generating an accurate report, please provide: ${missing.join(', ')}.`,
            'info'
          );
        } else {
          pushNotification({
            id: `notif-voice-report-${Date.now()}`,
            severity: 'success',
            category: 'report',
            title: 'Farm report ready',
            title_ta: 'பண்ணை அறிக்கை தயார்',
            description: `Generated strictly from your recorded data for ${activeFarm.location}.`,
            description_ta: `${activeFarm.location} பதிவு செய்யப்பட்ட தரவுகளின் அடிப்படையில்.`,
            target_page: 'reports',
          });
          addAssistantReply(
            lang === 'ta'
              ? 'உங்கள் பதிவு செய்யப்பட்ட தரவுகளை மட்டும் பயன்படுத்தி பண்ணை அறிக்கை தயார் செய்யப்பட்டுள்ளது.'
              : 'Your farm assessment report is ready using only your submitted and recorded data.',
            'success'
          );
        }
        return;
      }

      case 'book_equipment': {
        const candidate =
          equipmentListings.find(
            (e) =>
              (!intent.equipmentCategory || e.category === intent.equipmentCategory) &&
              e.availability_status !== 'booked'
          ) ?? equipmentListings[0];

        if (!candidate) {
          addAssistantReply(
            lang === 'ta' ? 'வாடகைக்கு கருவிகள் எதுவும் கிடைக்கவில்லை.' : 'No equipment listings found to book.',
            'error'
          );
          return;
        }

        const startDate = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
        const durationCount = 2;
        const estimatedTotal = candidate.hourly_rate * durationCount + 250;
        setPendingBooking({
          equipment: candidate,
          startDate,
          durationCount,
          durationUnit: 'hours',
          estimatedTotal,
        });
        setActivePage('equipment');
        addAssistantReply(
          lang === 'ta'
            ? `${candidate.name_ta} கருவியை ${startDate} அன்று ${durationCount} மணி நேரத்திற்கு (மதிப்பீடு ₹${estimatedTotal}) பதிவு செய்யலாமா? "ஆம்" என்று கூறவும் அல்லது உறுதிப்படுத்தும் பொத்தானை அழுத்தவும்.`
            : `Please confirm: book ${candidate.name} (${candidate.district}) on ${startDate} for ${durationCount} hours with field delivery (Est. ₹${estimatedTotal.toLocaleString('en-IN')})? Say "Yes" or tap Confirm.`,
          'info'
        );
        return;
      }

      case 'open_equipment': {
        setActivePage('equipment');
        addAssistantReply(
          lang === 'ta' ? 'கருவி வாடகைப் பக்கம் திறக்கப்பட்டது.' : 'Opened Equipment Rental.',
          'success'
        );
        return;
      }

      case 'open_forum': {
        setActivePage('forum');
        addAssistantReply(
          lang === 'ta' ? 'விவசாயிகள் சமூக மன்றம் திறக்கப்பட்டது.' : 'Opened the Community Forum.',
          'success'
        );
        return;
      }

      case 'open_schemes': {
        setActivePage('schemes');
        addAssistantReply(
          lang === 'ta' ? 'அரசு திட்டங்கள் பக்கம் திறக்கப்பட்டது.' : 'Opened Government Schemes.',
          'success'
        );
        return;
      }

      case 'open_calendar': {
        setActivePage('calendar');
        addAssistantReply(
          lang === 'ta' ? 'பயிர் நாட்காட்டி திறக்கப்பட்டது.' : 'Opened Dynamic Crop Calendar.',
          'success'
        );
        return;
      }

      case 'open_settings': {
        setActivePage('settings');
        addAssistantReply(
          lang === 'ta' ? 'அமைப்புகள் பக்கம் திறக்கப்பட்டது.' : 'Opened Settings.',
          'success'
        );
        return;
      }

      case 'change_location': {
        if (intent.locationTarget) {
          await updateFarmLocation(intent.locationTarget);
          addAssistantReply(
            lang === 'ta'
              ? `உங்கள் இருப்பிடம் ${intent.locationTarget} என மாற்றப்பட்டு வானிலை புதுப்பிக்கப்படுகிறது.`
              : `Location updated to ${intent.locationTarget}. Fetching live weather now.`,
            'success'
          );
          return;
        }
        break;
      }

      case 'ask_ai':
      default: {
        setBusy(true);
        try {
          const res = await fetch('/api/assistant/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              message: clean,
              language: lang,
              farmContext: {
                location: activeFarm.location,
                soil_type: activeFarm.soil_type,
                area_acres: activeFarm.area_acres,
                has_soil_data: Boolean(latestReading),
                nitrogen: latestReading?.nitrogen,
                phosphorus: latestReading?.phosphorus,
                potassium: latestReading?.potassium,
                ph: latestReading?.ph,
                moisture: latestReading?.moisture,
                source_label: latestReading ? sourceLabelForReading(latestReading.source).label : undefined,
                weather_summary:
                  weather.status === 'loaded'
                    ? `${weather.condition}, ${weather.temperature}°C, Rain ${weather.rainfall_probability}%`
                    : 'Unavailable',
              },
            }),
          });
          const data = await parseJsonSafe<any>(res);
          const replyText =
            res.ok && data?.reply
              ? data.reply
              : buildLocalAssistantReply(clean, lang, {
                  location: activeFarm.location,
                  has_soil_data: Boolean(latestReading),
                  nitrogen: latestReading?.nitrogen,
                  phosphorus: latestReading?.phosphorus,
                  potassium: latestReading?.potassium,
                  ph: latestReading?.ph,
                  moisture: latestReading?.moisture,
                  source_label: latestReading ? sourceLabelForReading(latestReading.source).label : undefined,
                });
          addAssistantReply(replyText, 'success');
        } catch {
          const fallback = buildLocalAssistantReply(clean, lang, {
            location: activeFarm.location,
            has_soil_data: Boolean(latestReading),
            nitrogen: latestReading?.nitrogen,
            phosphorus: latestReading?.phosphorus,
            potassium: latestReading?.potassium,
            ph: latestReading?.ph,
            moisture: latestReading?.moisture,
            source_label: latestReading ? sourceLabelForReading(latestReading.source).label : undefined,
          });
          addAssistantReply(fallback, 'success');
        } finally {
          setBusy(false);
        }
      }
    }
  };

  const startListening = () => {
    unlockAudioPlayback();
    setErrorMsg(null);
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) {
      setErrorMsg(
        'Voice recognition is not supported in this browser. Please switch to Manual Text input or use Chrome/Edge.'
      );
      setInputMode('text');
      return;
    }

    try {
      const rec = new SpeechRec();
      const speechCode = LANGUAGE_OPTIONS.find((l) => l.code === lang)?.speechCode || 'en-IN';
      rec.lang = speechCode;
      rec.interimResults = false;
      rec.maxAlternatives = 1;

      rec.onstart = () => setListening(true);
      rec.onend = () => setListening(false);
      rec.onerror = (ev: any) => {
        setListening(false);
        setErrorMsg(`Microphone error: ${ev.error || 'could not hear speech'}. You can retry or type below.`);
      };
      rec.onresult = (ev: any) => {
        const transcript = ev?.results?.[0]?.[0]?.transcript || '';
        if (transcript) {
          void executeCommand(transcript);
        }
      };

      recognitionRef.current = rec;
      rec.start();
    } catch {
      setListening(false);
      setErrorMsg('Could not start microphone listening.');
    }
  };

  const stopListening = () => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // ignore
    }
    setListening(false);
  };

  return (
    <>
      {/* Persistent Floating Voice Assistant Button (Hidden on Assistant page so it never overlaps Send) */}
      {!voiceDrawerOpen && activePage !== 'assistant' && (
        <button
          type="button"
          onClick={() => setVoiceDrawerOpen(true)}
          aria-label="Open Multilingual Voice Assistant"
          title="Open Voice Assistant"
          className="fixed bottom-5 right-5 z-40 no-print inline-flex items-center gap-2 px-4 py-3 rounded-full bg-gradient-to-r from-[#1E5231] to-[#2D7A49] text-white shadow-xl hover:shadow-2xl hover:scale-[1.03] active:scale-[0.98] transition-all border border-white/20"
        >
          <Mic className="w-5 h-5" />
          <span className="hidden sm:inline text-xs font-bold tracking-wide">
            {lang === 'ta' ? 'குரல் உதவியாளர்' : 'Voice Assistant'}
          </span>
        </button>
      )}

      {/* Expandable Multilingual Voice Assistant Drawer */}
      {voiceDrawerOpen && (
        <div
          role="dialog"
          aria-label="Multilingual Voice Assistant"
          className="fixed bottom-4 right-4 z-50 no-print w-[calc(100vw-2rem)] sm:w-[400px] max-h-[82vh] bg-white dark:bg-[#131B16] border border-[#E0E5DA] dark:border-[#243129] rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="px-4 py-3 bg-gradient-to-r from-[#163D24] to-[#245B36] text-white flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-sm font-display font-bold flex items-center gap-2">
                <Mic className="w-4 h-4 text-[#8CE6A8]" />
                <span>{lang === 'ta' ? 'குரல் உதவியாளர்' : 'AgriSense Voice Assistant'}</span>
              </div>
              <div className="text-[10px] text-[#CFE5D4]">
                Speak or type commands in 6 Indian languages
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  const next = !voiceEnabled;
                  if (!next) stopSpeaking();
                  updatePreferences({ voiceReplyEnabled: next });
                }}
                title={voiceEnabled ? 'Mute voice replies' : 'Enable voice replies'}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20"
              >
                {voiceEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={() => {
                  stopListening();
                  setVoiceDrawerOpen(false);
                }}
                aria-label="Close voice assistant"
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Language + Mode Toolbar */}
          <div className="px-3.5 py-2.5 border-b border-[#E0E5DA] dark:border-[#243129] bg-[#F7F9F4] dark:bg-[#0E1511] flex items-center justify-between gap-2">
            <div className="relative flex items-center">
              <Globe className="w-3.5 h-3.5 text-[#667568] absolute left-2 pointer-events-none" />
              <select
                aria-label="Voice language"
                value={lang}
                onChange={(e) => setLanguage(e.target.value as Language)}
                className="pl-7 pr-2 py-1 text-xs font-medium bg-white dark:bg-[#19231C] border border-[#E0E5DA] dark:border-[#28372D] rounded-md text-[#1F2B22] dark:text-[#EDF2ED]"
              >
                {LANGUAGE_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.nativeLabel}
                  </option>
                ))}
              </select>
            </div>

            <div className="inline-flex p-0.5 rounded-lg bg-white dark:bg-[#19231C] border border-[#E0E5DA] dark:border-[#28372D]">
              <button
                type="button"
                onClick={() => setInputMode('voice')}
                className={`px-2.5 py-1 text-[11px] font-semibold rounded-md flex items-center gap-1 ${
                  inputMode === 'voice' ? 'bg-[#1E5231] text-white' : 'text-[#667568]'
                }`}
              >
                <Mic className="w-3 h-3" /> Voice
              </button>
              <button
                type="button"
                onClick={() => {
                  stopListening();
                  setInputMode('text');
                }}
                className={`px-2.5 py-1 text-[11px] font-semibold rounded-md flex items-center gap-1 ${
                  inputMode === 'text' ? 'bg-[#1E5231] text-white' : 'text-[#667568]'
                }`}
              >
                <Keyboard className="w-3 h-3" /> Type
              </button>
            </div>
          </div>

          {/* Conversation Log */}
          <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5 min-h-[200px] max-h-[320px]">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[88%] px-3 py-2 rounded-xl text-xs leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-[#1E5231] text-white'
                      : m.status === 'error'
                      ? 'bg-[#D04F47]/12 text-[#A8322C] dark:text-[#F49D98] border border-[#D04F47]/25'
                      : 'bg-[#F3F5F0] dark:bg-[#1B251E] text-[#1F2B22] dark:text-[#EDF2ED] border border-[#E0E5DA] dark:border-[#2A382E]'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}

            {/* Confirmation Card for Consequential Actions */}
            {pendingBooking && (
              <div className="p-3 rounded-xl bg-[#D99026]/12 border border-[#D99026]/40 space-y-2">
                <div className="text-xs font-bold text-[#8A5608] dark:text-[#F5C065]">
                  Confirm Equipment Rental
                </div>
                <div className="text-[11px] text-[#1F2B22] dark:text-[#EDF2ED] space-y-0.5">
                  <div className="font-semibold">{pendingBooking.equipment.name}</div>
                  <div>Date: {pendingBooking.startDate} · {pendingBooking.durationCount} {pendingBooking.durationUnit}</div>
                  <div className="font-mono font-bold">
                    Est. ₹{pendingBooking.estimatedTotal.toLocaleString('en-IN')}
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => confirmEquipmentBooking(pendingBooking)}
                    className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded-lg bg-[#1E5231] text-white text-xs font-semibold hover:bg-[#174026]"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{lang === 'ta' ? 'உறுதி செய்' : 'Confirm'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPendingBooking(null);
                      addAssistantReply(lang === 'ta' ? 'ரத்து செய்யப்பட்டது.' : 'Cancelled.', 'info');
                    }}
                    className="px-3 py-1.5 rounded-lg border border-[#E0E5DA] dark:border-[#28372D] bg-white dark:bg-[#19231C] text-xs font-medium"
                  >
                    {lang === 'ta' ? 'ரத்து' : 'Cancel'}
                  </button>
                </div>
              </div>
            )}

            {busy && (
              <div className="text-[11px] text-[#667568] italic px-1">Processing command...</div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Quick Command Chips */}
          <div className="px-3.5 py-2 border-t border-[#E0E5DA] dark:border-[#243129] flex gap-1.5 overflow-x-auto no-scrollbar">
            {VOICE_SAMPLE_COMMANDS[lang].slice(0, 4).map((cmd) => (
              <button
                key={cmd}
                type="button"
                onClick={() => void executeCommand(cmd)}
                className="px-2.5 py-1 rounded-full bg-[#F3F5F0] dark:bg-[#1B251E] border border-[#E0E5DA] dark:border-[#28372D] text-[10px] font-medium text-[#1F2B22] dark:text-[#DCE5DC] hover:border-[#1E5231] whitespace-nowrap shrink-0"
              >
                {cmd}
              </button>
            ))}
          </div>

          {errorMsg && (
            <div className="mx-3.5 mb-2 p-2 rounded-lg bg-[#D04F47]/10 border border-[#D04F47]/30 text-[11px] text-[#A8322C] dark:text-[#F49D98] flex items-start gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Voice or Text Controls */}
          <div className="p-3 border-t border-[#E0E5DA] dark:border-[#243129] bg-[#F7F9F4] dark:bg-[#0E1511]">
            {inputMode === 'voice' ? (
              <div className="flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={listening ? stopListening : startListening}
                  className={`flex-1 inline-flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold transition-all shadow-sm ${
                    listening
                      ? 'bg-[#D04F47] text-white animate-pulse'
                      : 'bg-[#1E5231] text-white hover:bg-[#174026]'
                  }`}
                >
                  {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                  <span>
                    {listening
                      ? lang === 'ta'
                        ? 'கேட்டுக்கொண்டிருக்கிறேன்... நிறுத்த அழுத்தவும்'
                        : 'Listening... Tap to stop'
                      : lang === 'ta'
                      ? 'பேசத் தொடங்கு'
                      : 'Tap & Speak Command'}
                  </span>
                </button>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void executeCommand(textInput);
                }}
                className="flex items-center gap-2"
              >
                <input
                  type="text"
                  value={textInput}
                  onChange={(e) => setTextInput(e.target.value)}
                  placeholder={lang === 'ta' ? 'கட்டளையை தட்டச்சு செய்க...' : 'Type a command or question...'}
                  className="flex-1 px-3 py-2 text-xs bg-white dark:bg-[#19231C] border border-[#E0E5DA] dark:border-[#28372D] rounded-lg text-[#1F2B22] dark:text-[#F0F4F0] focus:outline-none focus:border-[#1E5231]"
                />
                <button
                  type="submit"
                  disabled={!textInput.trim() || busy}
                  className="p-2 rounded-lg bg-[#1E5231] text-white disabled:opacity-50"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
};
