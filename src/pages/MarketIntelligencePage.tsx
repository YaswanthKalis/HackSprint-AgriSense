import React, { useEffect, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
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
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  Clock,
  Plus,
  RefreshCw,
  Search,
  TrendingUp,
} from 'lucide-react';
import { useAgriSense } from '../context/AgriSenseContext';
import { REFERENCE_MARKET_PRICES } from '../data/agrisenseData';
import { parseJsonSafe } from '../lib/apiClient';
import { CROP_NAMES_I18N, UI_COPY } from '../i18n/translations';
import { MarketPriceEntry } from '../types/agrisense';

const LINE_COLORS = ['#1E5231', '#D99026', '#2B6E8C'];

interface SellingAnalysis {
  hasReliableHistory: boolean;
  signal: 'SELL_NOW' | 'HOLD_OR_WATCH' | 'INSUFFICIENT_DATA';
  signalLabel: string;
  histMin: number;
  histMax: number;
  histAvg: number;
  currentPrice: number;
  vsAvgPct: number;
  momentumPct: number;
  suggestedRange: string | null;
  reason: string;
}

function analyzeSellingOpportunity(entry: MarketPriceEntry): SellingAnalysis {
  const hist = entry.history;
  if (!hist || hist.length < 3) {
    return {
      hasReliableHistory: false,
      signal: 'INSUFFICIENT_DATA',
      signalLabel: 'Insufficient Historical Data',
      histMin: entry.latest_price_quintal,
      histMax: entry.latest_price_quintal,
      histAvg: entry.latest_price_quintal,
      currentPrice: entry.latest_price_quintal,
      vsAvgPct: 0,
      momentumPct: 0,
      suggestedRange: null,
      reason:
        'Only a single price point is recorded for this entry. Historical series data is required before issuing a reliable sell-or-wait recommendation.',
    };
  }

  const prices = hist.map((h) => h.price_per_quintal);
  const histMin = Math.min(...prices);
  const histMax = Math.max(...prices);
  const histAvg = Math.round(prices.reduce((s, p) => s + p, 0) / prices.length);
  const current = entry.latest_price_quintal;
  const prev = prices[prices.length - 2] ?? current;

  const vsAvgPct = Number((((current - histAvg) / Math.max(1, histAvg)) * 100).toFixed(1));
  const momentumPct = Number((((current - prev) / Math.max(1, prev)) * 100).toFixed(1));

  // Favourable when current price is above historical average and near peak
  if (vsAvgPct >= 2.5 || current >= histMax * 0.98) {
    const lowTarget = Math.round(Math.max(histAvg * 1.02, current * 0.98));
    const highTarget = Math.round(Math.max(current * 1.03, histMax * 1.02));
    return {
      hasReliableHistory: true,
      signal: 'SELL_NOW',
      signalLabel: 'Favourable to Sell Now',
      histMin,
      histMax,
      histAvg,
      currentPrice: current,
      vsAvgPct,
      momentumPct,
      suggestedRange: `₹${lowTarget.toLocaleString('en-IN')} – ₹${highTarget.toLocaleString('en-IN')} / quintal`,
      reason: `Current price (₹${current.toLocaleString(
        'en-IN'
      )}) is ${vsAvgPct}% above the 6-month average (₹${histAvg.toLocaleString(
        'en-IN'
      )}) and ${
        momentumPct >= 0 ? `up ${momentumPct}%` : `${momentumPct}%`
      } from the prior month. Selling dried, graded produce now captures near-peak seasonal value.`,
    };
  }

  const waitLow = Math.round(histAvg * 1.01);
  const waitHigh = Math.round(histMax);
  return {
    hasReliableHistory: true,
    signal: 'HOLD_OR_WATCH',
    signalLabel: 'Consider Waiting / Monitoring',
    histMin,
    histMax,
    histAvg,
    currentPrice: current,
    vsAvgPct,
    momentumPct,
    suggestedRange: `₹${waitLow.toLocaleString('en-IN')} – ₹${waitHigh.toLocaleString('en-IN')} / quintal`,
    reason: `Current price (₹${current.toLocaleString('en-IN')}) is ${
      vsAvgPct >= 0 ? `${vsAvgPct}% near` : `${Math.abs(vsAvgPct)}% below`
    } the 6-month average (₹${histAvg.toLocaleString('en-IN')}) and ${
      momentumPct < 0 ? `declined ${Math.abs(momentumPct)}% recently` : 'moving sideways'
    }. If safe dry storage is available, waiting for a rebound toward ₹${waitLow.toLocaleString(
      'en-IN'
    )}+ may yield better returns.`,
  };
}

