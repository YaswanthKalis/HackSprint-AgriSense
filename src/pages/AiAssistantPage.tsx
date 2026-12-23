import React, { useEffect, useState } from 'react';
import { ChevronDown, Globe, MessageSquare, Mic, Send, Sprout } from 'lucide-react';
import { useAgriSense } from '../context/AgriSenseContext';
import { sourceLabelForReading } from '../data/agrisenseData';
import { LANGUAGE_OPTIONS, SOIL_TYPES_I18N, UI_COPY } from '../i18n/translations';
import { VOICE_SAMPLE_COMMANDS, parseVoiceIntent, speakText, unlockAudioPlayback } from '../engine/voiceActionEngine';
import { buildLocalAssistantReply, parseJsonSafe } from '../lib/apiClient';
import { Language } from '../types/agrisense';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  mode?: 'GEMINI_API' | 'DEMO_ASSISTANT';
  timestamp: string;
}

function buildWelcomeText(
  lang: Language,
  farmerName: string,
  location: string,
  soilSummary: string
): string {
  const namePart = farmerName ? ` ${farmerName}` : '';
  if (lang === 'ta') {
    return `வணக்கம்${namePart}! (${location || 'இருப்பிடம் அமைக்கப்படவில்லை'}). ${soilSummary} பயிர், நீர்ப்பாசனம், சந்தை விலை, கருவி வாடகை அல்லது அறிக்கை குறித்து கேளுங்கள்.`;
  }
  if (lang === 'hi') {
    return `नमस्ते${namePart}! (${location || 'स्थान सेट नहीं'}). ${soilSummary} फसल, सिंचाई, बाजार भाव या रिपोर्ट के बारे में पूछें।`;
  }
  if (lang === 'te') {
    return `నమస్కారం${namePart}! (${location || 'స్థానం సెట్ కాలేదు'}). ${soilSummary} పంటలు, నీటిపారుదల, మార్కెట్ ధరలు లేదా నివేదిక గురించి అడగండి.`;
  }
  if (lang === 'kn') {
    return `ನಮಸ್ಕಾರ${namePart}! (${location || 'ಸ್ಥಳ ಸೆಟ್ ಆಗಿಲ್ಲ'}). ${soilSummary} ಬೆಳೆಗಳು, ನೀರಾವರಿ, ಬೆಲೆಗಳು ಅಥವಾ ವರದಿಗಳ ಬಗ್ಗೆ ಕೇಳಿ.`;
  }
  if (lang === 'ml') {
    return `നമസ്കാരം${namePart}! (${location || 'സ്ഥലം നൽകിയിട്ടില്ല'}). ${soilSummary} വിളകൾ, ജലസേചനം, വിലകൾ അല്ലെങ്കിൽ റിപ്പോർട്ടുകൾ ചോദിക്കാം.`;
  }
  return `Hello${namePart}! (${location || 'Location not set'}). ${soilSummary} Ask me about crops, soil readings, live weather, market prices, equipment booking, or generating your report.`;
}

