import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  Heart,
  Plus,
  Search,
  ShoppingBasket,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { PLANNER_DAYS, PLANNER_SLOTS } from '../config';
import type {
  MealPlanState,
  PlannerDay,
  PlannerSlot,
  PreparedRecipe,
} from '../types';

interface MealPlannerModalProps {
  open: boolean;
  mealPlan: MealPlanState;
  allRecipes: PreparedRecipe[];
  selectedRecipe: PreparedRecipe | null;
  pendingRecipeToPlan: PreparedRecipe | null;
  favoriteSet: Set<string>;
  wantToCookSet: Set<string>;
  onClose: () => void;
  onAssignSlot: (day: PlannerDay, slot: PlannerSlot, recipe: PreparedRecipe) => void;
  onClearSlot: (day: PlannerDay, slot: PlannerSlot) => void;
  onClearWeek: () => void;
  onClearPendingRecipe: () => void;
  onOpenRecipe: (recipeId: string) => void;
  onSendWeekToShoppingList: () => void;
}

const DAY_FULL_LABEL: Record<PlannerDay, string> = {
  Mon: 'Monday',
  Tue: 'Tuesday',
  Wed: 'Wednesday',
  Thu: 'Thursday',
  Fri: 'Friday',
  Sat: 'Saturday',
  Sun: 'Sunday',
};

