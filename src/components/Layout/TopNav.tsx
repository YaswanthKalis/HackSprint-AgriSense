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
  CheckCircle2,
  MapPin,
  LogOut,
  RefreshCw,
  CheckCheck,
  Mic,
  X,
} from 'lucide-react';
import { useAgriSense } from '../../context/AgriSenseContext';
import { CROP_NAMES_I18N, LANGUAGE_OPTIONS, NAV_LABELS, UI_COPY } from '../../i18n/translations';
import { CROP_KNOWLEDGE_BASE } from '../../engine/cropRecommender';
import { POPULAR_LOCATIONS, REFERENCE_MARKET_PRICES } from '../../data/agrisenseData';
import { Language, NavPage } from '../../types/agrisense';

interface TopNavProps {
  onOpenMobileMenu: () => void;
}

export const TopNav: React.FC<TopNavProps> = ({ onOpenMobileMenu }) => {
  const {
    activePage,
    setActivePage,
    activeFarm,
    updateFarmLocation,
    preferences,
    setLanguage,
    toggleTheme,
    notifications,
    unreadNotificationCount,
    markNotificationRead,
    markAllNotificationsRead,
    dismissNotification,
    globalSearchQuery,
    setGlobalSearchQuery,
    session,
    signOut,
    supabaseStatus,
    syncFromSupabase,
    setSettingsTargetTab,
    setVoiceDrawerOpen,
  } = useAgriSense();

  const lang = preferences.language;
  const isDark = preferences.theme === 'dark';
  const copy = UI_COPY[lang];

  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [locOpen, setLocOpen] = useState(false);
  const [locInput, setLocInput] = useState(activeFarm.location);

  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);
  const locRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setLocInput(activeFarm.location);
  }, [activeFarm.location]);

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
      if (locRef.current && !locRef.current.contains(e.target as Node)) {
        setLocOpen(false);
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

    REFERENCE_MARKET_PRICES.forEach((m) => {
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

  const handleSaveLocation = (newLoc: string) => {
    if (!newLoc.trim()) return;
    void updateFarmLocation(newLoc);
    setLocOpen(false);
  };

  return (
    <header className="sticky top-0 z-30 bg-white/90 dark:bg-[#111914]/90 backdrop-blur-md border-b border-[#E0E5DA] dark:border-[#223027] px-3 sm:px-6 h-16 flex items-center justify-between gap-2 print:hidden">
      {/* Left: Mobile Menu + Page Title */}
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden p-2 rounded-lg border border-[#E2E6DC] dark:border-[#2A382E] text-[#27332A] dark:text-[#EDF2ED] hover:bg-[#F7F8F3] dark:hover:bg-[#1D2720]"
        >
          <Menu className="w-5 h-5" />
        </button>

        <h1 className="font-display font-semibold text-sm sm:text-lg text-[#27332A] dark:text-[#F0F4F0] truncate">
          {NAV_LABELS[activePage][lang]}
        </h1>
      </div>

      {/* Right Utility Bar */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        {/* Global Search (XL) */}
        <div ref={searchRef} className="relative hidden xl:block w-48">
          <Search className="w-3.5 h-3.5 text-[#778477] dark:text-[#96A596] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={globalSearchQuery}
            onFocus={() => setSearchOpen(true)}
            onChange={(e) => {
              setGlobalSearchQuery(e.target.value);
              setSearchOpen(true);
            }}
            placeholder={copy.searchPlaceholder}
            className="w-full pl-8 pr-2.5 py-1.5 text-xs bg-[#F3F5F0] dark:bg-[#1A241D] border border-[#E0E5DA] dark:border-[#28372D] rounded-lg text-[#1F2B22] dark:text-[#EDF2ED] placeholder:text-[#778477] focus:outline-none focus:border-[#1E5231]"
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
                  <span className="text-[#1F2B22] dark:text-[#EDF2ED] truncate font-medium">
                    {item.label}
                  </span>
                  <span className="text-[10px] text-[#778477] shrink-0">{item.category}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Quick Location Change Popover */}
        <div ref={locRef} className="relative hidden sm:block">
          <button
            type="button"
            onClick={() => setLocOpen((p) => !p)}
            title="Change your farm location"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#E0E5DA] dark:border-[#28372D] bg-[#F3F5F0] dark:bg-[#1A241D] text-xs font-medium text-[#1F2B22] dark:text-[#EDF2ED] hover:border-[#1E5231] max-w-[165px]"
          >
            <MapPin className="w-3.5 h-3.5 text-[#1E5231] dark:text-[#7CD397] shrink-0" />
            <span className="truncate">{activeFarm.location || 'Set Location'}</span>
            <ChevronDown className="w-3 h-3 text-[#778477] shrink-0" />
          </button>

          {locOpen && (
            <div className="absolute right-0 mt-2 w-72 bg-white dark:bg-[#161E19] border border-[#E0E5DA] dark:border-[#2A382E] rounded-xl shadow-xl z-40 p-3.5 space-y-3">
              <div className="text-xs font-bold text-[#1F2B22] dark:text-[#F0F4F0]">
                Update Farm Location
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSaveLocation(locInput);
                }}
                className="flex gap-1.5"
              >
                <input
                  type="text"
                  value={locInput}
                  onChange={(e) => setLocInput(e.target.value)}
                  placeholder="e.g., Namakkal, Tamil Nadu"
                  className="flex-1 px-2.5 py-1.5 text-xs bg-[#F3F5F0] dark:bg-[#1B251E] border border-[#E0E5DA] dark:border-[#2A382E] rounded-lg"
                />
                <button
                  type="submit"
                  className="px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-[#1E5231] text-white"
                >
                  Set
                </button>
              </form>
              <div className="flex flex-wrap gap-1.5">
                {POPULAR_LOCATIONS.slice(0, 6).map((loc) => (
                  <button
                    key={loc.label}
                    type="button"
                    onClick={() => handleSaveLocation(loc.label)}
                    className="px-2 py-1 text-[10px] font-medium rounded-full bg-[#F3F5F0] dark:bg-[#1B251E] border border-[#E0E5DA] dark:border-[#2A382E] hover:border-[#1E5231]"
                  >
                    {loc.district}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sensor Sync Status / Quick Trigger */}
        <button
          type="button"
          onClick={() => {
            if (supabaseStatus === 'connected') {
              void syncFromSupabase(false);
            } else {
              setSettingsTargetTab('sensors');
              setActivePage('settings');
            }
          }}
          title={
            supabaseStatus === 'connected'
              ? 'Sync latest sensor reading from Supabase'
              : 'Connect Supabase sensor in Settings'
          }
          className={`hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-all shrink-0 ${
            supabaseStatus === 'connected'
              ? 'bg-[#1E5231] border-[#1E5231] text-white shadow-sm'
              : 'bg-[#F3F5F0] dark:bg-[#1A241D] border-[#E0E5DA] dark:border-[#28372D] text-[#1F2B22] dark:text-[#D5DFD5] hover:border-[#1E5231]'
          }`}
        >
          {supabaseStatus === 'connected' ? (
            <>
              <span className="w-1.5 h-1.5 rounded-full bg-[#6EE79A] live-dot" />
              <RefreshCw className="w-3 h-3" />
              <span>Sensor Sync</span>
            </>
          ) : (
            <>
              <RefreshCw className="w-3 h-3 text-[#1E5231] dark:text-[#7CD397]" />
              <span>Connect Sensor</span>
            </>
          )}
        </button>

        {/* Voice Assistant Quick Trigger */}
        <button
          type="button"
          onClick={() => setVoiceDrawerOpen(true)}
          aria-label="Open Voice Assistant"
          title="Voice Assistant"
          className="p-2 rounded-lg border border-[#E0E5DA] dark:border-[#28372D] bg-[#F3F5F0] dark:bg-[#1A241D] text-[#1E5231] dark:text-[#8CE6A8] hover:border-[#1E5231] transition-colors shrink-0"
        >
          <Mic className="w-4 h-4" />
        </button>

        {/* Light / Dark Mode Toggle */}
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          className="p-2 rounded-lg border border-[#E2E6DC] dark:border-[#2A382E] bg-[#F7F8F3] dark:bg-[#1B251E] text-[#27332A] dark:text-[#EDF2ED] hover:border-[#245B36] transition-colors shrink-0"
        >
          {isDark ? <Sun className="w-4 h-4 text-[#E9A23B]" /> : <Moon className="w-4 h-4 text-[#245B36]" />}
        </button>

        {/* Multilingual Selector */}
        <div className="relative flex items-center shrink-0">
          <Globe className="w-3.5 h-3.5 text-[#778477] dark:text-[#96A596] absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
          <select
            aria-label={copy.languageLabel}
            value={lang}
            onChange={(e) => setLanguage(e.target.value as Language)}
            className="appearance-none bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-lg pl-7 pr-6 py-1.5 text-xs font-medium text-[#27332A] dark:text-[#EDF2ED] hover:border-[#245B36] cursor-pointer"
          >
            {LANGUAGE_OPTIONS.map((opt) => (
              <option key={opt.code} value={opt.code}>
                {opt.nativeLabel}
              </option>
            ))}
          </select>
          <ChevronDown className="w-3 h-3 text-[#778477] absolute right-1.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>

        {/* Notifications Popover (with persistent unread/read status!) */}
        <div ref={notifRef} className="relative">
          <button
            type="button"
            onClick={() => setNotifOpen((prev) => !prev)}
            aria-label={`Notifications (${unreadNotificationCount} unread)`}
            className="relative p-2 rounded-lg border border-[#E2E6DC] dark:border-[#2A382E] bg-white dark:bg-[#1B251E] text-[#27332A] dark:text-[#EDF2ED] hover:bg-[#F7F8F3] dark:hover:bg-[#222E26]"
          >
            <Bell className="w-4 h-4" />
            {unreadNotificationCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#D04F47] text-white text-[10px] font-bold tabular-nums flex items-center justify-center shadow-sm">
                {unreadNotificationCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#2A382E] rounded-xl shadow-2xl z-40 overflow-hidden">
              <div className="px-4 py-2.5 border-b border-[#E2E6DC] dark:border-[#2A382E] flex items-center justify-between bg-[#F7F8F3] dark:bg-[#1B251E]">
                <span className="text-xs font-bold text-[#27332A] dark:text-[#EDF2ED]">
                  Notifications ({unreadNotificationCount} unread)
                </span>
                {unreadNotificationCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllNotificationsRead}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1E5231] dark:text-[#7CD397] hover:underline"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    <span>Mark all read</span>
                  </button>
                )}
              </div>

              <div className="divide-y divide-[#E2E6DC] dark:divide-[#26332A] max-h-80 overflow-y-auto">
                {notifications.length === 0 ? (
                  <div className="p-6 text-center text-xs text-[#778477] dark:text-[#96A596]">
                    No notifications yet. Alerts for soil conditions, weather, bookings, and reports will appear here.
                  </div>
                ) : (
                  notifications.map((n) => {
                    const Icon =
                      n.severity === 'danger'
                        ? AlertCircle
                        : n.severity === 'warning'
                        ? AlertTriangle
                        : n.severity === 'success'
                        ? CheckCircle2
                        : Info;
                    const colorClass =
                      n.severity === 'danger'
                        ? 'text-[#D04F47]'
                        : n.severity === 'warning'
                        ? 'text-[#D99026]'
                        : n.severity === 'success'
                        ? 'text-[#2D7A49] dark:text-[#6EE79A]'
                        : 'text-[#2B6E8C] dark:text-[#7EC4E0]';

                    return (
                      <div
                        key={n.id}
                        className={`p-3 flex items-start gap-2.5 transition-colors ${
                          n.read
                            ? 'bg-white dark:bg-[#161E19] opacity-80'
                            : 'bg-[#1E5231]/[0.04] dark:bg-[#2D7A49]/12'
                        }`}
                      >
                        <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${colorClass}`} />
                        <button
                          type="button"
                          onClick={() => {
                            markNotificationRead(n.id);
                            if (n.target_page) setActivePage(n.target_page);
                            setNotifOpen(false);
                          }}
                          className="min-w-0 flex-1 text-left"
                        >
                          <div className="flex items-center gap-1.5">
                            {!n.read && (
                              <span className="w-1.5 h-1.5 rounded-full bg-[#1E5231] dark:bg-[#6EE79A] shrink-0" />
                            )}
                            <span className="text-xs font-semibold text-[#27332A] dark:text-[#EDF2ED] truncate">
                              {lang === 'ta' ? n.title_ta : n.title}
                            </span>
                          </div>
                          <div className="text-[11px] text-[#667568] dark:text-[#96A596] mt-0.5 leading-snug">
                            {lang === 'ta' ? n.description_ta : n.description}
                          </div>
                          <div className="text-[10px] text-[#8A978B] mt-1 font-mono">
                            {new Date(n.timestamp).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}{' '}
                            · {n.read ? 'Read' : 'Unread'}
                          </div>
                        </button>
                        <button
                          type="button"
                          onClick={() => dismissNotification(n.id)}
                          aria-label="Remove notification"
                          className="p-1 text-[#8A978B] hover:text-[#D04F47] shrink-0"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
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
            aria-label="User profile menu"
            className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg border border-[#E2E6DC] dark:border-[#2A382E] bg-white dark:bg-[#1B251E] hover:bg-[#F7F8F3] dark:hover:bg-[#222E26]"
          >
            <div className="w-6 h-6 rounded-md bg-[#245B36]/15 dark:bg-[#6B9B55]/20 text-[#245B36] dark:text-[#89C474] flex items-center justify-center">
              <User className="w-3.5 h-3.5" />
            </div>
            <span className="hidden md:inline text-xs font-medium text-[#27332A] dark:text-[#EDF2ED] max-w-[110px] truncate">
              {session?.displayName || 'Farmer'}
            </span>
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-64 bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#2A382E] rounded-xl shadow-xl z-40 p-3 space-y-2">
              <div>
                <div className="text-sm font-semibold text-[#27332A] dark:text-[#F0F4F0] truncate">
                  {session?.displayName || 'Farmer'}
                </div>
                <div className="text-xs text-[#778477] dark:text-[#96A596] mt-0.5 flex items-center gap-1">
                  <MapPin className="w-3 h-3 shrink-0" />
                  <span className="truncate">{activeFarm.location || 'Location not set'}</span>
                </div>
              </div>
              <div className="pt-2 border-t border-[#E2E6DC] dark:border-[#26332A] space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    setSettingsTargetTab('profile');
                    setActivePage('settings');
                    setProfileOpen(false);
                  }}
                  className="w-full text-left px-2.5 py-1.5 text-xs font-medium text-[#27332A] dark:text-[#D5DFD5] hover:bg-[#F7F8F3] dark:hover:bg-[#1F2A23] rounded-lg"
                >
                  Change Location &amp; Profile
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setActivePage('reports');
                    setProfileOpen(false);
                  }}
                  className="w-full text-left px-2.5 py-1.5 text-xs font-medium text-[#27332A] dark:text-[#D5DFD5] hover:bg-[#F7F8F3] dark:hover:bg-[#1F2A23] rounded-lg"
                >
                  {NAV_LABELS.reports[lang]}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    signOut();
                  }}
                  className="w-full text-left px-2.5 py-1.5 text-xs font-medium text-[#D04F47] hover:bg-[#D04F47]/10 rounded-lg flex items-center gap-1.5"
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
