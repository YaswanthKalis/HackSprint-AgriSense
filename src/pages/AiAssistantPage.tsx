import React, { useEffect, useState } from 'react';
import { ChevronDown, Globe, MessageSquare, Send, Sprout } from 'lucide-react';
import { useAgriSense } from '../context/AgriSenseContext';
import { LANGUAGE_OPTIONS, SOIL_TYPES_I18N, UI_COPY } from '../i18n/translations';
import { Language } from '../types/agrisense';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  mode?: 'GEMINI_API' | 'DEMO_ASSISTANT';
  timestamp: string;
}

const SUGGESTED_PROMPTS: Record<Language, string[]> = {
  en: [
    'Which crop is suitable for my soil?',
    'How can I improve my soil health?',
    'When should I irrigate my field?',
    'What does low soil potassium mean?',
    'How can I identify common crop diseases?',
  ],
  ta: [
    'என் மண்ணுக்கு எந்தப் பயிர் ஏற்றது?',
    'மண் வளத்தை எவ்வாறு மேம்படுத்துவது?',
    'எப்போது வயலுக்கு நீர்ப்பாய்ச்ச வேண்டும்?',
    'குறைந்த பொட்டாசியம் சத்து என்றால் என்ன?',
    'பொதுவான பயிர் நோய்களை எவ்வாறு கண்டறிவது?',
  ],
  hi: [
    'मेरी मिट्टी के लिए कौन सी फसल उपयुक्त है?',
    'मैं अपनी मिट्टी की सेहत कैसे सुधार सकता हूँ?',
    'मुझे खेत की सिंचाई कब करनी चाहिए?',
    'मिट्टी में कम पोटाशियम का क्या मतलब है?',
    'सामान्य फसल रोगों की पहचान कैसे करें?',
  ],
  te: [
    'నా పొలానికి ఏ పంట అనుకూలంగా ఉంటుంది?',
    'మట్టి ఆరోగ్యాన్ని ఎలా మెరుగుపరచాలి?',
    'పొలానికి ఎప్పుడు నీరు పెట్టాలి?',
    'తక్కువ పొటాషియం అంటే ఏమిటి?',
    'సాధారణ పంట వ్యాధులను ఎలా గుర్తించాలి?',
  ],
};

function buildWelcomeText(
  lang: Language,
  farmerName: string,
  farmName: string,
  soilType: string,
  ph: number,
  moisture: number,
  nitrogen: number
): string {
  if (lang === 'ta') {
    return `வணக்கம் ${farmerName}! உங்கள் ${farmName} மண் அளவுகளின் அடிப்படையில் (pH ${ph.toFixed(1)}, ஈரப்பதம் ${moisture}%, N ${nitrogen} mg/kg) பயிர், உரம் அல்லது நீர்ப்பாசனம் குறித்து கேளுங்கள்.`;
  }
  if (lang === 'hi') {
    return `नमस्ते ${farmerName}! आपके ${farmName} खेत की मिट्टी के डेटा (pH ${ph.toFixed(1)}, नमी ${moisture}%, N ${nitrogen} mg/kg) के आधार पर फसल, सिंचाई या रोग के बारे में पूछें।`;
  }
  if (lang === 'te') {
    return `నమస్కారం ${farmerName}! మీ ${farmName} మట్టి కొలతల ఆధారంగా (pH ${ph.toFixed(1)}, తేమ ${moisture}%, N ${nitrogen} mg/kg) పంటలు, నీటిపారుదల లేదా వ్యాధుల గురించి అడగండి.`;
  }
  return `Hello ${farmerName}. I have your current context for ${farmName} (${soilType}, pH ${ph.toFixed(1)}, Moisture ${moisture}%, N ${nitrogen} mg/kg). Ask me about crop choice, irrigation, fertilizers, or leaf symptoms.`;
}

