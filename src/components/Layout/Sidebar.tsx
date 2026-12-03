import React from 'react';
import {
  LayoutDashboard,
  Sprout,
  Wheat,
  CloudSun,
  ScanSearch,
  TrendingUp,
  MessageSquare,
  FileText,
  Settings,
  X,
  Cpu,
  LogOut,
} from 'lucide-react';
import { useAgriSense } from '../../context/AgriSenseContext';
import { NAV_LABELS, UI_COPY } from '../../i18n/translations';
import { NavPage } from '../../types/agrisense';

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: { id: NavPage; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', icon: LayoutDashboard },
  { id: 'soil', icon: Sprout },
  { id: 'crops', icon: Wheat },
  { id: 'weather', icon: CloudSun },
  { id: 'disease', icon: ScanSearch },
  { id: 'market', icon: TrendingUp },
  { id: 'assistant', icon: MessageSquare },
  { id: 'reports', icon: FileText },
  { id: 'settings', icon: Settings },
];

export const Sidebar: React.FC<SidebarProps> = ({ mobileOpen, onCloseMobile }) => {
  const { activePage, setActivePage, preferences, activeFarm, session, signOut } =
    useAgriSense();
  const lang = preferences.language;
  const copy = UI_COPY[lang];

  const handleSelect = (page: NavPage) => {
    setActivePage(page);
    onCloseMobile();
  };

  const navContent = (
    <div className="flex flex-col h-full bg-white dark:bg-[#141C17] border-r border-[#E2E6DC] dark:border-[#26332A] w-64 select-none">
      {/* Brand Header */}
      <div className="px-5 py-4 h-16 border-b border-[#E2E6DC] dark:border-[#26332A] flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => handleSelect('overview')}
          className="flex items-center gap-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#245B36] rounded-md"
        >
          <div className="w-9 h-9 rounded-md bg-[#245B36] flex items-center justify-center shrink-0">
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
          <div className="min-w-0">
            <div className="font-display font-bold text-lg tracking-tight text-[#27332A] dark:text-[#F0F4F0] leading-none">
              AgriSense
            </div>
            <div className="text-[11px] text-[#778477] dark:text-[#96A596] mt-1 truncate">
              {copy.tagline}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation"
          className="lg:hidden p-2 rounded-md text-[#778477] dark:text-[#96A596] hover:text-[#27332A] dark:hover:text-white hover:bg-[#F7F8F3] dark:hover:bg-[#1E2922]"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Primary">
        {NAV_ITEMS.map(({ id, icon: Icon }) => {
          const isActive = activePage === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => handleSelect(id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#245B36] ${
                isActive
                  ? 'bg-[#245B36] text-white'
                  : 'text-[#27332A] dark:text-[#D5DFD5] hover:bg-[#F7F8F3] dark:hover:bg-[#1C2720] hover:text-[#245B36] dark:hover:text-[#89C474]'
              }`}
            >
              <Icon
                className={`w-4 h-4 shrink-0 ${
                  isActive ? 'text-white' : 'text-[#778477] dark:text-[#8FA08F]'
                }`}
              />
              <span className="truncate">{NAV_LABELS[id][lang]}</span>
            </button>
          );
        })}
      </nav>

      {/* Honest Prototype / Hardware & Session Footer */}
      <div className="p-4 border-t border-[#E2E6DC] dark:border-[#26332A] bg-[#F7F8F3] dark:bg-[#111814] space-y-3">
        <div className="flex items-start gap-2.5">
          <Cpu className="w-4 h-4 text-[#245B36] dark:text-[#7BB466] shrink-0 mt-0.5" />
          <div className="min-w-0">
            <div className="text-xs font-semibold text-[#27332A] dark:text-[#EDF2ED]">
              {activeFarm.sensor_mode === 'DEMO_MODE' ? copy.demoDataTag : 'HARDWARE READY'}
            </div>
            <p className="text-[11px] text-[#778477] dark:text-[#96A596] mt-0.5 leading-snug">
              {`ESP32: ${activeFarm.device_id}`}
            </p>
          </div>
        </div>

        {session && (
          <button
            type="button"
            onClick={signOut}
            title={copy.signOutSwitch}
            className="w-full flex items-center justify-between px-2.5 py-1.5 rounded border border-[#E2E6DC] dark:border-[#26332A] bg-white dark:bg-[#161E19] text-xs font-medium text-[#27332A] dark:text-[#D5DFD5] hover:border-[#245B36] dark:hover:border-[#6B9B55] transition-colors"
          >
            <span className="truncate">
              {session.mode === 'guest' ? copy.guestViewer : session.displayName}
            </span>
            <LogOut className="w-3.5 h-3.5 text-[#778477] dark:text-[#96A596] shrink-0" />
          </button>
        )}
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block shrink-0 print:hidden">{navContent}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#0F1511]/60"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{navContent}</div>
        </div>
      )}
    </>
  );
};
