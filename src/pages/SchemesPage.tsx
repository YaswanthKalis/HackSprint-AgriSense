import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  Check,
  CheckCircle2,
  ExternalLink,
  Info,
  Landmark,
  Search,
} from 'lucide-react';
import { useAgriSense } from '../context/AgriSenseContext';
import { GOVERNMENT_SCHEMES } from '../data/agrisenseExtendedData';
import { GovernmentScheme, SchemeProfile } from '../types/agrisense';

function scoreSchemeMatch(scheme: GovernmentScheme, profile: SchemeProfile) {
  let score = 60;
  const reasons: string[] = [];

  if (!scheme.all_states && scheme.states && !scheme.states.includes(profile.state)) {
    return { score: 15, label: 'Other State', tone: 'muted' as const, reasons: [`Applies to ${scheme.states.join(', ')}`] };
  }
  if (!scheme.all_states && scheme.states?.includes(profile.state)) {
    score += 18;
    reasons.push(`Available in ${profile.state}`);
  } else {
    reasons.push('Central sector / Pan-India');
  }

  if (scheme.max_land_acres && profile.land_acres <= scheme.max_land_acres) {
    score += 12;
    reasons.push(`Land size (${profile.land_acres} ac) within threshold`);
  }

  if (scheme.preferred_categories.includes(profile.farmer_category)) {
    score += 14;
    reasons.push('Matches farmer category');
  }

  if (scheme.preferred_irrigation?.includes(profile.irrigation_source)) {
    score += 10;
    reasons.push('Matches irrigation profile');
  }

  if (scheme.preferred_crops?.includes(profile.crop_focus)) {
    score += 8;
    reasons.push('Relevant to crop focus');
  }

  if (scheme.id === 'kcc' && !profile.has_kcc) {
    score += 10;
    reasons.push('No KCC registered yet');
  }

  const finalScore = Math.min(98, score);
  if (finalScore >= 85) return { score: finalScore, label: 'High Match', tone: 'high' as const, reasons };
  if (finalScore >= 70) return { score: finalScore, label: 'Likely Eligible', tone: 'medium' as const, reasons };
  return { score: finalScore, label: 'Verify Criteria', tone: 'low' as const, reasons };
}

