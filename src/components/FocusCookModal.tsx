import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Flame,
  ListChecks,
  Sun,
  Timer,
  X,
} from 'lucide-react';
import type { KitchenTimer, PreparedRecipe, UnitSystem } from '../types';
import {
  extractIngredientQuantity,
  extractStepTimers,
  resolveStepAction,
  scaleQuantityText,
} from '../utils/iconMapper';
import { formatTimerClock } from '../utils/timers';
import { convertIngredientLine, convertTempText } from '../utils/unitConverter';

interface FocusCookModalProps {
  open: boolean;
  recipe: PreparedRecipe;
  steps: string[];
  servingScale: number;
  unitSystem: UnitSystem;
  checkedIngredients: Set<number>;
  checkedSteps: Set<number>;
  timers: KitchenTimer[];
  wakeLockSupported: boolean;
  wakeLockActive: boolean;
  onToggleWakeLock: () => void;
  onToggleIngredient: (idx: number) => void;
  onMarkStepChecked: (idx: number, checked: boolean) => void;
  onStartTimer: (label: string, seconds: number, recipeTitle?: string) => void;
  onClose: () => void;
}

function isIngredientSubheading(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.endsWith(':')) return false;
  return trimmed.length <= 65 && !/^\d/.test(trimmed);
}