export const AiAssistantPage: React.FC = () => {
  const {
    activeFarm,
    latestReading,
    weather,
    preferences,
    setLanguage,
    systemHealth,
  } = useAgriSense();

  const lang = preferences.language;
  const copy = UI_COPY[lang];

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-msg',
      role: 'assistant',
      text: buildWelcomeText(
        lang,
        activeFarm.farmer_name,
        activeFarm.farm_name,
        SOIL_TYPES_I18N[activeFarm.soil_type]?.[lang] || activeFarm.soil_type,
        latestReading.ph,
        latestReading.moisture,
        latestReading.nitrogen
      ),
      mode: systemHealth.geminiConfigured ? 'GEMINI_API' : 'DEMO_ASSISTANT',
      timestamp: new Date().toISOString(),
    },
  ]);

  useEffect(() => {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === 'welcome-msg'
          ? {
              ...m,
              text: buildWelcomeText(
                lang,
                activeFarm.farmer_name,
                activeFarm.farm_name,
                SOIL_TYPES_I18N[activeFarm.soil_type]?.[lang] || activeFarm.soil_type,
                latestReading.ph,
                latestReading.moisture,
                latestReading.nitrogen
              ),
            }
          : m
      )
    );
  }, [
    lang,
    activeFarm.farm_id,
    activeFarm.farmer_name,
    activeFarm.farm_name,
    activeFarm.soil_type,
    latestReading.ph,
    latestReading.moisture,
    latestReading.nitrogen,
  ]);

  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || sending) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: new Date().toISOString(),
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setError(null);
    setSending(true);

    try {
      const res = await fetch('/api/assistant/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          language: lang,
          farmContext: {
            farm_name: activeFarm.farm_name,
            location: activeFarm.location,
            soil_type: activeFarm.soil_type,
            area_acres: activeFarm.area_acres,
            nitrogen: latestReading.nitrogen,
            phosphorus: latestReading.phosphorus,
            potassium: latestReading.potassium,
            ph: latestReading.ph,
            moisture: latestReading.moisture,
            temperature: latestReading.temperature,
            source: latestReading.source,
            weather_summary: `${weather.condition}, ${weather.temperature}°C, Rain prob ${weather.rainfall_probability}%`,
          },
          history: nextHistory.slice(-6).map((m) => ({
            role: m.role,
            text: m.text,
          })),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Assistant could not answer right now.');
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: `ast-${Date.now()}`,
            role: 'assistant',
            text: data.reply,
            mode: data.mode,
            timestamp: data.timestamp || new Date().toISOString(),
          },
        ]);
      }
    } catch {
      setError('Network error communicating with the assistant endpoint.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-5">
      <section className="bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#26332A] rounded-lg p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-semibold text-[#245B36] dark:text-[#7BB466]">
            {systemHealth.geminiConfigured
              ? 'GEMINI AI FARM ASSISTANT · SOIL-CONTEXT GROUNDED'
              : 'DEMO ASSISTANT MODE · PREDEFINED CONTEXT-AWARE RESPONSES'}
          </div>
          <h2 className="font-display text-xl font-bold text-[#27332A] dark:text-[#F0F4F0] mt-1">
            {copy.assistantTitle}
          </h2>
          <p className="text-xs text-[#778477] dark:text-[#96A596] mt-1 tabular-nums">
            {activeFarm.farm_name} · {copy.soilMoisture}: {latestReading.moisture}% · pH{' '}
            {latestReading.ph.toFixed(1)} · NPK {latestReading.nitrogen}/{latestReading.phosphorus}/
            {latestReading.potassium} mg/kg
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs text-[#778477] dark:text-[#96A596]">
            {copy.replyLanguageLabel}
          </span>
          <div className="relative flex items-center">
            <Globe className="w-3.5 h-3.5 text-[#778477] dark:text-[#96A596] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              aria-label={copy.languageLabel}
              value={lang}
              onChange={(e) => setLanguage(e.target.value as Language)}
              className="appearance-none bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md pl-8 pr-7 py-1.5 text-xs font-medium text-[#27332A] dark:text-[#EDF2ED] hover:border-[#245B36] dark:hover:border-[#6B9B55] focus:outline-none focus:border-[#245B36] cursor-pointer"
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.nativeLabel} ({opt.label})
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-[#778477] dark:text-[#96A596] absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>
      </section>

      <section className="flex flex-wrap gap-2">
        {SUGGESTED_PROMPTS[lang].map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => sendMessage(q)}
            disabled={sending}
            className="px-3 py-1.5 text-xs font-medium rounded-md bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#26332A] text-[#27332A] dark:text-[#EDF2ED] hover:border-[#245B36] dark:hover:border-[#6B9B55] hover:text-[#245B36] dark:hover:text-[#7BB466] transition-colors"
          >
            {q}
          </button>
        ))}
      </section>

      <section className="bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#26332A] rounded-lg flex flex-col h-[500px]">
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={msg.id}
                className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] sm:max-w-[75%] rounded-lg px-4 py-3 text-sm leading-relaxed ${
                    isUser
                      ? 'bg-[#245B36] text-white'
                      : 'bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] text-[#27332A] dark:text-[#EDF2ED]'
                  }`}
                >
                  {!isUser && (
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#245B36] dark:text-[#7BB466] mb-1">
                      {msg.mode === 'GEMINI_API' ? (
                        <Sprout className="w-3.5 h-3.5" />
                      ) : (
                        <MessageSquare className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {msg.mode === 'GEMINI_API'
                          ? 'AgriSense Assistant'
                          : 'Demo Assistant'}
                      </span>
                    </div>
                  )}
                  <div className="whitespace-pre-wrap">{msg.text}</div>
                </div>
              </div>
            );
          })}

          {sending && (
            <div className="flex justify-start">
              <div className="bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-lg px-4 py-2.5 text-xs text-[#778477] dark:text-[#96A596]">
                {lang === 'ta' ? 'பதில் தயாராகிறது...' : 'Preparing farming guidance...'}
              </div>
            </div>
          )}
        </div>

        {error && (
          <div className="mx-5 mb-2 p-2.5 rounded bg-[#D65B52]/10 border border-[#D65B52]/30 text-xs text-[#D65B52]">
            {error}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage(input);
          }}
          className="p-4 border-t border-[#E2E6DC] dark:border-[#26332A] flex items-center gap-3"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={copy.askPlaceholder}
            className="flex-1 px-3.5 py-2.5 text-sm bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md text-[#27332A] dark:text-[#F0F4F0] focus:outline-none focus:border-[#245B36]"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-md bg-[#245B36] text-white hover:bg-[#1D4A2C] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
          >
            <Send className="w-4 h-4" />
            <span>{copy.send}</span>
          </button>
        </form>
      </section>
    </div>
  );
};
