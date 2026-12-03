import React, { useState } from 'react';
import { AgriSenseProvider, useAgriSense } from './context/AgriSenseContext';
import { Sidebar } from './components/Layout/Sidebar';
import { TopNav } from './components/Layout/TopNav';
import { LoginPage } from './pages/LoginPage';
import { OverviewPage } from './pages/OverviewPage';
import { SoilMonitoringPage } from './pages/SoilMonitoringPage';
import { CropRecommendationPage } from './pages/CropRecommendationPage';
import { WeatherClimatePage } from './pages/WeatherClimatePage';
import { DiseaseDetectionPage } from './pages/DiseaseDetectionPage';
import { MarketIntelligencePage } from './pages/MarketIntelligencePage';
import { AiAssistantPage } from './pages/AiAssistantPage';
import { ReportsPage } from './pages/ReportsPage';
import { SettingsPage } from './pages/SettingsPage';

const AgriSenseShell: React.FC = () => {
  const { activePage, session } = useAgriSense();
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
      case 'weather':
        return <WeatherClimatePage />;
      case 'disease':
        return <DiseaseDetectionPage />;
      case 'market':
        return <MarketIntelligencePage />;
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
    <div className="min-h-screen flex bg-[#F7F8F3] dark:bg-[#0F1511] text-[#27332A] dark:text-[#EDF2ED] transition-colors">
      <Sidebar
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopNav onOpenMobileMenu={() => setMobileMenuOpen(true)} />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {renderPage()}
        </main>
      </div>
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