export const MarketIntelligencePage: React.FC = () => {
  const {
    activeFarm,
    preferences,
    farmerMarketPrices,
    addFarmerMarketPrice,
  } = useAgriSense();

  const lang = preferences.language;
  const isDark = preferences.theme === 'dark';
  const copy = UI_COPY[lang];

  const [liveRecords, setLiveRecords] = useState<MarketPriceEntry[]>([]);
  const [liveStatus, setLiveStatus] = useState<'checking' | 'live' | 'unavailable'>('checking');
  const [liveMessage, setLiveMessage] = useState<string>('');

  const [cropSearch, setCropSearch] = useState('');
  const [selectedMarket, setSelectedMarket] = useState<string>('ALL');
  const [selectedAnalysisId, setSelectedAnalysisId] = useState<string>('mkt-1');
  const [compareIds, setCompareIds] = useState<string[]>(['mkt-1', 'mkt-2']);

  // Optional farmer local mandi entry form
  const [showAddForm, setShowAddForm] = useState(false);
  const [newCrop, setNewCrop] = useState('Groundnut');
  const [newVariety, setNewVariety] = useState('TMV-7');
  const [newMarket, setNewMarket] = useState('Namakkal Regulated Market');
  const [newPrice, setNewPrice] = useState('');
  const [newDate, setNewDate] = useState(() => new Date().toISOString().slice(0, 10));

  const fetchLiveMarket = async () => {
    setLiveStatus('checking');
    try {
      const district = activeFarm.district || '';
      const res = await fetch(
        `/api/market/prices?state=${encodeURIComponent(activeFarm.state || 'Tamil Nadu')}&district=${encodeURIComponent(district)}`
      );
      const data = res.ok ? await parseJsonSafe<any>(res) : null;
      if (data?.live && Array.isArray(data.records) && data.records.length > 0) {
        setLiveRecords(data.records);
        setLiveStatus('live');
        setLiveMessage(data.message);
      } else {
        setLiveRecords([]);
        setLiveStatus('unavailable');
        setLiveMessage(
          data?.message ||
            'Live mandi API feed is not connected. Showing clearly labeled reference historical data and your recorded local prices.'
        );
      }
    } catch {
      setLiveRecords([]);
      setLiveStatus('unavailable');
      setLiveMessage('Unable to reach live mandi feed right now.');
    }
  };

  useEffect(() => {
    void fetchLiveMarket();
  }, [activeFarm.district, activeFarm.state]);

  const allEntries = useMemo(
    () => [...farmerMarketPrices, ...liveRecords, ...REFERENCE_MARKET_PRICES],
    [farmerMarketPrices, liveRecords]
  );

  const markets = useMemo(
    () => ['ALL', ...Array.from(new Set(allEntries.map((m) => m.market_name)))],
    [allEntries]
  );

  const filteredPrices = useMemo(() => {
    const q = cropSearch.trim().toLowerCase();
    return allEntries.filter((item) => {
      const matchesMarket = selectedMarket === 'ALL' || item.market_name === selectedMarket;
      const matchesCrop =
        !q ||
        item.crop_name.toLowerCase().includes(q) ||
        item.crop_name_ta.includes(q) ||
        item.variety.toLowerCase().includes(q) ||
        item.district.toLowerCase().includes(q);
      return matchesMarket && matchesCrop;
    });
  }, [allEntries, cropSearch, selectedMarket]);

  const selectedEntry = useMemo(
    () => allEntries.find((e) => e.id === selectedAnalysisId) ?? allEntries[0],
    [allEntries, selectedAnalysisId]
  );

  const sellingAnalysis = useMemo(
    () => (selectedEntry ? analyzeSellingOpportunity(selectedEntry) : null),
    [selectedEntry]
  );

  const comparedEntries = useMemo(
    () => allEntries.filter((m) => compareIds.includes(m.id) && m.history.length > 0),
    [allEntries, compareIds]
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

  const handleAddPrice = (e: React.FormEvent) => {
    e.preventDefault();
    const priceNum = Number(newPrice);
    if (!newCrop.trim() || !newMarket.trim() || !Number.isFinite(priceNum) || priceNum <= 0) return;
    addFarmerMarketPrice({
      crop_name: newCrop,
      variety: newVariety,
      market_name: newMarket,
      district: activeFarm.district || 'Namakkal',
      price_per_quintal: priceNum,
      price_date: newDate,
    });
    setNewPrice('');
    setShowAddForm(false);
  };

  const gridStroke = isDark ? '#26332A' : '#E2E6DC';
  const axisColor = isDark ? '#96A596' : '#778477';
  const tooltipStyle = {
    backgroundColor: isDark ? '#161E19' : '#FFFFFF',
    borderColor: isDark ? '#2A382E' : '#E2E6DC',
    color: isDark ? '#EDF2ED' : '#27332A',
    fontSize: '12px',
    borderRadius: '6px',
  };

  return (
    <div className="space-y-6">
      {/* Header + Live Feed Status */}
      <section className="agri-card p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-semibold text-[#245B36] dark:text-[#7BB466] flex items-center gap-1.5">
            <TrendingUp className="w-4 h-4" />
            <span>
              {liveStatus === 'live'
                ? 'LIVE MANDI PRICE FEED ACTIVE'
                : 'CROP PRICE ANALYSIS · REFERENCE & FARMER-RECORDED DATA'}
            </span>
          </div>
          <h2 className="font-display text-xl font-bold text-[#27332A] dark:text-[#F0F4F0] mt-1">
            {copy.marketTitle}
          </h2>
          <p className="text-xs text-[#778477] dark:text-[#96A596] mt-1 max-w-2xl">
            Compare historical prices with current rates, see price trends, and get transparent sell-or-wait guidance with market, date, and source clearly indicated.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void fetchLiveMarket()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-[#E2E6DC] dark:border-[#2A382E] bg-[#F7F8F3] dark:bg-[#1B251E] hover:border-[#1E5231]"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${liveStatus === 'checking' ? 'animate-spin' : ''}`} />
            <span>Check Live Feed</span>
          </button>
          <button
            type="button"
            onClick={() => setShowAddForm((p) => !p)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[#1E5231] text-white hover:bg-[#174026]"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Record Local Price</span>
          </button>
        </div>
      </section>

      {liveStatus === 'unavailable' && (
        <div className="p-3.5 rounded-xl bg-[#D99026]/10 border border-[#D99026]/35 text-xs text-[#7D4F09] dark:text-[#F4C46D] flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{liveMessage}</span>
        </div>
      )}

      {/* Optional Farmer Local Mandi Price Entry */}
      {showAddForm && (
        <form onSubmit={handleAddPrice} className="agri-card p-5 space-y-4">
          <div className="text-sm font-bold text-[#1F2B22] dark:text-[#F0F4F0]">
            Record Observed Local Mandi Price
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <input
              type="text"
              required
              value={newCrop}
              onChange={(e) => setNewCrop(e.target.value)}
              placeholder="Crop (e.g., Groundnut)"
              className="px-3 py-2 text-xs bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-lg"
            />
            <input
              type="text"
              value={newVariety}
              onChange={(e) => setNewVariety(e.target.value)}
              placeholder="Variety"
              className="px-3 py-2 text-xs bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-lg"
            />
            <input
              type="text"
              required
              value={newMarket}
              onChange={(e) => setNewMarket(e.target.value)}
              placeholder="Market name"
              className="px-3 py-2 text-xs bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-lg"
            />
            <input
              type="number"
              required
              min="100"
              value={newPrice}
              onChange={(e) => setNewPrice(e.target.value)}
              placeholder="Price (₹ / Quintal)"
              className="px-3 py-2 text-xs font-mono bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-lg"
            />
            <input
              type="date"
              required
              value={newDate}
              onChange={(e) => setNewDate(e.target.value)}
              className="px-3 py-2 text-xs font-mono bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-lg"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-3 py-1.5 text-xs rounded-lg border border-[#E2E6DC] dark:border-[#2A382E]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-[#1E5231] text-white"
            >
              Save Price Entry
            </button>
          </div>
        </form>
      )}

      {/* A. Dedicated Crop Selling Recommendation & Historical Comparison Panel */}
      {selectedEntry && sellingAnalysis && (
        <section className="agri-card p-5 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E2E6DC] dark:border-[#26332A]">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-[#1E5231] dark:text-[#7CD397]">
                Historical vs Current Price &amp; Selling Decision
              </div>
              <h3 className="font-display text-lg font-bold text-[#1F2B22] dark:text-[#F0F4F0] mt-0.5">
                {selectedEntry.crop_name} ({selectedEntry.variety}) · {selectedEntry.market_name}
              </h3>
              <div className="text-[11px] text-[#667568] dark:text-[#96A596] mt-0.5 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3 h-3" /> Date: {selectedEntry.price_date}
                </span>
                <span>·</span>
                <span>Source: {selectedEntry.source_label}</span>
              </div>
            </div>

            <select
              aria-label="Select crop to analyze"
              value={selectedEntry.id}
              onChange={(e) => setSelectedAnalysisId(e.target.value)}
              className="px-3 py-2 text-xs font-semibold bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-lg"
            >
              {allEntries.map((entry) => (
                <option key={entry.id} value={entry.id}>
                  {entry.crop_name} — {entry.market_name} (₹{entry.latest_price_quintal}/q)
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Selling Recommendation Card */}
            <div className="lg:col-span-5 space-y-4">
              <div
                className={`p-4 rounded-xl border ${
                  sellingAnalysis.signal === 'SELL_NOW'
                    ? 'bg-[#1E5231]/8 border-[#1E5231]/30'
                    : sellingAnalysis.signal === 'HOLD_OR_WATCH'
                    ? 'bg-[#D99026]/10 border-[#D99026]/35'
                    : 'bg-[#F3F5F0] dark:bg-[#1B251E] border-[#E0E5DA] dark:border-[#2A382E]'
                }`}
              >
                <div className="flex items-center gap-2 text-sm font-bold">
                  {sellingAnalysis.signal === 'SELL_NOW' ? (
                    <CheckCircle2 className="w-5 h-5 text-[#1E5231] dark:text-[#6EE79A]" />
                  ) : sellingAnalysis.signal === 'HOLD_OR_WATCH' ? (
                    <Clock className="w-5 h-5 text-[#D99026]" />
                  ) : (
                    <AlertTriangle className="w-5 h-5 text-[#778477]" />
                  )}
                  <span className="text-[#1F2B22] dark:text-[#F0F4F0]">
                    {sellingAnalysis.signalLabel}
                  </span>
                </div>
                <p className="text-xs text-[#2B382E] dark:text-[#DCE5DC] mt-2 leading-relaxed">
                  {sellingAnalysis.reason}
                </p>

                {sellingAnalysis.suggestedRange && (
                  <div className="mt-3 pt-3 border-t border-black/10 dark:border-white/10">
                    <div className="text-[11px] text-[#667568] dark:text-[#96A596]">
                      Suggested Target Selling Range
                    </div>
                    <div className="font-mono text-base font-bold text-[#1E5231] dark:text-[#7CD397] mt-0.5">
                      {sellingAnalysis.suggestedRange}
                    </div>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 rounded-lg bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E]">
                  <div className="text-[#778477]">Current Available Price</div>
                  <div className="font-mono text-lg font-bold text-[#1F2B22] dark:text-[#F0F4F0] mt-0.5">
                    ₹{sellingAnalysis.currentPrice.toLocaleString('en-IN')}
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E]">
                  <div className="text-[#778477]">6-Month Historical Avg</div>
                  <div className="font-mono text-lg font-bold text-[#1F2B22] dark:text-[#F0F4F0] mt-0.5">
                    ₹{sellingAnalysis.histAvg.toLocaleString('en-IN')}
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E]">
                  <div className="text-[#778477]">Historical Low / High</div>
                  <div className="font-mono text-sm font-bold text-[#1F2B22] dark:text-[#F0F4F0] mt-0.5">
                    ₹{sellingAnalysis.histMin.toLocaleString('en-IN')} / ₹{sellingAnalysis.histMax.toLocaleString('en-IN')}
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E]">
                  <div className="text-[#778477]">vs Historical Average</div>
                  <div
                    className={`font-mono text-lg font-bold mt-0.5 ${
                      sellingAnalysis.vsAvgPct >= 0 ? 'text-[#1E5231] dark:text-[#7CD397]' : 'text-[#D04F47]'
                    }`}
                  >
                    {sellingAnalysis.vsAvgPct >= 0 ? '+' : ''}
                    {sellingAnalysis.vsAvgPct}%
                  </div>
                </div>
              </div>
            </div>

            {/* Single-Crop Historical Trend Chart */}
            <div className="lg:col-span-7">
              <div className="text-xs font-semibold text-[#27332A] dark:text-[#EDF2ED] mb-2">
                6-Month Historical Price Trend — {selectedEntry.crop_name} (₹ / Quintal)
              </div>
              {selectedEntry.history.length >= 2 ? (
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={selectedEntry.history}>
                      <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
                      <XAxis dataKey="month" tick={{ fontSize: 11, fill: axisColor }} />
                      <YAxis domain={['auto', 'auto']} tick={{ fontSize: 11, fill: axisColor }} />
                      <Tooltip contentStyle={tooltipStyle} />
                      <Area
                        type="monotone"
                        dataKey="price_per_quintal"
                        name="Price (₹/q)"
                        stroke="#1E5231"
                        fill="#1E5231"
                        fillOpacity={0.18}
                        strokeWidth={2.5}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-64 flex items-center justify-center rounded-lg bg-[#F7F8F3] dark:bg-[#1B251E] border border-dashed border-[#E2E6DC] dark:border-[#2A382E] text-xs text-[#778477] p-6 text-center">
                  Historical trend chart requires at least 2 dated price points for this crop.
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* B. Market Price Table */}
      <section className="agri-card p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E2E6DC] dark:border-[#26332A]">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-[#778477] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={cropSearch}
              onChange={(e) => setCropSearch(e.target.value)}
              placeholder={copy.searchCropPlaceholder}
              className="w-full pl-9 pr-3 py-2 text-sm bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-lg"
            />
          </div>

          <div className="flex items-center gap-2">
            <label className="text-xs text-[#778477] whitespace-nowrap">{copy.marketLabel}</label>
            <select
              value={selectedMarket}
              onChange={(e) => setSelectedMarket(e.target.value)}
              className="px-3 py-2 text-xs bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-lg"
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
          <table className="w-full text-sm text-left border-collapse">
            <thead>
              <tr className="border-b border-[#E2E6DC] dark:border-[#26332A] text-xs text-[#778477]">
                <th className="py-2.5 pr-3 font-medium">Crop</th>
                <th className="py-2.5 px-3 font-medium">Market, Date &amp; Source</th>
                <th className="py-2.5 px-3 font-medium text-right">Current Price (₹/q)</th>
                <th className="py-2.5 px-3 font-medium text-right">Change</th>
                <th className="py-2.5 pl-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E6DC] dark:divide-[#26332A]">
              {filteredPrices.map((item) => {
                const isPositive = item.change_percent >= 0;
                const isCompared = compareIds.includes(item.id);
                return (
                  <tr key={item.id} className="hover:bg-[#F7F8F3]/70 dark:hover:bg-[#1B251E]/80">
                    <td className="py-3 pr-3">
                      <div className="font-semibold text-[#27332A] dark:text-[#F0F4F0]">
                        {lang === 'ta' ? item.crop_name_ta : item.crop_name}
                      </div>
                      <div className="text-xs text-[#778477]">{item.variety}</div>
                    </td>
                    <td className="py-3 px-3">
                      <div className="text-xs font-medium text-[#27332A] dark:text-[#EDF2ED]">
                        {item.market_name} ({item.district})
                      </div>
                      <div className="text-[11px] text-[#778477]">
                        {item.price_date} · {item.source_label}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-right font-mono font-semibold tabular-nums">
                      ₹{item.latest_price_quintal.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums">
                      <span
                        className={`inline-flex items-center justify-end gap-0.5 text-xs font-semibold ${
                          isPositive ? 'text-[#1E5231] dark:text-[#7BB466]' : 'text-[#D04F47]'
                        }`}
                      >
                        {isPositive ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
                        {isPositive ? '+' : ''}
                        {item.change_percent.toFixed(1)}%
                      </span>
                    </td>
                    <td className="py-3 pl-3 text-right space-x-1.5 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setSelectedAnalysisId(item.id)}
                        className="px-2.5 py-1 text-xs font-medium rounded-md border border-[#1E5231]/40 text-[#1E5231] dark:text-[#7CD397] hover:bg-[#1E5231]/10"
                      >
                        Analyze
                      </button>
                      {item.history.length > 0 && (
                        <button
                          type="button"
                          onClick={() => toggleCompare(item.id)}
                          className={`px-2.5 py-1 text-xs font-medium rounded-md border ${
                            isCompared
                              ? 'bg-[#1E5231] text-white border-[#1E5231]'
                              : 'border-[#E2E6DC] dark:border-[#2A382E]'
                          }`}
                        >
                          {isCompared ? copy.selected : copy.compare}
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* C. Multi-Crop Historical Comparison Chart */}
      <section className="agri-card p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[#E2E6DC] dark:border-[#26332A]">
          <div>
            <h3 className="font-display font-semibold text-base text-[#27332A] dark:text-[#F0F4F0]">
              {copy.priceTrendChartTitle}
            </h3>
            <p className="text-xs text-[#778477] mt-0.5">
              Compare up to 3 crops side by side over time
            </p>
          </div>
          <span className="text-xs text-[#778477] tabular-nums">{comparedEntries.length}/3 selected</span>
        </div>

        {comparedEntries.length === 0 ? (
          <div className="py-10 text-center text-sm text-[#778477]">
            Select at least one crop with historical data in the table above to compare trends.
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
                    name={`${CROP_NAMES_I18N[entry.crop_name.toLowerCase()]?.[lang] || entry.crop_name} (${entry.district})`}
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
