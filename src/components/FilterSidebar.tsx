import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  Flame,
  Heart,
  Plus,
  RotateCcw,
  Search,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  ALL_SPICE_RACK_ITEMS,
  BASIC_SPICE_RACK_ITEMS,
  DEFAULT_PANTRY_STAPLES,
  SPICE_RACK_GROUPS,
} from '../config';
import { useLongPressHandlers } from '../hooks/useLongPress';
import {
  CustomSpiceItem,
  CustomSpiceKind,
  EraFilter,
  MatchMode,
  PersonalFilter,
  SourceInfo,
} from '../types';
import { VISUAL_PANTRY_TILES } from '../utils/iconMapper';
import { PepperIcon, ServePlateIcon } from './KitchenIcons';

export interface CategoryOption {
  name: string;
  count: number;
}

interface FilterSidebarProps {
  eraFilter: EraFilter;
  onEraFilterChange: (era: EraFilter) => void;
  eraCounts: {
    all: number;
    modern_pdf: number;
    vintage_gutenberg: number;
  };
  searchQuery: string;
  onSearchQueryChange: (q: string) => void;
  onHandIngredients: string[];
  requiredIngredients: string[];
  onAddIngredient: (term: string) => void;
  onRemoveIngredient: (term: string) => void;
  onToggleRequiredIngredient: (term: string) => void;
  onClearIngredients: () => void;
  matchMode: MatchMode;
  onMatchModeChange: (mode: MatchMode) => void;
  pantryEnabled: boolean;
  onPantryEnabledChange: (enabled: boolean) => void;
  enabledStaples: string[];
  onToggleStaple: (staple: string) => void;
  onSetAllStaples: (staples: string[]) => void;
  ownedSpices: string[];
  onToggleSpice: (spice: string) => void;
  onSetOwnedSpices: (spices: string[]) => void;
  customSpices: CustomSpiceItem[];
  onAddCustomSpice: (item: CustomSpiceItem) => void;
  onRemoveCustomSpice: (name: string) => void;
  onOpenSpiceScanner: () => void;
  categoryFilter: string;
  onCategoryFilterChange: (cat: string) => void;
  categoryOptions: CategoryOption[];
  techniqueFilter: string;
  onTechniqueFilterChange: (tech: string) => void;
  techniqueOptions: CategoryOption[];
  sourceFilter: string;
  onSourceFilterChange: (src: string) => void;
  sourceOptions: SourceInfo[];
  personalFilter: PersonalFilter;
  onPersonalFilterChange: (val: PersonalFilter) => void;
  personalCounts: {
    favorites: number;
    wantToCook: number;
    cooked: number;
  };
  hasActiveFilters: boolean;
  onResetFilters: () => void;
  resultCount: number;
  onExportPersonalData: () => void;
  onImportPersonalData: () => void;
  onViewResultsMobile?: () => void;
}

const VISUAL_TILE_TERMS = new Set(
  VISUAL_PANTRY_TILES.map((t) => t.term.toLowerCase()),
);

