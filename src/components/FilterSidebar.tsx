import React, { useState } from 'react';
import {
  Bookmark,
  Check,
  ChevronDown,
  ChevronUp,
  Plus,
  RotateCcw,
  Search,
  X,
} from 'lucide-react';
import { DEFAULT_PANTRY_STAPLES, QUICK_ADD_INGREDIENTS } from '../config';
import { EraFilter, MatchMode, SourceInfo } from '../types';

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
  onAddIngredient: (term: string) => void;
  onRemoveIngredient: (term: string) => void;
  onClearIngredients: () => void;
  matchMode: MatchMode;
  onMatchModeChange: (mode: MatchMode) => void;
  pantryEnabled: boolean;
  onPantryEnabledChange: (enabled: boolean) => void;
  enabledStaples: string[];
  onToggleStaple: (staple: string) => void;
  onSetAllStaples: (staples: string[]) => void;
  categoryFilter: string;
  onCategoryFilterChange: (cat: string) => void;
  categoryOptions: CategoryOption[];
  sourceFilter: string;
  onSourceFilterChange: (src: string) => void;
  sourceOptions: SourceInfo[];
  favoritesOnly: boolean;
  onFavoritesOnlyChange: (val: boolean) => void;
  favoritesCount: number;
  hasActiveFilters: boolean;
  onResetFilters: () => void;
  resultCount: number;
  onViewResultsMobile?: () => void;
}