export const MealPlannerModal: React.FC<MealPlannerModalProps> = ({
  open,
  mealPlan,
  allRecipes,
  selectedRecipe,
  pendingRecipeToPlan,
  favoriteSet,
  wantToCookSet,
  onClose,
  onAssignSlot,
  onClearSlot,
  onClearWeek,
  onClearPendingRecipe,
  onOpenRecipe,
  onSendWeekToShoppingList,
}) => {
  const [activeMobileDay, setActiveMobileDay] = useState<PlannerDay>('Mon');
  const [pickingSlot, setPickingSlot] = useState<{
    day: PlannerDay;
    slot: PlannerSlot;
  } | null>(null);
  const [pickerTab, setPickerTab] = useState<'search' | 'favorites' | 'want'>('search');
  const [pickerQuery, setPickerQuery] = useState('');
  const [confirmClearWeek, setConfirmClearWeek] = useState(false);

  useEffect(() => {
    if (!open) {
      setPickingSlot(null);
      setPickerQuery('');
      setConfirmClearWeek(false);
      return;
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (pickingSlot) {
          setPickingSlot(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, pickingSlot, onClose]);

  const plannedCount = useMemo(() => {
    let count = 0;
    for (const day of PLANNER_DAYS) {
      for (const slot of PLANNER_SLOTS) {
        if (mealPlan[day]?.[slot]) count += 1;
      }
    }
    return count;
  }, [mealPlan]);

  const pickerResults = useMemo(() => {
    if (!pickingSlot) return [];
    const q = pickerQuery.trim().toLowerCase();
    let pool: PreparedRecipe[] = allRecipes;
    if (pickerTab === 'favorites') {
      pool = allRecipes.filter((r) => favoriteSet.has(r.id));
    } else if (pickerTab === 'want') {
      pool = allRecipes.filter((r) => wantToCookSet.has(r.id));
    }

    if (!q) {
      return pool.slice(0, 18);
    }
    const terms = q.split(/\s+/).filter(Boolean);
    const matches: PreparedRecipe[] = [];
    for (const r of pool) {
      if (terms.every((t) => r._searchText.includes(t))) {
        matches.push(r);
        if (matches.length >= 20) break;
      }
    }
    return matches;
  }, [pickingSlot, pickerQuery, pickerTab, allRecipes, favoriteSet, wantToCookSet]);

  if (!open) return null;

  const handleSlotClick = (day: PlannerDay, slot: PlannerSlot) => {
    if (pendingRecipeToPlan) {
      onAssignSlot(day, slot, pendingRecipeToPlan);
      onClearPendingRecipe();
      return;
    }
    setPickingSlot({ day, slot });
    setPickerQuery('');
    setPickerTab(favoriteSet.size > 0 ? 'favorites' : 'search');
  };

  const renderDayCard = (day: PlannerDay) => (
    <div
      key={day}
      className="flex flex-col rounded-2xl border border-[#E4E7DF] bg-[#FFFFFF] p-3.5 shadow-2xs"
    >
      <div className="mb-2.5 flex items-center justify-between border-b border-[#F0F2EC] pb-2">
        <h3 className="font-serif text-base font-semibold text-[#152B1F]">
          {DAY_FULL_LABEL[day]}
        </h3>
        <span className="font-mono text-[11px] text-[#6B7E72]">
          {PLANNER_SLOTS.filter((s) => Boolean(mealPlan[day]?.[s])).length}/3
        </span>
      </div>

      <div className="space-y-2">
        {PLANNER_SLOTS.map((slot) => {
          const entry = mealPlan[day]?.[slot];
          return (
            <div
              key={slot}
              className={`rounded-xl border p-2.5 transition-colors ${
                entry
                  ? 'border-[#CFE3D6] bg-[#F4FAF6]'
                  : pendingRecipeToPlan
                    ? 'border-dashed border-[#1D4B34]/50 bg-[#DCF3E5]/35 hover:bg-[#DCF3E5]/70'
                    : 'border-dashed border-[#DCE2DA] bg-[#FAFBF8] hover:border-[#1D4B34]/40'
              }`}
            >
              <div className="mb-1 flex items-center justify-between">
                <span className="text-[11px] font-semibold tracking-wide text-[#4C6355] uppercase">
                  {slot}
                </span>
                {entry && (
                  <button
                    type="button"
                    onClick={() => onClearSlot(day, slot)}
                    aria-label={`Remove ${entry.title} from ${day} ${slot}`}
                    className="flex h-6 w-6 items-center justify-center rounded-full text-[#6B7E72] hover:bg-white hover:text-[#B91C1C]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {entry ? (
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onOpenRecipe(entry.recipeId);
                      onClose();
                    }}
                    className="line-clamp-2 text-left text-xs font-semibold leading-snug text-[#152B1F] hover:text-[#1D4B34] hover:underline"
                  >
                    {entry.title}
                  </button>
                  {pendingRecipeToPlan && (
                    <button
                      type="button"
                      onClick={() => handleSlotClick(day, slot)}
                      className="shrink-0 rounded-full bg-[#1D4B34] px-2 py-0.5 text-[10px] font-semibold text-white"
                    >
                      Replace
                    </button>
                  )}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => handleSlotClick(day, slot)}
                  className="flex w-full items-center gap-1.5 py-0.5 text-left text-xs font-medium text-[#4C6355] hover:text-[#1D4B34]"
                >
                  <Plus className="h-3.5 w-3.5 shrink-0 text-[#1D4B34]" />
                  <span className="truncate">
                    {pendingRecipeToPlan
                      ? `Place here`
                      : `Add ${slot.toLowerCase()}`}
                  </span>
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#152B1F]/50 p-3 backdrop-blur-xs sm:p-5"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Weekly Meal Planner"
    >
      <div
        className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-[#E4E7DF] bg-[#F6F7F2] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E4E7DF] bg-[#FFFFFF] px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#DCF3E5] text-[#1D4B34]">
              <CalendarDays className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-serif text-lg font-semibold leading-tight text-[#152B1F]">
                Weekly Meal Planner
              </h2>
              <p className="text-xs text-[#4C6355]">
                {plannedCount === 0
                  ? 'Plan dinners or prep ahead for the week'
                  : `${plannedCount} meal${plannedCount === 1 ? '' : 's'} planned this week`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onSendWeekToShoppingList}
              disabled={plannedCount === 0}
              className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-full bg-[#1D4B34] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#163B28] disabled:opacity-45"
            >
              <ShoppingBasket className="h-4 w-4 shrink-0" />
              <span>Send Week to Shopping List</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close meal planner"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#E4E7DF] bg-white text-[#4C6355] hover:bg-[#F6F7F2]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Pending recipe placement banner */}
        {pendingRecipeToPlan && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#CFE3D6] bg-[#DCF3E5] px-5 py-2.5 text-xs text-[#152B1F]">
            <span className="flex items-center gap-2 font-medium">
              <Sparkles className="h-4 w-4 shrink-0 text-[#1D4B34]" />
              Tap any day &amp; meal slot below to schedule{' '}
              <strong>{pendingRecipeToPlan.title}</strong>
            </span>
            <button
              type="button"
              onClick={onClearPendingRecipe}
              className="rounded-full bg-white/80 px-2.5 py-1 text-[11px] font-semibold text-[#1D4B34] hover:bg-white"
            >
              Cancel
            </button>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {pickingSlot ? (
            /* Recipe Picker View for Selected Slot */
            <div className="mx-auto max-w-2xl rounded-2xl border border-[#E4E7DF] bg-[#FFFFFF] p-4 shadow-sm sm:p-5">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div>
                  <h3 className="font-serif text-base font-semibold text-[#152B1F]">
                    Choose recipe for {DAY_FULL_LABEL[pickingSlot.day]} {pickingSlot.slot}
                  </h3>
                  <p className="text-xs text-[#4C6355]">
                    Search all {allRecipes.length.toLocaleString()} recipes or pick from your saved lists.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPickingSlot(null)}
                  className="inline-flex h-9 items-center gap-1 rounded-full border border-[#D8E2DB] px-3 text-xs font-semibold text-[#4C6355] hover:bg-[#F6F7F2]"
                >
                  Back
                </button>
              </div>

              {selectedRecipe && (
                <button
                  type="button"
                  onClick={() => {
                    onAssignSlot(pickingSlot.day, pickingSlot.slot, selectedRecipe);
                    setPickingSlot(null);
                  }}
                  className="mb-3 flex w-full items-center justify-between gap-2 rounded-xl border border-[#CFE3D6] bg-[#DCF3E5]/60 px-3.5 py-2.5 text-left transition-colors hover:bg-[#DCF3E5]"
                >
                  <div className="min-w-0">
                    <span className="text-[10px] font-bold tracking-wide text-[#1D4B34] uppercase">
                      Currently Viewing
                    </span>
                    <p className="truncate text-sm font-semibold text-[#152B1F]">
                      {selectedRecipe.title}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-[#1D4B34] px-3 py-1 text-xs font-semibold text-white">
                    Assign
                  </span>
                </button>
              )}

              <div className="mb-3 flex flex-wrap items-center gap-2">
                <div className="relative min-w-[200px] flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7E72]" />
                  <input
                    type="text"
                    value={pickerQuery}
                    onChange={(e) => {
                      setPickerQuery(e.target.value);
                      if (e.target.value.trim()) setPickerTab('search');
                    }}
                    placeholder="Search recipes by title or ingredient..."
                    autoFocus
                    className="h-10 w-full rounded-full border border-[#D8E2DB] bg-[#F6F7F2] pl-9 pr-4 text-sm text-[#152B1F] placeholder:text-[#6B7E72] focus:border-[#1D4B34] focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="flex items-center gap-1 rounded-full bg-[#F1F4EE] p-1">
                  {(
                    [
                      ['search', 'All'],
                      ['favorites', `Favorites (${favoriteSet.size})`],
                      ['want', `Want to Cook (${wantToCookSet.size})`],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setPickerTab(id)}
                      className={`h-8 whitespace-nowrap rounded-full px-3 text-xs font-semibold transition-colors ${
                        pickerTab === id
                          ? 'bg-[#1D4B34] text-white'
                          : 'text-[#4C6355] hover:text-[#152B1F]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="max-h-72 space-y-1.5 overflow-y-auto pr-1">
                {pickerResults.length === 0 ? (
                  <p className="py-8 text-center text-xs text-[#6B7E72]">
                    No matching recipes found. Try searching all recipes above.
                  </p>
                ) : (
                  pickerResults.map((recipe) => (
                    <button
                      key={recipe.id}
                      type="button"
                      onClick={() => {
                        onAssignSlot(pickingSlot.day, pickingSlot.slot, recipe);
                        setPickingSlot(null);
                      }}
                      className="flex w-full items-center justify-between gap-3 rounded-xl border border-[#ECEFE7] bg-[#FAFBF8] px-3.5 py-2.5 text-left transition-colors hover:border-[#1D4B34] hover:bg-[#F4FAF6]"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-[#152B1F]">
                          {recipe.title}
                        </p>
                        <p className="truncate text-[11px] text-[#5A7063]">
                          {recipe.category} · {recipe.source_title}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        {favoriteSet.has(recipe.id) && (
                          <Heart className="h-3.5 w-3.5 fill-[#DC2626] text-[#DC2626]" />
                        )}
                        <span className="rounded-full bg-[#DCF3E5] px-2.5 py-1 text-xs font-semibold text-[#1D4B34]">
                          Add
                        </span>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>
          ) : (
            <>
              {/* Mobile Day Selector */}
              <div className="mb-3 flex gap-1.5 overflow-x-auto pb-1 md:hidden">
                {PLANNER_DAYS.map((day) => {
                  const count = PLANNER_SLOTS.filter((s) =>
                    Boolean(mealPlan[day]?.[s]),
                  ).length;
                  const active = activeMobileDay === day;
                  return (
                    <button
                      key={day}
                      type="button"
                      onClick={() => setActiveMobileDay(day)}
                      className={`flex h-10 shrink-0 items-center gap-1 rounded-full px-3.5 text-xs font-semibold transition-colors ${
                        active
                          ? 'bg-[#1D4B34] text-white'
                          : 'border border-[#E4E7DF] bg-white text-[#4C6355]'
                      }`}
                    >
                      <span>{day}</span>
                      {count > 0 && (
                        <span
                          className={`rounded-full px-1.5 text-[10px] ${
                            active
                              ? 'bg-white/20 text-white'
                              : 'bg-[#DCF3E5] text-[#1D4B34]'
                          }`}
                        >
                          {count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Mobile single-day view */}
              <div className="md:hidden">{renderDayCard(activeMobileDay)}</div>

              {/* Desktop full-week grid */}
              <div className="hidden grid-cols-2 gap-3 md:grid lg:grid-cols-3 xl:grid-cols-4">
                {PLANNER_DAYS.map((day) => renderDayCard(day))}
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E4E7DF] bg-[#FFFFFF] px-5 py-3">
          <span className="text-xs text-[#5A7063]">
            Click any planned dish to jump straight to Cook View.
          </span>

          {plannedCount > 0 && (
            confirmClearWeek ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setConfirmClearWeek(false)}
                  className="h-9 rounded-full border border-[#D8E2DB] px-3 text-xs font-medium text-[#4C6355]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClearWeek();
                    setConfirmClearWeek(false);
                  }}
                  className="h-9 rounded-full bg-[#B91C1C] px-3.5 text-xs font-semibold text-white"
                >
                  Clear Entire Week
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClearWeek(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-semibold text-[#991B1B] hover:bg-[#FEE2E2]"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Clear Week
              </button>
            )
          )}
        </div>
      </div>
    </div>
  );
};
