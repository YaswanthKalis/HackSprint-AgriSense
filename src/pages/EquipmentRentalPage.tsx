import React, { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  ChevronRight,
  Clock,
  CloudRain,
  MapPin,
  Phone,
  Plus,
  Search,
  ShieldCheck,
  Star,
  Tractor,
  Truck,
  UserCheck,
  X,
} from 'lucide-react';
import { useAgriSense } from '../context/AgriSenseContext';
import {
  CROP_STAGES_META,
  EQUIPMENT_CATEGORY_LABELS,
} from '../data/agrisenseExtendedData';
import {
  CropStageId,
  EquipmentCategory,
  EquipmentListing,
} from '../types/agrisense';

function extractDistrict(location: string): string {
  const known = ['Namakkal', 'Erode', 'Madurai', 'Salem', 'Coimbatore', 'Karur'];
  const hit = known.find((d) => location.toLowerCase().includes(d.toLowerCase()));
  return hit ?? 'Namakkal';
}

const FLOW_STEPS = [
  'Search Equipment',
  'Select Equipment',
  'View Details',
  'Check Availability',
  'Request Rental',
];

const FALLBACK_IMAGES: Record<EquipmentCategory, string> = {
  tractor: '/src/assets/images/equip_tractor.jpg',
  rotavator: '/src/assets/images/equip_rotavator.jpg',
  seeder: '/src/assets/images/equip_seeddrill.jpg',
  sprayer_drone: '/src/assets/images/equip_drone.jpg',
  irrigation: '/src/assets/images/equip_pump.jpg',
  harvester: '/src/assets/images/equip_harvester.jpg',
};

