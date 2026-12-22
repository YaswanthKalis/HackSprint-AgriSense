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
  MessageSquare,
  FileText,
  Settings,
  X,
  Database,
  LogOut,
  ChevronRight,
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
  items: { id: NavPage; icon: React.ComponentType<{ className?: string }>; badge?: string }[];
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
    title: 'Planning & AI',
    items: [
      { id: 'crops', icon: Wheat },
      { id: 'calendar', icon: CalendarDays },
      { id: 'yield', icon: Sparkles, badge: 'AI' },
      { id: 'disease', icon: ScanSearch },
    ],
  },
  {
    title: 'Market & Support',
    items: [
      { id: 'market', icon: TrendingUp },
      { id: 'schemes', icon: Landmark },
      { id: 'assistant', icon: MessageSquare },
    ],
  },
  {
    title: 'Renting & Community',
    items: [
      { id: 'equipment', icon: Tractor, badge: 'NEW' },
      { id: 'forum', icon: Users, badge: 'NEW' },
    ],
  },
  {
    title: 'System',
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
    preferences,
    activeFarm,
    session,
    signOut,
    supabaseStatus,
    bookingRequests,
    forumPosts,
    setSettingsTargetTab,
  } = useAgriSense();
  const lang = preferences.language;
  const copy = UI_COPY[lang];

  const handleSelect = (page: NavPage) => {
    setActivePage(page);
    onCloseMobile();
  };

  const openDbSettings = () => {
    setSettingsTargetTab('supabase');
    setActivePage('settings');
    onCloseMobile();
  };

  const activeBookingsCount = bookingRequests.filter((b) => b.status !== 'cancelled').length;

  const statusMeta =
    supabaseStatus === 'connected'
      ? {
          label: 'Supabase Connected',
          sub: 'Live cloud sync active',
          dot: 'bg-[#2D7A49] live-dot',
          pill: 'text-[#1E5231] dark:text-[#7CD397]',
        }
      : supabaseStatus === 'needs_schema'
      ? {
          label: 'Schema Setup Needed',
          sub: 'Run supabase/schema.sql',
          dot: 'bg-[#D99026]',
          pill: 'text-[#9A6311] dark:text-[#F5C065]',
        }
      : {
          label: 'Local Demo Storage',
          sub: 'Click to connect Supabase',
          dot: 'bg-[#D99026]',
          pill: 'text-[#667568] dark:text-[#96A596]',
        };

  const navContent = (
    <div className="flex flex-col h-full bg-white dark:bg-[#111914] border-r border-[#E0E5DA] dark:border-[#223027] w-[264px] select-none shadow-sm">
      {/* Brand Header */}
      <div className="px-5 py-4 h-16 border-b border-[#E0E5DA] dark:border-[#223027] flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => handleSelect('overview')}
          className="flex items-center gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E5231] rounded-lg"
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
            <div className="text-[10px] font-medium text-[#667568] dark:text-[#8E9E90] mt-1 truncate tracking-wide">
              INTELLIGENCE PLATFORM
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation"
          className="lg:hidden p-2 rounded-lg text-[#667568] hover:text-[#1F2B22] dark:hover:text-white hover:bg-[#F3F5F0] dark:hover:bg-[#1A251E]"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-3 py-4 space-y-4 overflow-y-auto" aria-label="Primary">
        {NAV_GROUPS.map((group) => (
          <div key={group.title} className="space-y-0.5">
            <div className="px-3 pb-1 text-[10px] font-bold uppercase tracking-[0.08em] text-[#8A978B] dark:text-[#667869]">
              {group.title}
            </div>
            {group.items.map(({ id, icon: Icon, badge }) => {
              const isActive = activePage === id;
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
                  className={`relative w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-[13.5px] font-medium transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E5231] ${
                    isActive
                      ? 'bg-gradient-to-r from-[#1E5231] to-[#2B6E43] text-white shadow-sm'
                      : 'text-[#2B382E] dark:text-[#CFD9D0] hover:bg-[#F2F5EE] dark:hover:bg-[#19241D] hover:text-[#1E5231] dark:hover:text-[#89C474]'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'text-white' : 'text-[#6D7D6F] dark:text-[#849686]'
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
                    {badge && (
                      <span
                        className={`px-1.5 py-0.5 text-[9px] font-bold rounded tracking-wider ${
                          isActive
                            ? 'bg-white/20 text-white'
                            : badge === 'NEW'
                            ? 'bg-[#1E5231]/10 text-[#1E5231] dark:bg-[#6B9B55]/20 dark:text-[#89C474]'
                            : 'bg-[#D99026]/15 text-[#9A6311] dark:text-[#F5C065]'
                        }`}
                      >
                        {badge}
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Supabase Cloud Status & Session Footer */}
      <div className="p-3.5 border-t border-[#E0E5DA] dark:border-[#223027] bg-[#F7F9F4] dark:bg-[#0E1511] space-y-2.5">
        <button
          type="button"
          onClick={openDbSettings}
          className="w-full text-left p-2.5 rounded-lg border border-[#E0E5DA] dark:border-[#243129] bg-white dark:bg-[#141D17] hover:border-[#2D7A49] transition-colors flex items-center gap-2.5 group"
        >
          <div className="w-7 h-7 rounded-md bg-[#1E5231]/10 dark:bg-[#2D7A49]/20 flex items-center justify-center shrink-0">
            <Database className="w-3.5 h-3.5 text-[#1E5231] dark:text-[#7CD397]" />
          </div>
          <div className="min-w-0 flex-1">
            <div className={`text-[11px] font-bold flex items-center gap-1.5 ${statusMeta.pill}`}>
              <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${statusMeta.dot}`} />
              <span className="truncate">{statusMeta.label}</span>
            </div>
            <div className="text-[10px] text-[#667568] dark:text-[#8A9B8B] truncate mt-0.5">
              {statusMeta.sub}
            </div>
          </div>
          <ChevronRight className="w-3.5 h-3.5 text-[#8A978B] group-hover:translate-x-0.5 transition-transform shrink-0" />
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
                {(session.mode === 'guest' ? 'G' : session.displayName[0] || 'F').toUpperCase()}
              </span>
              <span className="truncate">
                {session.mode === 'guest' ? copy.guestViewer : session.displayName}
              </span>
            </div>
            <LogOut className="w-3.5 h-3.5 text-[#667568] shrink-0" />
          </button>
        )}

        <div className="px-1 text-[10px] text-[#7A887B] flex items-center justify-between">
          <span className="font-mono truncate">{activeFarm.device_id}</span>
          <span>{activeFarm.sensor_mode === 'DEMO_MODE' ? 'DEMO' : 'LIVE'}</span>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block shrink-0 print:hidden">{navContent}</aside>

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
