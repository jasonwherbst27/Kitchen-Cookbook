import React from 'react';
import { Bookmark, Clock, RotateCcw } from 'lucide-react';
import { PAGE_SIZE } from '../config';
import { RankedRecipe } from '../types';

interface RecipeListProps {
  results: RankedRecipe[];
  visibleCount: number;
  onShowMore: () => void;
  selectedRecipeId: string | null;
  onSelectRecipe: (recipeId: string) => void;
  favoritesSet: Set<string>;
  onToggleFavorite: (recipeId: string) => void;
  matchingActive: boolean;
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
  matchingActive,
  hasActiveFilters,
  onResetFilters,
  listContainerRef,
}) => {
  const visibleSlice = results.slice(0, visibleCount);
  const remaining = Math.max(0, results.length - visibleSlice.length);
  const nextBatchSize = Math.min(PAGE_SIZE, remaining);

  return (
    <div className="flex flex-col h-full bg-[#0e141c] text-[#f3f5f8]">
      {/* List header */}
      <div className="px-4 py-3 border-b border-[#1e2938] bg-[#10161e] flex items-center justify-between gap-2 shrink-0">
        <p className="text-xs font-medium text-[#b4c0cf] tabular-nums">
          {results.length === 0 ? (
            '0 matching recipes'
          ) : results.length > visibleSlice.length ? (
            <>
              Showing{' '}
              <span className="text-[#f3f5f8] font-semibold">
                {visibleSlice.length.toLocaleString()}
              </span>{' '}
              of{' '}
              <span className="text-[#f3f5f8] font-semibold">
                {results.length.toLocaleString()}
              </span>{' '}
              matching recipes
            </>
          ) : (
            <>
              <span className="text-[#f3f5f8] font-semibold">
                {results.length.toLocaleString()}
              </span>{' '}
              {results.length === 1 ? 'recipe' : 'recipes'}
            </>
          )}
        </p>
        {matchingActive && results.length > 0 && (
          <span className="text-[11px] font-medium text-emerald-300 whitespace-nowrap shrink-0">
            Best match first
          </span>
        )}
      </div>

      {/* Scrollable recipe cards */}
      <div
        ref={listContainerRef}
        className="flex-1 overflow-y-auto cookbook-scroll p-3 space-y-2"
      >
        {results.length === 0 ? (
          <div className="h-full min-h-[260px] flex flex-col items-center justify-center text-center px-6 py-10">
            <p className="font-display text-lg font-semibold text-[#e6edf5] mb-1.5">
              No recipes match these filters
            </p>
            <p className="text-sm text-[#8a99ad] max-w-xs mb-5 leading-relaxed">
              Try broadening your search, switching to &ldquo;All&rdquo; eras, or
              changing the ingredient match mode.
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={onResetFilters}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#182230] hover:bg-[#202d40] border border-[#2d3d54] text-sm font-semibold text-amber-300 inline-flex items-center gap-2 transition-colors cursor-pointer"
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
              const isModern = recipe._era === 'modern_pdf';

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
                  className={`group rounded-xl p-3.5 border transition-colors cursor-pointer select-none ${
                    isSelected
                      ? 'bg-[#192332] border-amber-500/60'
                      : 'bg-[#121923] border-[#1f2b3b] hover:bg-[#161f2c] hover:border-[#2e3e54]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="min-w-0 flex-1">
                      <h3
                        className={`text-[15px] font-semibold leading-snug mb-1.5 ${
                          isSelected ? 'text-[#ffffff]' : 'text-[#edf2f7]'
                        }`}
                      >
                        {recipe.title}
                      </h3>

                      {/* Unboxed quiet metadata line + era & match indicators */}
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                        <span
                          className={`font-semibold whitespace-nowrap ${
                            isModern ? 'text-sky-300' : 'text-amber-300/90'
                          }`}
                        >
                          {isModern ? 'Modern' : 'Vintage'}
                        </span>

                        {match && (
                          <>
                            <span className="text-[#4a5a70]" aria-hidden="true">
                              ·
                            </span>
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-md font-semibold text-[11px] tabular-nums whitespace-nowrap border ${
                                match.badgeVariant === 'exact'
                                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                                  : match.badgeVariant === 'close'
                                    ? 'bg-amber-500/15 border-amber-500/40 text-amber-200'
                                    : 'bg-[#1b2636] border-[#2e3f57] text-[#c8d4e3]'
                              }`}
                            >
                              {match.badgeText}
                            </span>
                          </>
                        )}

                        {recipe.category && (
                          <>
                            <span className="text-[#4a5a70]" aria-hidden="true">
                              ·
                            </span>
                            <span className="text-[#b0bdce]">{recipe.category}</span>
                          </>
                        )}

                        {recipe.cook_time && (
                          <>
                            <span className="text-[#4a5a70]" aria-hidden="true">
                              ·
                            </span>
                            <span className="inline-flex items-center gap-1 text-[#b0bdce] whitespace-nowrap tabular-nums">
                              <Clock
                                className="w-3 h-3 text-[#7d8da3]"
                                aria-hidden="true"
                              />
                              {recipe.cook_time}
                            </span>
                          </>
                        )}
                      </div>

                      <p className="text-xs text-[#7c8ca1] truncate mt-1.5">
                        {recipe.source_title}
                      </p>
                    </div>

                    {/* Generous touch target for bookmarking */}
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
                      className={`min-w-[44px] min-h-[44px] -mt-1.5 -mr-1.5 flex items-center justify-center rounded-xl transition-colors shrink-0 cursor-pointer ${
                        isFav
                          ? 'text-amber-400 hover:bg-amber-500/10'
                          : 'text-[#64748b] hover:text-[#cbd5e1] hover:bg-[#1e2938]'
                      }`}
                    >
                      <Bookmark
                        className={`w-4 h-4 ${isFav ? 'fill-amber-400' : ''}`}
                      />
                    </button>
                  </div>
                </article>
              );
            })}

            {remaining > 0 && (
              <div className="pt-2 pb-4">
                <button
                  type="button"
                  onClick={onShowMore}
                  className="w-full min-h-[48px] px-4 py-3 rounded-xl bg-[#16202e] hover:bg-[#1e2c3f] border border-[#2d3e57] text-sm font-semibold text-[#f3f5f8] transition-colors cursor-pointer tabular-nums"
                >
                  Show {nextBatchSize} more{' '}
                  <span className="text-[#9aa8ba] font-normal">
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
