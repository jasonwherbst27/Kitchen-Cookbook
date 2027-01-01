import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  BookOpen,
  Calendar,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Flame,
  Heart,
  Maximize2,
  Pin,
  Plus,
  Printer,
  RotateCcw,
  ShoppingBasket,
  StickyNote,
  Sun,
  Timer,
  Trash2,
  Type,
  Users,
  X,
} from 'lucide-react';
import { MEAL_TIMES } from '../config';
import {
  CookLogEntry,
  KitchenTimer,
  MatchInfo,
  MealTime,
  PreparedRecipe,
  TextScale,
  UnitSystem,
} from '../types';
import { ingredientLineMatches, parseRecipeNotes } from '../utils/cookbookEngine';
import {
  extractIngredientQuantity,
  extractStepTimers,
  getRecipeIconStrip,
  resolveIngredientVisual,
  resolveRecipeMethod,
  resolveStepAction,
  scaleQuantityText,
} from '../utils/iconMapper';
import {
  formatCookDate,
  getLocalTodayIso,
  getSuggestedMealForNow,
} from '../utils/storage';
import { convertIngredientLine, convertTempText } from '../utils/unitConverter';
import { FocusCookModal } from './FocusCookModal';
import { ThermometerSafeIcon } from './KitchenIcons';

export interface CookingTabItem {
  id: string;
  title: string;
  pinned: boolean;
}

interface CookViewProps {
  recipe: PreparedRecipe | null;
  match: MatchInfo | null;
  isFavorite: boolean;
  onToggleFavorite: (recipeId: string) => void;
  isWantToCook: boolean;
  onToggleWantToCook: (recipeId: string) => void;
  cookLogs: CookLogEntry[];
  onAddCookLog: (recipeId: string, date: string, meal: MealTime) => void;
  onRemoveCookLog: (recipeId: string, entryId: string) => void;
  personalNote: string;
  onUpdatePersonalNote: (recipeId: string, note: string) => void;
  textScale: TextScale;
  onCycleTextScale: () => void;
  unitSystem: UnitSystem;
  onUnitSystemChange: (unit: UnitSystem) => void;
  checkedIngredients: number[];
  checkedSteps: number[];
  onToggleIngredient: (recipeId: string, index: number) => void;
  onToggleStep: (recipeId: string, index: number) => void;
  onSetStepChecked: (recipeId: string, index: number, checked: boolean) => void;
  onClearChecks: (recipeId: string) => void;
  onHandIngredients: string[];
  pantryEnabled: boolean;
  enabledStaples: string[];
  ownedSpices: string[];
  timers: KitchenTimer[];
  onStartTimer: (label: string, seconds: number, recipeTitle?: string) => void;
  onAddMissingToShoppingList: (recipe: PreparedRecipe, scale: number) => void;
  onAddIngredientToShoppingList: (text: string, recipe: PreparedRecipe) => void;
  onPlanRecipe: (recipe: PreparedRecipe) => void;
  recentTabs: CookingTabItem[];
  onSelectRecipe: (recipeId: string) => void;
  onTogglePinRecipe: (recipeId: string) => void;
  onCloseRecentTab: (recipeId: string) => void;
  isUserRecipe?: boolean;
  onDeleteUserRecipe?: (recipeId: string) => void;
  cookContainerRef?: React.RefObject<HTMLDivElement | null>;
}

const SCALE_OPTIONS = [
  { value: 0.5, label: '½×' },
  { value: 1, label: '1×' },
  { value: 2, label: '2×' },
  { value: 3, label: '3×' },
] as const;

const UNIT_OPTIONS: ReadonlyArray<{ value: UnitSystem; label: string }> = [
  { value: 'original', label: 'Orig' },
  { value: 'us', label: 'US' },
  { value: 'metric', label: 'Metric' },
];

