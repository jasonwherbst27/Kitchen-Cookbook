import React from 'react';
import {
  Bookmark,
  CheckCircle2,
  Clock,
  Heart,
  RotateCcw,
  Shuffle,
  StickyNote,
} from 'lucide-react';
import { PAGE_SIZE } from '../config';
import { CookLogEntry, MatchMode, RankedRecipe } from '../types';
import { getRecipeIconStrip, resolveRecipeMethod } from '../utils/iconMapper';
import { formatCookDate } from '../utils/storage';

interface RecipeListProps {
  results: RankedRecipe[];
  visibleCount: number;
  onShowMore: () => void;
  selectedRecipeId: string | null;
  onSelectRecipe: (recipeId: string) => void;
  favoritesSet: Set<string>;
  onToggleFavorite: (recipeId: string) => void;
  wantToCookSet: Set<string>;
  onToggleWantToCook: (recipeId: string) => void;
  cookLogs: Record<string, CookLogEntry[]>;
  recipeNotes: Record<string, string>;
  onSurpriseMe: () => void;
  matchingActive: boolean;
  matchMode: MatchMode;
  onHandIngredients: string[];
  requiredIngredients: string[];
  hasActiveFilters: boolean;
  onResetFilters: () => void;
  listContainerRef?: React.RefObject<HTMLDivElement | null>;
}