export const FilterSidebar: React.FC<FilterSidebarProps> = ({
  eraFilter,
  onEraFilterChange,
  eraCounts,
  searchQuery,
  onSearchQueryChange,
  onHandIngredients,
  onAddIngredient,
  onRemoveIngredient,
  onClearIngredients,
  matchMode,
  onMatchModeChange,
  pantryEnabled,
  onPantryEnabledChange,
  enabledStaples,
  onToggleStaple,
  onSetAllStaples,
  categoryFilter,
  onCategoryFilterChange,
  categoryOptions,
  sourceFilter,
  onSourceFilterChange,
  sourceOptions,
  favoritesOnly,
  onFavoritesOnlyChange,
  favoritesCount,
  hasActiveFilters,
  onResetFilters,
  resultCount,
  onViewResultsMobile,
}) => {
  const [ingredientDraft, setIngredientDraft] = useState('');
  const [staplesOpen, setStaplesOpen] = useState(false);

  const onHandLowerSet = new Set(onHandIngredients.map((i) => i.toLowerCase()));
  const enabledStaplesSet = new Set(enabledStaples);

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
    <div className="flex flex-col h-full bg-[#10161e] text-[#f3f5f8]">
      <div className="flex-1 overflow-y-auto cookbook-scroll p-4 space-y-5">
        {/* Era Segmented Control */}
        <section aria-label="Collection era">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold text-[#9aa8ba]">Collection Era</span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={onResetFilters}
                className="inline-flex items-center gap-1 text-xs font-medium text-amber-400 hover:text-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                Reset all
              </button>
            )}
          </div>
          <div
            role="group"
            aria-label="Filter by era"
            className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#0b0f14] border border-[#232e3f]"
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
                  className={`min-h-[44px] px-2 py-1.5 rounded-lg text-center transition-colors cursor-pointer flex flex-col items-center justify-center ${
                    active
                      ? 'bg-[#1c2636] text-[#f8fafc] border border-amber-500/45'
                      : 'text-[#9aa8ba] hover:text-[#f3f5f8] hover:bg-[#141c27] border border-transparent'
                  }`}
                >
                  <span className="text-xs font-semibold whitespace-nowrap leading-tight">
                    {item.label}
                  </span>
                  <span
                    className={`text-[11px] tabular-nums mt-0.5 ${
                      active ? 'text-amber-300' : 'text-[#6e7e93]'
                    }`}
                  >
                    {item.count.toLocaleString()}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Keyword Search */}
        <section aria-label="Keyword search">
          <label
            htmlFor="cookbook-search"
            className="block text-xs font-semibold text-[#9aa8ba] mb-2"
          >
            Search Recipes
          </label>
          <div className="relative">
            <Search
              className="w-4 h-4 text-[#7c8ca1] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="cookbook-search"
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchQueryChange(e.target.value)}
              placeholder="Title, ingredient, method..."
              autoComplete="off"
              className="w-full min-h-[44px] pl-10 pr-10 py-2.5 rounded-xl bg-[#0b0f14] border border-[#253244] text-sm text-[#f3f5f8] placeholder:text-[#6b7b90] focus:border-amber-500/70 focus:outline-none transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchQueryChange('')}
                aria-label="Clear search"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-[#8b9bb0] hover:text-[#f3f5f8] hover:bg-[#1a2330] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </section>

        <hr className="border-[#1e2938]" />

        {/* Ingredient Matcher ("What's in my kitchen?") */}
        <section aria-label="Ingredient matcher" className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#f3f5f8]">
              What&apos;s in my kitchen?
            </h2>
            {onHandIngredients.length > 0 && (
              <button
                type="button"
                onClick={onClearIngredients}
                className="text-xs font-medium text-[#9aa8ba] hover:text-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Clear ({onHandIngredients.length})
              </button>
            )}
          </div>

          <form onSubmit={handleIngredientSubmit} className="flex gap-2">
            <input
              type="text"
              value={ingredientDraft}
              onChange={(e) => setIngredientDraft(e.target.value)}
              placeholder="Add ingredient (e.g. chicken)"
              aria-label="Add ingredient on hand"
              autoComplete="off"
              className="flex-1 min-w-0 min-h-[44px] px-3.5 py-2 rounded-xl bg-[#0b0f14] border border-[#253244] text-sm text-[#f3f5f8] placeholder:text-[#6b7b90] focus:border-emerald-500/70 focus:outline-none transition-colors"
            />
            <button
              type="submit"
              className="min-h-[44px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 text-[#05130d] font-semibold text-sm inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              Add
            </button>
          </form>

          {/* Active on-hand ingredient chips */}
          {onHandIngredients.length > 0 && (
            <div className="flex flex-wrap gap-1.5" role="list" aria-label="Ingredients on hand">
              {onHandIngredients.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => onRemoveIngredient(item)}
                  title={`Remove ${item}`}
                  className="min-h-[36px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-200 hover:bg-emerald-500/25 text-xs font-medium transition-colors cursor-pointer"
                >
                  <span>{item}</span>
                  <X className="w-3.5 h-3.5 text-emerald-300" aria-hidden="true" />
                </button>
              ))}
            </div>
          )}

          {/* Quick-add popular ingredients */}
          <div>
            <p className="text-xs text-[#8594a8] mb-2">Quick add</p>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_ADD_INGREDIENTS.map((item) => {
                const selected = onHandLowerSet.has(item.toLowerCase());
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() =>
                      selected ? onRemoveIngredient(item) : onAddIngredient(item)
                    }
                    className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap cursor-pointer ${
                      selected
                        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
                        : 'bg-[#141c27] border-[#253244] text-[#b4c0cf] hover:text-[#f3f5f8] hover:border-[#3b4d66]'
                    }`}
                  >
                    {selected ? `✓ ${item}` : `+ ${item}`}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Match Mode Segmented Control */}
          <div className="pt-1">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-semibold text-[#9aa8ba]">Match Mode</span>
              {onHandIngredients.length === 0 && (
                <span className="text-[11px] text-[#75859b]">Add an ingredient first</span>
              )}
            </div>
            <div
              role="group"
              aria-label="Ingredient match mode"
              className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#0b0f14] border border-[#232e3f]"
            >
              {(
                [
                  { key: 'all', label: 'All' },
                  { key: 'exact', label: 'Exact Match' },
                  { key: 'missing_1_2', label: 'Missing 1–2' },
                ] as const
              ).map((m) => {
                const active = matchMode === m.key;
                return (
                  <button
                    key={m.key}
                    type="button"
                    onClick={() => onMatchModeChange(m.key)}
                    className={`min-h-[40px] px-2 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                      active
                        ? 'bg-amber-500 text-[#120d04]'
                        : 'text-[#9aa8ba] hover:text-[#f3f5f8] hover:bg-[#141c27]'
                    }`}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Pantry Staples Toggle & Collapsible Panel */}
          <div className="rounded-xl bg-[#0d131b] border border-[#232e3f] p-3">
            <div className="flex items-center justify-between gap-2">
              <label className="flex items-center gap-2.5 min-h-[40px] cursor-pointer flex-1 select-none">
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
                      ? 'bg-emerald-500 border-emerald-400 text-[#05130d]'
                      : 'bg-[#0b0f14] border-[#3a4a62]'
                  }`}
                >
                  {pantryEnabled && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                </span>
                <span className="text-xs font-medium text-[#e2e8f0] leading-snug">
                  Assume pantry staples on hand
                </span>
              </label>

              <button
                type="button"
                onClick={() => setStaplesOpen((prev) => !prev)}
                aria-expanded={staplesOpen}
                aria-label="Customize pantry staples"
                className="min-h-[40px] px-2.5 rounded-lg text-xs font-medium text-[#9aa8ba] hover:text-[#f3f5f8] hover:bg-[#182230] inline-flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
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
              <div className="mt-3 pt-3 border-t border-[#1e2938] space-y-2.5">
                <div className="flex items-center justify-between text-[11px] text-[#8594a8]">
                  <span>Toggle staples assumed in your pantry</span>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onSetAllStaples([...DEFAULT_PANTRY_STAPLES])}
                      className="text-amber-400 hover:text-amber-300 font-medium cursor-pointer"
                    >
                      All
                    </button>
                    <span aria-hidden="true">·</span>
                    <button
                      type="button"
                      onClick={() => onSetAllStaples([])}
                      className="text-[#9aa8ba] hover:text-[#f3f5f8] font-medium cursor-pointer"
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
                        className={`min-h-[36px] px-2.5 py-1.5 rounded-lg text-left text-xs flex items-center gap-2 border transition-colors cursor-pointer ${
                          checked
                            ? 'bg-[#16212e] border-emerald-500/35 text-[#e6edf5]'
                            : 'bg-[#0b0f14] border-[#1f2a3a] text-[#7c8ca1] hover:text-[#b4c0cf]'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className={`w-3.5 h-3.5 rounded border flex items-center justify-center shrink-0 ${
                            checked
                              ? 'bg-emerald-500 border-emerald-400 text-[#05130d]'
                              : 'border-[#3a4a62]'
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
        </section>

        <hr className="border-[#1e2938]" />

        {/* Category, Source & Saved Filters */}
        <section aria-label="Category, source, and saved filters" className="space-y-3.5">
          <div>
            <label
              htmlFor="category-filter"
              className="block text-xs font-semibold text-[#9aa8ba] mb-1.5"
            >
              Category
            </label>
            <select
              id="category-filter"
              value={categoryFilter}
              onChange={(e) => onCategoryFilterChange(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#0b0f14] border border-[#253244] text-sm text-[#f3f5f8] focus:border-amber-500/70 focus:outline-none cursor-pointer"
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
              className="block text-xs font-semibold text-[#9aa8ba] mb-1.5"
            >
              Book / Source
            </label>
            <select
              id="source-filter"
              value={sourceFilter}
              onChange={(e) => onSourceFilterChange(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 rounded-xl bg-[#0b0f14] border border-[#253244] text-sm text-[#f3f5f8] focus:border-amber-500/70 focus:outline-none cursor-pointer"
            >
              <option value="">All Sources ({sourceOptions.length})</option>
              {sourceOptions.map((src) => (
                <option key={src.source_title} value={src.source_title}>
                  {src.source_title} ({src.recipe_count.toLocaleString()})
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => onFavoritesOnlyChange(!favoritesOnly)}
            aria-pressed={favoritesOnly}
            className={`w-full min-h-[46px] px-4 py-2.5 rounded-xl border text-sm font-semibold flex items-center justify-between transition-colors cursor-pointer ${
              favoritesOnly
                ? 'bg-amber-500/15 border-amber-500/55 text-amber-200'
                : 'bg-[#141c27] border-[#253244] text-[#d5deea] hover:bg-[#1a2433] hover:border-[#374860]'
            }`}
          >
            <span className="inline-flex items-center gap-2 whitespace-nowrap">
              <Bookmark
                className={`w-4 h-4 ${favoritesOnly ? 'fill-amber-400 text-amber-400' : 'text-[#8e9eb3]'}`}
                aria-hidden="true"
              />
              Saved / Favorites
            </span>
            <span
              className={`text-xs tabular-nums font-medium ${
                favoritesOnly ? 'text-amber-300' : 'text-[#8594a8]'
              }`}
            >
              {favoritesCount.toLocaleString()}
            </span>
          </button>
        </section>
      </div>

      {/* Mobile convenience CTA at bottom of Filter tab */}
      {onViewResultsMobile && (
        <div className="lg:hidden p-3 border-t border-[#1e2938] bg-[#10161e]">
          <button
            type="button"
            onClick={onViewResultsMobile}
            className="w-full min-h-[46px] rounded-xl bg-amber-500 hover:bg-amber-400 text-[#120d04] font-semibold text-sm transition-colors cursor-pointer tabular-nums"
          >
            View {resultCount.toLocaleString()} {resultCount === 1 ? 'Recipe' : 'Recipes'}
          </button>
        </div>
      )}
    </div>
  );
};
