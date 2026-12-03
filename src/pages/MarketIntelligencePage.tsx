import React, { useMemo, useState } from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowDownRight, ArrowUpRight, Search } from 'lucide-react';
import { useAgriSense } from '../context/AgriSenseContext';
import { DEMO_MARKET_PRICES } from '../data/agrisenseData';
import { CROP_NAMES_I18N, UI_COPY } from '../i18n/translations';

const LINE_COLORS = ['#3B8754', '#E9A23B', '#8BC374'];

const getMarketCropKey = (cropName: string): string => {
  const lower = cropName.toLowerCase();
  if (lower.includes('groundnut')) return 'groundnut';
  if (lower.includes('paddy')) return 'paddy';
  if (lower.includes('maize')) return 'maize';
  if (lower.includes('cotton')) return 'cotton';
  if (lower.includes('ragi') || lower.includes('finger millet')) return 'ragi';
  if (lower.includes('turmeric')) return 'turmeric';
  return '';
};

export const MarketIntelligencePage: React.FC = () => {
  const { preferences, systemHealth } = useAgriSense();
  const lang = preferences.language;
  const isDark = preferences.theme === 'dark';
  const copy = UI_COPY[lang];

  const [cropSearch, setCropSearch] = useState('');
  const [selectedMarket, setSelectedMarket] = useState<string>('ALL');
  const [compareIds, setCompareIds] = useState<string[]>(['mkt-1', 'mkt-2']);

  const gridStroke = isDark ? '#26332A' : '#E2E6DC';
  const axisColor = isDark ? '#96A596' : '#778477';
  const tooltipStyle = {
    backgroundColor: isDark ? '#161E19' : '#FFFFFF',
    borderColor: isDark ? '#2A382E' : '#E2E6DC',
    color: isDark ? '#EDF2ED' : '#27332A',
    fontSize: '12px',
    borderRadius: '6px',
  };

  const markets = useMemo(
    () => ['ALL', ...Array.from(new Set(DEMO_MARKET_PRICES.map((m) => m.market_name)))],
    []
  );

  const filteredPrices = useMemo(() => {
    const q = cropSearch.trim().toLowerCase();
    return DEMO_MARKET_PRICES.filter((item) => {
      const matchesMarket =
        selectedMarket === 'ALL' || item.market_name === selectedMarket;
      const matchesCrop =
        !q ||
        item.crop_name.toLowerCase().includes(q) ||
        item.crop_name_ta.includes(q) ||
        item.variety.toLowerCase().includes(q);
      return matchesMarket && matchesCrop;
    });
  }, [cropSearch, selectedMarket]);

  const comparedEntries = useMemo(
    () => DEMO_MARKET_PRICES.filter((m) => compareIds.includes(m.id)),
    [compareIds]
  );

  const combinedChartData = useMemo(() => {
    if (comparedEntries.length === 0) return [];
    const months = comparedEntries[0].history.map((h) => h.month);
    return months.map((month, idx) => {
      const row: Record<string, string | number> = { month };
      comparedEntries.forEach((entry) => {
        row[entry.crop_name] = entry.history[idx]?.price_per_quintal ?? 0;
      });
      return row;
    });
  }, [comparedEntries]);

  const toggleCompare = (id: string) => {
    setCompareIds((prev) =>
      prev.includes(id)
        ? prev.filter((item) => item !== id)
        : prev.length < 3
        ? [...prev, id]
        : [...prev.slice(1), id]
    );
  };

  return (
    <div className="space-y-6">
      <section className="bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#26332A] rounded-lg p-5">
        <div className="text-xs font-semibold text-[#245B36] dark:text-[#7BB466]">
          {systemHealth.marketApiConfigured
            ? 'LIVE MANDI PRICE FEED'
            : `${copy.demoDataTag} · SAMPLE MANDI RATES (NOT LIVE MARKET PRICES)`}
        </div>
        <h2 className="font-display text-xl font-bold text-[#27332A] dark:text-[#F0F4F0] mt-1">
          {copy.marketTitle}
        </h2>
        <p className="text-xs text-[#778477] dark:text-[#96A596] mt-1">
          Sample prices per quintal (100 kg) are provided for prototype demonstration only and do not represent live mandi trades. Structured for Agmarknet / e-NAM API integration.
        </p>
      </section>

      <section className="bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#26332A] rounded-lg p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E2E6DC] dark:border-[#26332A]">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-[#778477] dark:text-[#96A596] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={cropSearch}
              onChange={(e) => setCropSearch(e.target.value)}
              placeholder={copy.searchCropPlaceholder}
              className="w-full pl-9 pr-3 py-2 text-sm bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md text-[#27332A] dark:text-[#F0F4F0] focus:outline-none focus:border-[#245B36]"
            />
          </div>

          <div className="flex items-center gap-3">
            <label className="text-xs text-[#778477] dark:text-[#96A596] whitespace-nowrap">
              {copy.marketLabel}
            </label>
            <select
              value={selectedMarket}
              onChange={(e) => setSelectedMarket(e.target.value)}
              className="px-3 py-2 text-sm bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md text-[#27332A] dark:text-[#F0F4F0] focus:outline-none focus:border-[#245B36]"
            >
              {markets.map((mkt) => (
                <option key={mkt} value={mkt}>
                  {mkt === 'ALL' ? copy.allMarkets : mkt}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          {filteredPrices.length === 0 ? (
            <div className="py-10 text-center text-sm text-[#778477] dark:text-[#96A596]">
              No sample market entries match your current search or filter.
            </div>
          ) : (
            <table className="w-full text-sm text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E2E6DC] dark:border-[#26332A] text-xs text-[#778477] dark:text-[#96A596]">
                  <th className="py-2.5 pr-3 font-medium">Crop</th>
                  <th className="py-2.5 px-3 font-medium">Market</th>
                  <th className="py-2.5 px-3 font-medium text-right">
                    Sample Price (₹ / Quintal)
                  </th>
                  <th className="py-2.5 px-3 font-medium text-right">Trend</th>
                  <th className="py-2.5 px-3 font-medium text-right">Sample Arrivals</th>
                  <th className="py-2.5 pl-3 font-medium text-right">Compare Chart</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E6DC] dark:divide-[#26332A]">
                {filteredPrices.map((item) => {
                  const isPositive = item.change_percent >= 0;
                  const isSelected = compareIds.includes(item.id);
                  const cropKey = getMarketCropKey(item.crop_name);
                  const localizedCropName =
                    (cropKey && CROP_NAMES_I18N[cropKey]?.[lang]) ||
                    (lang === 'ta' ? item.crop_name_ta : item.crop_name);
                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-[#F7F8F3]/70 dark:hover:bg-[#1B251E]/80 transition-colors"
                    >
                      <td className="py-3 pr-3">
                        <div className="font-semibold text-[#27332A] dark:text-[#F0F4F0]">
                          {localizedCropName}
                        </div>
                        <div className="text-xs text-[#778477] dark:text-[#96A596]">
                          {item.variety}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="text-[#27332A] dark:text-[#EDF2ED]">
                          {item.market_name}
                        </div>
                        <div className="text-xs text-[#778477] dark:text-[#96A596]">
                          {item.district} · {copy.demoDataTag}
                        </div>
                      </td>
                      <td className="py-3 px-3 text-right font-mono font-semibold text-[#27332A] dark:text-[#F0F4F0] tabular-nums">
                        ₹{item.latest_price_quintal.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums">
                        <span
                          className={`inline-flex items-center justify-end gap-0.5 text-xs font-semibold ${
                            isPositive
                              ? 'text-[#245B36] dark:text-[#7BB466]'
                              : 'text-[#D65B52]'
                          }`}
                        >
                          {isPositive ? (
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          ) : (
                            <ArrowDownRight className="w-3.5 h-3.5" />
                          )}
                          {isPositive ? '+' : ''}
                          {item.change_percent.toFixed(1)}%
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right font-mono text-xs text-[#778477] dark:text-[#96A596] tabular-nums">
                        {item.arrival_tonnes} t
                      </td>
                      <td className="py-3 pl-3 text-right">
                        <button
                          type="button"
                          onClick={() => toggleCompare(item.id)}
                          className={`px-2.5 py-1 text-xs font-medium rounded border transition-colors whitespace-nowrap ${
                            isSelected
                              ? 'bg-[#245B36] text-white border-[#245B36]'
                              : 'bg-white dark:bg-[#1B251E] text-[#27332A] dark:text-[#EDF2ED] border-[#E2E6DC] dark:border-[#2A382E] hover:border-[#245B36]'
                          }`}
                        >
                          {isSelected ? copy.selected : copy.compare}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </section>

      <section className="bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#26332A] rounded-lg p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[#E2E6DC] dark:border-[#26332A]">
          <div>
            <h3 className="font-display font-semibold text-base text-[#27332A] dark:text-[#F0F4F0]">
              {copy.priceTrendChartTitle}
            </h3>
            <p className="text-xs text-[#778477] dark:text-[#96A596] mt-0.5">
              {copy.demoDataTag} · Select up to 3 crops in the table above to compare historical sample trends
            </p>
          </div>
          <span className="text-xs text-[#778477] dark:text-[#96A596] tabular-nums">
            {comparedEntries.length}/3 selected
          </span>
        </div>

        {comparedEntries.length === 0 ? (
          <div className="py-10 text-center text-sm text-[#778477] dark:text-[#96A596]">
            Select at least one crop from the table above to view its 6-month trend.
          </div>
        ) : (
          <div className="mt-4 h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={combinedChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: axisColor }} />
                <YAxis tick={{ fontSize: 11, fill: axisColor }} />
                <Tooltip contentStyle={tooltipStyle} />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                {comparedEntries.map((entry, idx) => (
                  <Line
                    key={entry.id}
                    type="monotone"
                    dataKey={entry.crop_name}
                    name={`${entry.crop_name} (${entry.district})`}
                    stroke={LINE_COLORS[idx % LINE_COLORS.length]}
                    strokeWidth={2.2}
                  />
                ))}
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>
    </div>
  );
};