export const SchemesPage: React.FC = () => {
  const {
    activeFarm,
    preferences,
    schemeProfile,
    updateSchemeProfile,
    savedSchemeIds,
    toggleSavedScheme,
  } = useAgriSense();

  const lang = preferences.language;
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [showSavedOnly, setShowSavedOnly] = useState(false);

  const rankedSchemes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return GOVERNMENT_SCHEMES.map((scheme) => ({
      scheme,
      match: scoreSchemeMatch(scheme, schemeProfile),
    }))
      .filter(({ scheme }) => {
        if (showSavedOnly && !savedSchemeIds.includes(scheme.id)) return false;
        if (categoryFilter !== 'ALL' && scheme.category !== categoryFilter) return false;
        if (
          q &&
          !scheme.name.toLowerCase().includes(q) &&
          !scheme.short_name.toLowerCase().includes(q) &&
          !scheme.description.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => b.match.score - a.match.score);
  }, [schemeProfile, categoryFilter, searchQuery, showSavedOnly, savedSchemeIds]);

  const categories = [
    'ALL',
    ...Array.from(new Set(GOVERNMENT_SCHEMES.map((s) => s.category))),
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <section className="bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#26332A] rounded-lg p-5 sm:p-6 space-y-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#245B36] dark:text-[#7BB466]">
            <Landmark className="w-4 h-4" />
            <span>PROFILE-BASED ELIGIBILITY MATCHING</span>
          </div>
          <h2 className="font-display text-2xl font-bold text-[#27332A] dark:text-[#F0F4F0] mt-1">
            {lang === 'ta' ? 'அரசு திட்டங்கள் வழிகாட்டி' : 'Government Scheme Navigator'}
          </h2>
          <p className="text-sm text-[#778477] dark:text-[#96A596] mt-1 max-w-2xl">
            Enter your farm profile below to surface potentially relevant Central and State agricultural schemes with eligibility cues, required documents, and official portals.
          </p>
        </div>

        {/* Slide 7 Mandatory Disclaimer */}
        <div className="p-3 rounded-md bg-[#2B6E8C]/10 border border-[#2B6E8C]/25 text-xs text-[#1E5066] dark:text-[#9BD2EA] flex items-start gap-2.5">
          <Info className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            Final eligibility, subsidy percentages, and enrollment windows must be verified through official government sources or your local Agricultural Extension Centre.
          </span>
        </div>
      </section>

      {/* Step 1: Farmer Profile Input */}
      <section className="bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#26332A] rounded-lg p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E2E6DC] dark:border-[#26332A]">
          <h3 className="font-display font-semibold text-base text-[#27332A] dark:text-[#F0F4F0]">
            01. Your Farmer Profile (Rule-Based Matching)
          </h3>
          <button
            type="button"
            onClick={() => updateSchemeProfile({ land_acres: activeFarm.area_acres, state: 'Tamil Nadu' })}
            className="text-xs font-semibold text-[#245B36] dark:text-[#89C474] hover:underline"
          >
            Sync Land Size ({activeFarm.area_acres} ac)
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <label className="block">
            <span className="text-xs font-medium text-[#778477]">State</span>
            <select
              value={schemeProfile.state}
              onChange={(e) => updateSchemeProfile({ state: e.target.value })}
              className="mt-1 w-full px-3 py-2 text-xs bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md text-[#27332A] dark:text-[#F0F4F0]"
            >
              {['Tamil Nadu', 'Karnataka', 'Andhra Pradesh', 'Telangana', 'Maharashtra', 'Other State'].map((st) => (
                <option key={st} value={st}>{st}</option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="text-xs font-medium text-[#778477]">Land Size (acres)</span>
            <input
              type="number"
              min={0.2}
              step={0.5}
              value={schemeProfile.land_acres}
              onChange={(e) => updateSchemeProfile({ land_acres: Math.max(0.2, Number(e.target.value) || 1) })}
              className="mt-1 w-full px-3 py-2 text-xs font-mono bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md text-[#27332A] dark:text-[#F0F4F0]"
            />
          </label>

          <label className="block">
            <span className="text-xs font-medium text-[#778477]">Farmer Category</span>
            <select
              value={schemeProfile.farmer_category}
              onChange={(e) =>
                updateSchemeProfile({ farmer_category: e.target.value as SchemeProfile['farmer_category'] })
              }
              className="mt-1 w-full px-3 py-2 text-xs bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md text-[#27332A] dark:text-[#F0F4F0]"
            >
              <option value="small_marginal">Small / Marginal (&le;5 ac)</option>
              <option value="medium">Medium Farmer</option>
              <option value="large">Large Farmer</option>
              <option value="sc_st">SC / ST Farmer</option>
              <option value="women">Women Farmer</option>
            </select>
          </label>

          <label className="block">
            <span className="text-xs font-medium text-[#778477]">Crop Focus</span>
            <select
              value={schemeProfile.crop_focus}
              onChange={(e) =>
                updateSchemeProfile({ crop_focus: e.target.value as SchemeProfile['crop_focus'] })
              }
              className="mt-1 w-full px-3 py-2 text-xs bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md text-[#27332A] dark:text-[#F0F4F0]"
            >
              <option value="oilseeds">Oilseeds (Groundnut, etc.)</option>
              <option value="food_grains">Food Grains (Paddy, Millet)</option>
              <option value="cotton_commercial">Cotton / Commercial</option>
              <option value="horticulture">Horticulture / Vegetables</option>
              <option value="mixed">Mixed Cropping</option>
            </select>
          </label>

          <label className="block">
            <span className="text-xs font-medium text-[#778477]">Irrigation Source</span>
            <select
              value={schemeProfile.irrigation_source}
              onChange={(e) =>
                updateSchemeProfile({ irrigation_source: e.target.value as SchemeProfile['irrigation_source'] })
              }
              className="mt-1 w-full px-3 py-2 text-xs bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md text-[#27332A] dark:text-[#F0F4F0]"
            >
              <option value="borewell_drip">Borewell / Drip</option>
              <option value="rainfed">Rainfed</option>
              <option value="canal">Canal</option>
              <option value="tank">Tank</option>
            </select>
          </label>
        </div>
      </section>

      {/* Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1 text-xs font-medium rounded-full border transition-colors ${
                categoryFilter === cat
                  ? 'bg-[#245B36] text-white border-[#245B36]'
                  : 'bg-white dark:bg-[#161E19] border-[#E2E6DC] dark:border-[#26332A] text-[#27332A] dark:text-[#D5DFD5]'
              }`}
            >
              {cat === 'ALL' ? 'All Schemes' : cat}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <label className="inline-flex items-center gap-1.5 text-xs font-medium text-[#27332A] dark:text-[#EDF2ED] cursor-pointer">
            <input
              type="checkbox"
              checked={showSavedOnly}
              onChange={(e) => setShowSavedOnly(e.target.checked)}
              className="accent-[#245B36]"
            />
            <span>Saved ({savedSchemeIds.length})</span>
          </label>

          <div className="relative w-44">
            <Search className="w-3.5 h-3.5 text-[#778477] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search scheme..."
              className="w-full pl-8 pr-2 py-1.5 text-xs bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#26332A] rounded-md text-[#27332A] dark:text-[#F0F4F0]"
            />
          </div>
        </div>
      </div>

      {/* Scheme Cards */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {rankedSchemes.map(({ scheme, match }) => {
          const isSaved = savedSchemeIds.includes(scheme.id);
          const toneCls =
            match.tone === 'high'
              ? 'bg-[#245B36] text-white'
              : match.tone === 'medium'
              ? 'bg-[#E9A23B]/20 text-[#8A5608] dark:text-[#F5C065]'
              : 'bg-[#EEF1EA] dark:bg-[#232F27] text-[#5D6B5F] dark:text-[#A7B5A8]';

          return (
            <article
              key={scheme.id}
              className="bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#26332A] rounded-lg p-5 flex flex-col justify-between gap-4 hover:border-[#245B36] transition-colors"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-semibold text-[#778477] dark:text-[#96A596]">
                      {scheme.category} · {scheme.ministry}
                    </div>
                    <h3 className="font-display text-base font-bold text-[#27332A] dark:text-[#F0F4F0] mt-0.5">
                      {scheme.name}
                    </h3>
                  </div>
                  <span className={`px-2.5 py-1 text-[11px] font-semibold rounded-full whitespace-nowrap shrink-0 ${toneCls}`}>
                    {match.label} · {match.score}%
                  </span>
                </div>

                <div className="p-3 rounded-md bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] text-xs font-medium text-[#245B36] dark:text-[#89C474]">
                  {scheme.max_benefit_summary}
                </div>

                <p className="text-xs text-[#4F5D52] dark:text-[#C5CFC6] leading-relaxed">
                  {scheme.description}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-1">
                  <div>
                    <div className="font-semibold text-[#27332A] dark:text-[#F0F4F0] mb-1">
                      Required Documents
                    </div>
                    <ul className="space-y-1 text-[#4F5D52] dark:text-[#C5CFC6]">
                      {scheme.documents.map((doc) => (
                        <li key={doc} className="flex items-start gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-[#245B36] dark:text-[#7BB466] shrink-0 mt-0.5" />
                          <span>{doc}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <div className="font-semibold text-[#27332A] dark:text-[#F0F4F0] mb-1">
                      Next Steps
                    </div>
                    <ul className="space-y-1 text-[#4F5D52] dark:text-[#C5CFC6] list-disc pl-4">
                      {scheme.next_steps.map((st) => (
                        <li key={st}>{st}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-[#E2E6DC] dark:border-[#26332A] flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => toggleSavedScheme(scheme.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded border transition-colors ${
                    isSaved
                      ? 'bg-[#245B36]/10 border-[#245B36] text-[#245B36] dark:text-[#89C474]'
                      : 'border-[#E2E6DC] dark:border-[#2A382E] text-[#27332A] dark:text-[#D5DFD5] hover:border-[#245B36]'
                  }`}
                >
                  {isSaved ? <Check className="w-3.5 h-3.5" /> : <Bookmark className="w-3.5 h-3.5" />}
                  <span>{isSaved ? 'Saved' : 'Save Scheme'}</span>
                </button>

                <a
                  href={scheme.official_portal_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-md bg-[#245B36] text-white hover:bg-[#1D4A2C] transition-colors"
                >
                  <span>Official Portal</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
};
