import React, { useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  Cpu,
  Globe,
  Moon,
  Sprout,
  Sun,
  UserCheck,
  Wheat,
} from 'lucide-react';
import { useAgriSense } from '../context/AgriSenseContext';
import { LANGUAGE_OPTIONS, UI_COPY } from '../i18n/translations';
import { Language } from '../types/agrisense';

export const LoginPage: React.FC = () => {
  const {
    signInAsGuest,
    signInAsFarmer,
    farms,
    setActiveFarmId,
    activeFarm,
    preferences,
    setLanguage,
    toggleTheme,
  } = useAgriSense();

  const lang = preferences.language;
  const isDark = preferences.theme === 'dark';
  const copy = UI_COPY[lang];

  const [farmerName, setFarmerName] = useState('Karthikeyan S.');
  const [farmerEmail, setFarmerEmail] = useState('');
  const [selectedFarm, setSelectedFarm] = useState(activeFarm.farm_id);
  const [formError, setFormError] = useState<string | null>(null);

  const handleFarmerLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!farmerName.trim()) {
      setFormError(
        lang === 'ta'
          ? 'தயவுசெய்து விவசாயியின் பெயரை உள்ளிடவும்.'
          : 'Please enter a farmer or team name to continue.'
      );
      return;
    }
    setFormError(null);
    setActiveFarmId(selectedFarm);
    signInAsFarmer(farmerName, farmerEmail);
  };

  const handleGuestAccess = () => {
    setActiveFarmId(selectedFarm);
    signInAsGuest();
  };

  return (
    <div className="min-h-screen bg-[#F7F8F3] dark:bg-[#0F1511] text-[#27332A] dark:text-[#E7ECE7] flex flex-col lg:flex-row">
      {/* Left Visual Showcase Column */}
      <div className="relative lg:w-7/12 min-h-[280px] lg:min-h-screen overflow-hidden flex flex-col justify-between">
        <img
          src="/src/assets/images/crop_paddy_1796295527876.jpg"
          alt="South Indian rice paddy agricultural field at sunrise"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#0D1710]/95 via-[#0D1710]/60 to-[#0D1710]/35"
          aria-hidden="true"
        />

        {/* Brand Header on Image */}
        <div className="relative z-10 p-6 sm:p-10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-md bg-[#245B36] border border-white/15 flex items-center justify-center shrink-0">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                className="w-5 h-5 text-white"
                aria-hidden="true"
              >
                <path
                  d="M12 21V11M12 11C12 6.5 16 4 20 4C20 8.5 17 11 12 11ZM12 14C12 10 8.5 7.5 4.5 7.5C4.5 11.5 7.5 14 12 14Z"
                  stroke="currentColor"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <div>
              <div className="font-display font-bold text-xl text-white tracking-tight leading-none">
                AgriSense
              </div>
              <div className="text-xs text-[#D5E2D5] mt-1">{copy.tagline}</div>
            </div>
          </div>
        </div>

        {/* Bottom Editorial Messaging */}
        <div className="relative z-10 p-6 sm:p-10 max-w-2xl space-y-6">
          <div>
            <div className="text-xs font-medium text-[#A9CFA0] tracking-wide">
              {copy.demoBanner}
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-white mt-2 leading-tight">
              {copy.tagline}
            </h1>
            <p className="text-sm text-[#D6DFD6] mt-3 leading-relaxed max-w-xl">
              {copy.dashboardSubtitle}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-white/15">
            <div className="flex items-start gap-2.5">
              <Cpu className="w-4 h-4 text-[#A9CFA0] shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-semibold text-white">ESP32 Telemetry</div>
                <div className="text-[11px] text-[#C8D3C8] mt-0.5">
                  Demo feed & live ingest endpoint
                </div>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Wheat className="w-4 h-4 text-[#A9CFA0] shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-semibold text-white">Crop Suitability</div>
                <div className="text-[11px] text-[#C8D3C8] mt-0.5">
                  Explainable rule-based scoring
                </div>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Sprout className="w-4 h-4 text-[#A9CFA0] shrink-0 mt-0.5" />
              <div>
                <div className="text-xs font-semibold text-white">Multilingual UI</div>
                <div className="text-[11px] text-[#C8D3C8] mt-0.5">
                  English · தமிழ் · हिन्दी · తెలుగు
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right Sign-In & Guest Access Column */}
      <div className="lg:w-5/12 flex flex-col justify-between p-6 sm:p-10 bg-white dark:bg-[#141C17] border-t lg:border-t-0 lg:border-l border-[#E2E6DC] dark:border-[#253229]">
        {/* Top Utility Controls: Language + Theme Toggle */}
        <div className="flex items-center justify-end gap-2.5">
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

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#E2E6DC] dark:border-[#2A382E] bg-[#F7F8F3] dark:bg-[#1B251E] text-xs font-medium text-[#27332A] dark:text-[#E7ECE7] hover:border-[#245B36] dark:hover:border-[#6B9B55] transition-colors"
          >
            {isDark ? <Sun className="w-3.5 h-3.5 text-[#E9A23B]" /> : <Moon className="w-3.5 h-3.5 text-[#245B36]" />}
            <span>{isDark ? 'Light' : 'Dark'}</span>
          </button>
        </div>

        {/* Center Auth Form */}
        <div className="my-auto py-8 max-w-md w-full mx-auto space-y-6">
          <div>
            <div className="text-xs font-semibold text-[#245B36] dark:text-[#7BB466]">
              {copy.demoDataTag}
            </div>
            <h2 className="font-display text-2xl font-bold text-[#27332A] dark:text-[#F0F4F0] mt-1">
              {copy.loginTitle}
            </h2>
            <p className="text-sm text-[#778477] dark:text-[#9AA89A] mt-1.5">
              {copy.loginSubtitle}
            </p>
          </div>

          {/* 1-Click Guest Mode Card */}
          <div className="p-4 rounded-lg bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-sm font-semibold text-[#27332A] dark:text-[#F0F4F0]">
                  {copy.guestCardTitle}
                </div>
                <p className="text-xs text-[#778477] dark:text-[#9AA89A] mt-0.5">
                  {copy.guestCardDesc}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleGuestAccess}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-md bg-[#245B36] hover:bg-[#1D4A2C] text-white transition-colors"
            >
              <span>{copy.continueGuestBtn}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {/* Divider */}
          <div className="relative flex items-center">
            <div className="flex-grow border-t border-[#E2E6DC] dark:border-[#2A382E]" />
            <span className="px-3 text-xs text-[#778477] dark:text-[#9AA89A]">
              {copy.orFarmerDivider}
            </span>
            <div className="flex-grow border-t border-[#E2E6DC] dark:border-[#2A382E]" />
          </div>

          {/* Local Prototype Farmer Sign-In Form */}
          <form onSubmit={handleFarmerLogin} className="space-y-4">
            <label className="block">
              <span className="text-xs font-medium text-[#778477] dark:text-[#9AA89A]">
                {copy.farmerNameLabel}
              </span>
              <input
                type="text"
                value={farmerName}
                onChange={(e) => setFarmerName(e.target.value)}
                placeholder="e.g., Karthikeyan S."
                className="mt-1 w-full px-3.5 py-2.5 text-sm bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md text-[#27332A] dark:text-[#F0F4F0] focus:outline-none focus:border-[#245B36] dark:focus:border-[#6B9B55]"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-[#778477] dark:text-[#9AA89A]">
                {copy.emailOptionalLabel}
              </span>
              <input
                type="email"
                value={farmerEmail}
                onChange={(e) => setFarmerEmail(e.target.value)}
                placeholder="farmer@example.com"
                className="mt-1 w-full px-3.5 py-2.5 text-sm bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md text-[#27332A] dark:text-[#F0F4F0] focus:outline-none focus:border-[#245B36] dark:focus:border-[#6B9B55]"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-[#778477] dark:text-[#9AA89A]">
                {copy.startingPlotLabel}
              </span>
              <select
                value={selectedFarm}
                onChange={(e) => setSelectedFarm(e.target.value)}
                className="mt-1 w-full px-3.5 py-2.5 text-sm bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md text-[#27332A] dark:text-[#F0F4F0] focus:outline-none focus:border-[#245B36] dark:focus:border-[#6B9B55]"
              >
                {farms.map((f) => (
                  <option key={f.farm_id} value={f.farm_id}>
                    {f.farm_name} — {f.location}
                  </option>
                ))}
              </select>
            </label>

            {formError && (
              <div className="text-xs text-[#D65B52]">{formError}</div>
            )}

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-md border border-[#245B36] dark:border-[#6B9B55] text-[#245B36] dark:text-[#A9CFA0] hover:bg-[#245B36]/10 dark:hover:bg-[#6B9B55]/15 transition-colors"
            >
              <UserCheck className="w-4 h-4" />
              <span>{copy.signInWorkspaceBtn}</span>
            </button>
          </form>
        </div>

        {/* Honest Prototype Footnote */}
        <div className="pt-4 border-t border-[#E2E6DC] dark:border-[#253229] text-[11px] text-[#778477] dark:text-[#8E9D8E]">
          {copy.loginFootnote}
        </div>
      </div>
    </div>
  );
};
