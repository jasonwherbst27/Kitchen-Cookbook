import React, { useMemo } from 'react';
import {
  AlertTriangle,
  Bookmark,
  BookOpen,
  Check,
  Clock,
  Flame,
  RotateCcw,
  Users,
} from 'lucide-react';
import { MatchInfo, PreparedRecipe } from '../types';
import { ingredientLineMatches, parseRecipeNotes } from '../utils/cookbookEngine';

interface CookViewProps {
  recipe: PreparedRecipe | null;
  match: MatchInfo | null;
  isFavorite: boolean;
  onToggleFavorite: (recipeId: string) => void;
  checkedIngredients: number[];
  checkedSteps: number[];
  onToggleIngredient: (recipeId: string, index: number) => void;
  onToggleStep: (recipeId: string, index: number) => void;
  onClearChecks: (recipeId: string) => void;
  onHandIngredients: string[];
  pantryEnabled: boolean;
  enabledStaples: string[];
  cookContainerRef?: React.RefObject<HTMLDivElement | null>;
}

export const CookView: React.FC<CookViewProps> = ({
  recipe,
  match,
  isFavorite,
  onToggleFavorite,
  checkedIngredients,
  checkedSteps,
  onToggleIngredient,
  onToggleStep,
  onClearChecks,
  onHandIngredients,
  pantryEnabled,
  enabledStaples,
  cookContainerRef,
}) => {
  const parsedNotes = useMemo(
    () => (recipe ? parseRecipeNotes(recipe.notes) : { safetyNotes: [], otherNotes: [] }),
    [recipe],
  );

  if (!recipe) {
    return (
      <div className="h-full bg-[#0b0f14] flex flex-col items-center justify-center text-center px-6 py-12">
        <BookOpen className="w-10 h-10 text-[#3c4d66] mb-4" aria-hidden="true" />
        <h2 className="font-display text-xl font-semibold text-[#e6edf5] mb-2">
          Select a recipe to start cooking
        </h2>
        <p className="text-sm text-[#8a99ad] max-w-sm leading-relaxed">
          Choose any recipe from the list to view ingredients, interactive cooking
          steps, and food-safety notes.
        </p>
      </div>
    );
  }

  const checkedIngSet = new Set(checkedIngredients);
  const checkedStepSet = new Set(checkedSteps);
  const totalChecked = checkedIngredients.length + checkedSteps.length;
  const isModern = recipe._era === 'modern_pdf';

  // Only include non-null metadata fields — never invent or fill missing values
  const metadataItems: Array<{
    label: string;
    value: string;
    icon: React.ReactNode;
  }> = [];
  if (recipe.prep_time) {
    metadataItems.push({
      label: 'Prep',
      value: recipe.prep_time,
      icon: <Clock className="w-3.5 h-3.5 text-[#8c9db3]" aria-hidden="true" />,
    });
  }
  if (recipe.cook_time) {
    metadataItems.push({
      label: 'Cook',
      value: recipe.cook_time,
      icon: <Clock className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />,
    });
  }
  if (recipe.cook_temp_setting) {
    metadataItems.push({
      label: 'Temp / Setting',
      value: recipe.cook_temp_setting,
      icon: <Flame className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />,
    });
  }
  if (recipe.servings) {
    metadataItems.push({
      label: 'Servings',
      value: recipe.servings,
      icon: <Users className="w-3.5 h-3.5 text-[#8c9db3]" aria-hidden="true" />,
    });
  }

  return (
    <div
      ref={cookContainerRef}
      className="h-full overflow-y-auto cookbook-scroll bg-[#0b0f14] text-[#f3f5f8]"
    >
      <div className="max-w-3xl mx-auto px-5 sm:px-8 py-6 sm:py-8 space-y-7">
        {/* Recipe Title & Header Controls */}
        <header className="space-y-4 pb-6 border-b border-[#1d2736]">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
            <span
              className={`font-semibold ${
                isModern ? 'text-sky-300' : 'text-amber-300'
              }`}
            >
              {isModern ? 'Modern PDF' : 'Vintage & Historical'}
            </span>
            {recipe.category && (
              <>
                <span className="text-[#4a5a70]" aria-hidden="true">
                  ·
                </span>
                <span className="text-[#b4c0cf] font-medium">{recipe.category}</span>
              </>
            )}
            {recipe.page !== null && (
              <>
                <span className="text-[#4a5a70]" aria-hidden="true">
                  ·
                </span>
                <span className="text-[#8594a8] tabular-nums">Page {recipe.page}</span>
              </>
            )}
          </div>

          <h1
            className="font-display text-2xl sm:text-3xl font-semibold text-[#ffffff] leading-tight tracking-tight"
            style={{ textWrap: 'balance' }}
          >
            {recipe.title}
          </h1>

          <p className="text-sm text-[#95a4b8] leading-snug">{recipe.source_title}</p>

          {/* Action Controls — generous kitchen-hand buttons */}
          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => onToggleFavorite(recipe.id)}
              aria-pressed={isFavorite}
              className={`min-h-[44px] px-4 py-2 rounded-xl border text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap transition-colors cursor-pointer ${
                isFavorite
                  ? 'bg-amber-500/15 border-amber-500/55 text-amber-200 hover:bg-amber-500/20'
                  : 'bg-[#141c27] border-[#253244] text-[#e2e8f0] hover:bg-[#1a2433] hover:border-[#394b64]'
              }`}
            >
              <Bookmark
                className={`w-4 h-4 ${isFavorite ? 'fill-amber-400 text-amber-400' : 'text-[#8e9eb3]'}`}
                aria-hidden="true"
              />
              {isFavorite ? 'Saved' : 'Save Recipe'}
            </button>

            <button
              type="button"
              onClick={() => onClearChecks(recipe.id)}
              disabled={totalChecked === 0}
              className={`min-h-[44px] px-4 py-2 rounded-xl border text-sm font-semibold inline-flex items-center gap-2 whitespace-nowrap transition-colors ${
                totalChecked > 0
                  ? 'bg-[#141c27] border-[#2b3a4f] text-[#d5deea] hover:bg-[#1c2738] hover:text-[#ffffff] cursor-pointer'
                  : 'bg-[#10161e] border-[#1b2432] text-[#58667a] cursor-not-allowed'
              }`}
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              Clear checks
              {totalChecked > 0 && (
                <span className="text-xs text-amber-300 tabular-nums">
                  ({totalChecked})
                </span>
              )}
            </button>
          </div>

          {/* Non-null metadata chips */}
          {metadataItems.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {metadataItems.map((item) => (
                <div
                  key={item.label}
                  className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-[#121923] border border-[#222f41] text-xs"
                >
                  {item.icon}
                  <span className="text-[#8a99ad]">{item.label}:</span>
                  <span className="text-[#f3f5f8] font-semibold tabular-nums">
                    {item.value}
                  </span>
                </div>
              ))}
            </div>
          )}
        </header>

        {/* Ingredient Match Summary (only when matching is active) */}
        {match && (
          <section
            aria-label="Ingredient match summary"
            className="rounded-xl p-4 bg-[#101821] border border-emerald-500/30 space-y-2.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-semibold text-emerald-300">
                {match.badgeText}
              </span>
              <span className="text-xs text-[#9aa8ba] tabular-nums">
                {match.matchedCount} of {match.totalCount} matched (
                {Math.round(match.matchPct * 100)}%)
              </span>
            </div>
            {match.matchedTerms.length > 0 && (
              <p className="text-xs text-[#c8d4e3] leading-relaxed">
                <span className="text-emerald-300 font-semibold">On hand: </span>
                {match.matchedTerms.join(', ')}
              </p>
            )}
            {match.missingTerms.length > 0 && (
              <p className="text-xs text-[#c8d4e3] leading-relaxed">
                <span className="text-amber-300 font-semibold">Still needed: </span>
                {match.missingTerms.join(', ')}
              </p>
            )}
          </section>
        )}

        {/* Highlighted Modern / Safety Note Callout (high-contrast amber box, no thick left bar) */}
        {parsedNotes.safetyNotes.length > 0 && (
          <section
            role="note"
            aria-label="Modern / Safety Note"
            className="rounded-xl p-4 sm:p-5 bg-amber-500/[0.11] border border-amber-400/50 space-y-2"
          >
            <div className="flex items-center gap-2.5">
              <AlertTriangle
                className="w-5 h-5 text-amber-400 shrink-0"
                aria-hidden="true"
              />
              <h2 className="text-sm font-bold text-amber-300 tracking-wide">
                Modern / Safety Note
              </h2>
            </div>
            <div className="space-y-2 text-[15px] leading-relaxed text-amber-50">
              {parsedNotes.safetyNotes.map((note, idx) => (
                <p key={idx}>{note}</p>
              ))}
            </div>
          </section>
        )}

        {/* Ingredients Checklist */}
        <section aria-label="Ingredients" className="space-y-3">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="font-display text-xl font-semibold text-[#f8fafc]">
              Ingredients
            </h2>
            {recipe.ingredients.length > 0 && (
              <span className="text-xs text-[#8a99ad] tabular-nums">
                {checkedIngredients.length}/{recipe.ingredients.length} checked
              </span>
            )}
          </div>

          {recipe.ingredients.length === 0 ? (
            <div className="rounded-xl px-4 py-3.5 bg-[#121923] border border-[#222f41] text-sm text-[#b4c0cf]">
              Ingredients are listed inline in the directions below.
            </div>
          ) : (
            <ul className="divide-y divide-[#1a2331] rounded-xl bg-[#111720] border border-[#222f41] overflow-hidden">
              {recipe.ingredients.map((line, index) => {
                const isChecked = checkedIngSet.has(index);
                const lineMatch = ingredientLineMatches(
                  line,
                  onHandIngredients,
                  pantryEnabled,
                  enabledStaples,
                );

                return (
                  <li key={index}>
                    <button
                      type="button"
                      onClick={() => onToggleIngredient(recipe.id, index)}
                      aria-pressed={isChecked}
                      className={`w-full min-h-[48px] px-4 py-3 text-left flex items-start gap-3.5 transition-colors cursor-pointer ${
                        isChecked
                          ? 'bg-[#0e141c]/80'
                          : 'hover:bg-[#17202d]'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                          isChecked
                            ? 'bg-emerald-500 border-emerald-400 text-[#05130d]'
                            : 'bg-[#0b0f14] border-[#3c4d66]'
                        }`}
                      >
                        {isChecked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                      </span>
                      <span className="flex-1 min-w-0 text-[15px] sm:text-base leading-relaxed">
                        <span
                          className={
                            isChecked
                              ? 'line-through text-[#6f7f94]'
                              : 'text-[#f1f5f9]'
                          }
                        >
                          {line}
                        </span>
                        {!isChecked && lineMatch === 'onhand' && (
                          <span className="ml-2 text-xs font-semibold text-emerald-400 whitespace-nowrap">
                            On hand
                          </span>
                        )}
                        {!isChecked && lineMatch === 'pantry' && (
                          <span className="ml-2 text-xs font-medium text-[#7e91a8] whitespace-nowrap">
                            Pantry
                          </span>
                        )}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Directions Checklist */}
        <section aria-label="Directions" className="space-y-3">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="font-display text-xl font-semibold text-[#f8fafc]">
              Directions
            </h2>
            <span className="text-xs text-[#8a99ad] tabular-nums">
              {checkedSteps.length}/{recipe.directions.length} done
            </span>
          </div>

          <ol className="space-y-2.5">
            {recipe.directions.map((step, index) => {
              const isChecked = checkedStepSet.has(index);
              return (
                <li key={index}>
                  <button
                    type="button"
                    onClick={() => onToggleStep(recipe.id, index)}
                    aria-pressed={isChecked}
                    className={`w-full min-h-[56px] p-4 rounded-xl border text-left flex items-start gap-3.5 transition-colors cursor-pointer ${
                      isChecked
                        ? 'bg-[#0e141c] border-[#1a2331]'
                        : 'bg-[#121923] border-[#222f41] hover:bg-[#161f2c] hover:border-[#304159]'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`mt-0.5 w-6 h-6 rounded-md border flex items-center justify-center shrink-0 text-xs font-semibold tabular-nums transition-colors ${
                        isChecked
                          ? 'bg-emerald-500 border-emerald-400 text-[#05130d]'
                          : 'bg-[#0b0f14] border-[#3b4c65] text-amber-300'
                      }`}
                    >
                      {isChecked ? (
                        <Check className="w-3.5 h-3.5 stroke-[3]" />
                      ) : (
                        index + 1
                      )}
                    </span>
                    <span
                      className={`flex-1 min-w-0 text-[16px] leading-[1.68] ${
                        isChecked ? 'line-through text-[#6b7b90]' : 'text-[#f3f5f8]'
                      }`}
                    >
                      {step}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </section>

        {/* Remaining Notes (if any non-safety notes exist) */}
        {parsedNotes.otherNotes.length > 0 && (
          <section
            aria-label="Recipe notes"
            className="rounded-xl p-4 sm:p-5 bg-[#111720] border border-[#222f41] space-y-2"
          >
            <h2 className="text-sm font-semibold text-[#d5deea]">Notes</h2>
            <div className="space-y-2 text-[15px] leading-relaxed text-[#b4c0cf]">
              {parsedNotes.otherNotes.map((note, idx) => (
                <p key={idx}>{note}</p>
              ))}
            </div>
          </section>
        )}

        {/* Quiet Source Attribution Footer */}
        <footer className="pt-4 border-t border-[#1b2432] text-xs text-[#738399] flex flex-wrap items-center gap-x-2 gap-y-1">
          <span>{recipe.source_title}</span>
          {recipe.source_file && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono text-[11px]">{recipe.source_file}</span>
            </>
          )}
          {recipe.page !== null && (
            <>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">Page {recipe.page}</span>
            </>
          )}
        </footer>
      </div>
    </div>
  );
};
