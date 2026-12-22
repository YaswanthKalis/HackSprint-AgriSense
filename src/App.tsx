import React, { useState } from 'react';
import { AgriSenseProvider, useAgriSense } from './context/AgriSenseContext';
import { Sidebar } from './components/Layout/Sidebar';
import { TopNav } from './components/Layout/TopNav';
import { VoiceAssistantWidget } from './components/Common/VoiceAssistantWidget';
import { LoginPage } from './pages/LoginPage';
import { OverviewPage } from './pages/OverviewPage';
import { SoilMonitoringPage } from './pages/SoilMonitoringPage';
import { CropRecommendationPage } from './pages/CropRecommendationPage';
import { CropCalendarPage } from './pages/CropCalendarPage';
import { YieldPredictionPage } from './pages/YieldPredictionPage';
import { WeatherClimatePage } from './pages/WeatherClimatePage';
import { DiseaseDetectionPage } from './pages/DiseaseDetectionPage';
import { MarketIntelligencePage } from './pages/MarketIntelligencePage';
import { SchemesPage } from './pages/SchemesPage';
import { EquipmentRentalPage } from './pages/EquipmentRentalPage';
import { CommunityForumPage } from './pages/CommunityForumPage';
import { AiAssistantPage } from './pages/AiAssistantPage';
import { ReportsPage } from './pages/ReportsPage';
import { SettingsPage } from './pages/SettingsPage';

const AgriSenseShell: React.FC = () => {
  const { activePage, session, appToast, dismissToast } = useAgriSense();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (!session?.isAuthenticated) {
    return <LoginPage />;
  }

  const renderPage = () => {
    switch (activePage) {
      case 'overview':
        return <OverviewPage />;
      case 'soil':
        return <SoilMonitoringPage />;
      case 'crops':
        return <CropRecommendationPage />;
      case 'calendar':
        return <CropCalendarPage />;
      case 'yield':
        return <YieldPredictionPage />;
      case 'weather':
        return <WeatherClimatePage />;
      case 'disease':
        return <DiseaseDetectionPage />;
      case 'market':
        return <MarketIntelligencePage />;
      case 'schemes':
        return <SchemesPage />;
      case 'equipment':
        return <EquipmentRentalPage />;
      case 'forum':
        return <CommunityForumPage />;
      case 'assistant':
        return <AiAssistantPage />;
      case 'reports':
        return <ReportsPage />;
      case 'settings':
        return <SettingsPage />;
      default:
        return <OverviewPage />;
    }
  };

  return (
    <div className="min-h-screen flex agri-canvas-bg text-[#1F2B22] dark:text-[#EDF2ED] transition-colors">
      <Sidebar
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopNav onOpenMobileMenu={() => setMobileMenuOpen(true)} />

        <main className="flex-1 p-4 sm:p-6 lg:p-7 max-w-[1440px] w-full mx-auto pb-24">
          <div key={activePage} className="agri-page-enter">
            {renderPage()}
          </div>
        </main>
      </div>

      {/* Global Persistent Multilingual Voice Assistant */}
      <VoiceAssistantWidget />

      {/* Global Toast Notification (positioned bottom-left so it doesn't collide with Voice Assistant) */}
      {appToast && (
        <div
          role="status"
          className={`fixed bottom-5 left-5 lg:left-[284px] z-50 no-print px-4 py-3 rounded-xl shadow-xl border backdrop-blur-md text-xs font-semibold flex items-center gap-3 agri-page-enter max-w-sm ${
            appToast.tone === 'success'
              ? 'bg-[#173D24]/95 border-[#3A8453] text-white'
              : appToast.tone === 'warn'
              ? 'bg-[#7C4C09]/95 border-[#D99026] text-white'
              : 'bg-[#1A251D]/95 border-[#314437] text-white'
          }`}
        >
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${
              appToast.tone === 'success'
                ? 'bg-[#6EE79A]'
                : appToast.tone === 'warn'
                ? 'bg-[#FCD34D]'
                : 'bg-[#93C5FD]'
            }`}
          />
          <span className="leading-snug">{appToast.text}</span>
          <button
            type="button"
            onClick={dismissToast}
            aria-label="Dismiss notification"
            className="text-white/70 hover:text-white ml-1 shrink-0"
          >
            ✕
          </button>
        </div>
      )}
    </div>
  );
};

export default function App() {
  return (
    <AgriSenseProvider>
      <AgriSenseShell />
    </AgriSenseProvider>
  );
}
