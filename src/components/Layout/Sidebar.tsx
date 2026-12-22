import React from 'react';
import {
  LayoutDashboard,
  Sprout,
  Wheat,
  CalendarDays,
  Sparkles,
  CloudSun,
  ScanSearch,
  TrendingUp,
  Landmark,
  Tractor,
  Users,
  Mic,
  FileText,
  Settings,
  X,
  LogOut,
  MapPin,
} from 'lucide-react';
import { useAgriSense } from '../../context/AgriSenseContext';
import { NAV_LABELS, UI_COPY } from '../../i18n/translations';
import { NavPage } from '../../types/agrisense';

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_GROUPS: Array<{
  title: string;
  items: { id: NavPage; icon: React.ComponentType<{ className?: string }>; isNew?: boolean; badge?: string }[];
}> = [
  {
    title: 'Core Farm',
    items: [
      { id: 'overview', icon: LayoutDashboard },
      { id: 'soil', icon: Sprout },
      { id: 'weather', icon: CloudSun },
    ],
  },
  {
    title: 'Planning & Analysis',
    items: [
      { id: 'crops', icon: Wheat },
      { id: 'calendar', icon: CalendarDays },
      { id: 'yield', icon: Sparkles },
      { id: 'disease', icon: ScanSearch },
    ],
  },
  {
    title: 'Market & Guidance',
    items: [
      { id: 'market', icon: TrendingUp },
      { id: 'schemes', icon: Landmark },
      { id: 'assistant', icon: Mic },
    ],
  },
  {
    title: 'Renting & Community',
    items: [
      { id: 'equipment', icon: Tractor, isNew: true },
      { id: 'forum', icon: Users, isNew: true },
    ],
  },
  {
    title: 'Reports & Profile',
    items: [
      { id: 'reports', icon: FileText },
      { id: 'settings', icon: Settings },
    ],
  },
];

