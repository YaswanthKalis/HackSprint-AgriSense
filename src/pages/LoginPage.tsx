import React, { useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  Cpu,
  Database,
  Globe,
  Moon,
  ShieldCheck,
  Sprout,
  Sun,
  Tractor,
  UserCheck,
  Users,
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
    supabaseStatus,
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
    <div className="min-h-screen bg-[#F3F5F0] dark:bg-[#0C120E] text-[#1F2B22] dark:text-[#E7ECE7] flex flex-col lg:flex-row">
      {/* Left Editorial Hero Showcase Column */}
      <div className="relative lg:w-[58%] min-h-[340px] lg:min-h-screen overflow-hidden flex flex-col justify-between">
        <img
          src="/src/assets/images/crop_paddy_1796295527876.jpg"
          alt="South Indian rice paddy agricultural field at sunrise"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover scale-[1.01]"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#0A140D]/95 via-[#0E1E14]/55 to-[#0A140D]/35"
          aria-hidden="true"
        />

        {/* Brand Header on Image */}
        <div className="relative z-10 p-6 sm:p-10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#2D7A49] to-[#174026] border border-white/20 shadow-lg flex items-center justify-center shrink-0">
              <svg viewBox="0 0 24 24" fill="none" className="w-6 h-6 text-white" aria-hidden="true">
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
              <div className="font-display font-bold text-2xl text-white tracking-tight leading-none">
                AgriSense
              </div>
              <div className="text-xs text-[#C7E2C2] mt-1 font-medium tracking-wide">
                AI Agricultural Intelligence Platform
              </div>
            </div>
          </div>

          <div className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/12 backdrop-blur-md border border-white/20 text-xs text-white font-medium">
            <span
              className={`w-2 h-2 rounded-full ${
                supabaseStatus === 'connected' ? 'bg-[#6EE79A] live-dot' : 'bg-[#FCD34D]'
              }`}
            />
            <span>
              {supabaseStatus === 'connected' ? 'Supabase Cloud Ready' : 'Cloud & Demo Mode'}
            </span>
          </div>
        </div>

        {/* Bottom Editorial Messaging + Glassmorphic Feature Grid */}
        <div className="relative z-10 p-6 sm:p-10 max-w-2xl space-y-6">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#2D7A49]/40 border border-[#6EE79A]/35 backdrop-blur-md text-[11px] font-semibold text-[#D6F5DD] tracking-wide">
              <Sprout className="w-3.5 h-3.5" />
              <span>FROM AGRICULTURAL DATA TO CONTEXT-AWARE INTELLIGENCE</span>
            </div>
            <h1 className="font-display text-3xl sm:text-5xl font-bold text-white leading-[1.1] tracking-tight">
              Smarter Farming. Better Harvests.
            </h1>
            <p className="text-sm sm:text-base text-[#D7E2D7] leading-relaxed max-w-xl">
              Unified IoT soil telemetry, dynamic crop calendars, yield prediction, Soil Report OCR, government schemes, machinery rental, and a regional farmer community — persisted cleanly in Supabase.
            </p>
          </div>

          {/* Glassmorphic Feature Highlights */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { icon: Database, title: 'Supabase Sync', sub: 'Realtime Postgres' },
              { icon: Tractor, title: 'Machinery Rent', sub: 'Stage-synced booking' },
              { icon: Users, title: 'Farmer Forum', sub: 'District & global' },
              { icon: Wheat, title: 'Yield & OCR', sub: 'Explainable AI' },
            ].map(({ icon: Icon, title, sub }) => (
              <div
                key={title}
                className="p-3 rounded-xl bg-white/10 backdrop-blur-md border border-white/15 space-y-1"
              >
                <Icon className="w-4 h-4 text-[#8CE6A8]" />
                <div className="text-xs font-bold text-white">{title}</div>
                <div className="text-[10px] text-[#C8DACB]">{sub}</div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-3 border-t border-white/15 text-[11px] text-[#C5D6C7]">
            <span className="inline-flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5 text-[#8CE6A8]" /> ESP32 Telemetry + Auto-Simulation
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#8CE6A8]" /> English · தமிழ் · हिन्दी · తెలుగు
            </span>
          </div>
        </div>
      </div>

      {/* Right Sign-In & Guest Access Column */}
      <div className="lg:w-[42%] flex flex-col justify-between p-6 sm:p-10 bg-white dark:bg-[#111914] border-t lg:border-t-0 lg:border-l border-[#E0E5DA] dark:border-[#223027]">
        {/* Top Utility Controls */}
        <div className="flex items-center justify-end gap-2.5">
          <div className="relative flex items-center">
            <Globe className="w-3.5 h-3.5 text-[#667568] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <select
              aria-label={copy.languageLabel}
              value={lang}
              onChange={(e) => setLanguage(e.target.value as Language)}
              className="appearance-none bg-[#F3F5F0] dark:bg-[#1A241D] border border-[#E0E5DA] dark:border-[#28372D] rounded-lg pl-8 pr-7 py-1.5 text-xs font-medium text-[#1F2B22] dark:text-[#EDF2ED] focus:outline-none focus:border-[#1E5231]"
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.nativeLabel} ({opt.label})
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-[#667568] absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E0E5DA] dark:border-[#28372D] bg-[#F3F5F0] dark:bg-[#1A241D] text-xs font-medium text-[#1F2B22] dark:text-[#E7ECE7] hover:border-[#1E5231]"
          >
            {isDark ? <Sun className="w-3.5 h-3.5 text-[#E9A23B]" /> : <Moon className="w-3.5 h-3.5 text-[#1E5231]" />}
            <span>{isDark ? 'Light' : 'Dark'}</span>
          </button>
        </div>

        {/* Center Auth Form */}
        <div className="my-auto py-8 max-w-md w-full mx-auto space-y-6">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-[#1E5231] dark:text-[#7CD397]">
              HackSprint · Team 106 Workspace
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#1F2B22] dark:text-[#F0F4F0] mt-1">
              {copy.loginTitle}
            </h2>
            <p className="text-sm text-[#667568] dark:text-[#96A596] mt-1.5">
              {copy.loginSubtitle}
            </p>
          </div>

          {/* 1-Click Guest Mode Card */}
          <div className="p-5 rounded-xl bg-gradient-to-br from-[#F4F7F1] to-[#ECF2E7] dark:from-[#16211A] dark:to-[#131C16] border border-[#D4DFCD] dark:border-[#27382D] space-y-3.5">
            <div>
              <div className="text-sm font-bold text-[#1F2B22] dark:text-[#F0F4F0]">
                {copy.guestCardTitle}
              </div>
              <p className="text-xs text-[#556458] dark:text-[#9AA89C] mt-0.5 leading-relaxed">
                Explore all 14 modules immediately — including Equipment Renting, Community Forum, Supabase Cloud Sync & Live Simulation.
              </p>
            </div>

            <button
              type="button"
              onClick={handleGuestAccess}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold rounded-lg bg-gradient-to-r from-[#1E5231] to-[#2D7A49] hover:from-[#174026] hover:to-[#24633B] text-white shadow-sm transition-all"
            >
              <span>{copy.continueGuestBtn}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {/* Divider */}
          <div className="relative flex items-center">
            <div className="flex-grow border-t border-[#E0E5DA] dark:border-[#26342B]" />
            <span className="px-3 text-xs text-[#778477]">{copy.orFarmerDivider}</span>
            <div className="flex-grow border-t border-[#E0E5DA] dark:border-[#26342B]" />
          </div>

          {/* Local Prototype Farmer Sign-In Form */}
          <form onSubmit={handleFarmerLogin} className="space-y-4">
            <label className="block">
              <span className="text-xs font-medium text-[#5A695C] dark:text-[#9AA89C]">
                {copy.farmerNameLabel}
              </span>
              <input
                type="text"
                value={farmerName}
                onChange={(e) => setFarmerName(e.target.value)}
                placeholder="e.g., Karthikeyan S."
                className="mt-1 w-full px-3.5 py-2.5 text-sm bg-[#F3F5F0] dark:bg-[#1A241D] border border-[#E0E5DA] dark:border-[#28372D] rounded-lg text-[#1F2B22] dark:text-[#F0F4F0] focus:outline-none focus:border-[#1E5231]"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-[#5A695C] dark:text-[#9AA89C]">
                {copy.emailOptionalLabel}
              </span>
              <input
                type="email"
                value={farmerEmail}
                onChange={(e) => setFarmerEmail(e.target.value)}
                placeholder="farmer@example.com"
                className="mt-1 w-full px-3.5 py-2.5 text-sm bg-[#F3F5F0] dark:bg-[#1A241D] border border-[#E0E5DA] dark:border-[#28372D] rounded-lg text-[#1F2B22] dark:text-[#F0F4F0] focus:outline-none focus:border-[#1E5231]"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-[#5A695C] dark:text-[#9AA89C]">
                {copy.startingPlotLabel}
              </span>
              <select
                value={selectedFarm}
                onChange={(e) => setSelectedFarm(e.target.value)}
                className="mt-1 w-full px-3.5 py-2.5 text-sm bg-[#F3F5F0] dark:bg-[#1A241D] border border-[#E0E5DA] dark:border-[#28372D] rounded-lg text-[#1F2B22] dark:text-[#F0F4F0] focus:outline-none focus:border-[#1E5231]"
              >
                {farms.map((f) => (
                  <option key={f.farm_id} value={f.farm_id}>
                    {f.farm_name} — {f.location}
                  </option>
                ))}
              </select>
            </label>

            {formError && <div className="text-xs text-[#D04F47]">{formError}</div>}

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg border border-[#1E5231] dark:border-[#5B9E6A] text-[#1E5231] dark:text-[#A9CFA0] hover:bg-[#1E5231]/8 transition-colors"
            >
              <UserCheck className="w-4 h-4" />
              <span>{copy.signInWorkspaceBtn}</span>
            </button>
          </form>
        </div>

        {/* Footer */}
        <div className="pt-4 border-t border-[#E0E5DA] dark:border-[#223027] text-[11px] text-[#778477]">
          Configure Supabase credentials anytime inside Settings → Supabase Cloud & Sync to persist all farm data & live simulations.
        </div>
      </div>
    </div>
  );
};