export const FocusCookModal: React.FC<FocusCookModalProps> = ({
  open,
  recipe,
  steps,
  servingScale,
  unitSystem,
  checkedIngredients,
  checkedSteps,
  timers,
  wakeLockSupported,
  wakeLockActive,
  onToggleWakeLock,
  onToggleIngredient,
  onMarkStepChecked,
  onStartTimer,
  onClose,
}) => {
  const [stepIdx, setStepIdx] = useState(0);
  const [showIngredients, setShowIngredients] = useState(false);

  // Start at the first unchecked step when opening
  useEffect(() => {
    if (!open) return;
    const firstIncomplete = steps.findIndex((_, i) => !checkedSteps.has(i));
    setStepIdx(firstIncomplete >= 0 ? firstIncomplete : 0);
    setShowIngredients(false);
  }, [open, recipe.id]);

  // Keyboard navigation
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showIngredients) {
          setShowIngredients(false);
        } else {
          onClose();
        }
      } else if (e.key === 'ArrowRight') {
        setStepIdx((i) => Math.min(steps.length - 1, i + 1));
      } else if (e.key === 'ArrowLeft') {
        setStepIdx((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, steps.length, showIngredients, onClose]);

  const formattedIngredients = useMemo(
    () =>
      recipe.ingredients.map((raw) => {
        const subheading = isIngredientSubheading(raw);
        if (subheading) return { subheading: true, qty: null, rest: raw.trim() };
        const converted = convertIngredientLine(raw, unitSystem);
        const { qty, rest } = extractIngredientQuantity(converted);
        const scaledQty = qty ? scaleQuantityText(qty, servingScale) : null;
        return { subheading: false, qty: scaledQty, rest };
      }),
    [recipe.ingredients, unitSystem, servingScale],
  );

  if (!open || steps.length === 0) return null;

  const safeIdx = Math.min(Math.max(0, stepIdx), steps.length - 1);
  const currentStepRaw = steps[safeIdx];
  const currentStepText = convertTempText(currentStepRaw, unitSystem);
  const action = resolveStepAction(
    currentStepRaw,
    safeIdx,
    steps.length,
    recipe.cooking_technique,
  );
  const ActionIcon = action.Icon;
  const stepTimers = extractStepTimers(currentStepRaw);
  const isCurrentDone = checkedSteps.has(safeIdx);
  const isLastStep = safeIdx === steps.length - 1;
  const progressPct = ((safeIdx + 1) / steps.length) * 100;

  const handleDoneAndNext = () => {
    onMarkStepChecked(safeIdx, true);
    if (isLastStep) {
      onClose();
    } else {
      setStepIdx((i) => Math.min(steps.length - 1, i + 1));
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-[#F6F7F2] text-[#152B1F]"
      role="dialog"
      aria-modal="true"
      aria-label={`Step-by-step cook mode for ${recipe.title}`}
    >
      {/* Top Bar */}
      <header className="relative border-b border-[#E4E7DF] bg-[#FFFFFF] px-4 py-3 sm:px-6">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-semibold tracking-wider text-[#1D4B34] uppercase">
              Step {safeIdx + 1} of {steps.length}
            </p>
            <h2 className="truncate font-serif text-base font-semibold text-[#152B1F] sm:text-lg">
              {recipe.title}
            </h2>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {wakeLockSupported && (
              <button
                type="button"
                onClick={onToggleWakeLock}
                className={`inline-flex h-11 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition-colors ${
                  wakeLockActive
                    ? 'border-[#1D4B34] bg-[#DCF3E5] text-[#1D4B34]'
                    : 'border-[#D8E2DB] bg-[#F6F7F2] text-[#4C6355] hover:bg-white'
                }`}
              >
                <Sun className="h-4 w-4" />
                <span className="hidden sm:inline">
                  {wakeLockActive ? 'Screen Awake' : 'Keep Awake'}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowIngredients((s) => !s)}
              className={`inline-flex h-11 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition-colors ${
                showIngredients
                  ? 'border-[#1D4B34] bg-[#1D4B34] text-white'
                  : 'border-[#D8E2DB] bg-[#F6F7F2] text-[#152B1F] hover:bg-[#DCF3E5]'
              }`}
            >
              <ListChecks className="h-4 w-4" />
              <span>Ingredients</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Exit cook mode"
              className="inline-flex h-11 items-center gap-1 rounded-full border border-[#D8E2DB] bg-white px-3.5 text-xs font-semibold text-[#4C6355] hover:bg-[#F6F7F2] hover:text-[#152B1F]"
            >
              <X className="h-4 w-4" />
              <span className="hidden sm:inline">Exit</span>
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="absolute bottom-0 left-0 right-0 h-1 bg-[#E7ECE5]">
          <div
            className="h-full bg-[#1D4B34] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </header>

      {/* Active Timers Strip (if any running) */}
      {timers.length > 0 && (
        <div className="border-b border-[#E4E7DF] bg-[#152B1F] px-4 py-2 text-white">
          <div className="mx-auto flex max-w-4xl items-center gap-2 overflow-x-auto">
            <span className="shrink-0 text-[11px] font-semibold tracking-wide text-[#A9C7B5] uppercase">
              Timers:
            </span>
            {timers.map((t) => (
              <span
                key={t.id}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                  t.finished
                    ? 'bg-[#D97706] text-white'
                    : 'bg-white/10 text-[#F5D380]'
                }`}
              >
                <Timer className="h-3.5 w-3.5" />
                <span className="max-w-[140px] truncate">{t.label}</span>
                <span className="font-mono tabular-nums">
                  {t.finished ? 'Done!' : formatTimerClock(t.remainingSeconds)}
                </span>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Main Counter Stage + Optional Ingredient Peek Drawer */}
      <div className="relative flex flex-1 overflow-hidden">
        <main className="flex flex-1 flex-col items-center justify-center overflow-y-auto px-4 py-6 sm:px-8">
          <div className="w-full max-w-3xl rounded-3xl border border-[#E4E7DF] bg-[#FFFFFF] p-6 shadow-sm sm:p-10">
            {/* Step Action Header */}
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#DCF3E5] text-[#1D4B34]">
                  <ActionIcon className="h-7 w-7" />
                </div>
                <div>
                  <span className="inline-block rounded-full bg-[#F1F4EE] px-2.5 py-0.5 font-mono text-xs font-semibold text-[#1D4B34]">
                    Step {safeIdx + 1}
                  </span>
                  <p className="mt-0.5 text-sm font-semibold text-[#4C6355]">
                    {action.verb}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {recipe.cook_temp_setting && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#F3D9C6] bg-[#FFF5EC] px-3 py-1.5 text-xs font-semibold text-[#9A3412]">
                    <Flame className="h-3.5 w-3.5" />
                    {convertTempText(recipe.cook_temp_setting, unitSystem)}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => onMarkStepChecked(safeIdx, !isCurrentDone)}
                  className={`inline-flex h-10 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition-colors ${
                    isCurrentDone
                      ? 'border-[#1D4B34] bg-[#DCF3E5] text-[#1D4B34]'
                      : 'border-[#D8E2DB] bg-[#F6F7F2] text-[#4C6355] hover:bg-white'
                  }`}
                >
                  <Check className="h-4 w-4" />
                  {isCurrentDone ? 'Completed' : 'Mark Done'}
                </button>
              </div>
            </div>

            {/* Huge Legible Step Text */}
            <p className="text-xl leading-relaxed font-medium text-[#152B1F] sm:text-2xl md:text-[28px] md:leading-relaxed">
              {currentStepText}
            </p>

            {/* Tap-to-start Step Timers */}
            {stepTimers.length > 0 && (
              <div className="mt-7 flex flex-wrap items-center gap-2.5 border-t border-[#F0F2EC] pt-5">
                <span className="text-xs font-semibold tracking-wide text-[#5A7063] uppercase">
                  Start timer:
                </span>
                {stepTimers.map((st) => (
                  <button
                    key={st.label}
                    type="button"
                    onClick={() =>
                      onStartTimer(
                        `Step ${safeIdx + 1} · ${st.label}`,
                        st.seconds,
                        recipe.title,
                      )
                    }
                    className="inline-flex h-11 items-center gap-2 rounded-full bg-[#1D4B34] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#163B28]"
                  >
                    <Timer className="h-4 w-4 text-[#F5D380]" />
                    <span>Start {st.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Step Dots Quick Jump */}
          {steps.length <= 16 && (
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
              {steps.map((_, idx) => {
                const done = checkedSteps.has(idx);
                const current = idx === safeIdx;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setStepIdx(idx)}
                    aria-label={`Jump to step ${idx + 1}`}
                    className={`h-3 rounded-full transition-all ${
                      current
                        ? 'w-8 bg-[#1D4B34]'
                        : done
                          ? 'w-3 bg-[#65A383]'
                          : 'w-3 bg-[#D4DDD7] hover:bg-[#9AB3A4]'
                    }`}
                  />
                );
              })}
            </div>
          )}
        </main>

        {/* Collapsible Ingredient Peek Panel */}
        {showIngredients && (
          <aside className="absolute inset-y-0 right-0 z-10 flex w-full max-w-sm flex-col border-l border-[#E4E7DF] bg-[#FFFFFF] shadow-2xl md:static md:w-88 md:shadow-none">
            <div className="flex items-center justify-between border-b border-[#E4E7DF] px-4 py-3">
              <div>
                <h3 className="font-serif text-base font-semibold text-[#152B1F]">
                  Ingredients
                </h3>
                <p className="text-[11px] text-[#5A7063]">
                  {servingScale !== 1 ? `${servingScale}× scaled · ` : ''}
                  {unitSystem === 'original'
                    ? 'Original units'
                    : unitSystem === 'us'
                      ? 'US units'
                      : 'Metric units'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowIngredients(false)}
                aria-label="Close ingredients drawer"
                className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E4E7DF] text-[#4C6355] hover:bg-[#F6F7F2]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4">
              <ul className="space-y-2">
                {formattedIngredients.map((item, idx) => {
                  if (item.subheading) {
                    return (
                      <li
                        key={idx}
                        className="pt-2 text-xs font-bold tracking-wide text-[#1D4B34] uppercase"
                      >
                        {item.rest}
                      </li>
                    );
                  }
                  const checked = checkedIngredients.has(idx);
                  return (
                    <li key={idx}>
                      <button
                        type="button"
                        onClick={() => onToggleIngredient(idx)}
                        className={`flex w-full items-start gap-2.5 rounded-xl border p-2.5 text-left text-sm transition-colors ${
                          checked
                            ? 'border-[#ECEFE7] bg-[#F6F7F2] text-[#7C8F83] line-through'
                            : 'border-[#E4E7DF] bg-white text-[#152B1F] hover:border-[#1D4B34]/40'
                        }`}
                      >
                        <span
                          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                            checked
                              ? 'border-[#1D4B34] bg-[#1D4B34] text-white'
                              : 'border-[#B8C7BE] bg-white text-transparent'
                          }`}
                        >
                          <Check className="h-3 w-3" />
                        </span>
                        <span className="leading-snug">
                          {item.qty && (
                            <strong className="mr-1 font-semibold text-[#1D4B34]">
                              {item.qty}
                            </strong>
                          )}
                          {item.rest}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          </aside>
        )}
      </div>

      {/* Bottom Oversized Navigation Bar */}
      <footer className="border-t border-[#E4E7DF] bg-[#FFFFFF] px-4 py-3.5 sm:px-6">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
            disabled={safeIdx === 0}
            className="inline-flex h-14 min-w-[116px] items-center justify-center gap-2 rounded-2xl border border-[#D8E2DB] bg-[#F6F7F2] px-5 text-base font-semibold text-[#152B1F] transition-colors hover:bg-[#E7ECE5] disabled:opacity-40"
          >
            <ChevronLeft className="h-5 w-5" />
            <span>Previous</span>
          </button>

          <span className="hidden font-mono text-sm font-semibold text-[#5A7063] sm:inline">
            {safeIdx + 1} / {steps.length}
          </span>

          <button
            type="button"
            onClick={handleDoneAndNext}
            className="inline-flex h-14 flex-1 items-center justify-center gap-2 rounded-2xl bg-[#1D4B34] px-6 text-base font-semibold text-white shadow-sm transition-colors hover:bg-[#163B28] sm:flex-none sm:min-w-[200px]"
          >
            <span>{isLastStep ? 'Finish Recipe' : 'Done & Next'}</span>
            {isLastStep ? (
              <Check className="h-5 w-5" />
            ) : (
              <ChevronRight className="h-5 w-5" />
            )}
          </button>
        </div>
      </footer>
    </div>
  );
};