export const FilterSidebar: React.FC<FilterSidebarProps> = ({
  eraFilter,
  onEraFilterChange,
  eraCounts,
  searchQuery,
  onSearchQueryChange,
  onHandIngredients,
  requiredIngredients,
  onAddIngredient,
  onRemoveIngredient,
  onToggleRequiredIngredient,
  onClearIngredients,
  matchMode,
  onMatchModeChange,
  pantryEnabled,
  onPantryEnabledChange,
  enabledStaples,
  onToggleStaple,
  onSetAllStaples,
  ownedSpices,
  onToggleSpice,
  onSetOwnedSpices,
  customSpices,
  onAddCustomSpice,
  onRemoveCustomSpice,
  onOpenSpiceScanner,
  categoryFilter,
  onCategoryFilterChange,
  categoryOptions,
  techniqueFilter,
  onTechniqueFilterChange,
  techniqueOptions,
  sourceFilter,
  onSourceFilterChange,
  sourceOptions,
  personalFilter,
  onPersonalFilterChange,
  personalCounts,
  hasActiveFilters,
  onResetFilters,
  resultCount,
  onExportPersonalData,
  onImportPersonalData,
  onViewResultsMobile,
}) => {
  const [ingredientDraft, setIngredientDraft] = useState('');
  const [staplesOpen, setStaplesOpen] = useState(false);
  const [spiceRackOpen, setSpiceRackOpen] = useState(false);
  const [spiceSearch, setSpiceSearch] = useState('');
  const [customSpiceDraft, setCustomSpiceDraft] = useState('');
  const [customSpiceKind, setCustomSpiceKind] =
    useState<CustomSpiceKind>('spice');
  const [backupOpen, setBackupOpen] = useState(false);

  const { getHandlers: getLongPressHandlers, pressingKey } =
    useLongPressHandlers();
  const onHandLowerSet = new Set(onHandIngredients.map((i) => i.toLowerCase()));
  const requiredLowerSet = new Set(
    requiredIngredients.map((i) => i.toLowerCase()),
  );
  const enabledStaplesSet = new Set(enabledStaples);
  const ownedSpicesSet = useMemo(() => new Set(ownedSpices), [ownedSpices]);

  const customOnHand = onHandIngredients.filter(
    (item) => !VISUAL_TILE_TERMS.has(item.toLowerCase()),
  );

  const filteredSpiceGroups = useMemo(() => {
    const q = spiceSearch.trim().toLowerCase();
    if (!q) return SPICE_RACK_GROUPS;
    const qFold = q.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return SPICE_RACK_GROUPS.map((group) => ({
      ...group,
      spices: group.spices.filter((s) => {
        const sLower = s.toLowerCase();
        const sFold = sLower.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        return (
          sLower.includes(q) ||
          sFold.includes(qFold) ||
          group.label.toLowerCase().includes(q)
        );
      }),
    })).filter((g) => g.spices.length > 0);
  }, [spiceSearch]);

  const filteredCustomSpices = useMemo(() => {
    const q = spiceSearch.trim().toLowerCase();
    if (!q) return customSpices;
    const qFold = q.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return customSpices.filter((item) => {
      const lower = item.name.toLowerCase();
      const fold = lower.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      return (
        lower.includes(q) ||
        fold.includes(qFold) ||
        item.kind.includes(q) ||
        'custom'.includes(q)
      );
    });
  }, [customSpices, spiceSearch]);

  const totalRackCatalogCount = ALL_SPICE_RACK_ITEMS.length + customSpices.length;

  const handleCustomSpiceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = customSpiceDraft.trim().toLowerCase().replace(/\s+/g, ' ');
    if (!cleaned) return;
    onAddCustomSpice({ name: cleaned, kind: customSpiceKind });
    setCustomSpiceDraft('');
  };

  const handleIngredientSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parts = ingredientDraft
      .split(',')
      .map((p) => p.trim())
      .filter(Boolean);
    if (parts.length === 0) return;
    for (const part of parts) {
      onAddIngredient(part);
    }
    setIngredientDraft('');
  };

  return (
    <div className="flex flex-col h-full w-full min-h-0 min-w-0 overflow-hidden bg-[#F4F7F3] text-[#152B1F]">
      <div className="flex-1 min-h-0 min-w-0 overflow-y-auto overflow-x-hidden cookbook-scroll p-4 space-y-5">
        {/* Era Segmented Control */}
        <section aria-label="Collection era">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-[#3D594A]">Collection</span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={onResetFilters}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4B34] hover:text-[#143525] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Reset all
              </button>
            )}
          </div>
          <div
            role="group"
            aria-label="Filter by era"
            className="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-[#E5EEE8] border border-[#D4E2D9]"
          >
            {(
              [
                { key: 'all', label: 'All', count: eraCounts.all },
                { key: 'modern_pdf', label: 'Modern', count: eraCounts.modern_pdf },
                {
                  key: 'vintage_gutenberg',
                  label: 'Vintage',
                  count: eraCounts.vintage_gutenberg,
                },
              ] as const
            ).map((item) => {
              const active = eraFilter === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => onEraFilterChange(item.key)}
                  className={`min-h-[44px] px-2 py-1.5 rounded-xl text-center transition-colors cursor-pointer flex flex-col items-center justify-center ${
                    active
                      ? 'bg-[#1D4B34] text-white shadow-xs'
                      : 'text-[#395546] hover:text-[#152B1F] hover:bg-white/60'
                  }`}
                >
                  <span className="text-xs font-semibold whitespace-nowrap leading-tight">
                    {item.label}
                  </span>
                  <span
                    className={`text-[11px] tabular-nums mt-0.5 ${
                      active ? 'text-[#DCECE3]' : 'text-[#667F71]'
                    }`}
                  >
                    {item.count.toLocaleString()}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Pill Keyword Search */}
        <section aria-label="Keyword search">
          <div className="relative">
            <Search
              className="w-4 h-4 text-[#5F796A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="cookbook-search"
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchQueryChange(e.target.value)}
              placeholder="Search recipes, chiles, techniques..."
              aria-label="Search recipes"
              autoComplete="off"
              className="w-full min-h-[44px] pl-10 pr-10 py-2.5 rounded-full bg-white border border-[#D4E2D9] text-sm text-[#152B1F] placeholder:text-[#789082] focus:border-[#1D4B34] focus:outline-none transition-colors shadow-2xs"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchQueryChange('')}
                aria-label="Clear search"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-full text-[#607A6B] hover:text-[#152B1F] hover:bg-[#ECF3EE] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </section>

        {/* Visual Icon Pantry Picker ("What's in my kitchen?") */}
        <section aria-label="Visual ingredient matcher" className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-[#152B1F]">
                What&apos;s in my kitchen?
              </h2>
              <p className="text-[11px] text-[#5B7466]">
                Tap what you have · Hold any item to require it
              </p>
            </div>
            {onHandIngredients.length > 0 && (
              <button
                type="button"
                onClick={onClearIngredients}
                className="text-xs font-semibold text-[#1D4B34] hover:underline whitespace-nowrap shrink-0 cursor-pointer tabular-nums"
              >
                Clear ({onHandIngredients.length})
              </button>
            )}
          </div>

          {/* Tappable Soft-Botanical Visual Icon Grid (Tap = Have, Long-Press = Required) */}
          <div className="grid grid-cols-4 gap-2">
            {VISUAL_PANTRY_TILES.map(({ term, label, tint, Icon }) => {
              const lower = term.toLowerCase();
              const tileKey = `tile:${lower}`;
              const isHolding = pressingKey === tileKey;
              const required = requiredLowerSet.has(lower);
              const selected = required || onHandLowerSet.has(lower);
              const pressHandlers = getLongPressHandlers(
                tileKey,
                () =>
                  selected ? onRemoveIngredient(term) : onAddIngredient(term),
                () => onToggleRequiredIngredient(term),
              );

              return (
                <button
                  key={term}
                  type="button"
                  {...pressHandlers}
                  aria-pressed={selected}
                  title={
                    required
                      ? `${label} (Required in recipe — hold to make optional, tap to remove)`
                      : selected
                        ? `${label} (On hand — hold to require in recipe, tap to remove)`
                        : `${label} (Tap to add, hold to require in recipe)`
                  }
                  className={`relative min-h-[76px] p-1.5 rounded-2xl border flex flex-col items-center justify-center gap-1 transition-all cursor-pointer select-none touch-manipulation [-webkit-touch-callout:none] ${
                    isHolding ? 'scale-95 ring-2 ring-[#D99B26]' : ''
                  } ${
                    required
                      ? 'bg-[#FEF3D6] border-[#D99B26] ring-1 ring-[#D99B26]/45 text-[#6F4204] shadow-xs'
                      : selected
                        ? 'bg-[#DCF3E5] border-[#1D4B34] text-[#143B28] shadow-xs'
                        : `${tint} border-[#DCE6DF] text-[#223D2F] hover:border-[#9AB7A6]`
                  }`}
                >
                  {isHolding && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-1.5 bottom-1 h-1 rounded-full bg-[#D99B26]/25 overflow-hidden"
                    >
                      <span className="block h-full w-full bg-[#D99B26] animate-hold-fill" />
                    </span>
                  )}
                  {required && (
                    <span
                      aria-hidden="true"
                      className="absolute top-1 right-1.5 text-[8.5px] font-bold uppercase tracking-wider text-[#9A5B06] leading-none"
                    >
                      Must
                    </span>
                  )}
                  <Icon className="w-6 h-6" strokeWidth={1.25} />
                  <span className="text-[10px] font-semibold leading-none truncate max-w-full px-0.5">
                    {label}
                  </span>
                  <span
                    aria-hidden="true"
                    className={`absolute -bottom-1 -right-1 w-4.5 h-4.5 rounded-full flex items-center justify-center border ${
                      required
                        ? 'bg-[#C98A1A] border-[#C98A1A] text-white'
                        : selected
                          ? 'bg-[#1D4B34] border-[#1D4B34] text-white'
                          : 'bg-white border-[#CBDAD0] text-[#1D4B34]'
                    }`}
                  >
                    {required ? (
                      <Star className="w-2.5 h-2.5 fill-white" />
                    ) : selected ? (
                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                    ) : (
                      <Plus className="w-2.5 h-2.5 stroke-[2.5]" />
                    )}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Active Required Ingredients Strip */}
          {requiredIngredients.length > 0 && (
            <div className="rounded-xl px-2.5 py-2 bg-[#FEF6E2] border border-[#E5C175] space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#7D4C05]">
                  <Star className="w-3 h-3 fill-[#C98A1A] text-[#C98A1A]" aria-hidden="true" />
                  Required in recipe ({requiredIngredients.length})
                </span>
                <span className="text-[10px] text-[#8E621C]">
                  Tap to make optional
                </span>
              </div>
              <div className="flex flex-wrap gap-1">
                {requiredIngredients.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => onToggleRequiredIngredient(item)}
                    title={`Make ${item} optional (keep on hand)`}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white border border-[#DFAA42] text-[11px] font-semibold text-[#6F4204] hover:bg-[#FDEBC1] transition-colors cursor-pointer capitalize"
                  >
                    <span>{item}</span>
                    <X className="w-3 h-3 text-[#B37516]" aria-hidden="true" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Optional text input for any ingredient beyond the 20 visual tiles */}
          <form onSubmit={handleIngredientSubmit} className="flex gap-2 pt-0.5">
            <input
              type="text"
              value={ingredientDraft}
              onChange={(e) => setIngredientDraft(e.target.value)}
              placeholder="Other ingredient (e.g. guajillo, spinach)"
              aria-label="Add custom ingredient on hand"
              autoComplete="off"
              className="flex-1 min-w-0 min-h-[42px] px-3.5 py-2 rounded-full bg-white border border-[#D4E2D9] text-xs sm:text-sm text-[#152B1F] placeholder:text-[#789082] focus:border-[#1D4B34] focus:outline-none transition-colors"
            />
            <button
              type="submit"
              className="min-h-[42px] px-4 rounded-full bg-[#1D4B34] hover:bg-[#163A27] text-white font-semibold text-xs sm:text-sm inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              Add
            </button>
          </form>

          {/* Removable chips for custom typed ingredients (Hold or click star to require) */}
          {customOnHand.length > 0 && (
            <div
              className="flex flex-wrap gap-1.5"
              role="list"
              aria-label="Custom ingredients on hand"
            >
              {customOnHand.map((item) => {
                const isReq = requiredLowerSet.has(item.toLowerCase());
                const chipPress = getLongPressHandlers(
                  `chip:${item.toLowerCase()}`,
                  () => onToggleRequiredIngredient(item),
                  () => onToggleRequiredIngredient(item),
                );
                return (
                  <div
                    key={item}
                    role="listitem"
                    className={`min-h-[34px] inline-flex items-center rounded-full border text-xs font-semibold transition-colors select-none touch-manipulation [-webkit-touch-callout:none] ${
                      isReq
                        ? 'bg-[#FEF3D6] border-[#D99B26] text-[#6F4204]'
                        : 'bg-[#DCF3E5] border-[#1D4B34]/45 text-[#143B28]'
                    }`}
                  >
                    <button
                      type="button"
                      {...chipPress}
                      title={
                        isReq
                          ? `${item} is required — tap or hold to make optional`
                          : `Tap or hold to require ${item} in recipe`
                      }
                      className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 cursor-pointer"
                    >
                      <Star
                        className={`w-3.5 h-3.5 shrink-0 ${
                          isReq
                            ? 'fill-[#C98A1A] text-[#C98A1A]'
                            : 'text-[#4B705D]'
                        }`}
                        aria-hidden="true"
                      />
                      <span>{item}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveIngredient(item)}
                      aria-label={`Remove ${item}`}
                      title={`Remove ${item}`}
                      className="flex h-7 w-7 items-center justify-center rounded-full hover:bg-black/5 pr-0.5 cursor-pointer"
                    >
                      <X
                        className={`w-3.5 h-3.5 ${
                          isReq ? 'text-[#9A5B06]' : 'text-[#1D4B34]'
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* Extensive Collapsible Spice & Chile Rack (right next to kitchen ingredients, collapsed by default) */}
          <div className="rounded-2xl bg-white border border-[#DCE6DF] overflow-hidden">
            <div className="flex items-center gap-1 pr-2">
              <button
                type="button"
                onClick={() => setSpiceRackOpen((prev) => !prev)}
                aria-expanded={spiceRackOpen}
                className="flex-1 min-w-0 min-h-[50px] pl-3 pr-2 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-[#F5F9F6] transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-7 h-7 rounded-xl bg-[#F6ECE8] text-[#9A421D] flex items-center justify-center shrink-0">
                    <PepperIcon className="w-4.5 h-4.5" strokeWidth={1.35} />
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#152B1F] leading-tight">
                      Spice &amp; Chile Rack
                    </div>
                    <div className="text-[10.5px] text-[#617A6C] truncate">
                      Herbs, global spices, Mexican &amp; Asian chiles
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <span className="text-xs font-bold text-[#1D4B34] tabular-nums">
                    {ownedSpices.length}/{totalRackCatalogCount}
                  </span>
                  {spiceRackOpen ? (
                    <ChevronUp className="w-4 h-4 text-[#5B7466]" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-[#5B7466]" />
                  )}
                </div>
              </button>

              <button
                type="button"
                onClick={onOpenSpiceScanner}
                title="Scan spice cabinet or pepper photos"
                aria-label="Scan spices and peppers from photos"
                className="min-h-[36px] px-2.5 rounded-xl bg-[#EAF6EF] hover:bg-[#DCF3E5] border border-[#C3DFCE] text-[11px] font-bold text-[#1D4B34] inline-flex items-center gap-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Scan</span>
              </button>
            </div>

            {spiceRackOpen && (
              <div className="px-3 pb-3 pt-2.5 border-t border-[#E6EEE9] space-y-3">
                <div className="flex items-center justify-between gap-2 text-[11px] text-[#5B7466]">
                  <span>Check what&apos;s in your rack</span>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onSetOwnedSpices([...BASIC_SPICE_RACK_ITEMS])}
                      className="text-[#1D4B34] hover:underline font-semibold cursor-pointer"
                    >
                      Basics
                    </button>
                    <span aria-hidden="true">·</span>
                    <button
                      type="button"
                      onClick={() =>
                        onSetOwnedSpices([
                          ...ALL_SPICE_RACK_ITEMS,
                          ...customSpices.map((c) => c.name),
                        ])
                      }
                      className="text-[#1D4B34] hover:underline font-semibold cursor-pointer"
                    >
                      All
                    </button>
                    <span aria-hidden="true">·</span>
                    <button
                      type="button"
                      onClick={() => onSetOwnedSpices([])}
                      className="text-[#5B7466] hover:text-[#152B1F] font-semibold cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>
                </div>

                {/* Quick search inside the extensive spice & chile rack */}
                <div className="relative">
                  <Search
                    className="w-3.5 h-3.5 text-[#668071] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={spiceSearch}
                    onChange={(e) => setSpiceSearch(e.target.value)}
                    placeholder="Find spice or chile (e.g. guajillo, gochugaru)..."
                    aria-label="Filter spice and chile rack"
                    className="w-full min-h-[36px] pl-8 pr-8 py-1.5 rounded-full bg-[#F6F9F6] border border-[#D4E2D9] text-xs text-[#152B1F] placeholder:text-[#789082] focus:border-[#1D4B34] focus:bg-white focus:outline-none"
                  />
                  {spiceSearch && (
                    <button
                      type="button"
                      onClick={() => setSpiceSearch('')}
                      aria-label="Clear spice search"
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full flex items-center justify-center text-[#607A6B] hover:bg-[#E7F0EA] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="max-h-[300px] overflow-y-auto cookbook-scroll pr-1 space-y-3">
                  {/* My Custom Spices & Peppers (added via Photo Scan or manually) */}
                  {filteredCustomSpices.length > 0 && (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-[#1D4B34]">
                          My Custom Spices &amp; Peppers
                        </span>
                        <span className="text-[10px] text-[#758C7F] tabular-nums">
                          {
                            filteredCustomSpices.filter((c) =>
                              ownedSpicesSet.has(c.name),
                            ).length
                          }
                          /{filteredCustomSpices.length}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        {filteredCustomSpices.map((custom) => {
                          const checked = ownedSpicesSet.has(custom.name);
                          return (
                            <div
                              key={custom.name}
                              className={`min-h-[34px] rounded-xl flex items-center border transition-colors ${
                                checked
                                  ? custom.kind === 'pepper'
                                    ? 'bg-[#FDF4F0] border-[#D98E6C] text-[#5B250F]'
                                    : 'bg-[#EAF6EF] border-[#9ECBAE] text-[#173A28]'
                                  : 'bg-[#F8FAF8] border-[#E2EAE4] text-[#5E7668]'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => onToggleSpice(custom.name)}
                                aria-pressed={checked}
                                className="flex-1 min-w-0 pl-2 pr-1 py-1 text-left text-[11.5px] flex items-center gap-1.5 cursor-pointer"
                              >
                                <span
                                  aria-hidden="true"
                                  className={`w-3.5 h-3.5 rounded border flex items-center justify-center shrink-0 ${
                                    checked
                                      ? custom.kind === 'pepper'
                                        ? 'bg-[#C25423] border-[#C25423] text-white'
                                        : 'bg-[#1D4B34] border-[#1D4B34] text-white'
                                      : 'border-[#B8CABE]'
                                  }`}
                                >
                                  {checked && (
                                    <Check className="w-2.5 h-2.5 stroke-[3]" />
                                  )}
                                </span>
                                {custom.kind === 'pepper' && (
                                  <Flame
                                    className="w-3 h-3 text-[#C25423] shrink-0"
                                    aria-hidden="true"
                                  />
                                )}
                                <span
                                  className={`truncate capitalize ${
                                    checked ? 'font-semibold' : ''
                                  }`}
                                >
                                  {custom.name}
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={() => onRemoveCustomSpice(custom.name)}
                                aria-label={`Delete custom ${custom.kind} ${custom.name}`}
                                title={`Remove ${custom.name} from custom rack`}
                                className="w-6 h-7 flex items-center justify-center text-[#789082] hover:text-[#9A421D] shrink-0 cursor-pointer"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {filteredSpiceGroups.length === 0 &&
                  filteredCustomSpices.length === 0 ? (
                    <p className="text-xs text-[#6B8275] py-3 text-center">
                      No spices or chiles match &ldquo;{spiceSearch}&rdquo;.
                    </p>
                  ) : (
                    filteredSpiceGroups.map((group) => (
                      <div key={group.id} className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-bold text-[#3A5647] flex items-center gap-1">
                            {(group.id === 'heat' ||
                              group.id === 'mexican_chiles' ||
                              group.id === 'asian_chiles') && (
                              <Flame
                                className="w-3 h-3 text-[#C25423]"
                                aria-hidden="true"
                              />
                            )}
                            {group.label}
                          </span>
                          <span className="text-[10px] text-[#758C7F] tabular-nums">
                            {
                              group.spices.filter((s) => ownedSpicesSet.has(s))
                                .length
                            }
                            /{group.spices.length}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          {group.spices.map((spice) => {
                            const checked = ownedSpicesSet.has(spice);
                            return (
                              <button
                                key={spice}
                                type="button"
                                onClick={() => onToggleSpice(spice)}
                                aria-pressed={checked}
                                className={`min-h-[34px] px-2 py-1 rounded-xl text-left text-[11.5px] flex items-center gap-1.5 border transition-colors cursor-pointer ${
                                  checked
                                    ? 'bg-[#EAF6EF] border-[#9ECBAE] text-[#173A28] font-semibold'
                                    : 'bg-[#F8FAF8] border-[#E2EAE4] text-[#5E7668] hover:text-[#233E30]'
                                }`}
                              >
                                <span
                                  aria-hidden="true"
                                  className={`w-3.5 h-3.5 rounded border flex items-center justify-center shrink-0 ${
                                    checked
                                      ? 'bg-[#1D4B34] border-[#1D4B34] text-white'
                                      : 'border-[#B8CABE]'
                                  }`}
                                >
                                  {checked && (
                                    <Check className="w-2.5 h-2.5 stroke-[3]" />
                                  )}
                                </span>
                                <span className="truncate capitalize">
                                  {spice}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))
                  )}
                </div>

                {/* Inline Add Custom Spice or Pepper */}
                <form
                  onSubmit={handleCustomSpiceSubmit}
                  className="pt-2 border-t border-[#E6EEE9] space-y-1.5"
                >
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={customSpiceDraft}
                      onChange={(e) => setCustomSpiceDraft(e.target.value)}
                      placeholder="Add custom spice or pepper..."
                      aria-label="Add custom spice or pepper to rack"
                      autoComplete="off"
                      className="flex-1 min-w-0 min-h-[34px] px-3 rounded-full bg-[#F6F9F6] border border-[#D4E2D9] text-xs text-[#152B1F] placeholder:text-[#789082] focus:border-[#1D4B34] focus:bg-white focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setCustomSpiceKind((prev) =>
                          prev === 'spice' ? 'pepper' : 'spice',
                        )
                      }
                      title="Toggle between Spice and Pepper"
                      className={`min-h-[34px] px-2.5 rounded-full border text-[11px] font-semibold inline-flex items-center gap-1 shrink-0 cursor-pointer ${
                        customSpiceKind === 'pepper'
                          ? 'bg-[#FDF4F0] border-[#D98E6C] text-[#9A421D]'
                          : 'bg-white border-[#CFE0D5] text-[#1D4B34]'
                      }`}
                    >
                      {customSpiceKind === 'pepper' && (
                        <Flame className="w-3 h-3 text-[#C25423]" aria-hidden="true" />
                      )}
                      {customSpiceKind === 'pepper' ? 'Pepper' : 'Spice'}
                    </button>
                    <button
                      type="submit"
                      disabled={!customSpiceDraft.trim()}
                      aria-label="Add custom item to rack"
                      className="min-h-[34px] px-2.5 rounded-full bg-[#1D4B34] hover:bg-[#163A27] disabled:opacity-40 text-white text-xs font-semibold inline-flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>

          {/* Pantry Staples Toggle & Collapsible Panel (below Spice & Chile Rack) */}
          <div className="rounded-2xl bg-white border border-[#DCE6DF] p-3">
            <div className="flex items-center justify-between gap-2">
              <label className="flex items-center gap-2.5 min-h-[38px] cursor-pointer flex-1 select-none">
                <input
                  type="checkbox"
                  checked={pantryEnabled}
                  onChange={(e) => onPantryEnabledChange(e.target.checked)}
                  className="sr-only"
                />
                <span
                  aria-hidden="true"
                  className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                    pantryEnabled
                      ? 'bg-[#1D4B34] border-[#1D4B34] text-white'
                      : 'bg-[#F4F7F3] border-[#B9CBBF]'
                  }`}
                >
                  {pantryEnabled && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                </span>
                <span className="text-xs font-semibold text-[#1D3628] leading-snug">
                  Assume pantry staples on hand
                </span>
              </label>

              <button
                type="button"
                onClick={() => setStaplesOpen((prev) => !prev)}
                aria-expanded={staplesOpen}
                aria-label="Customize pantry staples"
                className="min-h-[38px] px-2.5 rounded-xl text-xs font-semibold text-[#4B6658] hover:text-[#152B1F] hover:bg-[#EDF3EE] inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span className="tabular-nums">
                  {enabledStaples.length}/{DEFAULT_PANTRY_STAPLES.length}
                </span>
                {staplesOpen ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>
            </div>

            {staplesOpen && (
              <div className="mt-3 pt-3 border-t border-[#E6EEE9] space-y-2.5">
                <div className="flex items-center justify-between text-[11px] text-[#5B7466]">
                  <span>Staples assumed on hand</span>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onSetAllStaples([...DEFAULT_PANTRY_STAPLES])}
                      className="text-[#1D4B34] hover:underline font-semibold cursor-pointer"
                    >
                      All
                    </button>
                    <span aria-hidden="true">·</span>
                    <button
                      type="button"
                      onClick={() => onSetAllStaples([])}
                      className="text-[#5B7466] hover:text-[#152B1F] font-semibold cursor-pointer"
                    >
                      None
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {DEFAULT_PANTRY_STAPLES.map((staple) => {
                    const checked = enabledStaplesSet.has(staple);
                    return (
                      <button
                        key={staple}
                        type="button"
                        onClick={() => onToggleStaple(staple)}
                        className={`min-h-[36px] px-2.5 py-1.5 rounded-xl text-left text-xs flex items-center gap-2 border transition-colors cursor-pointer ${
                          checked
                            ? 'bg-[#EAF6EF] border-[#9ECBAE] text-[#173A28] font-medium'
                            : 'bg-[#F8FAF8] border-[#E2EAE4] text-[#6E8578] hover:text-[#2F4A3B]'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className={`w-3.5 h-3.5 rounded border flex items-center justify-center shrink-0 ${
                            checked
                              ? 'bg-[#1D4B34] border-[#1D4B34] text-white'
                              : 'border-[#B8CABE]'
                          }`}
                        >
                          {checked && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                        </span>
                        <span className="truncate">{staple}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Match Mode Segmented Control */}
          <div className="pt-1 space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#3D594A]">Match Mode</span>
              {onHandIngredients.length === 0 && (
                <span className="text-[11px] text-[#6D8577]">
                  Tap an icon above first
                </span>
              )}
            </div>
            <div
              role="group"
              aria-label="Ingredient match mode"
              className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-[#E5EEE8] border border-[#D4E2D9]"
            >
              {(
                [
                  { key: 'all', label: 'Any Match' },
                  { key: 'require_all', label: 'Require All' },
                  { key: 'exact', label: 'Exact Pantry' },
                  { key: 'missing_1_2', label: 'Missing 1–2' },
                ] as const
              ).map((m) => {
                const active = matchMode === m.key;
                return (
                  <button
                    key={m.key}
                    type="button"
                    onClick={() => onMatchModeChange(m.key)}
                    aria-pressed={active}
                    className={`min-h-[38px] px-2.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#1D4B34] text-white shadow-2xs'
                        : 'text-[#395546] hover:text-[#152B1F] hover:bg-white/60'
                    }`}
                  >
                    {m.key === 'require_all' && (
                      <Star
                        className={`w-3.5 h-3.5 shrink-0 ${
                          active ? 'fill-[#F5D380] text-[#F5D380]' : 'text-[#C98A1A]'
                        }`}
                        aria-hidden="true"
                      />
                    )}
                    {m.label}
                  </button>
                );
              })}
            </div>
            <p className="text-[11px] text-[#5B7466] leading-snug px-0.5">
              {matchMode === 'require_all'
                ? 'Every selected kitchen ingredient must appear in the recipe.'
                : matchMode === 'exact'
                  ? 'Every ingredient in the recipe is already in your kitchen & pantry.'
                  : matchMode === 'missing_1_2'
                    ? 'Recipes you can make with just 1–2 extra ingredients.'
                    : 'Ranks recipes that use any of your selected ingredients.'}
            </p>
          </div>
        </section>

        <hr className="border-[#DFE8E2]" />

        {/* My Personal Lists (All / Favorites / Want to Cook / Cooked) */}
        <section aria-label="My personal recipe lists" className="space-y-2">
          <span className="block text-xs font-bold text-[#3D594A]">
            My Lists
          </span>
          <div className="grid grid-cols-2 gap-1.5">
            {(
              [
                {
                  key: 'all',
                  label: 'All Recipes',
                  count: null,
                  Icon: ServePlateIcon,
                },
                {
                  key: 'favorites',
                  label: 'Favorites',
                  count: personalCounts.favorites,
                  Icon: Heart,
                },
                {
                  key: 'want_to_cook',
                  label: 'Want to Cook',
                  count: personalCounts.wantToCook,
                  Icon: Bookmark,
                },
                {
                  key: 'cooked',
                  label: 'Cooked',
                  count: personalCounts.cooked,
                  Icon: CheckCircle2,
                },
              ] as const
            ).map((item) => {
              const active = personalFilter === item.key;
              const Icon = item.Icon;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => onPersonalFilterChange(item.key)}
                  aria-pressed={active}
                  className={`min-h-[42px] px-3 py-2 rounded-2xl border text-xs font-semibold flex items-center justify-between gap-1.5 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#DCF3E5] border-[#1D4B34] text-[#143B28]'
                      : 'bg-white border-[#D4E2D9] text-[#264234] hover:border-[#9EB9AA]'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5 min-w-0 truncate">
                    <Icon
                      className={`w-3.5 h-3.5 shrink-0 ${
                        active ? 'text-[#1D4B34]' : 'text-[#5C7567]'
                      }`}
                      aria-hidden="true"
                    />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.count !== null && (
                    <span
                      className={`text-[11px] tabular-nums font-bold shrink-0 ${
                        active ? 'text-[#1D4B34]' : 'text-[#627B6D]'
                      }`}
                    >
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* Cooking Technique, Category & Source Dropdowns */}
        <section
          aria-label="Cooking technique, category, and source filters"
          className="space-y-3"
        >
          <div>
            <label
              htmlFor="technique-filter"
              className="block text-xs font-bold text-[#3D594A] mb-1.5"
            >
              Cooking Technique
            </label>
            <select
              id="technique-filter"
              value={techniqueFilter}
              onChange={(e) => onTechniqueFilterChange(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-2xl bg-white border border-[#D4E2D9] text-sm text-[#152B1F] focus:border-[#1D4B34] focus:outline-none cursor-pointer"
            >
              <option value="">
                All Techniques ({techniqueOptions.length})
              </option>
              {techniqueOptions.map((tech) => (
                <option key={tech.name} value={tech.name}>
                  {tech.name} ({tech.count.toLocaleString()})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="category-filter"
              className="block text-xs font-bold text-[#3D594A] mb-1.5"
            >
              Category
            </label>
            <select
              id="category-filter"
              value={categoryFilter}
              onChange={(e) => onCategoryFilterChange(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-2xl bg-white border border-[#D4E2D9] text-sm text-[#152B1F] focus:border-[#1D4B34] focus:outline-none cursor-pointer"
            >
              <option value="">All Categories ({categoryOptions.length})</option>
              {categoryOptions.map((cat) => (
                <option key={cat.name} value={cat.name}>
                  {cat.name} ({cat.count.toLocaleString()})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="source-filter"
              className="block text-xs font-bold text-[#3D594A] mb-1.5"
            >
              Book / Source
            </label>
            <select
              id="source-filter"
              value={sourceFilter}
              onChange={(e) => onSourceFilterChange(e.target.value)}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-2xl bg-white border border-[#D4E2D9] text-sm text-[#152B1F] focus:border-[#1D4B34] focus:outline-none cursor-pointer"
            >
              <option value="">All Sources ({sourceOptions.length})</option>
              {sourceOptions.map((src) => (
                <option key={src.source_title} value={src.source_title}>
                  {src.source_title} ({src.recipe_count.toLocaleString()})
                </option>
              ))}
            </select>
          </div>
        </section>

        {/* Quiet Collapsible Backup / Restore Device Data */}
        <section
          aria-label="Backup and restore device data"
          className="rounded-2xl bg-white/80 border border-[#DCE6DF] overflow-hidden"
        >
          <button
            type="button"
            onClick={() => setBackupOpen((prev) => !prev)}
            aria-expanded={backupOpen}
            className="w-full min-h-[42px] px-3.5 py-2 flex items-center justify-between text-xs font-semibold text-[#476455] hover:text-[#152B1F] cursor-pointer"
          >
            <span>Backup / Restore My Data</span>
            {backupOpen ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
          {backupOpen && (
            <div className="px-3.5 pb-3 pt-1 border-t border-[#E6EEE9] space-y-2">
              <p className="text-[11px] text-[#607A6B] leading-relaxed">
                Your favorites, want-to-cook list, cooked log, notes, and spice
                rack are saved locally on this device. Export a backup file to
                transfer them anytime.
              </p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onExportPersonalData}
                  className="min-h-[38px] px-3 rounded-xl bg-[#EEF5F0] hover:bg-[#DCF3E5] border border-[#CFE0D5] text-xs font-semibold text-[#1D4B34] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  Export
                </button>
                <button
                  type="button"
                  onClick={onImportPersonalData}
                  className="min-h-[38px] px-3 rounded-xl bg-white hover:bg-[#EEF5F0] border border-[#CFE0D5] text-xs font-semibold text-[#1D4B34] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  Restore
                </button>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Mobile convenience CTA at bottom of Kitchen tab */}
      {onViewResultsMobile && (
        <div className="md:hidden p-3 border-t border-[#DCE6DF] bg-[#F4F7F3]">
          <button
            type="button"
            onClick={onViewResultsMobile}
            className="w-full min-h-[46px] rounded-full bg-[#1D4B34] hover:bg-[#163A27] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-colors cursor-pointer tabular-nums shadow-xs"
          >
            <ServePlateIcon className="w-4 h-4" strokeWidth={1.6} />
            Show {resultCount.toLocaleString()}{' '}
            {resultCount === 1 ? 'Recipe' : 'Recipes'}
          </button>
        </div>
      )}
    </div>
  );
};