export const Sidebar: React.FC<SidebarProps> = ({ mobileOpen, onCloseMobile }) => {
  const {
    activePage,
    setActivePage,
    seenNavBadges,
    preferences,
    activeFarm,
    session,
    signOut,
    bookingRequests,
    forumPosts,
    setSettingsTargetTab,
    setVoiceDrawerOpen,
  } = useAgriSense();
  const lang = preferences.language;
  const copy = UI_COPY[lang];

  const handleSelect = (page: NavPage) => {
    setActivePage(page);
    onCloseMobile();
  };

  const activeBookingsCount = bookingRequests.filter((b) => b.status !== 'cancelled').length;

  const navContent = (
    <div className="flex flex-col h-full bg-white dark:bg-[#111914] border-r border-[#E0E5DA] dark:border-[#223027] w-[260px] select-none">
      {/* Brand Header */}
      <div className="px-4 h-16 border-b border-[#E0E5DA] dark:border-[#223027] flex items-center justify-between gap-2 shrink-0">
        <button
          type="button"
          onClick={() => handleSelect('overview')}
          className="flex items-center gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E5231] rounded-lg"
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#2D7A49] to-[#174026] shadow-sm flex items-center justify-center shrink-0">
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
          <div className="min-w-0">
            <div className="font-display font-bold text-lg tracking-tight text-[#1F2B22] dark:text-[#F0F4F0] leading-none">
              AgriSense
            </div>
            <div className="text-[10px] font-medium text-[#667568] dark:text-[#8E9E90] mt-0.5 truncate tracking-wide">
              FARM INTELLIGENCE
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation"
          className="lg:hidden p-1.5 rounded-lg text-[#667568] hover:text-[#1F2B22] dark:hover:text-white hover:bg-[#F3F5F0] dark:hover:bg-[#1A251E]"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation Links (compact spacing so everything fits cleanly without excess blank space) */}
      <nav className="flex-1 px-3 py-3 space-y-3 overflow-y-auto" aria-label="Primary">
        {NAV_GROUPS.map((group) => (
          <div key={group.title} className="space-y-0.5">
            <div className="px-2.5 pb-1 text-[10px] font-bold uppercase tracking-[0.07em] text-[#8A978B] dark:text-[#667869]">
              {group.title}
            </div>
            {group.items.map(({ id, icon: Icon, isNew }) => {
              const isActive = activePage === id;
              // Clear NEW badge permanently once farmer opens the section
              const showNewBadge = Boolean(isNew && !seenNavBadges[id] && !isActive);
              const liveCount =
                id === 'equipment'
                  ? activeBookingsCount > 0
                    ? String(activeBookingsCount)
                    : undefined
                  : id === 'forum'
                  ? String(forumPosts.length)
                  : undefined;

              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleSelect(id)}
                  className={`relative w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-[13px] font-medium transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E5231] ${
                    isActive
                      ? 'bg-gradient-to-r from-[#1E5231] to-[#2B6E43] text-white shadow-sm'
                      : 'text-[#2B382E] dark:text-[#CFD9D0] hover:bg-[#F2F5EE] dark:hover:bg-[#19241D] hover:text-[#1E5231] dark:hover:text-[#89C474]'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'text-white' : 'text-[#5A6C5D] dark:text-[#849686]'
                      }`}
                    />
                    <span className="truncate">{NAV_LABELS[id][lang]}</span>
                  </span>

                  <span className="flex items-center gap-1 shrink-0">
                    {liveCount && !isActive && (
                      <span className="font-mono text-[10px] text-[#667568] dark:text-[#8A9B8B] px-1.5 py-0.5 rounded bg-[#F0F3EC] dark:bg-[#1C2720]">
                        {liveCount}
                      </span>
                    )}
                    {showNewBadge && (
                      <span className="px-1.5 py-0.5 text-[9px] font-bold rounded tracking-wider bg-[#1E5231]/12 text-[#1E5231] dark:bg-[#6B9B55]/25 dark:text-[#89C474]">
                        NEW
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Compact Footer: Location + Voice Shortcut + Profile */}
      <div className="p-3 border-t border-[#E0E5DA] dark:border-[#223027] bg-[#F7F9F4] dark:bg-[#0E1511] space-y-2 shrink-0">
        <button
          type="button"
          onClick={() => {
            setSettingsTargetTab('profile');
            handleSelect('settings');
          }}
          className="w-full text-left px-2.5 py-2 rounded-lg border border-[#E0E5DA] dark:border-[#243129] bg-white dark:bg-[#141D17] hover:border-[#2D7A49] transition-colors flex items-center gap-2"
        >
          <MapPin className="w-3.5 h-3.5 text-[#1E5231] dark:text-[#7CD397] shrink-0" />
          <div className="min-w-0 flex-1">
            <div className="text-[11px] font-semibold text-[#1F2B22] dark:text-[#EDF2ED] truncate">
              {activeFarm.location || 'Set Location'}
            </div>
            <div className="text-[10px] text-[#667568] dark:text-[#8A9B8B]">
              Tap to change location
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            onCloseMobile();
            setVoiceDrawerOpen(true);
          }}
          className="w-full flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#1E5231]/10 dark:bg-[#2D7A49]/20 text-[#1E5231] dark:text-[#8CE6A8] text-xs font-semibold hover:bg-[#1E5231]/15 transition-colors"
        >
          <Mic className="w-3.5 h-3.5" />
          <span>{lang === 'ta' ? 'குரல் உதவியாளர்' : 'Voice Assistant'}</span>
        </button>

        {session && (
          <button
            type="button"
            onClick={signOut}
            title={copy.signOutSwitch}
            className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg border border-[#E0E5DA] dark:border-[#243129] bg-white dark:bg-[#141D17] text-xs font-medium text-[#1F2B22] dark:text-[#D5DFD5] hover:border-[#D04F47]/60 transition-colors"
          >
            <div className="min-w-0 flex items-center gap-2">
              <span className="w-5 h-5 rounded-full bg-[#1E5231]/12 dark:bg-[#6B9B55]/20 text-[#1E5231] dark:text-[#89C474] font-bold text-[10px] flex items-center justify-center shrink-0">
                {(session.displayName?.[0] || 'F').toUpperCase()}
              </span>
              <span className="truncate">{session.displayName}</span>
            </div>
            <LogOut className="w-3.5 h-3.5 text-[#667568] shrink-0" />
          </button>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Sticky full-viewport desktop sidebar prevents awkward empty space when page is tall */}
      <aside className="hidden lg:block lg:sticky lg:top-0 lg:h-screen shrink-0 print:hidden">
        {navContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#0A100C]/65 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{navContent}</div>
        </div>
      )}
    </>
  );
};
