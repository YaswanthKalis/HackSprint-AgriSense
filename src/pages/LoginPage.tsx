import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  Globe,
  LocateFixed,
  MapPin,
  Mic,
  Moon,
  ShieldCheck,
  Sprout,
  Sun,
  Tractor,
  TrendingUp,
  Users,
} from 'lucide-react';
import { useAgriSense } from '../context/AgriSenseContext';
import { POPULAR_LOCATIONS } from '../data/agrisenseData';
import { LANGUAGE_OPTIONS, SOIL_TYPES_I18N, UI_COPY } from '../i18n/translations';
import { Language, SoilType } from '../types/agrisense';

const SOIL_TYPES: SoilType[] = [
  'Red Loam',
  'Alluvial Clay Loam',
  'Black Cotton Soil',
  'Sandy Loam',
  'Laterite Loam',
];

export const LoginPage: React.FC = () => {
  const { completeOnboarding, preferences, setLanguage, toggleTheme } = useAgriSense();
  const lang = preferences.language;
  const isDark = preferences.theme === 'dark';
  const copy = UI_COPY[lang];

  // STEP 1 MUST BE SETTING THE FARMER'S LOCATION!
  const [step, setStep] = useState<'location' | 'details'>('location');
  const [location, setLocation] = useState('');
  const [farmerName, setFarmerName] = useState('');
  const [soilType, setSoilType] = useState<SoilType>('Red Loam');
  const [areaAcres, setAreaAcres] = useState('');
  const [locLoading, setLocLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      setFormError('GPS location is not supported in this browser. Please enter your town or district.');
      return;
    }
    setLocLoading(true);
    setFormError(null);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { latitude, longitude } = pos.coords;
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}&zoom=10`
          );
          if (res.ok) {
            const data = await res.json();
            const addr = data?.address ?? {};
            const town = addr.county || addr.city || addr.town || addr.state_district || addr.suburb || '';
            const state = addr.state || '';
            const label = [town, state].filter(Boolean).join(', ');
            if (label) {
              setLocation(label);
            } else {
              setFormError('Could not resolve city name from GPS. Please type your district.');
            }
          } else {
            setFormError('Unable to look up address. Please type your district manually.');
          }
        } catch {
          setFormError('Network error during GPS lookup. Please type your district manually.');
        } finally {
          setLocLoading(false);
        }
      },
      () => {
        setLocLoading(false);
        setFormError('Location permission denied. Please enter your town or district below.');
      },
      { timeout: 8000 }
    );
  };

  const handleContinueToDetails = (e: React.FormEvent) => {
    e.preventDefault();
    if (!location.trim()) {
      setFormError(
        lang === 'ta'
          ? 'தயவுசெய்து உங்கள் ஊர் அல்லது மாவட்டத்தை உள்ளிடவும்.'
          : 'Please enter or select your farm location first.'
      );
      return;
    }
    setFormError(null);
    setStep('details');
  };

  const handleFinish = (mode: 'farmer' | 'guest') => {
    if (!location.trim()) {
      setStep('location');
      setFormError('Please set your location first.');
      return;
    }
    if (mode === 'farmer' && !farmerName.trim()) {
      setFormError(
        lang === 'ta'
          ? 'தயவுசெய்து உங்கள் பெயரை உள்ளிடவும்.'
          : 'Please enter your name so reports use your actual details.'
      );
      return;
    }
    setFormError(null);
    completeOnboarding({
      mode,
      location: location.trim(),
      displayName: mode === 'farmer' ? farmerName.trim() : undefined,
      soilType,
      areaAcres: areaAcres ? Number(areaAcres) : undefined,
    });
  };

  return (
    <div className="min-h-screen bg-[#F3F5F0] dark:bg-[#0C120E] text-[#1F2B22] dark:text-[#E7ECE7] flex flex-col lg:flex-row">
      {/* Left Visual Hero */}
      <div className="relative lg:w-[52%] min-h-[260px] lg:min-h-screen overflow-hidden flex flex-col justify-between">
        <img
          src="/src/assets/images/crop_paddy_1796295527876.jpg"
          alt="Agricultural field at sunrise"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-[#0A140D]/95 via-[#0E1E14]/60 to-[#0A140D]/35"
          aria-hidden="true"
        />

        <div className="relative z-10 p-6 sm:p-10 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#2D7A49] to-[#174026] border border-white/20 shadow-lg flex items-center justify-center shrink-0">
            <svg viewBox="0 0 24 24" fill="none" className="w-5 h-5 text-white" aria-hidden="true">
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
            <div className="text-xs text-[#C7E2C2] mt-0.5 font-medium">
              Smart Agricultural Decision Support
            </div>
          </div>
        </div>

        <div className="relative z-10 p-6 sm:p-10 max-w-xl space-y-5">
          <div className="space-y-2.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#2D7A49]/40 border border-[#6EE79A]/35 backdrop-blur-md text-[11px] font-semibold text-[#D6F5DD]">
              <Sprout className="w-3.5 h-3.5" />
              <span>PERSONALIZED TO YOUR FARM &amp; LOCATION</span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-white leading-tight">
              Smarter Farming. Better Harvests.
            </h1>
            <p className="text-sm text-[#D7E2D7] leading-relaxed">
              Live location-based weather, manual &amp; live sensor NPK soil tracking, crop price selling guidance, equipment rental, community forum, and a multilingual voice assistant.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {[
              { icon: TrendingUp, title: 'Price Analysis', sub: 'Sell-or-wait guidance' },
              { icon: Mic, title: 'Voice Assistant', sub: 'Tamil, Hindi & 4 more' },
              { icon: Tractor, title: 'Equipment Rental', sub: 'Local machinery access' },
              { icon: Users, title: 'Community Forum', sub: 'All regions equal access' },
            ].map(({ icon: Icon, title, sub }) => (
              <div
                key={title}
                className="p-3 rounded-xl bg-white/10 backdrop-blur-md border border-white/15"
              >
                <Icon className="w-4 h-4 text-[#8CE6A8] mb-1" />
                <div className="text-xs font-bold text-white">{title}</div>
                <div className="text-[10px] text-[#C8DACB]">{sub}</div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2 text-[11px] text-[#C5D6C7]">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-[#8CE6A8]" /> Your data stays yours — no prefilled personal info
            </span>
          </div>
        </div>
      </div>

      {/* Right Onboarding Column */}
      <div className="lg:w-[48%] flex flex-col justify-between p-6 sm:p-10 bg-white dark:bg-[#111914] border-t lg:border-t-0 lg:border-l border-[#E0E5DA] dark:border-[#223027]">
        {/* Top Controls: Language & Theme */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#1E5231] dark:text-[#7CD397]">
            <span className={`px-2 py-0.5 rounded-full ${step === 'location' ? 'bg-[#1E5231] text-white' : 'bg-[#F3F5F0] dark:bg-[#1B251E] text-[#667568]'}`}>
              1. Location
            </span>
            <ArrowRight className="w-3 h-3 text-[#8A978B]" />
            <span className={`px-2 py-0.5 rounded-full ${step === 'details' ? 'bg-[#1E5231] text-white' : 'bg-[#F3F5F0] dark:bg-[#1B251E] text-[#667568]'}`}>
              2. Profile
            </span>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex items-center">
              <Globe className="w-3.5 h-3.5 text-[#667568] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                aria-label={copy.languageLabel}
                value={lang}
                onChange={(e) => setLanguage(e.target.value as Language)}
                className="appearance-none bg-[#F3F5F0] dark:bg-[#1A241D] border border-[#E0E5DA] dark:border-[#28372D] rounded-lg pl-8 pr-6 py-1.5 text-xs font-medium focus:outline-none focus:border-[#1E5231]"
              >
                {LANGUAGE_OPTIONS.map((opt) => (
                  <option key={opt.code} value={opt.code}>
                    {opt.nativeLabel}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-[#667568] absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="p-2 rounded-lg border border-[#E0E5DA] dark:border-[#28372D] bg-[#F3F5F0] dark:bg-[#1A241D]"
            >
              {isDark ? <Sun className="w-4 h-4 text-[#E9A23B]" /> : <Moon className="w-4 h-4 text-[#1E5231]" />}
            </button>
          </div>
        </div>

        {/* Center Onboarding Card */}
        <div className="my-auto py-8 max-w-md w-full mx-auto space-y-6">
          {step === 'location' ? (
            <form onSubmit={handleContinueToDetails} className="space-y-5">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#1E5231] dark:text-[#7CD397]">
                  <MapPin className="w-3.5 h-3.5" />
                  <span>Step 1 of 2 · Required</span>
                </div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#1F2B22] dark:text-[#F0F4F0] mt-1">
                  {lang === 'ta' ? 'உங்கள் பண்ணையின் இருப்பிடத்தை அமைக்கவும்' : 'Set Your Farm Location First'}
                </h2>
                <p className="text-sm text-[#667568] dark:text-[#96A596] mt-1.5">
                  Weather forecasts, regional crop suitability, and nearby rental listings depend on your location. You can change it anytime in Settings.
                </p>
              </div>

              <div className="space-y-2">
                <label className="block">
                  <span className="text-xs font-semibold text-[#2B382E] dark:text-[#CFD9D0]">
                    {lang === 'ta' ? 'மாவட்டம் / ஊர்' : 'Town, District, or State'}
                  </span>
                  <div className="mt-1 flex gap-2">
                    <input
                      type="text"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="e.g., Namakkal, Tamil Nadu"
                      className="flex-1 px-3.5 py-2.5 text-sm bg-[#F3F5F0] dark:bg-[#1A241D] border border-[#E0E5DA] dark:border-[#28372D] rounded-lg focus:outline-none focus:border-[#1E5231]"
                    />
                    <button
                      type="button"
                      onClick={handleUseGps}
                      disabled={locLoading}
                      title="Use current GPS location"
                      className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border border-[#E0E5DA] dark:border-[#28372D] bg-[#F3F5F0] dark:bg-[#1A241D] hover:border-[#1E5231] shrink-0"
                    >
                      <LocateFixed className={`w-4 h-4 text-[#1E5231] dark:text-[#7CD397] ${locLoading ? 'animate-spin' : ''}`} />
                      <span className="hidden sm:inline">{locLoading ? 'Finding...' : 'GPS'}</span>
                    </button>
                  </div>
                </label>

                <div className="pt-1">
                  <div className="text-[11px] text-[#778477] mb-1.5">Quick select regional district:</div>
                  <div className="flex flex-wrap gap-1.5">
                    {POPULAR_LOCATIONS.slice(0, 7).map((loc) => (
                      <button
                        key={loc.label}
                        type="button"
                        onClick={() => {
                          setLocation(loc.label);
                          setFormError(null);
                        }}
                        className={`px-2.5 py-1 text-xs font-medium rounded-full border transition-colors ${
                          location === loc.label
                            ? 'bg-[#1E5231] text-white border-[#1E5231]'
                            : 'bg-[#F3F5F0] dark:bg-[#1A241D] border-[#E0E5DA] dark:border-[#28372D] text-[#1F2B22] dark:text-[#DCE5DC] hover:border-[#1E5231]'
                        }`}
                      >
                        {loc.district === 'Namakkal' && loc.label.includes('Rasipuram')
                          ? 'Rasipuram'
                          : loc.district === 'Namakkal' && loc.label.includes('Tiruchengode')
                          ? 'Tiruchengode'
                          : loc.district}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {formError && <div className="text-xs font-medium text-[#D04F47]">{formError}</div>}

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold rounded-lg bg-gradient-to-r from-[#1E5231] to-[#2D7A49] hover:from-[#174026] hover:to-[#24633B] text-white shadow-sm transition-all"
              >
                <span>{lang === 'ta' ? 'தொடரவும்' : 'Continue with This Location'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          ) : (
            <div className="space-y-5">
              <div>
                <button
                  type="button"
                  onClick={() => setStep('location')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#1E5231] dark:text-[#7CD397] hover:underline mb-2"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Change location ({location})</span>
                </button>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#1F2B22] dark:text-[#F0F4F0]">
                  {lang === 'ta' ? 'உங்கள் விவரங்களை உள்ளிடவும்' : 'Farmer Profile Details'}
                </h2>
                <p className="text-sm text-[#667568] dark:text-[#96A596] mt-1">
                  We never assume your name or farm details. Enter them below for accurate reports.
                </p>
              </div>

              <div className="space-y-3.5">
                <label className="block">
                  <span className="text-xs font-semibold text-[#2B382E] dark:text-[#CFD9D0]">
                    {lang === 'ta' ? 'விவசாயியின் பெயர்' : 'Your Name'}
                  </span>
                  <input
                    type="text"
                    value={farmerName}
                    onChange={(e) => setFarmerName(e.target.value)}
                    placeholder={lang === 'ta' ? 'உங்கள் பெயரை உள்ளிடவும்' : 'Enter your name'}
                    className="mt-1 w-full px-3.5 py-2.5 text-sm bg-[#F3F5F0] dark:bg-[#1A241D] border border-[#E0E5DA] dark:border-[#28372D] rounded-lg focus:outline-none focus:border-[#1E5231]"
                  />
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block">
                    <span className="text-xs font-semibold text-[#2B382E] dark:text-[#CFD9D0]">
                      Soil Type
                    </span>
                    <select
                      value={soilType}
                      onChange={(e) => setSoilType(e.target.value as SoilType)}
                      className="mt-1 w-full px-3 py-2.5 text-sm bg-[#F3F5F0] dark:bg-[#1A241D] border border-[#E0E5DA] dark:border-[#28372D] rounded-lg"
                    >
                      {SOIL_TYPES.map((s) => (
                        <option key={s} value={s}>
                          {SOIL_TYPES_I18N[s]?.[lang] || s}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block">
                    <span className="text-xs font-semibold text-[#2B382E] dark:text-[#CFD9D0]">
                      Farm Area (acres, optional)
                    </span>
                    <input
                      type="number"
                      min="0.1"
                      step="0.1"
                      value={areaAcres}
                      onChange={(e) => setAreaAcres(e.target.value)}
                      placeholder="e.g., 3.5"
                      className="mt-1 w-full px-3 py-2.5 text-sm font-mono bg-[#F3F5F0] dark:bg-[#1A241D] border border-[#E0E5DA] dark:border-[#28372D] rounded-lg"
                    />
                  </label>
                </div>
              </div>

              {formError && <div className="text-xs font-medium text-[#D04F47]">{formError}</div>}

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => handleFinish('farmer')}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold rounded-lg bg-gradient-to-r from-[#1E5231] to-[#2D7A49] hover:from-[#174026] hover:to-[#24633B] text-white shadow-sm"
                >
                  <span>{lang === 'ta' ? 'பண்ணையைத் தொடங்கு' : 'Enter AgriSense'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => handleFinish('guest')}
                  className="w-full px-4 py-2 text-xs font-semibold rounded-lg border border-[#E0E5DA] dark:border-[#28372D] text-[#556458] dark:text-[#A4B3A6] hover:border-[#1E5231]"
                >
                  Skip name &amp; explore with {location}
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="pt-4 border-t border-[#E0E5DA] dark:border-[#223027] text-[11px] text-[#778477]">
          Location, soil inputs, and preferences are saved privately on your device and can be updated anytime.
        </div>
      </div>
    </div>
  );
};
