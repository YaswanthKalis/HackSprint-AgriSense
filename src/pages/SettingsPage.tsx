import React, { useEffect, useState } from 'react';
import { Check, Moon, RotateCcw, Save, Sun } from 'lucide-react';
import { useAgriSense } from '../context/AgriSenseContext';
import { LANGUAGE_OPTIONS, SOIL_TYPES_I18N, UI_COPY } from '../i18n/translations';
import { Language, SoilType, ThemeMode } from '../types/agrisense';

const SOIL_TYPES: SoilType[] = [
  'Red Loam',
  'Alluvial Clay Loam',
  'Black Cotton Soil',
  'Sandy Loam',
  'Laterite Loam',
];

export const SettingsPage: React.FC = () => {
  const {
    activeFarm,
    updateActiveFarm,
    latestReading,
    preferences,
    updatePreferences,
    setTheme,
    resetDemoState,
    addActivity,
  } = useAgriSense();

  const lang = preferences.language;
  const copy = UI_COPY[lang];

  const [farmName, setFarmName] = useState(activeFarm.farm_name);
  const [farmerName, setFarmerName] = useState(activeFarm.farmer_name);
  const [location, setLocation] = useState(activeFarm.location);
  const [areaAcres, setAreaAcres] = useState(activeFarm.area_acres);
  const [soilType, setSoilType] = useState<SoilType>(activeFarm.soil_type);
  const [primaryCropsText, setPrimaryCropsText] = useState(
    activeFarm.primary_crops.join(', ')
  );
  const [deviceId, setDeviceId] = useState(activeFarm.device_id);
  const [sensorMode, setSensorMode] = useState<'DEMO_MODE' | 'LIVE_HARDWARE'>(
    activeFarm.sensor_mode
  );

  const [savedBanner, setSavedBanner] = useState(false);

  useEffect(() => {
    setFarmName(activeFarm.farm_name);
    setFarmerName(activeFarm.farmer_name);
    setLocation(activeFarm.location);
    setAreaAcres(activeFarm.area_acres);
    setSoilType(activeFarm.soil_type);
    setPrimaryCropsText(activeFarm.primary_crops.join(', '));
    setDeviceId(activeFarm.device_id);
    setSensorMode(activeFarm.sensor_mode);
  }, [activeFarm]);

  const handleSaveFarm = (e: React.FormEvent) => {
    e.preventDefault();
    updateActiveFarm({
      farm_name: farmName.trim() || activeFarm.farm_name,
      farmer_name: farmerName.trim() || activeFarm.farmer_name,
      location: location.trim() || activeFarm.location,
      area_acres: Math.max(0.1, Number(areaAcres) || activeFarm.area_acres),
      soil_type: soilType,
      primary_crops: primaryCropsText
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean),
      device_id: deviceId.trim() || activeFarm.device_id,
      sensor_mode: sensorMode,
      connection_status:
        sensorMode === 'DEMO_MODE' ? 'SIMULATED_CONNECTED' : 'AWAITING_HARDWARE',
    });

    addActivity({
      type: 'analysis',
      title: `Updated profile settings for ${farmName}`,
      title_ta: `${farmName} அமைப்புகள் சேமிக்கப்பட்டன`,
      detail: `Soil type: ${soilType} · Device: ${deviceId}`,
      detail_ta: `மண் வகை: ${soilType} · சாதனம்: ${deviceId}`,
    });

    setSavedBanner(true);
    setTimeout(() => setSavedBanner(false), 3000);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {savedBanner && (
        <div className="p-3.5 rounded-md bg-[#245B36]/10 dark:bg-[#6B9B55]/15 border border-[#245B36]/30 dark:border-[#6B9B55]/40 text-sm text-[#245B36] dark:text-[#89C474] font-medium flex items-center gap-2">
          <Check className="w-4 h-4" />
          <span>
            {lang === 'ta'
              ? 'மாற்றங்கள் உள்ளூரில் பாதுகாப்பாகச் சேமிக்கப்பட்டன.'
              : 'Farm profile and preferences saved locally for this prototype.'}
          </span>
        </div>
      )}

      <form
        onSubmit={handleSaveFarm}
        className="bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#26332A] rounded-lg p-6 space-y-5"
      >
        <div className="pb-3 border-b border-[#E2E6DC] dark:border-[#26332A]">
          <h2 className="font-display text-lg font-bold text-[#27332A] dark:text-[#F0F4F0]">
            {copy.farmDetailsTitle}
          </h2>
          <p className="text-xs text-[#778477] dark:text-[#96A596] mt-0.5">
            Changes update the active farm across Overview, Crop Recommendations, and Reports.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="block">
            <span className="text-xs font-medium text-[#778477] dark:text-[#96A596]">Farm Name</span>
            <input
              type="text"
              value={farmName}
              onChange={(e) => setFarmName(e.target.value)}
              className="mt-1 w-full px-3 py-2 text-sm bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md text-[#27332A] dark:text-[#F0F4F0] focus:outline-none focus:border-[#245B36]"
            />
          </label>

          <label className="block">
            <span className="text-xs font-medium text-[#778477] dark:text-[#96A596]">Farmer Name</span>
            <input
              type="text"
              value={farmerName}
              onChange={(e) => setFarmerName(e.target.value)}
              className="mt-1 w-full px-3 py-2 text-sm bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md text-[#27332A] dark:text-[#F0F4F0] focus:outline-none focus:border-[#245B36]"
            />
          </label>

          <label className="block">
            <span className="text-xs font-medium text-[#778477] dark:text-[#96A596]">Location</span>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="mt-1 w-full px-3 py-2 text-sm bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md text-[#27332A] dark:text-[#F0F4F0] focus:outline-none focus:border-[#245B36]"
            />
          </label>

          <label className="block">
            <span className="text-xs font-medium text-[#778477] dark:text-[#96A596]">Farm Size (acres)</span>
            <input
              type="number"
              step="0.1"
              min="0.1"
              value={areaAcres}
              onChange={(e) => setAreaAcres(Number(e.target.value))}
              className="mt-1 w-full px-3 py-2 text-sm font-mono bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md text-[#27332A] dark:text-[#F0F4F0] focus:outline-none focus:border-[#245B36]"
            />
          </label>

          <label className="block">
            <span className="text-xs font-medium text-[#778477] dark:text-[#96A596]">Soil Type</span>
            <select
              value={soilType}
              onChange={(e) => setSoilType(e.target.value as SoilType)}
              className="mt-1 w-full px-3 py-2 text-sm bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md text-[#27332A] dark:text-[#F0F4F0] focus:outline-none focus:border-[#245B36]"
            >
              {SOIL_TYPES.map((s) => (
                <option key={s} value={s}>
                  {SOIL_TYPES_I18N[s]?.[lang] || s}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="text-xs font-medium text-[#778477] dark:text-[#96A596]">
              Primary Crops (comma separated)
            </span>
            <input
              type="text"
              value={primaryCropsText}
              onChange={(e) => setPrimaryCropsText(e.target.value)}
              className="mt-1 w-full px-3 py-2 text-sm bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md text-[#27332A] dark:text-[#F0F4F0] focus:outline-none focus:border-[#245B36]"
            />
          </label>
        </div>

        <div className="pt-4 border-t border-[#E2E6DC] dark:border-[#26332A]">
          <h3 className="font-display text-base font-semibold text-[#27332A] dark:text-[#F0F4F0]">
            {copy.sensorConfigTitle}
          </h3>
          <div className="mt-3 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="block">
              <span className="text-xs font-medium text-[#778477] dark:text-[#96A596]">
                ESP32 Device ID
              </span>
              <input
                type="text"
                value={deviceId}
                onChange={(e) => setDeviceId(e.target.value)}
                className="mt-1 w-full px-3 py-2 text-sm font-mono bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md text-[#27332A] dark:text-[#F0F4F0] focus:outline-none focus:border-[#245B36]"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-[#778477] dark:text-[#96A596]">
                Operating Mode
              </span>
              <select
                value={sensorMode}
                onChange={(e) =>
                  setSensorMode(e.target.value as 'DEMO_MODE' | 'LIVE_HARDWARE')
                }
                className="mt-1 w-full px-3 py-2 text-sm bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md text-[#27332A] dark:text-[#F0F4F0] focus:outline-none focus:border-[#245B36]"
              >
                <option value="DEMO_MODE">Demo Mode (Simulated ESP32)</option>
                <option value="LIVE_HARDWARE">Live Hardware (Awaiting ESP32 POST)</option>
              </select>
            </label>

            <div>
              <span className="text-xs font-medium text-[#778477] dark:text-[#96A596]">
                Last Received Reading
              </span>
              <div className="mt-1 px-3 py-2 text-xs font-mono bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md text-[#27332A] dark:text-[#EDF2ED] tabular-nums">
                {new Date(latestReading.timestamp).toLocaleTimeString()} ·{' '}
                {latestReading.source === 'HARDWARE_ESP32' ? 'Hardware' : 'Demo'}
              </div>
            </div>
          </div>
        </div>

        <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={resetDemoState}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-md border border-[#E2E6DC] dark:border-[#2A382E] text-[#778477] dark:text-[#96A596] hover:text-[#D65B52] hover:border-[#D65B52]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Prototype Defaults</span>
          </button>

          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium rounded-md bg-[#245B36] text-white hover:bg-[#1D4A2C]"
          >
            <Save className="w-4 h-4" />
            <span>{copy.saveChanges}</span>
          </button>
        </div>
      </form>

      <section className="bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#26332A] rounded-lg p-6 space-y-5">
        <div className="pb-3 border-b border-[#E2E6DC] dark:border-[#26332A]">
          <h3 className="font-display text-lg font-bold text-[#27332A] dark:text-[#F0F4F0]">
            {copy.preferencesTitle}
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="block">
            <span className="text-xs font-medium text-[#778477] dark:text-[#96A596]">
              {copy.themeModeLabel}
            </span>
            <div className="mt-1 grid grid-cols-2 gap-1 p-1 bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md">
              {(['light', 'dark'] as ThemeMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setTheme(mode)}
                  className={`inline-flex items-center justify-center gap-1.5 py-1.5 text-xs font-medium rounded transition-colors ${
                    preferences.theme === mode
                      ? 'bg-[#245B36] text-white'
                      : 'text-[#27332A] dark:text-[#D5DFD5]'
                  }`}
                >
                  {mode === 'light' ? (
                    <Sun className="w-3.5 h-3.5" />
                  ) : (
                    <Moon className="w-3.5 h-3.5" />
                  )}
                  <span className="capitalize">{mode}</span>
                </button>
              ))}
            </div>
          </div>

          <label className="block">
            <span className="text-xs font-medium text-[#778477] dark:text-[#96A596]">
              {copy.languageLabel}
            </span>
            <select
              value={preferences.language}
              onChange={(e) =>
                updatePreferences({ language: e.target.value as Language })
              }
              className="mt-1 w-full px-3 py-2 text-sm bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md text-[#27332A] dark:text-[#F0F4F0]"
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.nativeLabel} ({opt.label})
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="text-xs font-medium text-[#778477] dark:text-[#96A596]">
              Temperature Unit
            </span>
            <select
              value={preferences.temperatureUnit}
              onChange={(e) =>
                updatePreferences({ temperatureUnit: e.target.value as 'C' | 'F' })
              }
              className="mt-1 w-full px-3 py-2 text-sm bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md text-[#27332A] dark:text-[#F0F4F0]"
            >
              <option value="C">Celsius (°C)</option>
              <option value="F">Fahrenheit (°F)</option>
            </select>
          </label>

          <label className="block">
            <span className="text-xs font-medium text-[#778477] dark:text-[#96A596]">Area Unit</span>
            <select
              value={preferences.areaUnit}
              onChange={(e) =>
                updatePreferences({ areaUnit: e.target.value as 'acres' | 'hectares' })
              }
              className="mt-1 w-full px-3 py-2 text-sm bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md text-[#27332A] dark:text-[#F0F4F0]"
            >
              <option value="acres">Acres</option>
              <option value="hectares">Hectares</option>
            </select>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
          <label className="block">
            <span className="text-xs font-medium text-[#778477] dark:text-[#96A596]">
              Low Moisture Alert Threshold (%)
            </span>
            <input
              type="number"
              min="15"
              max="80"
              value={preferences.moistureAlertThreshold}
              onChange={(e) =>
                updatePreferences({
                  moistureAlertThreshold: Math.max(15, Math.min(80, Number(e.target.value))),
                })
              }
              className="mt-1 w-full px-3 py-2 text-sm font-mono bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md text-[#27332A] dark:text-[#F0F4F0]"
            />
          </label>

          <div className="flex flex-col justify-end gap-2 text-sm">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={preferences.enableSoilAlerts}
                onChange={(e) => updatePreferences({ enableSoilAlerts: e.target.checked })}
                className="accent-[#245B36] w-4 h-4"
              />
              <span className="text-xs text-[#27332A] dark:text-[#EDF2ED]">
                Enable Soil Health Alerts
              </span>
            </label>
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={preferences.enableWeatherAlerts}
                onChange={(e) => updatePreferences({ enableWeatherAlerts: e.target.checked })}
                className="accent-[#245B36] w-4 h-4"
              />
              <span className="text-xs text-[#27332A] dark:text-[#EDF2ED]">
                Enable Weather & Rain Alerts
              </span>
            </label>
          </div>
        </div>
      </section>
    </div>
  );
};