export const AiAssistantPage: React.FC = () => {
  const {
    activeFarm,
    latestReading,
    weather,
    preferences,
    setLanguage,
    systemHealth,
    setVoiceDrawerOpen,
    setActivePage,
    syncFromSupabase,
  } = useAgriSense();

  const lang = preferences.language;
  const copy = UI_COPY[lang];

  const soilSummaryText = latestReading
    ? `Recorded soil (${sourceLabelForReading(latestReading.source).label}): N ${latestReading.nitrogen}, P ${latestReading.phosphorus}, K ${latestReading.potassium} mg/kg, pH ${latestReading.ph.toFixed(1)}, Moisture ${latestReading.moisture}%.`
    : 'No soil readings recorded yet.';

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome-msg',
      role: 'assistant',
      text: buildWelcomeText(lang, activeFarm.farmer_name, activeFarm.location, soilSummaryText),
      mode: systemHealth.geminiConfigured ? 'GEMINI_API' : 'DEMO_ASSISTANT',
      timestamp: new Date().toISOString(),
    },
  ]);

  useEffect(() => {
    const summary = latestReading
      ? `Recorded soil (${sourceLabelForReading(latestReading.source).label}): N ${latestReading.nitrogen}, P ${latestReading.phosphorus}, K ${latestReading.potassium} mg/kg, pH ${latestReading.ph.toFixed(1)}, Moisture ${latestReading.moisture}%.`
      : 'No soil readings recorded yet.';
    setMessages((prev) =>
      prev.map((m) =>
        m.id === 'welcome-msg'
          ? {
              ...m,
              text: buildWelcomeText(lang, activeFarm.farmer_name, activeFarm.location, summary),
            }
          : m
      )
    );
  }, [lang, activeFarm.farmer_name, activeFarm.location, latestReading]);

  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sendMessage = async (textToSend: string) => {
    unlockAudioPlayback();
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

    // Execute direct application operations if matched!
    const intent = parseVoiceIntent(trimmed);
    if (intent.type === 'sync_sensor') {
      void syncFromSupabase(false);
      const reply = 'Syncing the latest live sensor reading from Supabase and updating Overview.';
      setMessages((prev) => [
        ...prev,
        { id: `ast-${Date.now()}`, role: 'assistant', text: reply, timestamp: new Date().toISOString() },
      ]);
      speakText(reply, lang, preferences.voiceReplyEnabled);
      return;
    }
    if (intent.type === 'book_equipment') {
      setVoiceDrawerOpen(true);
      const reply = 'Opening Voice Assistant booking confirmation for equipment rental.';
      setMessages((prev) => [
        ...prev,
        { id: `ast-${Date.now()}`, role: 'assistant', text: reply, timestamp: new Date().toISOString() },
      ]);
      return;
    }
    if (intent.type === 'generate_report') {
      setActivePage('reports');
      return;
    }

    setSending(true);
    try {
      const res = await fetch('/api/assistant/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          language: lang,
          farmContext: {
            location: activeFarm.location,
            soil_type: SOIL_TYPES_I18N[activeFarm.soil_type]?.en || activeFarm.soil_type,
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
          history: nextHistory.slice(-6).map((m) => ({
            role: m.role,
            text: m.text,
          })),
        }),
      });

      const data = await parseJsonSafe<any>(res);
      if (res.ok && data?.reply) {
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
        speakText(data.reply, lang, preferences.voiceReplyEnabled);
      } else {
        const fallbackReply = buildLocalAssistantReply(trimmed, lang, {
          location: activeFarm.location,
          has_soil_data: Boolean(latestReading),
          nitrogen: latestReading?.nitrogen,
          phosphorus: latestReading?.phosphorus,
          potassium: latestReading?.potassium,
          ph: latestReading?.ph,
          moisture: latestReading?.moisture,
          source_label: latestReading ? sourceLabelForReading(latestReading.source).label : undefined,
        });
        setMessages((prev) => [
          ...prev,
          {
            id: `ast-${Date.now()}`,
            role: 'assistant',
            text: fallbackReply,
            mode: 'DEMO_ASSISTANT',
            timestamp: new Date().toISOString(),
          },
        ]);
        speakText(fallbackReply, lang, preferences.voiceReplyEnabled);
      }
    } catch {
      const fallbackReply = buildLocalAssistantReply(trimmed, lang, {
        location: activeFarm.location,
        has_soil_data: Boolean(latestReading),
        nitrogen: latestReading?.nitrogen,
        phosphorus: latestReading?.phosphorus,
        potassium: latestReading?.potassium,
        ph: latestReading?.ph,
        moisture: latestReading?.moisture,
        source_label: latestReading ? sourceLabelForReading(latestReading.source).label : undefined,
      });
      setMessages((prev) => [
        ...prev,
        {
          id: `ast-${Date.now()}`,
          role: 'assistant',
          text: fallbackReply,
          mode: 'DEMO_ASSISTANT',
          timestamp: new Date().toISOString(),
        },
      ]);
      speakText(fallbackReply, lang, preferences.voiceReplyEnabled);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-5">
      <section className="agri-card p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-semibold text-[#245B36] dark:text-[#7BB466]">
            MULTILINGUAL VOICE &amp; AI FARM ASSISTANT
          </div>
          <h2 className="font-display text-xl font-bold text-[#27332A] dark:text-[#F0F4F0] mt-1">
            {copy.assistantTitle}
          </h2>
          <p className="text-xs text-[#778477] dark:text-[#96A596] mt-1 tabular-nums">
            {activeFarm.location || 'Location not set'} ·{' '}
            {latestReading
              ? `${sourceLabelForReading(latestReading.source).label} · N:${latestReading.nitrogen} P:${latestReading.phosphorus} K:${latestReading.potassium} · Moisture ${latestReading.moisture}%`
              : 'No soil readings recorded yet'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setVoiceDrawerOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#1E5231] text-white hover:bg-[#174026]"
          >
            <Mic className="w-3.5 h-3.5" />
            <span>Speak Voice Command</span>
          </button>

          <div className="relative flex items-center">
            <Globe className="w-3.5 h-3.5 text-[#778477] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              aria-label={copy.languageLabel}
              value={lang}
              onChange={(e) => setLanguage(e.target.value as Language)}
              className="appearance-none bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-lg pl-8 pr-7 py-2 text-xs font-medium cursor-pointer"
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.nativeLabel} ({opt.label})
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-[#778477] absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>
      </section>

      <section className="flex flex-wrap gap-2">
        {(VOICE_SAMPLE_COMMANDS[lang] || VOICE_SAMPLE_COMMANDS.en).map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => void sendMessage(q)}
            disabled={sending}
            className="px-3 py-1.5 text-xs font-medium rounded-lg bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#26332A] hover:border-[#1E5231] transition-colors"
          >
            {q}
          </button>
        ))}
      </section>

      <section className="agri-card flex flex-col h-[480px] overflow-hidden">
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div key={msg.id} className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[85%] sm:max-w-[75%] rounded-xl px-4 py-3 text-sm leading-relaxed ${
                    isUser
                      ? 'bg-[#1E5231] text-white'
                      : 'bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] text-[#27332A] dark:text-[#EDF2ED]'
                  }`}
                >
                  {!isUser && (
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#1E5231] dark:text-[#7BB466] mb-1">
                      {msg.mode === 'GEMINI_API' ? (
                        <Sprout className="w-3.5 h-3.5" />
                      ) : (
                        <MessageSquare className="w-3.5 h-3.5" />
                      )}
                      <span>AgriSense Assistant</span>
                    </div>
                  )}
                  <div className="whitespace-pre-wrap">{msg.text}</div>
                </div>
              </div>
            );
          })}

          {sending && (
            <div className="flex justify-start">
              <div className="bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-lg px-4 py-2.5 text-xs text-[#778477]">
                Preparing farming guidance...
              </div>
            </div>
          )}
        </div>

        {error && (
          <div className="mx-5 mb-2 p-2.5 rounded bg-[#D04F47]/10 border border-[#D04F47]/30 text-xs text-[#D04F47]">
            {error}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage(input);
          }}
          className="p-3 sm:p-4 border-t border-[#E2E6DC] dark:border-[#26332A] flex items-center gap-2 sm:gap-3"
        >
          <button
            type="button"
            onClick={() => setVoiceDrawerOpen(true)}
            title="Speak command"
            aria-label="Speak command"
            className="p-2.5 rounded-lg border border-[#E2E6DC] dark:border-[#2A382E] bg-[#F7F8F3] dark:bg-[#1B251E] text-[#1E5231] dark:text-[#8CE6A8] hover:border-[#1E5231] shrink-0"
          >
            <Mic className="w-4 h-4" />
          </button>
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={copy.askPlaceholder}
            className="flex-1 min-w-0 px-3.5 py-2.5 text-sm bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-lg focus:outline-none focus:border-[#1E5231]"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg bg-[#1E5231] text-white hover:bg-[#174026] disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <Send className="w-4 h-4" />
            <span>{copy.send}</span>
          </button>
        </form>
      </section>
    </div>
  );
};