export const RecipeList: React.FC<RecipeListProps> = ({
  results,
  visibleCount,
  onShowMore,
  selectedRecipeId,
  onSelectRecipe,
  favoritesSet,
  onToggleFavorite,
  wantToCookSet,
  onToggleWantToCook,
  cookLogs,
  recipeNotes,
  onSurpriseMe,
  matchingActive,
  matchMode,
  onHandIngredients,
  requiredIngredients,
  hasActiveFilters,
  onResetFilters,
  listContainerRef,
}) => {
  const visibleSlice = results.slice(0, visibleCount);
  const remaining = Math.max(0, results.length - visibleSlice.length);
  const nextBatchSize = Math.min(PAGE_SIZE, remaining);

  return (
    <div className="flex flex-col h-full w-full min-h-0 min-w-0 overflow-hidden bg-[#F6F7F2] text-[#152B1F]">
      {/* List header with Surprise Me button */}
      <div className="px-4 py-2.5 border-b border-[#E1EAE4] bg-[#F8FAF7] flex items-center justify-between gap-2 shrink-0">
        <div className="min-w-0">
          <p className="text-xs font-medium text-[#556E60] tabular-nums truncate">
            {results.length === 0 ? (
              '0 matching recipes'
            ) : results.length > visibleSlice.length ? (
              <>
                Showing{' '}
                <span className="text-[#152B1F] font-bold">
                  {visibleSlice.length.toLocaleString()}
                </span>{' '}
                of{' '}
                <span className="text-[#152B1F] font-bold">
                  {results.length.toLocaleString()}
                </span>
              </>
            ) : (
              <>
                <span className="text-[#152B1F] font-bold">
                  {results.length.toLocaleString()}
                </span>{' '}
                {results.length === 1 ? 'recipe' : 'recipes'}
              </>
            )}
          </p>
          {matchingActive && results.length > 0 && (
            <span className="block text-[10.5px] font-bold text-[#1D4B34] truncate">
              {matchMode === 'require_all'
                ? `★ Require All · Includes all ${onHandIngredients.length}`
                : requiredIngredients.length > 0
                  ? `★ Must include: ${requiredIngredients.join(', ')}`
                  : 'Best match first'}
            </span>
          )}
        </div>

        {results.length > 1 && (
          <button
            type="button"
            onClick={onSurpriseMe}
            title="Pick a random recipe from this list"
            className="min-h-[34px] px-3 rounded-full bg-white hover:bg-[#EAF4EE] border border-[#CFE0D5] text-xs font-semibold text-[#1D4B34] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <Shuffle className="w-3.5 h-3.5" aria-hidden="true" />
            Surprise Me
          </button>
        )}
      </div>

      {/* Scrollable visual recipe cards */}
      <div
        ref={listContainerRef}
        className="flex-1 min-h-0 min-w-0 overflow-y-auto overflow-x-hidden cookbook-scroll p-3 space-y-2.5"
      >
        {results.length === 0 ? (
          <div className="h-full min-h-[260px] flex flex-col items-center justify-center text-center px-6 py-10">
            <p className="font-display text-lg font-semibold text-[#152B1F] mb-1.5">
              {matchMode === 'require_all' && onHandIngredients.length > 0
                ? 'No recipe includes all selected items'
                : requiredIngredients.length > 0
                  ? 'No recipe includes all required items'
                  : 'No recipes match these filters'}
            </p>
            <p className="text-sm text-[#5B7466] max-w-xs mb-5 leading-relaxed">
              {matchMode === 'require_all' && onHandIngredients.length > 0
                ? `No recipe in the cookbook contains every one of: ${onHandIngredients.join(', ')}. Try removing one ingredient or switching Match Mode.`
                : requiredIngredients.length > 0
                  ? `No recipe in the cookbook contains every required ingredient: ${requiredIngredients.join(', ')}. Long-press a required item to unrequire it.`
                  : 'Try removing an ingredient icon, switching to “All” collections, or changing the match mode.'}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={onResetFilters}
                className="min-h-[44px] px-5 py-2 rounded-full bg-[#1D4B34] hover:bg-[#163A27] text-sm font-semibold text-white inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                Reset all filters
              </button>
            )}
          </div>
        ) : (
          <>
            {visibleSlice.map(({ recipe, match }) => {
              const isSelected = recipe.id === selectedRecipeId;
              const isFav = favoritesSet.has(recipe.id);
              const isWant = wantToCookSet.has(recipe.id);
              const logs = cookLogs[recipe.id];
              const isCooked = Boolean(logs && logs.length > 0);
              const latestCook = isCooked ? logs[0] : null;
              const hasNote = Boolean(recipeNotes[recipe.id]?.trim());
              const isModern = recipe._era === 'modern_pdf';
              const iconStrip = getRecipeIconStrip(recipe, 6);
              const method = resolveRecipeMethod(recipe);
              const MethodIcon = method.Icon;
              const matchedSet = match
                ? new Set(match.matchedTerms.map((t) => t.toLowerCase()))
                : null;
              const pct = match ? Math.round(match.matchPct * 100) : 0;

              return (
                <article
                  key={recipe.id}
                  onClick={() => onSelectRecipe(recipe.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectRecipe(recipe.id);
                    }
                  }}
                  tabIndex={0}
                  role="button"
                  aria-current={isSelected ? 'true' : undefined}
                  className={`group min-w-0 overflow-hidden rounded-2xl p-3.5 border transition-all cursor-pointer select-none space-y-2.5 ${
                    isSelected
                      ? 'bg-white border-[#1D4B34] shadow-sm'
                      : 'bg-white border-[#E0E9E3] hover:border-[#A8C1B2]'
                  }`}
                >
                  {/* Top row: Meta + Title + Quick Status Actions */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px]">
                        <span
                          className={`font-bold whitespace-nowrap ${
                            isModern ? 'text-[#1D4B34]' : 'text-[#B37516]'
                          }`}
                        >
                          {isModern ? 'Modern' : 'Vintage'}
                        </span>
                        {recipe.cooking_technique && (
                          <>
                            <span className="text-[#BAC8BF]" aria-hidden="true">
                              ·
                            </span>
                            <span className="text-[#3C5C4B] font-semibold">
                              {recipe.cooking_technique}
                            </span>
                          </>
                        )}
                        {recipe.cook_time && (
                          <>
                            <span className="text-[#BAC8BF]" aria-hidden="true">
                              ·
                            </span>
                            <span className="inline-flex items-center gap-1 text-[#556E60] whitespace-nowrap tabular-nums">
                              <Clock
                                className="w-3 h-3 text-[#82998C]"
                                aria-hidden="true"
                              />
                              {recipe.cook_time}
                            </span>
                          </>
                        )}
                      </div>

                      <h3 className="font-display text-[16px] font-semibold text-[#14291E] leading-snug mt-0.5 break-words">
                        {recipe.title}
                      </h3>
                    </div>

                    {/* Technique Icon + Want to Cook + Favorite */}
                    <div className="flex items-center gap-0.5 shrink-0 -mt-1 -mr-1">
                      <div
                        title={recipe.cooking_technique || method.label}
                        className="w-8 h-8 rounded-xl bg-[#EDF4EF] text-[#1D4B34] flex items-center justify-center"
                      >
                        <MethodIcon className="w-4 h-4" strokeWidth={1.25} />
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleWantToCook(recipe.id);
                        }}
                        aria-label={
                          isWant
                            ? `Remove ${recipe.title} from Want to Cook`
                            : `Add ${recipe.title} to Want to Cook`
                        }
                        aria-pressed={isWant}
                        title={isWant ? 'On Want to Cook list' : 'Want to Cook'}
                        className={`min-w-[36px] min-h-[36px] flex items-center justify-center rounded-xl transition-colors cursor-pointer ${
                          isWant
                            ? 'text-[#B37516] bg-[#FEF3D6]'
                            : 'text-[#89A093] hover:text-[#B37516] hover:bg-[#FAF4E3]'
                        }`}
                      >
                        <Bookmark
                          className={`w-4 h-4 ${isWant ? 'fill-[#B37516]' : ''}`}
                        />
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleFavorite(recipe.id);
                        }}
                        aria-label={
                          isFav
                            ? `Remove ${recipe.title} from favorites`
                            : `Save ${recipe.title} to favorites`
                        }
                        aria-pressed={isFav}
                        title={isFav ? 'Favorite' : 'Mark as favorite'}
                        className={`min-w-[36px] min-h-[36px] flex items-center justify-center rounded-xl transition-colors cursor-pointer ${
                          isFav
                            ? 'text-[#1D4B34] bg-[#E3F4EA]'
                            : 'text-[#89A093] hover:text-[#1D4B34] hover:bg-[#EFF5F1]'
                        }`}
                      >
                        <Heart
                          className={`w-4 h-4 ${isFav ? 'fill-[#1D4B34]' : ''}`}
                        />
                      </button>
                    </div>
                  </div>

                  {/* Visual Ingredient Strip — scan dish contents at a glance */}
                  {iconStrip.length > 0 && (
                    <div
                      className="flex items-center gap-1.5 flex-wrap"
                      aria-label="Key ingredients"
                    >
                      {iconStrip.map((item) => {
                        const Icon = item.Icon;
                        const isMatched =
                          matchedSet !== null &&
                          (matchedSet.has(item.tag.toLowerCase()) ||
                            Array.from(matchedSet).some(
                              (t) =>
                                t.includes(item.key) || item.tag.includes(t),
                            ));

                        return (
                          <div
                            key={item.key}
                            title={item.label}
                            className={`w-9 h-9 rounded-xl border flex items-center justify-center transition-colors ${
                              matchedSet !== null
                                ? isMatched
                                  ? 'bg-[#DCF3E5] border-[#8AC3A1] text-[#16442D]'
                                  : 'bg-[#F4F6F3] border-[#E4EAE5] text-[#9EB0A5]'
                                : `${item.tint} border-[#E2EAE4] text-[#1F3F2F]`
                            }`}
                          >
                            <Icon className="w-5 h-5" strokeWidth={1.25} />
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Visual Match Progress Bar & Badge when ingredient matching is active */}
                  {match && (
                    <div className="flex items-center gap-2.5 pt-0.5">
                      <div className="flex-1 h-1.5 rounded-full bg-[#E6EFE9] overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            match.badgeVariant === 'exact'
                              ? 'bg-[#1D4B34]'
                              : match.badgeVariant === 'close'
                                ? 'bg-[#D99B26]'
                                : 'bg-[#7A9A87]'
                          }`}
                          style={{ width: `${Math.max(10, pct)}%` }}
                        />
                      </div>
                      <span
                        className={`text-[11px] font-bold tabular-nums whitespace-nowrap ${
                          match.badgeVariant === 'exact'
                            ? 'text-[#1D4B34]'
                            : match.badgeVariant === 'close'
                              ? 'text-[#9E680D]'
                              : 'text-[#4E695A]'
                        }`}
                      >
                        {match.badgeText}
                      </span>
                    </div>
                  )}

                  {/* Quiet Footer Row: Source + Personal Cooked/Notes Indicators */}
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <p className="text-[#71887B] truncate">
                      {recipe.category ? `${recipe.category} · ` : ''}
                      {recipe.source_title}
                    </p>
                    {(isCooked || hasNote) && (
                      <div className="flex items-center gap-2 shrink-0">
                        {isCooked && latestCook && (
                          <span className="inline-flex items-center gap-1 font-bold text-[#1D4B34] whitespace-nowrap tabular-nums">
                            <CheckCircle2
                              className="w-3.5 h-3.5"
                              aria-hidden="true"
                            />
                            {logs.length > 1
                              ? `Cooked ${logs.length}×`
                              : `${formatCookDate(latestCook.date)} · ${latestCook.meal}`}
                          </span>
                        )}
                        {hasNote && (
                          <span
                            title="Has personal notes"
                            className="text-[#5B7466]"
                          >
                            <StickyNote
                              className="w-3.5 h-3.5"
                              aria-hidden="true"
                            />
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </article>
              );
            })}

            {remaining > 0 && (
              <div className="pt-2 pb-4">
                <button
                  type="button"
                  onClick={onShowMore}
                  className="w-full min-h-[48px] px-4 py-3 rounded-full bg-white hover:bg-[#EDF4EF] border border-[#CADAD0] text-sm font-semibold text-[#1D4B34] transition-colors cursor-pointer tabular-nums"
                >
                  Show {nextBatchSize} more{' '}
                  <span className="text-[#627B6D] font-normal">
                    (showing {visibleSlice.length.toLocaleString()} of{' '}
                    {results.length.toLocaleString()})
                  </span>
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
