import React, { useMemo, useRef, useState, useEffect } from 'react';
import {
  Bell,
  ChevronDown,
  Globe,
  Menu,
  Moon,
  Search,
  Sun,
  User,
  AlertTriangle,
  Info,
  AlertCircle,
  MapPin,
  LogOut,
  Database,
  Play,
  Pause,
} from 'lucide-react';
import { useAgriSense } from '../../context/AgriSenseContext';
import { CROP_NAMES_I18N, LANGUAGE_OPTIONS, NAV_LABELS, UI_COPY } from '../../i18n/translations';
import { CROP_KNOWLEDGE_BASE } from '../../engine/cropRecommender';
import { DEMO_MARKET_PRICES } from '../../data/agrisenseData';
import { Language, NavPage } from '../../types/agrisense';

interface TopNavProps {
  onOpenMobileMenu: () => void;
}

export const TopNav: React.FC<TopNavProps> = ({ onOpenMobileMenu }) => {
  const {
    activePage,
    setActivePage,
    farms,
    activeFarm,
    setActiveFarmId,
    preferences,
    setLanguage,
    toggleTheme,
    alerts,
    globalSearchQuery,
    setGlobalSearchQuery,
    session,
    signOut,
    supabaseStatus,
    isSyncing,
    autoSimEnabled,
    toggleAutoSim,
    setSettingsTargetTab,
  } = useAgriSense();

  const lang = preferences.language;
  const isDark = preferences.theme === 'dark';
  const copy = UI_COPY[lang];

  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const searchResults = useMemo(() => {
    const q = globalSearchQuery.trim().toLowerCase();
    if (!q) return [];

    const items: { label: string; category: string; page: NavPage }[] = [];

    (Object.keys(NAV_LABELS) as NavPage[]).forEach((pageKey) => {
      const labels = Object.values(NAV_LABELS[pageKey]);
      if (labels.some((lbl) => lbl.toLowerCase().includes(q))) {
        items.push({ label: NAV_LABELS[pageKey][lang], category: 'Module', page: pageKey });
      }
    });

    CROP_KNOWLEDGE_BASE.forEach((c) => {
      const i18nNames = Object.values(CROP_NAMES_I18N[c.crop_id] || {});
      if (
        c.crop_name.toLowerCase().includes(q) ||
        c.crop_name_ta.includes(q) ||
        i18nNames.some((n) => n.toLowerCase().includes(q))
      ) {
        items.push({
          label: CROP_NAMES_I18N[c.crop_id]?.[lang] || c.crop_name,
          category: 'Crop Guide',
          page: 'crops',
        });
      }
    });

    DEMO_MARKET_PRICES.forEach((m) => {
      if (
        m.crop_name.toLowerCase().includes(q) ||
        m.market_name.toLowerCase().includes(q)
      ) {
        items.push({
          label: `${m.crop_name} · ${m.market_name}`,
          category: 'Market',
          page: 'market',
        });
      }
    });

    return items.slice(0, 6);
  }, [globalSearchQuery, lang]);

  return (
    <header className="sticky top-0 z-30 bg-white/88 dark:bg-[#111914]/88 backdrop-blur-md border-b border-[#E0E5DA] dark:border-[#223027] px-4 sm:px-6 h-16 flex items-center justify-between gap-3 print:hidden">
      {/* Left: Mobile Menu + Current Page Title */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden p-2 rounded-md border border-[#E2E6DC] dark:border-[#2A382E] text-[#27332A] dark:text-[#EDF2ED] hover:bg-[#F7F8F3] dark:hover:bg-[#1D2720]"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="min-w-0">
          <h1 className="font-display font-semibold text-base sm:text-lg text-[#27332A] dark:text-[#F0F4F0] truncate">
            {NAV_LABELS[activePage][lang]}
          </h1>
        </div>
      </div>

      {/* Right: Search + Farm Selector + Theme Toggle + Language + Notifications + Profile */}
      <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
        {/* Global Search */}
        <div ref={searchRef} className="relative hidden xl:block w-52">
          <Search className="w-4 h-4 text-[#778477] dark:text-[#96A596] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={globalSearchQuery}
            onFocus={() => setSearchOpen(true)}
            onChange={(e) => {
              setGlobalSearchQuery(e.target.value);
              setSearchOpen(true);
            }}
            placeholder={copy.searchPlaceholder}
            className="w-full pl-9 pr-3 py-1.5 text-xs bg-[#F3F5F0] dark:bg-[#1A241D] border border-[#E0E5DA] dark:border-[#28372D] rounded-lg text-[#1F2B22] dark:text-[#EDF2ED] placeholder:text-[#778477] focus:outline-none focus:border-[#1E5231] dark:focus:border-[#6B9B55]"
          />
          {searchOpen && searchResults.length > 0 && (
            <div className="absolute left-0 right-0 mt-1.5 bg-white dark:bg-[#161E19] border border-[#E0E5DA] dark:border-[#2A382E] rounded-lg shadow-xl py-1 z-40">
              {searchResults.map((item, idx) => (
                <button
                  key={`${item.page}-${idx}`}
                  type="button"
                  onClick={() => {
                    setActivePage(item.page);
                    setSearchOpen(false);
                    setGlobalSearchQuery('');
                  }}
                  className="w-full px-3 py-2 text-left text-xs hover:bg-[#F3F5F0] dark:hover:bg-[#1F2A23] flex items-center justify-between gap-2"
                >
                  <span className="text-[#1F2B22] dark:text-[#EDF2ED] truncate font-medium">{item.label}</span>
                  <span className="text-[10px] text-[#778477] shrink-0">
                    {item.category}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Live Auto-Simulation Toggle Pill */}
        <button
          type="button"
          onClick={toggleAutoSim}
          title={autoSimEnabled ? 'Pause Live ESP32 Simulation Stream' : 'Start Live ESP32 Simulation Stream'}
          className={`hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-all shrink-0 ${
            autoSimEnabled
              ? 'bg-[#1E5231] border-[#1E5231] text-white shadow-sm'
              : 'bg-[#F3F5F0] dark:bg-[#1A241D] border-[#E0E5DA] dark:border-[#28372D] text-[#1F2B22] dark:text-[#D5DFD5] hover:border-[#1E5231]'
          }`}
        >
          {autoSimEnabled ? (
            <>
              <span className="w-1.5 h-1.5 rounded-full bg-[#6EE79A] live-dot" />
              <Pause className="w-3 h-3" />
              <span>Sim Live</span>
            </>
          ) : (
            <>
              <Play className="w-3 h-3 text-[#1E5231] dark:text-[#7CD397]" />
              <span>Auto-Sim</span>
            </>
          )}
        </button>

        {/* Supabase Status Pill */}
        <button
          type="button"
          onClick={() => {
            setSettingsTargetTab('supabase');
            setActivePage('settings');
          }}
          title="Configure Supabase Cloud Sync"
          className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-all shrink-0 ${
            supabaseStatus === 'connected'
              ? 'bg-[#1E5231]/8 dark:bg-[#2D7A49]/20 border-[#1E5231]/30 text-[#1E5231] dark:text-[#84E1A2]'
              : 'bg-[#F3F5F0] dark:bg-[#1A241D] border-[#E0E5DA] dark:border-[#28372D] text-[#667568] dark:text-[#9AA89C] hover:border-[#D99026]'
          }`}
        >
          <Database className={`w-3.5 h-3.5 ${isSyncing ? 'animate-pulse' : ''}`} />
          <span>{supabaseStatus === 'connected' ? 'Supabase' : 'Local DB'}</span>
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              supabaseStatus === 'connected' ? 'bg-[#2D7A49] live-dot' : 'bg-[#D99026]'
            }`}
          />
        </button>

        {/* Farm Selection Dropdown */}
        <div className="relative">
          <select
            aria-label="Select active farm"
            value={activeFarm.farm_id}
            onChange={(e) => setActiveFarmId(e.target.value)}
            className="appearance-none bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md pl-3 pr-8 py-1.5 text-xs sm:text-sm font-medium text-[#27332A] dark:text-[#EDF2ED] hover:border-[#245B36] dark:hover:border-[#6B9B55] focus:outline-none focus:border-[#245B36] max-w-[140px] sm:max-w-[190px] truncate cursor-pointer"
          >
            {farms.map((farm) => (
              <option key={farm.farm_id} value={farm.farm_id}>
                {farm.farm_name}
              </option>
            ))}
          </select>
          <ChevronDown className="w-4 h-4 text-[#778477] dark:text-[#96A596] absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>

        {/* Light / Dark Mode Toggle */}
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          className="p-2 rounded-md border border-[#E2E6DC] dark:border-[#2A382E] bg-[#F7F8F3] dark:bg-[#1B251E] text-[#27332A] dark:text-[#EDF2ED] hover:border-[#245B36] dark:hover:border-[#6B9B55] transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#245B36]"
        >
          {isDark ? (
            <Sun className="w-4 h-4 text-[#E9A23B]" />
          ) : (
            <Moon className="w-4 h-4 text-[#245B36]" />
          )}
        </button>

        {/* Multilingual Selector */}
        <div className="relative flex items-center shrink-0">
          <Globe className="w-3.5 h-3.5 text-[#778477] dark:text-[#96A596] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <select
            aria-label={copy.languageLabel}
            value={lang}
            onChange={(e) => setLanguage(e.target.value as Language)}
            className="appearance-none bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md pl-8 pr-7 py-1.5 text-xs sm:text-sm font-medium text-[#27332A] dark:text-[#EDF2ED] hover:border-[#245B36] dark:hover:border-[#6B9B55] focus:outline-none focus:border-[#245B36] cursor-pointer"
          >
            {LANGUAGE_OPTIONS.map((opt) => (
              <option key={opt.code} value={opt.code}>
                {opt.nativeLabel}
              </option>
            ))}
          </select>
          <ChevronDown className="w-3.5 h-3.5 text-[#778477] dark:text-[#96A596] absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>

        {/* Notifications Popover */}
        <div ref={notifRef} className="relative">
          <button
            type="button"
            onClick={() => setNotifOpen((prev) => !prev)}
            aria-label="Farm notifications"
            className="relative p-2 rounded-md border border-[#E2E6DC] dark:border-[#2A382E] bg-white dark:bg-[#1B251E] text-[#27332A] dark:text-[#EDF2ED] hover:bg-[#F7F8F3] dark:hover:bg-[#222E26] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#245B36]"
          >
            <Bell className="w-4 h-4" />
            {alerts.length > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#D65B52] text-white text-[10px] font-semibold tabular-nums flex items-center justify-center">
                {alerts.length}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md shadow-xl z-40 overflow-hidden">
              <div className="px-4 py-2.5 border-b border-[#E2E6DC] dark:border-[#2A382E] flex items-center justify-between bg-[#F7F8F3] dark:bg-[#1B251E]">
                <span className="text-xs font-semibold text-[#27332A] dark:text-[#EDF2ED]">
                  {copy.importantAlerts} ({alerts.length})
                </span>
                <span className="text-[11px] text-[#778477] dark:text-[#96A596]">
                  {copy.demoDataTag}
                </span>
              </div>
              <div className="divide-y divide-[#E2E6DC] dark:divide-[#26332A] max-h-72 overflow-y-auto">
                {alerts.length === 0 ? (
                  <div className="p-4 text-xs text-[#778477] dark:text-[#96A596]">
                    No active alerts for {activeFarm.farm_name}.
                  </div>
                ) : (
                  alerts.map((alert) => {
                    const Icon =
                      alert.severity === 'danger'
                        ? AlertCircle
                        : alert.severity === 'warning'
                        ? AlertTriangle
                        : Info;
                    const colorClass =
                      alert.severity === 'danger'
                        ? 'text-[#D65B52]'
                        : alert.severity === 'warning'
                        ? 'text-[#E9A23B]'
                        : 'text-[#245B36] dark:text-[#7BB466]';

                    return (
                      <button
                        key={alert.id}
                        type="button"
                        onClick={() => {
                          setActivePage(alert.target_page);
                          setNotifOpen(false);
                        }}
                        className="w-full p-3 text-left hover:bg-[#F7F8F3] dark:hover:bg-[#1F2A23] flex items-start gap-2.5 transition-colors"
                      >
                        <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${colorClass}`} />
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[#27332A] dark:text-[#EDF2ED]">
                            {lang === 'ta' ? alert.title_ta : alert.title}
                          </div>
                          <div className="text-[11px] text-[#778477] dark:text-[#96A596] mt-0.5 line-clamp-2">
                            {lang === 'ta' ? alert.description_ta : alert.description}
                          </div>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Profile Popover */}
        <div ref={profileRef} className="relative">
          <button
            type="button"
            onClick={() => setProfileOpen((prev) => !prev)}
            aria-label="User session menu"
            className="flex items-center gap-2 pl-2 pr-2.5 py-1.5 rounded-md border border-[#E2E6DC] dark:border-[#2A382E] bg-white dark:bg-[#1B251E] hover:bg-[#F7F8F3] dark:hover:bg-[#222E26] transition-colors"
          >
            <div className="w-6 h-6 rounded bg-[#245B36]/15 dark:bg-[#6B9B55]/20 text-[#245B36] dark:text-[#89C474] flex items-center justify-center">
              <User className="w-3.5 h-3.5" />
            </div>
            <span className="hidden sm:inline text-xs font-medium text-[#27332A] dark:text-[#EDF2ED] whitespace-nowrap">
              {session?.mode === 'guest' ? copy.guestViewer : session?.displayName || activeFarm.farmer_name}
            </span>
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-64 bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md shadow-xl z-40 p-3">
              <div className="text-xs font-semibold text-[#245B36] dark:text-[#7BB466]">
                {session?.mode === 'guest' ? copy.guestViewer : activeFarm.farm_name}
              </div>
              <div className="text-sm font-semibold text-[#27332A] dark:text-[#F0F4F0] mt-0.5">
                {session?.displayName || activeFarm.farmer_name}
              </div>
              <div className="text-xs text-[#778477] dark:text-[#96A596] mt-0.5 flex items-center gap-1">
                <MapPin className="w-3 h-3 shrink-0" />
                <span className="truncate">{activeFarm.location}</span>
              </div>
              <div className="mt-3 pt-3 border-t border-[#E2E6DC] dark:border-[#26332A] space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    setActivePage('settings');
                    setProfileOpen(false);
                  }}
                  className="w-full text-left px-2.5 py-1.5 text-xs font-medium text-[#27332A] dark:text-[#D5DFD5] hover:bg-[#F7F8F3] dark:hover:bg-[#1F2A23] rounded"
                >
                  {NAV_LABELS.settings[lang]}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActivePage('reports');
                    setProfileOpen(false);
                  }}
                  className="w-full text-left px-2.5 py-1.5 text-xs font-medium text-[#27332A] dark:text-[#D5DFD5] hover:bg-[#F7F8F3] dark:hover:bg-[#1F2A23] rounded"
                >
                  {NAV_LABELS.reports[lang]}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    signOut();
                  }}
                  className="w-full text-left px-2.5 py-1.5 text-xs font-medium text-[#D65B52] hover:bg-[#D65B52]/10 rounded flex items-center gap-1.5"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>{copy.signOutSwitch}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