export const CookView: React.FC<CookViewProps> = ({
  recipe,
  match,
  isFavorite,
  onToggleFavorite,
  isWantToCook,
  onToggleWantToCook,
  cookLogs,
  onAddCookLog,
  onRemoveCookLog,
  personalNote,
  onUpdatePersonalNote,
  textScale,
  onCycleTextScale,
  unitSystem,
  onUnitSystemChange,
  checkedIngredients,
  checkedSteps,
  onToggleIngredient,
  onToggleStep,
  onSetStepChecked,
  onClearChecks,
  onHandIngredients,
  pantryEnabled,
  enabledStaples,
  ownedSpices,
  timers,
  onStartTimer,
  onAddMissingToShoppingList,
  onAddIngredientToShoppingList,
  onPlanRecipe,
  recentTabs,
  onSelectRecipe,
  onTogglePinRecipe,
  onCloseRecentTab,
  isUserRecipe = false,
  onDeleteUserRecipe,
  cookContainerRef,
}) => {
  const [notesOpen, setNotesOpen] = useState(false);
  const [cookLoggerOpen, setCookLoggerOpen] = useState(false);
  const [logDate, setLogDate] = useState<string>(() => getLocalTodayIso());
  const [logMeal, setLogMeal] = useState<MealTime>(() =>
    getSuggestedMealForNow(),
  );
  const [servingScale, setServingScale] = useState<number>(1);
  const [focusModeOpen, setFocusModeOpen] = useState(false);
  const [wakeLockActive, setWakeLockActive] = useState(false);
  const wakeLockRef = useRef<{ release: () => Promise<void> } | null>(null);

  const wakeLockSupported =
    typeof navigator !== 'undefined' && 'wakeLock' in navigator;

  // Collapse personal notes, reset scale, and close logger/focus mode when switching recipes
  useEffect(() => {
    setNotesOpen(false);
    setCookLoggerOpen(false);
    setFocusModeOpen(false);
    setServingScale(1);
  }, [recipe?.id]);

  // Clean up wake lock on unmount
  useEffect(() => {
    return () => {
      if (wakeLockRef.current) {
        wakeLockRef.current.release().catch(() => {});
        wakeLockRef.current = null;
      }
    };
  }, []);

  const toggleWakeLock = async () => {
    if (!wakeLockSupported) return;
    if (wakeLockActive) {
      if (wakeLockRef.current) {
        await wakeLockRef.current.release().catch(() => {});
        wakeLockRef.current = null;
      }
      setWakeLockActive(false);
      return;
    }
    try {
      const nav = navigator as Navigator & {
        wakeLock?: {
          request: (type: 'screen') => Promise<{
            release: () => Promise<void>;
            addEventListener?: (e: string, cb: () => void) => void;
          }>;
        };
      };
      const sentinel = await nav.wakeLock?.request('screen');
      if (sentinel) {
        wakeLockRef.current = sentinel;
        setWakeLockActive(true);
        sentinel.addEventListener?.('release', () => {
          setWakeLockActive(false);
          wakeLockRef.current = null;
        });
      }
    } catch {
      setWakeLockActive(false);
    }
  };

  const parsedNotes = useMemo(
    () =>
      recipe
        ? parseRecipeNotes(recipe.notes)
        : { safetyNotes: [], otherNotes: [] },
    [recipe],
  );

  if (!recipe) {
    return (
      <div className="h-full bg-white flex flex-col items-center justify-center text-center px-6 py-12">
        <BookOpen
          className="w-10 h-10 text-[#A8BFB1] mb-4"
          aria-hidden="true"
        />
        <h2 className="font-display text-xl font-semibold text-[#152B1F] mb-2">
          Select a recipe to start cooking
        </h2>
        <p className="text-sm text-[#5B7466] max-w-sm leading-relaxed">
          Choose any dish from the list to view visual ingredient tiles,
          action-icon steps, timers, and your personal kitchen notes.
        </p>
      </div>
    );
  }

  const checkedIngSet = new Set(checkedIngredients);
  const checkedStepSet = new Set(checkedSteps);
  const totalChecked = checkedIngredients.length + checkedSteps.length;
  const isModern = recipe._era === 'modern_pdf';
  const method = resolveRecipeMethod(recipe);
  const MethodIcon = method.Icon;
  const heroIcons = getRecipeIconStrip(recipe, 5);
  const isCooked = cookLogs.length > 0;
  const latestCook = cookLogs[0] ?? null;
  const hasPersonalNote = personalNote.trim().length > 0;

  const ingTextClass =
    textScale === 'xlarge'
      ? 'text-[17px] sm:text-[18px] leading-snug'
      : textScale === 'large'
        ? 'text-[15.5px] sm:text-[16.5px] leading-snug'
        : 'text-[14px] sm:text-[15px] leading-snug';

  const stepTextClass =
    textScale === 'xlarge'
      ? 'text-[19px] leading-[1.72]'
      : textScale === 'large'
        ? 'text-[17.5px] leading-[1.7]'
        : 'text-[16px] leading-[1.68]';

  const textScaleLabel =
    textScale === 'normal' ? 'A' : textScale === 'large' ? 'A+' : 'A++';

  const openCookLogger = () => {
    setLogDate(getLocalTodayIso());
    setLogMeal(getSuggestedMealForNow());
    setCookLoggerOpen((prev) => !prev);
  };

  const handleSaveCookLog = (e: React.FormEvent) => {
    e.preventDefault();
    onAddCookLog(recipe.id, logDate || getLocalTodayIso(), logMeal);
    setCookLoggerOpen(false);
  };

  const startTimer = (label: string, seconds: number, stepNumber: number) => {
    onStartTimer(`Step ${stepNumber} · ${label}`, seconds, recipe.title);
  };

  // Build clean divider info items strictly from real non-null fields + cooking technique
  const infoItems: Array<{
    label: string;
    value: string;
    icon: React.ReactNode;
  }> = [
    {
      label: 'Technique',
      value: recipe.cooking_technique || method.label,
      icon: (
        <MethodIcon
          className="w-5 h-5 text-[#1D4B34] shrink-0"
          strokeWidth={1.35}
        />
      ),
    },
  ];
  if (recipe.prep_time) {
    infoItems.push({
      label: 'Prep',
      value: recipe.prep_time,
      icon: (
        <Clock
          className="w-4.5 h-4.5 text-[#5D7A6B] shrink-0"
          aria-hidden="true"
        />
      ),
    });
  }
  if (recipe.cook_time) {
    infoItems.push({
      label: 'Cook Time',
      value: recipe.cook_time,
      icon: (
        <Clock
          className="w-4.5 h-4.5 text-[#C98A1A] shrink-0"
          aria-hidden="true"
        />
      ),
    });
  }
  if (recipe.cook_temp_setting) {
    const isSousVide = recipe.cooking_technique === 'Sous Vide';
    infoItems.push({
      label: isSousVide ? 'Water Bath' : 'Temp / Setting',
      value: convertTempText(recipe.cook_temp_setting, unitSystem),
      icon: isSousVide ? (
        <ThermometerSafeIcon
          className="w-5 h-5 text-[#1D4B34] shrink-0"
          strokeWidth={1.45}
        />
      ) : (
        <Flame
          className="w-4.5 h-4.5 text-[#C65B2B] shrink-0"
          aria-hidden="true"
        />
      ),
    });
  }
  if (recipe.servings) {
    infoItems.push({
      label: 'Servings',
      value: recipe.servings,
      icon: (
        <Users
          className="w-4.5 h-4.5 text-[#1D4B34] shrink-0"
          aria-hidden="true"
        />
      ),
    });
  }

  return (
    <div className="relative h-full w-full min-h-0 min-w-0 max-w-full flex flex-col overflow-hidden bg-white text-[#152B1F] @container">
      {/* Recently Viewed & Pinned Active Cooking Tabs */}
      {recentTabs.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 border-b border-[#E3ECE6] bg-[#F5F8F5] px-4 py-2 shrink-0 print:hidden">
          <span className="text-[11px] font-semibold text-[#5B7466] whitespace-nowrap mr-0.5">
            Cooking tabs:
          </span>
          {recentTabs.map((tab) => {
            const isCurrent = tab.id === recipe.id;
            return (
              <div
                key={tab.id}
                className={`inline-flex h-8 max-w-full items-center rounded-full border pl-2.5 pr-1 text-xs transition-colors ${
                  isCurrent
                    ? 'border-[#1D4B34] bg-[#1D4B34] text-white'
                    : tab.pinned
                      ? 'border-[#A7C8B5] bg-[#DCF3E5]/70 text-[#143B28]'
                      : 'border-[#D8E2DB] bg-white text-[#284435] hover:border-[#9EB9AA]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectRecipe(tab.id)}
                  className="max-w-[140px] truncate font-semibold cursor-pointer pr-1"
                  title={tab.title}
                >
                  {tab.title}
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onTogglePinRecipe(tab.id);
                  }}
                  aria-label={
                    tab.pinned ? `Unpin ${tab.title}` : `Pin ${tab.title} while cooking`
                  }
                  title={tab.pinned ? 'Pinned (click to unpin)' : 'Pin tab while cooking'}
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full transition-colors cursor-pointer ${
                    isCurrent
                      ? tab.pinned
                        ? 'text-[#F5D380]'
                        : 'text-white/65 hover:text-white'
                      : tab.pinned
                        ? 'text-[#1D4B34]'
                        : 'text-[#7C9386] hover:text-[#1D4B34]'
                  }`}
                >
                  <Pin
                    className={`h-3 w-3 ${tab.pinned ? 'fill-current' : ''}`}
                    aria-hidden="true"
                  />
                </button>
                {recentTabs.length > 1 && !tab.pinned && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onCloseRecentTab(tab.id);
                    }}
                    aria-label={`Close ${tab.title} tab`}
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full transition-colors cursor-pointer ${
                      isCurrent
                        ? 'text-white/70 hover:bg-white/15 hover:text-white'
                        : 'text-[#7C9386] hover:bg-[#EDF4EF] hover:text-[#152B1F]'
                    }`}
                  >
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      <div
        ref={cookContainerRef}
        className="flex-1 min-h-0 min-w-0 overflow-y-auto overflow-x-hidden cookbook-scroll bg-white"
      >
        {/* Soft Botanical Sage Hero Header */}
        <div className="bg-gradient-to-b from-[#E1F0E8] via-[#EEF6F1] to-white border-b border-[#E5EEE8]">
          <div className="w-full min-w-0 max-w-3xl mx-auto px-4 @[560px]:px-8 pt-5 pb-5 space-y-4">
            {/* Top metadata + Personal Status Actions (Heart, Want to Cook, Cooked) */}
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                <span
                  className={`font-bold ${
                    isModern ? 'text-[#1D4B34]' : 'text-[#B37516]'
                  }`}
                >
                  {isModern ? 'Modern' : 'Vintage'}
                </span>
                {recipe.category && (
                  <>
                    <span className="text-[#AFC2B6]" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-[#456152] font-semibold">
                      {recipe.category}
                    </span>
                  </>
                )}
                {recipe.cooking_technique && (
                  <>
                    <span className="text-[#AFC2B6]" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-[#1D4B34] font-semibold">
                      {recipe.cooking_technique}
                    </span>
                  </>
                )}
              </div>

              {/* Three Primary Personal Status Indicators */}
              <div className="flex flex-wrap items-center gap-1.5 print:hidden">
                <button
                  type="button"
                  onClick={() => onToggleFavorite(recipe.id)}
                  aria-pressed={isFavorite}
                  title={isFavorite ? 'Remove favorite' : 'Mark as favorite'}
                  className={`min-h-[40px] px-3.5 rounded-full border text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                    isFavorite
                      ? 'bg-[#1D4B34] border-[#1D4B34] text-white'
                      : 'bg-white border-[#CBDAD0] text-[#1D4B34] hover:bg-[#ECF4EF]'
                  }`}
                >
                  <Heart
                    className={`w-3.5 h-3.5 ${isFavorite ? 'fill-white' : ''}`}
                    aria-hidden="true"
                  />
                  {isFavorite ? 'Favorite' : 'Favorite'}
                </button>

                <button
                  type="button"
                  onClick={() => onToggleWantToCook(recipe.id)}
                  aria-pressed={isWantToCook}
                  title={
                    isWantToCook
                      ? 'Remove from Want to Cook list'
                      : 'Add to Want to Cook list'
                  }
                  className={`min-h-[40px] px-3.5 rounded-full border text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer ${
                    isWantToCook
                      ? 'bg-[#FEF3D6] border-[#D99B26] text-[#7D4C05]'
                      : 'bg-white border-[#CBDAD0] text-[#1D4B34] hover:bg-[#ECF4EF]'
                  }`}
                >
                  <Bookmark
                    className={`w-3.5 h-3.5 ${
                      isWantToCook ? 'fill-[#B37516] text-[#B37516]' : ''
                    }`}
                    aria-hidden="true"
                  />
                  {isWantToCook ? 'Want to Cook' : 'Cook Later'}
                </button>

                <button
                  type="button"
                  onClick={openCookLogger}
                  aria-expanded={cookLoggerOpen}
                  title="Log date & meal cooked (saved on this device)"
                  className={`min-h-[40px] px-3.5 rounded-full border text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer tabular-nums ${
                    isCooked
                      ? 'bg-[#DCF3E5] border-[#1D4B34] text-[#143B28]'
                      : 'bg-white border-[#CBDAD0] text-[#1D4B34] hover:bg-[#ECF4EF]'
                  }`}
                >
                  <CheckCircle2
                    className={`w-3.5 h-3.5 ${
                      isCooked ? 'text-[#1D4B34]' : ''
                    }`}
                    aria-hidden="true"
                  />
                  {isCooked
                    ? cookLogs.length > 1
                      ? `Cooked ${cookLogs.length}×`
                      : 'Cooked'
                    : 'Mark Cooked'}
                </button>

                <button
                  type="button"
                  onClick={() => onPlanRecipe(recipe)}
                  title="Add this recipe to your Weekly Meal Planner"
                  className="min-h-[40px] px-3.5 rounded-full border border-[#CBDAD0] bg-white hover:bg-[#ECF4EF] text-xs font-semibold text-[#1D4B34] inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
                >
                  <CalendarDays className="w-3.5 h-3.5" aria-hidden="true" />
                  Plan
                </button>
              </div>
            </div>

            {/* Inline Quick Cook Logger (Date + Meal Time, persisted locally) */}
            {cookLoggerOpen && (
              <form
                onSubmit={handleSaveCookLog}
                className="rounded-2xl p-4 bg-white border border-[#1D4B34]/45 shadow-sm space-y-3 print:hidden"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Calendar
                      className="w-4 h-4 text-[#1D4B34]"
                      aria-hidden="true"
                    />
                    <span className="text-sm font-bold text-[#152B1F]">
                      Log when you cooked this
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCookLoggerOpen(false)}
                    aria-label="Close cook logger"
                    className="w-8 h-8 rounded-full flex items-center justify-center text-[#5B7466] hover:bg-[#EDF4EF] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <label className="flex items-center gap-2 text-xs font-semibold text-[#3B5647]">
                    Date
                    <input
                      type="date"
                      value={logDate}
                      onChange={(e) => setLogDate(e.target.value)}
                      required
                      className="min-h-[38px] px-3 rounded-xl bg-[#F6F9F6] border border-[#CFE0D5] text-xs sm:text-sm font-medium text-[#152B1F] focus:border-[#1D4B34] focus:outline-none"
                    />
                  </label>
                  <span className="text-[11px] text-[#667F71]">
                    Saved locally on this device
                  </span>
                </div>

                <div className="space-y-1.5">
                  <span className="block text-xs font-semibold text-[#3B5647]">
                    Meal
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {MEAL_TIMES.map((meal) => {
                      const active = logMeal === meal;
                      return (
                        <button
                          key={meal}
                          type="button"
                          onClick={() => setLogMeal(meal)}
                          aria-pressed={active}
                          className={`min-h-[34px] px-3 py-1 rounded-full border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                            active
                              ? 'bg-[#1D4B34] border-[#1D4B34] text-white'
                              : 'bg-[#F6F9F6] border-[#D4E2D9] text-[#284435] hover:border-[#8DB39C]'
                          }`}
                        >
                          {meal}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setCookLoggerOpen(false)}
                    className="min-h-[38px] px-4 rounded-full text-xs font-semibold text-[#4B6658] hover:bg-[#EDF4EF] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="min-h-[38px] px-4 rounded-full bg-[#1D4B34] hover:bg-[#163A27] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5 stroke-[2.6]" />
                    Save to Cook Log
                  </button>
                </div>
              </form>
            )}

            {/* Visual Dish Icon Showcase (instant recognition without reading) */}
            {heroIcons.length > 0 && (
              <div className="flex items-center gap-2 flex-wrap pt-0.5">
                {heroIcons.map((item) => {
                  const Icon = item.Icon;
                  return (
                    <div
                      key={item.key}
                      title={item.label}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-2xl bg-white/90 border border-[#D8E5DC] text-[#1A432F] shadow-2xs"
                    >
                      <Icon className="w-5 h-5" strokeWidth={1.25} />
                      <span className="text-xs font-medium capitalize">
                        {item.label}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            <div>
              <h1
                className="font-display text-2xl @[560px]:text-3xl font-bold text-[#14291E] leading-tight tracking-tight break-words"
                style={{ textWrap: 'balance' }}
              >
                {recipe.title}
              </h1>
              <div className="flex flex-wrap items-center justify-between gap-2 mt-1.5">
                <p className="text-sm text-[#546D5F]">
                  {recipe.source_title}
                  {latestCook && (
                    <span className="ml-2 text-xs font-semibold text-[#1D4B34] tabular-nums">
                      · Last cooked {formatCookDate(latestCook.date)} (
                      {latestCook.meal})
                    </span>
                  )}
                </p>

                {/* Quiet Kitchen Comforts Strip: Step-by-Step Mode, Wake Lock, Text Size, Print, Clear Checks */}
                <div className="flex flex-wrap items-center gap-1.5 print:hidden">
                  {recipe.directions.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setFocusModeOpen(true)}
                      title="Open full-screen step-by-step cook mode"
                      className="min-h-[34px] px-3 rounded-full bg-[#1D4B34] hover:bg-[#163A27] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
                    >
                      <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Step-by-Step</span>
                    </button>
                  )}

                  {wakeLockSupported && (
                    <button
                      type="button"
                      onClick={toggleWakeLock}
                      aria-pressed={wakeLockActive}
                      title="Keep screen awake while cooking"
                      className={`min-h-[34px] px-2.5 rounded-full border text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap transition-colors cursor-pointer ${
                        wakeLockActive
                          ? 'bg-[#DCF3E5] border-[#1D4B34] text-[#143B28]'
                          : 'bg-white/90 border-[#D4E2D9] text-[#456152] hover:text-[#1D4B34]'
                      }`}
                    >
                      <Sun className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{wakeLockActive ? 'Awake' : 'Keep Awake'}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={onCycleTextScale}
                    title="Adjust recipe text size"
                    aria-label="Adjust recipe text size"
                    className={`min-h-[34px] px-2.5 rounded-full border text-xs font-bold inline-flex items-center gap-1 whitespace-nowrap transition-colors cursor-pointer ${
                      textScale !== 'normal'
                        ? 'bg-[#DCF3E5] border-[#1D4B34] text-[#143B28]'
                        : 'bg-white/90 border-[#D4E2D9] text-[#456152] hover:text-[#1D4B34]'
                    }`}
                  >
                    <Type className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{textScaleLabel}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => window.print()}
                    title="Print clean recipe sheet"
                    aria-label="Print recipe"
                    className="min-h-[34px] min-w-[34px] px-2 rounded-full border bg-white/90 border-[#D4E2D9] text-[#456152] hover:text-[#1D4B34] inline-flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>

                  {totalChecked > 0 && (
                    <button
                      type="button"
                      onClick={() => onClearChecks(recipe.id)}
                      title="Clear checked ingredients and steps"
                      className="min-h-[34px] px-2.5 rounded-full border bg-white/90 border-[#CBDAD0] text-[#1D4B34] hover:bg-[#ECF4EF] text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap transition-colors cursor-pointer tabular-nums"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      Clear ({totalChecked})
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Main Reading Content */}
        <div className="w-full min-w-0 max-w-3xl mx-auto px-4 @[560px]:px-8 py-6 space-y-6">
          {/* Clean Divider Metadata Strip (only real non-null fields + cooking technique) */}
          <div
            className={`grid gap-px bg-[#E2EBE5] rounded-2xl border border-[#DCE6DF] overflow-hidden ${
              infoItems.length === 1
                ? 'grid-cols-1'
                : infoItems.length === 2
                  ? 'grid-cols-2'
                  : infoItems.length === 3
                    ? 'grid-cols-1 @[420px]:grid-cols-3'
                    : 'grid-cols-2 @[540px]:grid-cols-4'
            }`}
          >
            {infoItems.map((item) => (
              <div
                key={item.label}
                className="min-w-0 bg-[#FAFBF9] px-3.5 py-3 flex items-center gap-2.5"
              >
                {item.icon}
                <div className="min-w-0">
                  <div className="text-[11px] text-[#647D6E] leading-tight">
                    {item.label}
                  </div>
                  <div className="text-xs sm:text-sm font-bold text-[#152B1F] tabular-nums leading-snug truncate">
                    {item.value}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Collapsible Personal Kitchen Notes & Cook History (collapsed by default!) */}
          <section
            aria-label="My kitchen notes and cook history"
            className="rounded-2xl border border-[#DCE6DF] bg-[#FAFBF9] overflow-hidden print:hidden"
          >
            <button
              type="button"
              onClick={() => setNotesOpen((prev) => !prev)}
              aria-expanded={notesOpen}
              className="w-full min-h-[48px] px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-[#F1F6F2] transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <StickyNote
                  className={`w-4 h-4 shrink-0 ${
                    hasPersonalNote || isCooked
                      ? 'text-[#1D4B34]'
                      : 'text-[#6B8476]'
                  }`}
                  aria-hidden="true"
                />
                <span className="text-sm font-bold text-[#152B1F] whitespace-nowrap">
                  My Notes &amp; Cook Log
                </span>
                {hasPersonalNote && (
                  <span className="text-xs font-semibold text-[#1D4B34] truncate">
                    · Note saved
                  </span>
                )}
                {isCooked && (
                  <span className="text-xs font-semibold text-[#4B6B5A] whitespace-nowrap tabular-nums">
                    · {cookLogs.length}{' '}
                    {cookLogs.length === 1 ? 'cook' : 'cooks'}
                  </span>
                )}
                {!hasPersonalNote && !isCooked && (
                  <span className="text-xs text-[#6E8578] truncate hidden sm:inline">
                    — Tap to add personal notes or view cook dates
                  </span>
                )}
              </div>
              {notesOpen ? (
                <ChevronUp className="w-4 h-4 text-[#5B7466] shrink-0" />
              ) : (
                <ChevronDown className="w-4 h-4 text-[#5B7466] shrink-0" />
              )}
            </button>

            {notesOpen && (
              <div className="px-4 pb-4 pt-2 border-t border-[#E4ECE7] space-y-4 bg-white">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor={`personal-note-${recipe.id}`}
                      className="text-xs font-bold text-[#3D594A]"
                    >
                      Personal Notes
                    </label>
                    <span className="text-[11px] text-[#668071]">
                      Auto-saved locally on this device
                    </span>
                  </div>
                  <textarea
                    id={`personal-note-${recipe.id}`}
                    value={personalNote}
                    onChange={(e) =>
                      onUpdatePersonalNote(recipe.id, e.target.value)
                    }
                    rows={3}
                    placeholder="Substitutions, oven quirks, spice tweaks, who loved it..."
                    className="w-full p-3 rounded-xl bg-[#F8FAF8] border border-[#D4E2D9] text-sm text-[#152B1F] placeholder:text-[#7D9486] focus:border-[#1D4B34] focus:bg-white focus:outline-none leading-relaxed resize-y"
                  />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#3D594A]">
                      Cook History (Date &amp; Meal)
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setLogDate(getLocalTodayIso());
                        setLogMeal(getSuggestedMealForNow());
                        setCookLoggerOpen(true);
                      }}
                      className="text-xs font-semibold text-[#1D4B34] hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Log cook
                    </button>
                  </div>

                  {cookLogs.length === 0 ? (
                    <p className="text-xs text-[#6B8275]">
                      Not logged yet. Tap &ldquo;Mark Cooked&rdquo; above after
                      you make it.
                    </p>
                  ) : (
                    <ul className="space-y-1.5">
                      {cookLogs.map((entry) => (
                        <li
                          key={entry.id}
                          className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#F4F8F5] border border-[#E1EAE4] text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <CheckCircle2
                              className="w-3.5 h-3.5 text-[#1D4B34] shrink-0"
                              aria-hidden="true"
                            />
                            <span className="font-bold text-[#152B1F] tabular-nums">
                              {formatCookDate(entry.date)}
                            </span>
                            <span className="text-[#9AB0A3]" aria-hidden="true">
                              ·
                            </span>
                            <span className="font-semibold text-[#1D4B34]">
                              {entry.meal}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => onRemoveCookLog(recipe.id, entry.id)}
                            aria-label={`Remove cook log from ${formatCookDate(entry.date)}`}
                            className="w-7 h-7 rounded-full flex items-center justify-center text-[#789082] hover:text-red-700 hover:bg-red-50 transition-colors cursor-pointer shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            )}
          </section>

          {/* Ingredient Match Summary (when ingredient matching is active) */}
          {match && (
            <section
              aria-label="Ingredient match summary"
              className="rounded-2xl p-4 bg-[#EDF8F1] border border-[#B5DCC4] space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-bold text-[#17462F]">
                  {match.badgeText}
                </span>
                <span className="text-xs font-semibold text-[#3C6350] tabular-nums">
                  {match.matchedCount} of {match.totalCount} matched (
                  {Math.round(match.matchPct * 100)}%)
                </span>
              </div>
              {match.matchedTerms.length > 0 && (
                <p className="text-xs text-[#234836] leading-relaxed">
                  <span className="font-bold text-[#17462F]">On hand: </span>
                  {match.matchedTerms.join(', ')}
                </p>
              )}
              {match.missingTerms.length > 0 && (
                <p className="text-xs text-[#5E4212] leading-relaxed">
                  <span className="font-bold text-[#9A650B]">
                    Still needed:{' '}
                  </span>
                  {match.missingTerms.join(', ')}
                </p>
              )}
            </section>
          )}

          {/* Highlighted Modern / Safety Note Callout */}
          {parsedNotes.safetyNotes.length > 0 && (
            <section
              role="note"
              aria-label="Modern / Safety Note"
              className="rounded-2xl p-4 sm:p-5 bg-[#FEF5DF] border border-[#DF9D2D] flex items-start gap-3.5"
            >
              <div className="w-10 h-10 rounded-xl bg-[#FBE5B0] text-[#9A5B06] flex items-center justify-center shrink-0">
                <ThermometerSafeIcon className="w-6 h-6" strokeWidth={1.5} />
              </div>
              <div className="min-w-0 flex-1 space-y-1.5">
                <h2 className="text-sm font-bold text-[#7C4704]">
                  Modern / Safety Note
                </h2>
                <div className="space-y-2 text-[15px] leading-relaxed text-[#4C2E04]">
                  {parsedNotes.safetyNotes.map((note, idx) => (
                    <p key={idx}>{note}</p>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* Visual Ingredients Checklist + Serving Scaler */}
          <section aria-label="Ingredients" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-baseline gap-2.5">
                <h2 className="font-display text-xl font-bold text-[#14291E]">
                  Ingredients
                </h2>
                {recipe.ingredients.length > 0 && (
                  <span className="text-xs font-semibold text-[#5B7466] tabular-nums">
                    {checkedIngredients.length}/{recipe.ingredients.length}{' '}
                    checked
                  </span>
                )}
              </div>

              {recipe.ingredients.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 print:hidden">
                  <button
                    type="button"
                    onClick={() => onAddMissingToShoppingList(recipe, servingScale)}
                    title="Add ingredients not in your pantry, spice rack, or on-hand list to your Shopping List"
                    className="h-8 px-3 rounded-full border border-[#B8D5C4] bg-[#EDF8F1] hover:bg-[#DCF3E5] text-xs font-semibold text-[#1D4B34] inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
                  >
                    <ShoppingBasket className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Add Missing to List</span>
                  </button>

                  <div
                    role="group"
                    aria-label="Convert recipe units"
                    className="inline-flex items-center gap-0.5 p-0.5 rounded-full bg-[#EDF4EF] border border-[#D4E2D9]"
                  >
                    {UNIT_OPTIONS.map((opt) => {
                      const active = unitSystem === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => onUnitSystemChange(opt.value)}
                          aria-pressed={active}
                          className={`h-7 px-2.5 rounded-full text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                            active
                              ? 'bg-[#1D4B34] text-white'
                              : 'text-[#426050] hover:text-[#152B1F]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>

                  <div
                    role="group"
                    aria-label="Scale ingredient quantities"
                    className="inline-flex items-center gap-0.5 p-0.5 rounded-full bg-[#EDF4EF] border border-[#D4E2D9]"
                  >
                    {SCALE_OPTIONS.map((opt) => {
                      const active = servingScale === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setServingScale(opt.value)}
                          aria-pressed={active}
                          className={`min-w-[32px] h-7 px-2 rounded-full text-xs font-bold tabular-nums transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#1D4B34] text-white'
                              : 'text-[#426050] hover:text-[#152B1F]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            {recipe.ingredients.length === 0 ? (
              <div className="rounded-2xl px-4 py-3.5 bg-[#F5F8F5] border border-[#DFE8E2] text-sm text-[#496355]">
                Ingredients are listed inline in the directions below.
              </div>
            ) : (
              <ul className="grid grid-cols-1 @[520px]:grid-cols-2 gap-2.5">
                {recipe.ingredients.map((line, index) => {
                  const trimmedLine = line.trim();
                  const isSectionHeader =
                    trimmedLine.endsWith(':') &&
                    trimmedLine.length <= 64 &&
                    !/^\d/.test(trimmedLine);
                  if (isSectionHeader) {
                    return (
                      <li
                        key={index}
                        className="@[520px]:col-span-2 pt-2 first:pt-0 pb-1 text-xs font-bold text-[#1D4B34] border-b border-[#E3ECE6]"
                      >
                        {trimmedLine.slice(0, -1)}
                      </li>
                    );
                  }

                  const isChecked = checkedIngSet.has(index);
                  const visual = resolveIngredientVisual(line);
                  const Icon = visual.Icon;
                  const convertedLine = convertIngredientLine(line, unitSystem);
                  const { qty, rest } = extractIngredientQuantity(convertedLine);
                  const displayQty = qty
                    ? scaleQuantityText(qty, servingScale)
                    : null;
                  const fullDisplayLine = displayQty
                    ? `${displayQty} ${rest}`
                    : convertedLine;
                  const lineMatch = ingredientLineMatches(
                    line,
                    onHandIngredients,
                    pantryEnabled,
                    enabledStaples,
                    ownedSpices,
                  );

                  return (
                    <li key={index} className="min-w-0">
                      <div
                        role="button"
                        tabIndex={0}
                        onClick={() => onToggleIngredient(recipe.id, index)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            onToggleIngredient(recipe.id, index);
                          }
                        }}
                        aria-pressed={isChecked}
                        className={`w-full min-h-[64px] p-3 rounded-2xl border text-left flex items-center gap-3 transition-all cursor-pointer ${
                          isChecked
                            ? 'bg-[#E5F6EC] border-[#1D4B34]/60'
                            : 'bg-[#FAFBF9] border-[#E0E9E3] hover:border-[#9EC0AC]'
                        }`}
                      >
                        <div
                          className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                            isChecked
                              ? 'bg-[#DCF3E5] text-[#1D4B34]'
                              : `${visual.tint} text-[#1D4B34]`
                          }`}
                        >
                          <Icon className="w-6 h-6" strokeWidth={1.25} />
                        </div>

                        <div className="flex-1 min-w-0 break-words">
                          {displayQty ? (
                            <div className={ingTextClass}>
                              <span
                                className={`font-bold tabular-nums mr-1.5 ${
                                  isChecked
                                    ? 'line-through text-[#5F7D6C]'
                                    : servingScale !== 1 || unitSystem !== 'original'
                                      ? 'text-[#1D4B34]'
                                      : 'text-[#14291E]'
                                }`}
                              >
                                {displayQty}
                              </span>
                              <span
                                className={
                                  isChecked
                                    ? 'line-through text-[#6D8878]'
                                    : 'text-[#284234]'
                                }
                              >
                                {rest}
                              </span>
                            </div>
                          ) : (
                            <div
                              className={`${ingTextClass} ${
                                isChecked
                                  ? 'line-through text-[#6D8878]'
                                  : 'text-[#1F372A]'
                              }`}
                            >
                              {convertedLine}
                            </div>
                          )}

                          {!isChecked && lineMatch === 'onhand' && (
                            <span className="inline-block text-[11px] font-bold text-[#1D4B34] mt-0.5">
                              On hand
                            </span>
                          )}
                          {!isChecked && lineMatch === 'spice' && (
                            <span className="inline-block text-[11px] font-semibold text-[#9A650B] mt-0.5">
                              In spice rack
                            </span>
                          )}
                          {!isChecked && lineMatch === 'pantry' && (
                            <span className="inline-block text-[11px] font-medium text-[#6C8476] mt-0.5">
                              Pantry staple
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0 print:hidden">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onAddIngredientToShoppingList(fullDisplayLine, recipe);
                            }}
                            aria-label={`Add ${fullDisplayLine} to shopping list`}
                            title="Add to Shopping List"
                            className="w-7 h-7 rounded-full border border-[#D4E2D9] bg-white hover:bg-[#DCF3E5] hover:border-[#1D4B34] text-[#4C6355] hover:text-[#1D4B34] flex items-center justify-center transition-colors cursor-pointer"
                          >
                            <ShoppingBasket className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>

                          <span
                            aria-hidden="true"
                            className={`w-6 h-6 rounded-full border flex items-center justify-center transition-colors ${
                              isChecked
                                ? 'bg-[#1D4B34] border-[#1D4B34] text-white'
                                : 'bg-white border-[#C6D7CC] text-[#1D4B34]'
                            }`}
                          >
                            {isChecked ? (
                              <Check className="w-3.5 h-3.5 stroke-[2.8]" />
                            ) : (
                              <Plus className="w-3.5 h-3.5 stroke-[2.4]" />
                            )}
                          </span>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* Action-Icon Directions Checklist with Tap-to-Start Kitchen Timers */}
          <section aria-label="Directions" className="space-y-3">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="font-display text-xl font-bold text-[#14291E]">
                Directions
              </h2>
              <span className="text-xs font-semibold text-[#5B7466] tabular-nums">
                {checkedSteps.length}/{recipe.directions.length} done
              </span>
            </div>

            {recipe._directionsCharSplit && (
              <div className="rounded-2xl px-4 py-3 bg-[#F5F8F5] border border-[#DCE6DF] text-xs text-[#4F685A] leading-relaxed">
                Source JSON note: This vintage recipe&apos;s directions were
                exported one character per item without spaces, so they have
                been rejoined into sentences.
              </div>
            )}

            <ol className="space-y-2.5">
              {recipe.directions.map((step, index) => {
                const isChecked = checkedStepSet.has(index);
                const action = resolveStepAction(
                  step,
                  index,
                  recipe.directions.length,
                  recipe.cooking_technique,
                );
                const ActionIcon = action.Icon;
                const stepTimers = extractStepTimers(step);

                return (
                  <li key={index}>
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => onToggleStep(recipe.id, index)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          onToggleStep(recipe.id, index);
                        }
                      }}
                      aria-pressed={isChecked}
                      className={`w-full min-h-[68px] p-4 rounded-2xl border text-left flex items-start gap-3.5 transition-all cursor-pointer ${
                        isChecked
                          ? 'bg-[#F0F7F3] border-[#C5DFCF]'
                          : 'bg-[#FAFBF9] border-[#E0E9E3] hover:border-[#9EC0AC]'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 transition-colors ${
                          isChecked
                            ? 'bg-[#1D4B34] text-white'
                            : 'bg-[#E7F2EB] text-[#1D4B34]'
                        }`}
                      >
                        {isChecked ? (
                          <Check className="w-5 h-5 stroke-[2.8]" />
                        ) : (
                          <ActionIcon className="w-6 h-6" strokeWidth={1.25} />
                        )}
                      </span>

                      <div className="flex-1 min-w-0">
                        <div
                          className={`text-xs font-bold tabular-nums mb-0.5 ${
                            isChecked ? 'text-[#668272]' : 'text-[#1D4B34]'
                          }`}
                        >
                          {index + 1}. {action.verb}
                        </div>
                        <span
                          className={`block break-words ${stepTextClass} ${
                            isChecked
                              ? 'line-through text-[#7A9284]'
                              : 'text-[#172B20]'
                          }`}
                        >
                          {convertTempText(step, unitSystem)}
                        </span>

                        {stepTimers.length > 0 && !isChecked && (
                          <div className="flex flex-wrap items-center gap-1.5 mt-2.5 print:hidden">
                            {stepTimers.map((t) => (
                              <button
                                key={`${t.label}-${t.seconds}`}
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  startTimer(t.label, t.seconds, index + 1);
                                }}
                                className="min-h-[32px] px-3 py-1 rounded-full bg-white hover:bg-[#DCF3E5] border border-[#C6D8CD] hover:border-[#1D4B34] text-xs font-semibold text-[#1D4B34] inline-flex items-center gap-1.5 transition-colors cursor-pointer tabular-nums"
                              >
                                <Timer
                                  className="w-3.5 h-3.5"
                                  aria-hidden="true"
                                />
                                Start {t.label} timer
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>

          {/* Remaining Recipe Notes from source (if any non-safety notes exist) */}
          {parsedNotes.otherNotes.length > 0 && (
            <section
              aria-label="Source recipe notes"
              className="rounded-2xl p-4 sm:p-5 bg-[#F5F8F5] border border-[#DFE8E2] space-y-2"
            >
              <h2 className="text-sm font-bold text-[#1B3A2A]">
                Cookbook Notes
              </h2>
              <div className="space-y-2 text-[15px] leading-relaxed text-[#425D4E]">
                {parsedNotes.otherNotes.map((note, idx) => (
                  <p key={idx}>{note}</p>
                ))}
              </div>
            </section>
          )}

          {/* Quiet Source Attribution Footer */}
          <footer className="pt-4 pb-20 border-t border-[#E6EEE9] text-xs text-[#6E8578] flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              <span>{recipe.source_title}</span>
              {recipe.source_file && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono text-[11px] break-all">
                    {recipe.source_file}
                  </span>
                </>
              )}
              {recipe.page !== null && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">Page {recipe.page}</span>
                </>
              )}
            </div>
            {isUserRecipe && onDeleteUserRecipe && (
              <button
                type="button"
                onClick={() => onDeleteUserRecipe(recipe.id)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold text-red-700 hover:bg-red-50 transition-colors cursor-pointer print:hidden"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                Delete personal recipe
              </button>
            )}
          </footer>
        </div>
      </div>

      {/* Full-Screen Counter-Friendly Step-by-Step Cook Mode */}
      <FocusCookModal
        open={focusModeOpen}
        recipe={recipe}
        steps={recipe.directions}
        servingScale={servingScale}
        unitSystem={unitSystem}
        checkedIngredients={checkedIngSet}
        checkedSteps={checkedStepSet}
        timers={timers}
        wakeLockSupported={wakeLockSupported}
        wakeLockActive={wakeLockActive}
        onToggleWakeLock={toggleWakeLock}
        onToggleIngredient={(idx) => onToggleIngredient(recipe.id, idx)}
        onMarkStepChecked={(idx, done) => onSetStepChecked(recipe.id, idx, done)}
        onStartTimer={onStartTimer}
        onClose={() => setFocusModeOpen(false)}
      />
    </div>
  );
};
