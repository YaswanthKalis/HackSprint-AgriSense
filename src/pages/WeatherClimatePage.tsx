import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  CloudRain,
  CloudSun,
  Droplets,
  Sun,
  Thermometer,
  Wind,
} from 'lucide-react';
import { useAgriSense } from '../context/AgriSenseContext';
import { UI_COPY, WEATHER_COND_I18N } from '../i18n/translations';

export const WeatherClimatePage: React.FC = () => {
  const { weather, refreshWeather, latestReading, preferences, activeFarm, setActivePage, setSettingsTargetTab } = useAgriSense();
  const lang = preferences.language;
  const isDark = preferences.theme === 'dark';
  const copy = UI_COPY[lang];

  const [dayFilter, setDayFilter] = useState<'all' | 'rainy' | 'sowing'>('all');

  const gridStroke = isDark ? '#26332A' : '#E2E6DC';
  const axisColor = isDark ? '#96A596' : '#778477';
  const tooltipStyle = {
    backgroundColor: isDark ? '#161E19' : '#FFFFFF',
    borderColor: isDark ? '#2A382E' : '#E2E6DC',
    color: isDark ? '#EDF2ED' : '#27332A',
    fontSize: '12px',
    borderRadius: '6px',
  };

  const formatTemp = (c: number) =>
    preferences.temperatureUnit === 'F'
      ? `${((c * 9) / 5 + 32).toFixed(1)}°F`
      : `${c}°C`;

  const filteredForecast = useMemo(() => {
    if (dayFilter === 'rainy') {
      return weather.forecast.filter((d) => d.rainfall_probability >= 45);
    }
    if (dayFilter === 'sowing') {
      return weather.forecast.filter(
        (d) => d.rainfall_probability <= 35 && d.wind_speed <= 15
      );
    }
    return weather.forecast;
  }, [weather.forecast, dayFilter]);

  const rainyDays = weather.forecast.filter((d) => d.rainfall_probability >= 55);
  const totalExpectedRain = weather.forecast.reduce(
    (sum, d) => sum + d.expected_rain_mm,
    0
  );

  const insights = [
    {
      title: lang === 'ta' ? 'நீர்ப்பாசன ஆலோசனை' : 'Irrigation Considerations',
      body:
        rainyDays.length > 0 && (latestReading?.moisture ?? 50) >= 35
          ? lang === 'ta'
            ? `${rainyDays[0].day_ta} அன்று ${rainyDays[0].rainfall_probability}% மழை வாய்ப்பு உள்ளதால், அதிக நீர்ப்பாசனத்தைத் தள்ளிப்போடவும்.`
            : `With ${rainyDays[0].rainfall_probability}% rain probability on ${rainyDays[0].day} (~${rainyDays[0].expected_rain_mm} mm)${
                latestReading ? ` and soil moisture at ${latestReading.moisture}%` : ''
              }, consider holding heavy irrigation until after the rain window.`
          : lang === 'ta'
          ? `வரும் நாட்களில் மழை குறைவாக உள்ளதால் காலை வேளையில் சொட்டு நீர்ப்பாசனம் பரிந்துரைக்கப்படுகிறது.`
          : `Low rainfall expected in the short term${
              latestReading ? ` with soil moisture at ${latestReading.moisture}%` : ''
            }. Early-morning irrigation helps minimize evaporation loss.`,
    },
    {
      title: lang === 'ta' ? 'மழை சார்ந்த முன்னெச்சரிக்கை' : 'Rainfall Precautions',
      body:
        totalExpectedRain >= 15
          ? lang === 'ta'
            ? `இந்த வாரம் மொத்தம் ~${totalExpectedRain} மி.மீ மழை எதிர்பார்க்கப்படுகிறது. வயல் வடிகால் கால்வாய்களைச் சுத்தப்படுத்தி உரம் இடுவதை மழைக்குப் பின் திட்டமிடவும்.`
            : `~${totalExpectedRain} mm cumulative demo rainfall expected this week. Clear field drainage channels and avoid foliar fertilizer or pesticide spraying right before heavy showers.`
          : lang === 'ta'
          ? `குறைந்த மழைப் பொழிவு எதிர்பார்க்கப்படுவதால் மூடாக்கு (Mulching) மூலம் மண் ஈரப்பதத்தைக் காக்கலாம்.`
          : `Light total rainfall (~${totalExpectedRain} mm) projected. Organic crop-residue mulching helps retain topsoil moisture.`,
    },
    {
      title: lang === 'ta' ? 'விதைப்புக்கு ஏற்ற நாட்கள்' : 'Sowing Window Conditions',
      body:
        lang === 'ta'
          ? `காற்று வேகம் 15 கி.மீ/மணிக்குக் கீழும், மழை வாய்ப்பு 35% கீழும் உள்ள நாட்கள் விதைப்பு மற்றும் களைக்கொல்லி தெளிப்பிற்கு ஏற்றவை.`
          : `Days with wind speed under 15 km/h and rainfall probability below 35% offer the cleanest window for direct sowing, basal fertilizer application, and field operations.`,
    },
    {
      title: lang === 'ta' ? 'காலநிலை பயிர் அபாயங்கள்' : 'Potential Weather-Related Crop Risks',
      body:
        weather.humidity >= 75
          ? lang === 'ta'
            ? `காற்றின் ஈரப்பதம் ${weather.humidity}% அதிகமாக உள்ளதால் இலைப்புள்ளி மற்றும் பூஞ்சை நோய்களைக் கண்காணிக்கவும்.`
            : `Elevated relative humidity (${weather.humidity}%) increases foliar fungal pressure. Inspect lower leaves in dense canopies.`
          : lang === 'ta'
          ? `மதிய வெப்பநிலை ${weather.temperature}°C வரை உயரக்கூடும்; இளம் நாற்றுகளில் வாடல் உள்ளதா எனக் கவனிக்கவும்.`
          : `Daytime highs near ${weather.temperature}°C with ${weather.humidity}% humidity can stress young seedlings; check root-zone moisture by midday.`,
    },
  ];

  if (weather.status !== 'loaded') {
    return (
      <div className="agri-card p-8 text-center space-y-3">
        <h2 className="font-display text-xl font-bold text-[#27332A] dark:text-[#F0F4F0]">
          {weather.status === 'loading'
            ? `Fetching live weather for ${activeFarm.location || 'your location'}...`
            : 'Weather Data Unavailable'}
        </h2>
        <p className="text-xs text-[#667568] dark:text-[#96A596] max-w-md mx-auto">
          {weather.error || 'Please verify your farm location in Profile/Settings and retry.'}
        </p>
        <div className="flex justify-center gap-2 pt-2">
          <button
            type="button"
            onClick={() => void refreshWeather()}
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-[#1E5231] text-white"
          >
            Refresh Weather
          </button>
          <button
            type="button"
            onClick={() => {
              setSettingsTargetTab('profile');
              setActivePage('settings');
            }}
            className="px-4 py-2 text-xs font-medium rounded-lg border border-[#E0E5DA] dark:border-[#28372D]"
          >
            Change Location
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <section className="bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#26332A] rounded-lg p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-semibold text-[#245B36] dark:text-[#7BB466]">
            LIVE WEATHER FORECAST · {weather.resolved_name || weather.location}
          </div>
          <h2 className="font-display text-xl font-bold text-[#27332A] dark:text-[#F0F4F0] mt-1">
            {weather.location}
          </h2>
          <p className="text-xs text-[#778477] dark:text-[#96A596] mt-1">
            Updated {new Date(weather.updated_at).toLocaleTimeString()} · Automatically updates when you change location
          </p>
        </div>

        <div className="flex items-center gap-6 shrink-0">
          <div>
            <div className="font-mono text-3xl font-bold text-[#27332A] dark:text-[#F0F4F0] tabular-nums">
              {formatTemp(weather.temperature)}
            </div>
            <div className="text-xs text-[#778477] dark:text-[#96A596]">
              {WEATHER_COND_I18N[weather.condition]?.[lang] || weather.condition}
            </div>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#26332A] rounded-lg p-4">
          <div className="flex items-center justify-between text-xs text-[#778477] dark:text-[#96A596]">
            <span>{lang === 'ta' ? 'வெப்பநிலை' : 'Temperature'}</span>
            <Thermometer className="w-4 h-4 text-[#245B36] dark:text-[#7BB466]" />
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold text-[#27332A] dark:text-[#F0F4F0] tabular-nums">
            {formatTemp(weather.temperature)}
          </div>
        </div>

        <div className="bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#26332A] rounded-lg p-4">
          <div className="flex items-center justify-between text-xs text-[#778477] dark:text-[#96A596]">
            <span>{lang === 'ta' ? 'காற்று ஈரப்பதம்' : 'Humidity'}</span>
            <Droplets className="w-4 h-4 text-[#245B36] dark:text-[#7BB466]" />
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold text-[#27332A] dark:text-[#F0F4F0] tabular-nums">
            {weather.humidity}%
          </div>
        </div>

        <div className="bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#26332A] rounded-lg p-4">
          <div className="flex items-center justify-between text-xs text-[#778477] dark:text-[#96A596]">
            <span>{lang === 'ta' ? 'மழை வாய்ப்பு' : 'Rainfall Probability'}</span>
            <CloudRain className="w-4 h-4 text-[#245B36] dark:text-[#7BB466]" />
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold text-[#27332A] dark:text-[#F0F4F0] tabular-nums">
            {weather.rainfall_probability}%
          </div>
        </div>

        <div className="bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#26332A] rounded-lg p-4">
          <div className="flex items-center justify-between text-xs text-[#778477] dark:text-[#96A596]">
            <span>{lang === 'ta' ? 'காற்று வேகம்' : 'Wind Speed'}</span>
            <Wind className="w-4 h-4 text-[#6B9B55]" />
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold text-[#27332A] dark:text-[#F0F4F0] tabular-nums">
            {weather.wind_speed}{' '}
            <span className="text-sm font-normal text-[#778477] dark:text-[#96A596]">km/h</span>
          </div>
        </div>
      </section>

      <section className="bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#26332A] rounded-lg p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E2E6DC] dark:border-[#26332A]">
          <div>
            <h3 className="font-display font-semibold text-base text-[#27332A] dark:text-[#F0F4F0]">
              {copy.weeklyForecastTitle}
            </h3>
            <p className="text-xs text-[#778477] dark:text-[#96A596] mt-0.5">
              {copy.demoDataTag}
            </p>
          </div>

          <div className="inline-flex items-center p-1 bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md shrink-0">
            {[
              { id: 'all', label: copy.all7Days },
              { id: 'rainy', label: copy.rainRisk },
              { id: 'sowing', label: copy.sowingWindow },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setDayFilter(tab.id as 'all' | 'rainy' | 'sowing')}
                className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                  dayFilter === tab.id
                    ? 'bg-[#245B36] text-white'
                    : 'text-[#27332A] dark:text-[#D5DFD5] hover:text-[#245B36]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filteredForecast.length === 0 ? (
          <div className="py-10 text-center text-sm text-[#778477] dark:text-[#96A596]">
            No days match the selected filter in the current 7-day demo outlook.
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
            {filteredForecast.map((day) => {
              const Icon =
                day.condition === 'Sunny'
                  ? Sun
                  : day.condition === 'Partly Cloudy'
                  ? CloudSun
                  : CloudRain;
              return (
                <div
                  key={day.date}
                  className="bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md p-3 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#27332A] dark:text-[#F0F4F0]">
                        {lang === 'ta' ? day.day_ta : day.day}
                      </span>
                      <span className="text-[#778477] dark:text-[#96A596]">{day.date}</span>
                    </div>
                    <div className="my-3 flex items-center gap-2">
                      <Icon className="w-5 h-5 text-[#245B36] dark:text-[#7BB466]" />
                      <span className="text-xs text-[#27332A] dark:text-[#EDF2ED]">
                        {WEATHER_COND_I18N[day.condition]?.[lang] || day.condition}
                      </span>
                    </div>
                  </div>
                  <div className="pt-2 border-t border-[#E2E6DC] dark:border-[#2A382E] space-y-1 text-xs tabular-nums">
                    <div className="flex justify-between">
                      <span className="text-[#778477] dark:text-[#96A596]">Temp</span>
                      <span className="font-mono font-semibold text-[#27332A] dark:text-[#F0F4F0]">
                        {day.temp_max}° / {day.temp_min}°
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#778477] dark:text-[#96A596]">Rain</span>
                      <span className="font-mono text-[#245B36] dark:text-[#7BB466]">
                        {day.rainfall_probability}% ({day.expected_rain_mm}mm)
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[#778477] dark:text-[#96A596]">Wind</span>
                      <span className="font-mono text-[#27332A] dark:text-[#EDF2ED]">
                        {day.wind_speed} km/h
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="mt-6 pt-5 border-t border-[#E2E6DC] dark:border-[#26332A] grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div>
            <h4 className="text-sm font-semibold text-[#27332A] dark:text-[#EDF2ED] mb-3">
              7-Day Temperature Range (°C)
            </h4>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={weather.forecast}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                  <XAxis dataKey="day" tick={{ fontSize: 11, fill: axisColor }} />
                  <YAxis tick={{ fontSize: 11, fill: axisColor }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Line
                    type="monotone"
                    dataKey="temp_max"
                    name="Max °C"
                    stroke="#E9A23B"
                    strokeWidth={2}
                  />
                  <Line
                    type="monotone"
                    dataKey="temp_min"
                    name="Min °C"
                    stroke="#6B9B55"
                    strokeWidth={2}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-[#27332A] dark:text-[#EDF2ED] mb-3">
              Rainfall Probability (%) & Expected mm
            </h4>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={weather.forecast}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                  <XAxis dataKey="day" tick={{ fontSize: 11, fill: axisColor }} />
                  <YAxis tick={{ fontSize: 11, fill: axisColor }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Legend wrapperStyle={{ fontSize: '12px' }} />
                  <Bar
                    dataKey="rainfall_probability"
                    name="Rain Prob (%)"
                    fill="#3B8754"
                    radius={[3, 3, 0, 0]}
                  />
                  <Bar
                    dataKey="expected_rain_mm"
                    name="Expected Rain (mm)"
                    fill="#6B9B55"
                    radius={[3, 3, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#26332A] rounded-lg p-5">
        <h3 className="font-display font-semibold text-base text-[#27332A] dark:text-[#F0F4F0] pb-3 border-b border-[#E2E6DC] dark:border-[#26332A]">
          {copy.agriWeatherInsights}
        </h3>
        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          {insights.map((ins) => (
            <div
              key={ins.title}
              className="p-4 bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md"
            >
              <h4 className="text-sm font-semibold text-[#245B36] dark:text-[#7BB466]">
                {ins.title}
              </h4>
              <p className="text-xs text-[#27332A] dark:text-[#DCE5DC] mt-1.5 leading-relaxed">
                {ins.body}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