export const EquipmentRentalPage: React.FC = () => {
  const {
    activeFarm,
    weather,
    session,
    preferences,
    equipmentListings,
    addEquipmentListing,
    bookingRequests,
    createBookingRequest,
    cancelBookingRequest,
    preselectedEquipmentStage,
    setPreselectedEquipmentStage,
    preselectedEquipmentCategory,
    setPreselectedEquipmentCategory,
    setActivePage,
  } = useAgriSense();

  const lang = preferences.language;
  const farmDistrict = extractDistrict(activeFarm.location);

  const [activeTab, setActiveTab] = useState<'browse' | 'requests'>('browse');
  const [searchQuery, setSearchQuery] = useState('');
  const [districtFilter, setDistrictFilter] = useState<string>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<EquipmentCategory | 'all'>(
    preselectedEquipmentCategory
  );
  const [stageFilter, setStageFilter] = useState<CropStageId | 'all'>(
    preselectedEquipmentStage
  );
  const [onlyAvailable, setOnlyAvailable] = useState(false);

  const [selectedItem, setSelectedItem] = useState<EquipmentListing | null>(null);
  const [startDate, setStartDate] = useState(() =>
    new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
  );
  const [durationUnit, setDurationUnit] = useState<'hours' | 'days'>('hours');
  const [durationCount, setDurationCount] = useState<number>(3);
  const [withOperator, setWithOperator] = useState<boolean>(true);
  const [deliveryOption, setDeliveryOption] = useState<'pickup' | 'field_delivery'>(
    'field_delivery'
  );
  const [bookingStage, setBookingStage] = useState<CropStageId>('land_prep');
  const [bookingNotes, setBookingNotes] = useState('');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // List Your Equipment modal state
  const [listModalOpen, setListModalOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState<EquipmentCategory>('tractor');
  const [newTown, setNewTown] = useState('');
  const [newDistrict, setNewDistrict] = useState(farmDistrict);
  const [newHourly, setNewHourly] = useState(650);
  const [newDaily, setNewDaily] = useState(4200);
  const [newOperatorIncluded, setNewOperatorIncluded] = useState(true);
  const [newSpecs, setNewSpecs] = useState('45 HP, Well Maintained, Diesel Included');
  const [newDesc, setNewDesc] = useState('');
  const [newStages, setNewStages] = useState<CropStageId[]>(['land_prep', 'sowing']);

  useEffect(() => {
    if (preselectedEquipmentStage !== 'all') {
      setStageFilter(preselectedEquipmentStage);
      setBookingStage(preselectedEquipmentStage);
      setPreselectedEquipmentStage('all');
    }
    if (preselectedEquipmentCategory !== 'all') {
      setCategoryFilter(preselectedEquipmentCategory);
      setPreselectedEquipmentCategory('all');
    }
  }, [
    preselectedEquipmentStage,
    preselectedEquipmentCategory,
    setPreselectedEquipmentStage,
    setPreselectedEquipmentCategory,
  ]);

  const districts = useMemo(
    () => ['ALL', ...Array.from(new Set(equipmentListings.map((e) => e.district)))],
    [equipmentListings]
  );

  const filteredListings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return equipmentListings
      .filter((item) => {
        if (districtFilter !== 'ALL' && item.district !== districtFilter) return false;
        if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
        if (stageFilter !== 'all' && !item.stage_tags.includes(stageFilter)) return false;
        if (onlyAvailable && item.availability_status === 'booked') return false;
        if (
          q &&
          !item.name.toLowerCase().includes(q) &&
          !item.town.toLowerCase().includes(q) &&
          !item.district.toLowerCase().includes(q) &&
          !item.owner_name.toLowerCase().includes(q) &&
          !EQUIPMENT_CATEGORY_LABELS[item.category].label.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        // Surface active farm's district first
        const aLocal = a.district === farmDistrict ? 0 : 1;
        const bLocal = b.district === farmDistrict ? 0 : 1;
        if (aLocal !== bLocal) return aLocal - bLocal;
        return a.distance_km - b.distance_km;
      });
  }, [equipmentListings, districtFilter, categoryFilter, stageFilter, onlyAvailable, searchQuery, farmDistrict]);

  const openDetails = (item: EquipmentListing) => {
    setSelectedItem(item);
    setWithOperator(item.operator_included);
    setBookingStage(item.stage_tags[0] ?? 'land_prep');
    setDurationUnit('hours');
    setDurationCount(item.category === 'harvester' ? 2 : 3);
    setBookingNotes('');
  };

  const estimatedTotal = useMemo(() => {
    if (!selectedItem) return 0;
    const base =
      durationUnit === 'hours'
        ? selectedItem.hourly_rate * durationCount
        : selectedItem.daily_rate * durationCount;
    const opCost =
      withOperator && !selectedItem.operator_included
        ? selectedItem.operator_rate_per_day * (durationUnit === 'days' ? durationCount : 1)
        : 0;
    const deliveryFee = deliveryOption === 'field_delivery' ? 250 : 0;
    return base + opCost + deliveryFee;
  }, [selectedItem, durationUnit, durationCount, withOperator, deliveryOption]);

  const selectedDateRainRisk = useMemo(() => {
    const startMs = new Date(startDate).getTime();
    const todayMs = new Date(new Date().toISOString().slice(0, 10)).getTime();
    const dayOffset = Math.round((startMs - todayMs) / (24 * 60 * 60 * 1000));
    if (dayOffset >= 0 && dayOffset < weather.forecast.length) {
      return weather.forecast[dayOffset];
    }
    return null;
  }, [startDate, weather.forecast]);

  const handleSubmitBooking = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem) return;
    createBookingRequest({
      equipment_id: selectedItem.id,
      equipment_name: selectedItem.name,
      owner_name: selectedItem.owner_name,
      district: selectedItem.district,
      start_date: startDate,
      duration_count: durationCount,
      duration_unit: durationUnit,
      with_operator: withOperator,
      delivery_option: deliveryOption,
      estimated_total: estimatedTotal,
      crop_stage: bookingStage,
      notes: bookingNotes.trim(),
    });
    const bookedName = selectedItem.name;
    setSelectedItem(null);
    setActiveTab('requests');
    setToastMsg(`Rental request submitted for ${bookedName} (Demo Booking Flow).`);
    setTimeout(() => setToastMsg(null), 4500);
  };

  const handleListEquipment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newTown.trim()) return;
    addEquipmentListing({
      name: newName.trim(),
      name_ta: newName.trim(),
      category: newCategory,
      stage_tags: newStages.length > 0 ? newStages : ['land_prep'],
      district: newDistrict,
      town: newTown.trim(),
      distance_km: 5.0,
      owner_name: session?.displayName || activeFarm.farmer_name,
      owner_verified: false,
      phone_masked: '+91 98XXX •••XX',
      hourly_rate: Math.max(100, Number(newHourly) || 600),
      daily_rate: Math.max(500, Number(newDaily) || 4000),
      operator_rate_per_day: newOperatorIncluded ? 0 : 500,
      operator_included: newOperatorIncluded,
      specs: newSpecs
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      description:
        newDesc.trim() ||
        'Locally listed agricultural machine available for seasonal rental near your farm.',
      availability_status: 'available',
      image_url: FALLBACK_IMAGES[newCategory],
    });
    setListModalOpen(false);
    setNewName('');
    setNewTown('');
    setNewDesc('');
    setToastMsg('Your equipment listing is now live in the local marketplace (Demo Mode).');
    setTimeout(() => setToastMsg(null), 4500);
  };

  const activeStageIndex = selectedItem ? 4 : stageFilter !== 'all' || searchQuery ? 1 : 0;

  return (
    <div className="space-y-6">
      {toastMsg && (
        <div className="p-3.5 rounded-lg bg-[#245B36]/10 dark:bg-[#6B9B55]/15 border border-[#245B36]/30 text-sm font-medium text-[#245B36] dark:text-[#89C474] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{toastMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => setToastMsg(null)}
            className="text-xs opacity-70 hover:opacity-100"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Hero Header + Slide 9 Flow Stepper */}
      <section className="bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#26332A] rounded-lg p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#245B36] dark:text-[#7BB466]">
              <Tractor className="w-4 h-4" />
              <span>DEMO DATA · LOCATION-BASED MACHINERY RENTAL</span>
            </div>
            <h2 className="font-display text-2xl font-bold text-[#27332A] dark:text-[#F0F4F0] mt-1">
              {lang === 'ta'
                ? 'சரியான நேரத்தில் சரியான வேளாண் கருவி'
                : 'Access the Right Equipment at the Right Time'}
            </h2>
            <p className="text-sm text-[#778477] dark:text-[#96A596] mt-1 max-w-2xl">
              Discover tractors, rotavators, seed drills, agri spraying drones, pumps, and harvesters near{' '}
              <strong className="text-[#27332A] dark:text-[#EDF2ED]">{farmDistrict}</strong> — synced directly to your Dynamic Crop Calendar stages and local weather window.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setActivePage('calendar')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-md border border-[#E2E6DC] dark:border-[#2A382E] bg-[#F7F8F3] dark:bg-[#1B251E] text-[#27332A] dark:text-[#EDF2ED] hover:border-[#245B36]"
            >
              <Calendar className="w-3.5 h-3.5 text-[#245B36] dark:text-[#7BB466]" />
              <span>Crop Calendar Sync</span>
            </button>
            <button
              type="button"
              onClick={() => setListModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-md bg-[#245B36] text-white hover:bg-[#1D4A2C] transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>List Your Equipment</span>
            </button>
          </div>
        </div>

        {/* Exact PPT Slide 9 Rental Flow */}
        <div className="pt-4 border-t border-[#E2E6DC] dark:border-[#26332A]">
          <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto pb-1">
            {FLOW_STEPS.map((step, idx) => (
              <React.Fragment key={step}>
                <div
                  className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap shrink-0 border ${
                    idx <= activeStageIndex
                      ? 'bg-[#245B36]/10 dark:bg-[#6B9B55]/15 border-[#245B36]/30 text-[#245B36] dark:text-[#89C474]'
                      : 'bg-[#F7F8F3] dark:bg-[#1B251E] border-[#E2E6DC] dark:border-[#2A382E] text-[#778477] dark:text-[#96A596]'
                  }`}
                >
                  <span className="font-mono text-[10px] font-bold">{idx + 1}</span>
                  <span>{step}</span>
                </div>
                {idx < FLOW_STEPS.length - 1 && (
                  <ChevronRight className="w-3.5 h-3.5 text-[#778477]/60 shrink-0" />
                )}
              </React.Fragment>
            ))}
          </div>
        </div>
      </section>

      {/* Tabs: Browse Machinery / My Rental Requests */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center p-1 bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#26332A] rounded-md">
          <button
            type="button"
            onClick={() => setActiveTab('browse')}
            className={`px-4 py-1.5 text-xs font-semibold rounded transition-colors ${
              activeTab === 'browse'
                ? 'bg-[#245B36] text-white'
                : 'text-[#27332A] dark:text-[#D5DFD5] hover:text-[#245B36]'
            }`}
          >
            Browse Equipment ({equipmentListings.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('requests')}
            className={`px-4 py-1.5 text-xs font-semibold rounded transition-colors ${
              activeTab === 'requests'
                ? 'bg-[#245B36] text-white'
                : 'text-[#27332A] dark:text-[#D5DFD5] hover:text-[#245B36]'
            }`}
          >
            My Rental Requests ({bookingRequests.length})
          </button>
        </div>

        <span className="text-xs text-[#778477] dark:text-[#96A596]">
          Showing distances relative to <strong className="text-[#27332A] dark:text-[#EDF2ED]">{activeFarm.farm_name}</strong> ({farmDistrict})
        </span>
      </div>

      {activeTab === 'browse' ? (
        <>
          {/* Filters Panel */}
          <section className="bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#26332A] rounded-lg p-4 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
              <div className="md:col-span-5 relative">
                <Search className="w-4 h-4 text-[#778477] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search tractor, drone, rotavator, town, or owner..."
                  className="w-full pl-9 pr-3 py-2 text-sm bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md text-[#27332A] dark:text-[#F0F4F0] focus:outline-none focus:border-[#245B36]"
                />
              </div>

              <div className="md:col-span-3">
                <select
                  value={districtFilter}
                  onChange={(e) => setDistrictFilter(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md text-[#27332A] dark:text-[#F0F4F0] focus:outline-none focus:border-[#245B36]"
                >
                  {districts.map((d) => (
                    <option key={d} value={d}>
                      {d === 'ALL' ? 'All Districts (Nearest First)' : d}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value as EquipmentCategory | 'all')}
                  className="w-full px-3 py-2 text-sm bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md text-[#27332A] dark:text-[#F0F4F0] focus:outline-none focus:border-[#245B36]"
                >
                  <option value="all">All Types</option>
                  {(Object.keys(EQUIPMENT_CATEGORY_LABELS) as EquipmentCategory[]).map((cat) => (
                    <option key={cat} value={cat}>
                      {lang === 'ta'
                        ? EQUIPMENT_CATEGORY_LABELS[cat].label_ta
                        : EQUIPMENT_CATEGORY_LABELS[cat].label}
                    </option>
                  ))}
                </select>
              </div>

              <label className="md:col-span-2 inline-flex items-center gap-2 text-xs font-medium text-[#27332A] dark:text-[#EDF2ED] cursor-pointer justify-start md:justify-end">
                <input
                  type="checkbox"
                  checked={onlyAvailable}
                  onChange={(e) => setOnlyAvailable(e.target.checked)}
                  className="accent-[#245B36] w-4 h-4"
                />
                <span>Available Now</span>
              </label>
            </div>

            {/* Crop Stage Sync Filter Pills */}
            <div className="pt-3 border-t border-[#E2E6DC] dark:border-[#26332A] flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-semibold text-[#778477] dark:text-[#96A596] mr-1">
                Sync to Crop Stage:
              </span>
              <button
                type="button"
                onClick={() => setStageFilter('all')}
                className={`px-3 py-1 text-xs font-medium rounded-full border transition-colors ${
                  stageFilter === 'all'
                    ? 'bg-[#245B36] text-white border-[#245B36]'
                    : 'bg-[#F7F8F3] dark:bg-[#1B251E] border-[#E2E6DC] dark:border-[#2A382E] text-[#27332A] dark:text-[#D5DFD5] hover:border-[#245B36]'
                }`}
              >
                All Stages
              </button>
              {(Object.keys(CROP_STAGES_META) as CropStageId[]).map((sId) => (
                <button
                  key={sId}
                  type="button"
                  onClick={() => setStageFilter(sId)}
                  className={`px-3 py-1 text-xs font-medium rounded-full border transition-colors ${
                    stageFilter === sId
                      ? 'bg-[#245B36] text-white border-[#245B36]'
                      : 'bg-[#F7F8F3] dark:bg-[#1B251E] border-[#E2E6DC] dark:border-[#2A382E] text-[#27332A] dark:text-[#D5DFD5] hover:border-[#245B36]'
                  }`}
                >
                  {lang === 'ta' ? CROP_STAGES_META[sId].label_ta : CROP_STAGES_META[sId].label}
                </button>
              ))}
            </div>
          </section>

          {/* Listings Grid */}
          {filteredListings.length === 0 ? (
            <div className="bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#26332A] rounded-lg p-12 text-center">
              <Tractor className="w-10 h-10 text-[#778477] mx-auto mb-3 opacity-60" />
              <div className="font-display font-semibold text-base text-[#27332A] dark:text-[#F0F4F0]">
                No machinery matches these filters
              </div>
              <p className="text-xs text-[#778477] dark:text-[#96A596] mt-1">
                Try resetting the crop stage, district, or availability filter.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setDistrictFilter('ALL');
                  setCategoryFilter('all');
                  setStageFilter('all');
                  setOnlyAvailable(false);
                }}
                className="mt-4 px-4 py-2 text-xs font-medium rounded-md bg-[#245B36] text-white hover:bg-[#1D4A2C]"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <section className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {filteredListings.map((item) => {
                const isNearFarm = item.district === farmDistrict;
                const badgeStyle =
                  item.availability_status === 'available'
                    ? 'bg-[#245B36] text-white'
                    : item.availability_status === 'limited'
                    ? 'bg-[#E9A23B] text-[#1A1A1A]'
                    : 'bg-[#D65B52] text-white';

                return (
                  <article
                    key={item.id}
                    className="bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#26332A] rounded-lg overflow-hidden flex flex-col hover:border-[#245B36] dark:hover:border-[#6B9B55] transition-colors group"
                  >
                    <div className="relative h-48 bg-[#E9EDE3] dark:bg-[#1B251E] overflow-hidden">
                      <img
                        src={item.image_url}
                        alt={item.name}
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).src =
                            '/src/assets/images/equip_tractor.jpg';
                        }}
                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                      />
                      <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                        <span className={`px-2.5 py-0.5 text-[11px] font-semibold rounded-full ${badgeStyle}`}>
                          {item.availability_status === 'available'
                            ? 'Available'
                            : item.availability_status === 'limited'
                            ? 'Limited Slots'
                            : 'Booked'}
                        </span>
                        {isNearFarm && (
                          <span className="px-2 py-0.5 text-[11px] font-semibold rounded-full bg-white/95 text-[#245B36]">
                            Near Your Farm
                          </span>
                        )}
                      </div>
                      <span className="absolute bottom-3 right-3 px-2 py-0.5 text-[11px] font-semibold rounded bg-[#0F1511]/80 text-white backdrop-blur-sm">
                        {lang === 'ta'
                          ? EQUIPMENT_CATEGORY_LABELS[item.category].label_ta
                          : EQUIPMENT_CATEGORY_LABELS[item.category].label}
                      </span>
                    </div>

                    <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-display font-semibold text-base text-[#27332A] dark:text-[#F0F4F0] leading-snug">
                            {lang === 'ta' ? item.name_ta : item.name}
                          </h3>
                          <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-[#27332A] dark:text-[#EDF2ED] shrink-0">
                            <Star className="w-3.5 h-3.5 fill-[#E9A23B] text-[#E9A23B]" />
                            {item.rating.toFixed(1)}
                          </span>
                        </div>

                        <div className="mt-1.5 flex items-center gap-2 text-xs text-[#778477] dark:text-[#96A596]">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 shrink-0" />
                            {item.town}, {item.district}
                          </span>
                          <span>·</span>
                          <span className="font-mono tabular-nums">{item.distance_km} km</span>
                        </div>

                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          {item.stage_tags.map((st) => (
                            <span
                              key={st}
                              className="px-2 py-0.5 text-[10px] font-semibold rounded bg-[#F7F8F3] dark:bg-[#1E2A22] border border-[#E2E6DC] dark:border-[#2C3B31] text-[#245B36] dark:text-[#89C474]"
                            >
                              {CROP_STAGES_META[st].label}
                            </span>
                          ))}
                        </div>

                        <div className="mt-3 text-xs text-[#778477] dark:text-[#96A596] flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1 truncate">
                            {item.owner_verified && (
                              <ShieldCheck className="w-3.5 h-3.5 text-[#245B36] dark:text-[#7BB466] shrink-0" />
                            )}
                            <span className="truncate">{item.owner_name}</span>
                          </span>
                          {item.operator_included && (
                            <span className="text-[10px] font-semibold text-[#245B36] dark:text-[#7BB466] shrink-0">
                              + Operator
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="pt-3 border-t border-[#E2E6DC] dark:border-[#26332A] flex items-center justify-between gap-2">
                        <div>
                          <div className="font-mono text-lg font-bold text-[#27332A] dark:text-[#F0F4F0] tabular-nums">
                            ₹{item.hourly_rate.toLocaleString('en-IN')}
                            <span className="text-xs font-normal text-[#778477] dark:text-[#96A596]"> / hr</span>
                          </div>
                          <div className="text-[11px] font-mono text-[#778477] dark:text-[#96A596] tabular-nums">
                            ₹{item.daily_rate.toLocaleString('en-IN')} / day
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => openDetails(item)}
                          className="px-3.5 py-2 text-xs font-semibold rounded-md bg-[#245B36] text-white hover:bg-[#1D4A2C] transition-colors whitespace-nowrap"
                        >
                          View & Request
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </section>
          )}
        </>
      ) : (
        /* My Rental Requests Tab */
        <section className="bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#26332A] rounded-lg overflow-hidden">
          <div className="p-4 border-b border-[#E2E6DC] dark:border-[#26332A] flex items-center justify-between">
            <h3 className="font-display font-semibold text-base text-[#27332A] dark:text-[#F0F4F0]">
              Your Rental Requests & Demo Bookings
            </h3>
            <span className="text-[11px] text-[#778477] dark:text-[#96A596]">
              DEMO MODE · No payment charged
            </span>
          </div>

          {bookingRequests.length === 0 ? (
            <div className="p-10 text-center text-sm text-[#778477] dark:text-[#96A596]">
              No equipment rental requests yet. Browse machinery to submit your first request.
            </div>
          ) : (
            <div className="divide-y divide-[#E2E6DC] dark:divide-[#26332A]">
              {bookingRequests.map((req) => (
                <div
                  key={req.id}
                  className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display font-semibold text-sm text-[#27332A] dark:text-[#F0F4F0]">
                        {req.equipment_name}
                      </span>
                      <span
                        className={`px-2 py-0.5 text-[10px] font-semibold rounded-full ${
                          req.status === 'confirmed_demo'
                            ? 'bg-[#245B36]/15 text-[#245B36] dark:text-[#89C474]'
                            : req.status === 'requested'
                            ? 'bg-[#E9A23B]/20 text-[#9A6311] dark:text-[#F5C065]'
                            : 'bg-[#D65B52]/15 text-[#D65B52]'
                        }`}
                      >
                        {req.status === 'confirmed_demo'
                          ? 'Confirmed (Demo)'
                          : req.status === 'requested'
                          ? 'Request Sent'
                          : 'Cancelled'}
                      </span>
                    </div>
                    <div className="text-xs text-[#778477] dark:text-[#96A596] flex flex-wrap gap-x-3 gap-y-1">
                      <span>Owner: {req.owner_name}</span>
                      <span>Date: {req.start_date}</span>
                      <span>
                        Duration: {req.duration_count} {req.duration_unit}
                      </span>
                      <span>Stage: {CROP_STAGES_META[req.crop_stage].label}</span>
                      <span>
                        {req.delivery_option === 'field_delivery' ? 'Field Delivery' : 'Pickup'}
                      </span>
                    </div>
                    {req.notes && (
                      <p className="text-xs text-[#27332A] dark:text-[#DCE5DC] italic">
                        “{req.notes}”
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    <div className="text-right">
                      <div className="font-mono font-bold text-base text-[#27332A] dark:text-[#F0F4F0] tabular-nums">
                        ₹{req.estimated_total.toLocaleString('en-IN')}
                      </div>
                      <div className="text-[11px] text-[#778477] dark:text-[#96A596]">Est. total</div>
                    </div>
                    {req.status !== 'cancelled' && (
                      <button
                        type="button"
                        onClick={() => cancelBookingRequest(req.id)}
                        className="px-3 py-1.5 text-xs font-medium rounded border border-[#E2E6DC] dark:border-[#2A382E] text-[#778477] hover:text-[#D65B52] hover:border-[#D65B52]"
                      >
                        Cancel
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Details & Booking Modal */}
      {selectedItem && (
        <div className="fixed inset-0 z-50 bg-[#0F1511]/70 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#2A382E] rounded-lg max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="sticky top-0 z-10 bg-white dark:bg-[#161E19] p-5 border-b border-[#E2E6DC] dark:border-[#26332A] flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-[#245B36] dark:text-[#7BB466]">
                  {EQUIPMENT_CATEGORY_LABELS[selectedItem.category].label} · {selectedItem.town}, {selectedItem.district}
                </div>
                <h3 className="font-display text-lg font-bold text-[#27332A] dark:text-[#F0F4F0]">
                  {selectedItem.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedItem(null)}
                aria-label="Close booking modal"
                className="p-2 rounded hover:bg-[#F7F8F3] dark:hover:bg-[#1B251E] text-[#778477]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 grid grid-cols-1 md:grid-cols-12 gap-6">
              {/* Left Specs & Availability Calendar */}
              <div className="md:col-span-5 space-y-4">
                <img
                  src={selectedItem.image_url}
                  alt={selectedItem.name}
                  className="w-full h-44 object-cover rounded-md border border-[#E2E6DC] dark:border-[#26332A]"
                />
                <p className="text-xs text-[#27332A] dark:text-[#DCE5DC] leading-relaxed">
                  {selectedItem.description}
                </p>

                <div className="flex flex-wrap gap-1.5">
                  {selectedItem.specs.map((spec) => (
                    <span
                      key={spec}
                      className="px-2 py-1 text-[11px] font-medium rounded bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] text-[#27332A] dark:text-[#EDF2ED]"
                    >
                      {spec}
                    </span>
                  ))}
                </div>

                <div className="p-3 rounded-md bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[#778477] dark:text-[#96A596] flex items-center gap-1">
                      <UserCheck className="w-3.5 h-3.5" /> Owner
                    </span>
                    <span className="font-semibold text-[#27332A] dark:text-[#F0F4F0]">
                      {selectedItem.owner_name}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#778477] dark:text-[#96A596] flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5" /> Contact
                    </span>
                    <span className="font-mono text-[#27332A] dark:text-[#F0F4F0]">
                      {selectedItem.phone_masked}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#778477] dark:text-[#96A596]">Completed Trips</span>
                    <span className="font-mono font-semibold text-[#245B36] dark:text-[#7BB466]">
                      {selectedItem.trips_completed}
                    </span>
                  </div>
                </div>

                {/* 14-day Availability Mini-Grid */}
                <div>
                  <div className="text-xs font-semibold text-[#27332A] dark:text-[#F0F4F0] mb-2">
                    Next 14-Day Availability (Demo Schedule)
                  </div>
                  <div className="grid grid-cols-7 gap-1.5">
                    {Array.from({ length: 14 }).map((_, i) => {
                      const d = new Date(Date.now() + i * 24 * 60 * 60 * 1000);
                      const iso = d.toISOString().slice(0, 10);
                      const isBooked = selectedItem.booked_days_offset.includes(i);
                      const isRainy =
                        i < weather.forecast.length &&
                        weather.forecast[i].rainfall_probability >= 55;
                      const isPicked = iso === startDate;
                      return (
                        <button
                          key={iso}
                          type="button"
                          disabled={isBooked}
                          onClick={() => setStartDate(iso)}
                          title={`${iso}${isBooked ? ' (Booked)' : isRainy ? ' (Rain advisory)' : ' (Available)'}`}
                          className={`p-1.5 rounded text-center text-[10px] font-mono border transition-colors ${
                            isPicked
                              ? 'bg-[#245B36] text-white border-[#245B36]'
                              : isBooked
                              ? 'bg-[#D65B52]/15 text-[#D65B52] border-[#D65B52]/25 cursor-not-allowed line-through'
                              : isRainy
                              ? 'bg-[#E9A23B]/15 text-[#9A6311] dark:text-[#F5C065] border-[#E9A23B]/35'
                              : 'bg-[#F7F8F3] dark:bg-[#1B251E] text-[#27332A] dark:text-[#EDF2ED] border-[#E2E6DC] dark:border-[#2A382E] hover:border-[#245B36]'
                          }`}
                        >
                          {d.getDate()}
                        </button>
                      );
                    })}
                  </div>
                  <div className="mt-1.5 flex items-center gap-3 text-[10px] text-[#778477] dark:text-[#96A596]">
                    <span>■ Open</span>
                    <span className="text-[#9A6311] dark:text-[#F5C065]">■ Rain Watch</span>
                    <span className="text-[#D65B52]">■ Booked</span>
                  </div>
                </div>
              </div>

              {/* Right Request Form */}
              <form onSubmit={handleSubmitBooking} className="md:col-span-7 space-y-4">
                {selectedDateRainRisk &&
                  selectedDateRainRisk.rainfall_probability >= 55 &&
                  (selectedItem.category === 'sprayer_drone' ||
                    selectedItem.category === 'harvester') && (
                    <div className="p-3 rounded-md bg-[#E9A23B]/15 border border-[#E9A23B]/40 text-xs text-[#8A5608] dark:text-[#F5C065] flex items-start gap-2">
                      <CloudRain className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>
                        <strong>Weather Advisory:</strong> {selectedDateRainRisk.day} shows{' '}
                        {selectedDateRainRisk.rainfall_probability}% rain probability (~
                        {selectedDateRainRisk.expected_rain_mm} mm). Consider picking a dry slot for optimal {selectedItem.category === 'sprayer_drone' ? 'spraying' : 'harvesting'}.
                      </span>
                    </div>
                  )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block">
                    <span className="text-xs font-medium text-[#778477] dark:text-[#96A596]">
                      Preferred Start Date
                    </span>
                    <input
                      type="date"
                      required
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="mt-1 w-full px-3 py-2 text-sm bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md text-[#27332A] dark:text-[#F0F4F0]"
                    />
                  </label>

                  <label className="block">
                    <span className="text-xs font-medium text-[#778477] dark:text-[#96A596]">
                      Linked Crop Stage
                    </span>
                    <select
                      value={bookingStage}
                      onChange={(e) => setBookingStage(e.target.value as CropStageId)}
                      className="mt-1 w-full px-3 py-2 text-sm bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md text-[#27332A] dark:text-[#F0F4F0]"
                    >
                      {(Object.keys(CROP_STAGES_META) as CropStageId[]).map((st) => (
                        <option key={st} value={st}>
                          {CROP_STAGES_META[st].label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    <span className="text-xs font-medium text-[#778477] dark:text-[#96A596]">
                      Billing Mode
                    </span>
                    <select
                      value={durationUnit}
                      onChange={(e) => {
                        const unit = e.target.value as 'hours' | 'days';
                        setDurationUnit(unit);
                        setDurationCount(unit === 'hours' ? 3 : 1);
                      }}
                      className="mt-1 w-full px-3 py-2 text-sm bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md text-[#27332A] dark:text-[#F0F4F0]"
                    >
                      <option value="hours">Hourly (₹{selectedItem.hourly_rate}/hr)</option>
                      <option value="days">Daily (₹{selectedItem.daily_rate}/day)</option>
                    </select>
                  </label>

                  <label className="block">
                    <span className="text-xs font-medium text-[#778477] dark:text-[#96A596]">
                      Duration ({durationUnit})
                    </span>
                    <input
                      type="number"
                      min={1}
                      max={durationUnit === 'hours' ? 24 : 14}
                      value={durationCount}
                      onChange={(e) =>
                        setDurationCount(Math.max(1, Number(e.target.value) || 1))
                      }
                      className="mt-1 w-full px-3 py-2 text-sm font-mono bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md text-[#27332A] dark:text-[#F0F4F0]"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setDeliveryOption('field_delivery')}
                    className={`p-3 rounded-md border text-left text-xs transition-colors flex items-start gap-2 ${
                      deliveryOption === 'field_delivery'
                        ? 'bg-[#245B36]/10 border-[#245B36] text-[#245B36] dark:text-[#89C474]'
                        : 'bg-[#F7F8F3] dark:bg-[#1B251E] border-[#E2E6DC] dark:border-[#2A382E] text-[#27332A] dark:text-[#EDF2ED]'
                    }`}
                  >
                    <Truck className="w-4 h-4 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-semibold">Deliver to Farm</div>
                      <div className="text-[11px] opacity-80">+₹250 transport est.</div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDeliveryOption('pickup')}
                    className={`p-3 rounded-md border text-left text-xs transition-colors flex items-start gap-2 ${
                      deliveryOption === 'pickup'
                        ? 'bg-[#245B36]/10 border-[#245B36] text-[#245B36] dark:text-[#89C474]'
                        : 'bg-[#F7F8F3] dark:bg-[#1B251E] border-[#E2E6DC] dark:border-[#2A382E] text-[#27332A] dark:text-[#EDF2ED]'
                    }`}
                  >
                    <Clock className="w-4 h-4 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-semibold">Self Pickup</div>
                      <div className="text-[11px] opacity-80">₹0 transport fee</div>
                    </div>
                  </button>
                </div>

                {!selectedItem.operator_included && (
                  <label className="inline-flex items-center gap-2 text-xs text-[#27332A] dark:text-[#EDF2ED] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={withOperator}
                      onChange={(e) => setWithOperator(e.target.checked)}
                      className="accent-[#245B36] w-4 h-4"
                    />
                    <span>
                      Include trained operator (+₹{selectedItem.operator_rate_per_day}/day)
                    </span>
                  </label>
                )}

                <label className="block">
                  <span className="text-xs font-medium text-[#778477] dark:text-[#96A596]">
                    Field Access / Notes for Owner (Optional)
                  </span>
                  <textarea
                    rows={2}
                    value={bookingNotes}
                    onChange={(e) => setBookingNotes(e.target.value)}
                    placeholder={`e.g., ${activeFarm.area_acres} acres plot near main borewell road`}
                    className="mt-1 w-full px-3 py-2 text-sm bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md text-[#27332A] dark:text-[#F0F4F0]"
                  />
                </label>

                {/* Total Estimator */}
                <div className="p-4 rounded-md bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] flex items-center justify-between">
                  <div>
                    <div className="text-xs font-semibold text-[#27332A] dark:text-[#F0F4F0]">
                      Estimated Rental Total
                    </div>
                    <div className="text-[11px] text-[#778477] dark:text-[#96A596]">
                      Demo estimate · Settle directly with owner
                    </div>
                  </div>
                  <div className="font-mono text-2xl font-bold text-[#245B36] dark:text-[#89C474] tabular-nums">
                    ₹{estimatedTotal.toLocaleString('en-IN')}
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setSelectedItem(null)}
                    className="px-4 py-2 text-xs font-medium rounded-md border border-[#E2E6DC] dark:border-[#2A382E] text-[#27332A] dark:text-[#EDF2ED]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 text-sm font-semibold rounded-md bg-[#245B36] text-white hover:bg-[#1D4A2C] transition-colors"
                  >
                    Send Rental Request
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* List Your Equipment Modal */}
      {listModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#0F1511]/70 flex items-center justify-center p-4">
          <form
            onSubmit={handleListEquipment}
            className="bg-white dark:bg-[#161E19] border border-[#E2E6DC] dark:border-[#2A382E] rounded-lg max-w-xl w-full max-h-[90vh] overflow-y-auto shadow-2xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#E2E6DC] dark:border-[#26332A]">
              <div>
                <h3 className="font-display text-lg font-bold text-[#27332A] dark:text-[#F0F4F0]">
                  List Your Machinery for Rent
                </h3>
                <p className="text-xs text-[#778477] dark:text-[#96A596]">
                  Support fellow farmers locally by sharing idle tractors, tillers, or sprayers.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setListModalOpen(false)}
                className="p-2 text-[#778477] hover:text-[#27332A]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block sm:col-span-2">
                <span className="text-xs font-medium text-[#778477]">Equipment Name / Model</span>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g., Swaraj 744 FE Tractor (48 HP)"
                  className="mt-1 w-full px-3 py-2 text-sm bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md text-[#27332A] dark:text-[#F0F4F0]"
                />
              </label>

              <label className="block">
                <span className="text-xs font-medium text-[#778477]">Category</span>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as EquipmentCategory)}
                  className="mt-1 w-full px-3 py-2 text-sm bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md text-[#27332A] dark:text-[#F0F4F0]"
                >
                  {(Object.keys(EQUIPMENT_CATEGORY_LABELS) as EquipmentCategory[]).map((cat) => (
                    <option key={cat} value={cat}>
                      {EQUIPMENT_CATEGORY_LABELS[cat].label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="text-xs font-medium text-[#778477]">District</span>
                <input
                  type="text"
                  required
                  value={newDistrict}
                  onChange={(e) => setNewDistrict(e.target.value)}
                  className="mt-1 w-full px-3 py-2 text-sm bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md text-[#27332A] dark:text-[#F0F4F0]"
                />
              </label>

              <label className="block sm:col-span-2">
                <span className="text-xs font-medium text-[#778477]">Town / Village</span>
                <input
                  type="text"
                  required
                  value={newTown}
                  onChange={(e) => setNewTown(e.target.value)}
                  placeholder="e.g., Nambiyur, Anthiyur, Melur"
                  className="mt-1 w-full px-3 py-2 text-sm bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md text-[#27332A] dark:text-[#F0F4F0]"
                />
              </label>

              <label className="block">
                <span className="text-xs font-medium text-[#778477]">Hourly Rate (₹)</span>
                <input
                  type="number"
                  min={100}
                  value={newHourly}
                  onChange={(e) => setNewHourly(Number(e.target.value))}
                  className="mt-1 w-full px-3 py-2 text-sm font-mono bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md text-[#27332A] dark:text-[#F0F4F0]"
                />
              </label>

              <label className="block">
                <span className="text-xs font-medium text-[#778477]">Daily Rate (₹)</span>
                <input
                  type="number"
                  min={500}
                  value={newDaily}
                  onChange={(e) => setNewDaily(Number(e.target.value))}
                  className="mt-1 w-full px-3 py-2 text-sm font-mono bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md text-[#27332A] dark:text-[#F0F4F0]"
                />
              </label>

              <label className="block sm:col-span-2">
                <span className="text-xs font-medium text-[#778477]">Key Specs (comma separated)</span>
                <input
                  type="text"
                  value={newSpecs}
                  onChange={(e) => setNewSpecs(e.target.value)}
                  className="mt-1 w-full px-3 py-2 text-sm bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md text-[#27332A] dark:text-[#F0F4F0]"
                />
              </label>

              <div className="sm:col-span-2 space-y-1.5">
                <span className="text-xs font-medium text-[#778477]">Suitable Crop Stages</span>
                <div className="flex flex-wrap gap-1.5">
                  {(Object.keys(CROP_STAGES_META) as CropStageId[]).map((sId) => {
                    const active = newStages.includes(sId);
                    return (
                      <button
                        key={sId}
                        type="button"
                        onClick={() =>
                          setNewStages((prev) =>
                            prev.includes(sId)
                              ? prev.filter((x) => x !== sId)
                              : [...prev, sId]
                          )
                        }
                        className={`px-2.5 py-1 text-xs rounded-full border ${
                          active
                            ? 'bg-[#245B36] text-white border-[#245B36]'
                            : 'bg-[#F7F8F3] dark:bg-[#1B251E] border-[#E2E6DC] dark:border-[#2A382E] text-[#27332A] dark:text-[#D5DFD5]'
                        }`}
                      >
                        {CROP_STAGES_META[sId].label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="sm:col-span-2 inline-flex items-center gap-2 text-xs text-[#27332A] dark:text-[#EDF2ED] cursor-pointer">
                <input
                  type="checkbox"
                  checked={newOperatorIncluded}
                  onChange={(e) => setNewOperatorIncluded(e.target.checked)}
                  className="accent-[#245B36] w-4 h-4"
                />
                <span>Operator included in rental rate</span>
              </label>

              <label className="block sm:col-span-2">
                <span className="text-xs font-medium text-[#778477]">Description</span>
                <textarea
                  rows={2}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Condition, ideal soil/crops, pickup notes..."
                  className="mt-1 w-full px-3 py-2 text-sm bg-[#F7F8F3] dark:bg-[#1B251E] border border-[#E2E6DC] dark:border-[#2A382E] rounded-md text-[#27332A] dark:text-[#F0F4F0]"
                />
              </label>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setListModalOpen(false)}
                className="px-4 py-2 text-xs font-medium rounded-md border border-[#E2E6DC] dark:border-[#2A382E] text-[#27332A] dark:text-[#EDF2ED]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 text-sm font-semibold rounded-md bg-[#245B36] text-white hover:bg-[#1D4A2C]"
              >
                Publish Listing
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
