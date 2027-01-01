import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  CalendarDays,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Flame,
  HelpCircle,
  List,
  Plus,
  ShoppingBasket,
  SlidersHorizontal,
  Star,
  Timer,
  X,
} from 'lucide-react';
import { PepperIcon } from './KitchenIcons';

interface AppGuideModalProps {
  open: boolean;
  recipeCount: number;
  sourceCount: number;
  onClose: () => void;
  onJumpToKitchen: () => void;
  onJumpToSpiceScanner: () => void;
  onJumpToRecipes: () => void;
  onJumpToCook: () => void;
  onJumpToMealPlan: () => void;
  onJumpToShoppingList: () => void;
  onJumpToAddRecipe: () => void;
}

type GuideViewMode = 'tour' | 'overview';

interface TourStep {
  id: string;
  shortLabel: string;
  title: string;
  summary: string;
  highlights: Array<{ heading: string; detail: string }>;
  tip?: string;
  iconBg: string;
  iconColor: string;
  renderIcon: () => React.ReactNode;
  actionLabel?: string;
  actionId?:
    | 'kitchen'
    | 'scanner'
    | 'recipes'
    | 'cook'
    | 'meal_plan'
    | 'shopping'
    | 'add_recipe';
  secondaryActionLabel?: string;
  secondaryActionId?:
    | 'kitchen'
    | 'scanner'
    | 'recipes'
    | 'cook'
    | 'meal_plan'
    | 'shopping'
    | 'add_recipe';
}

export const AppGuideModal: React.FC<AppGuideModalProps> = ({
  open,
  recipeCount,
  sourceCount,
  onClose,
  onJumpToKitchen,
  onJumpToSpiceScanner,
  onJumpToRecipes,
  onJumpToCook,
  onJumpToMealPlan,
  onJumpToShoppingList,
  onJumpToAddRecipe,
}) => {
  const [viewMode, setViewMode] = useState<GuideViewMode>('tour');
  const [stepIndex, setStepIndex] = useState(0);

  const steps: TourStep[] = [
    {
      id: 'kitchen',
      shortLabel: 'Kitchen',
      title: 'Match Recipes to What’s in Your Kitchen',
      summary:
        'Start by tapping ingredient icons you have on hand—or typing any extra ingredients—to rank recipes immediately.',
      highlights: [
        {
          heading: 'Tap to mark on hand',
          detail:
            'Tap any visual tile (chicken, garlic, tomatoes, etc.) to boost recipes that use it.',
        },
        {
          heading: 'Press & hold to require an item (★)',
          detail:
            'Long-press any ingredient tile until it turns gold to require it in every recipe shown. On desktop you can also right-click.',
        },
        {
          heading: 'Four match modes',
          detail:
            'Switch between Any Match, Require All, Exact Pantry, or Missing 1–2 ingredients—plus customize everyday pantry staples.',
        },
      ],
      tip: 'Long-pressing one or two anchor ingredients (like chicken + lemon) is the fastest way to narrow thousands of recipes down.',
      iconBg: 'bg-[#DCF3E5]',
      iconColor: 'text-[#1D4B34]',
      renderIcon: () => <SlidersHorizontal className="w-5 h-5" />,
      actionLabel: 'Open Kitchen Matcher',
      actionId: 'kitchen',
    },
    {
      id: 'spices',
      shortLabel: 'Spices',
      title: 'Spice & Chile Rack + Photo Scanner',
      summary:
        'Track herbs, baking spices, global blends, Mexican chiles, and Asian hot peppers so matching and grocery lists know what you already own.',
      highlights: [
        {
          heading: 'Snap your spice cabinet',
          detail:
            'Tap Scan on the Spice & Chile Rack (or Scan Spices on tablets) to take or upload up to 8 photos at once.',
        },
        {
          heading: 'Review before saving',
          detail:
            'Detected items are grouped into Peppers & Chiles, Spices & Blends, and Custom items so you can check, edit, or add missed jars first.',
        },
        {
          heading: 'Works online & offline',
          detail:
            'Uses AI Vision when connected to a server and automatically falls back to on-device scanning on GitHub Pages or offline.',
        },
      ],
      tip: 'Have a favorite regional chile or seasoning blend not in the built-in list? Add it as a Custom Spice or Pepper right inside the rack.',
      iconBg: 'bg-[#FDF0EA]',
      iconColor: 'text-[#9A421D]',
      renderIcon: () => <PepperIcon className="w-5 h-5" strokeWidth={1.45} />,
      actionLabel: 'Try Photo Spice Scanner',
      actionId: 'scanner',
    },
    {
      id: 'browse',
      shortLabel: 'Browse',
      title: 'Search, Filter & Discover Recipes',
      summary: `Explore ${recipeCount.toLocaleString()} Modern and Vintage recipes across ${sourceCount} sources with instant filtering.`,
      highlights: [
        {
          heading: 'Filter your way',
          detail:
            'Narrow by Modern vs. Vintage era, keyword search, 16 cooking techniques (including Sous Vide), dish category, or cookbook source.',
        },
        {
          heading: 'My Lists',
          detail:
            'Filter down to your Favorites, Want to Cook queue, or recipes you’ve already Cooked.',
        },
        {
          heading: 'Surprise Me',
          detail:
            'Not sure what to make? Tap Surprise Me at the top of the recipe list to pick a random match from your current filters.',
        },
      ],
      iconBg: 'bg-[#EAF3EE]',
      iconColor: 'text-[#1D4B34]',
      renderIcon: () => <List className="w-5 h-5" />,
      actionLabel: 'Browse Recipes',
      actionId: 'recipes',
    },
    {
      id: 'cook',
      shortLabel: 'Cook View',
      title: 'Hands-On Countertop Cook View',
      summary:
        'Designed to stay clear and effortless while you cook—from prep checklists to full-screen steps.',
      highlights: [
        {
          heading: 'Interactive checklists',
          detail:
            'Tap ingredients as you gather them and steps as you finish them, with ingredients you already own softly highlighted.',
        },
        {
          heading: 'Scale & convert units',
          detail:
            'Scale recipes (½×, 1×, 2×, 3×) with clean fractions and switch between Original, US, and Metric units and temperatures.',
        },
        {
          heading: 'Step-by-step & kitchen comforts',
          detail:
            'Switch to full-screen Step-by-Step mode, keep your screen awake, adjust text size, pin multiple open recipe tabs, or print clean sheets.',
        },
      ],
      iconBg: 'bg-[#DCF3E5]',
      iconColor: 'text-[#1D4B34]',
      renderIcon: () => <BookOpen className="w-5 h-5" />,
      actionLabel: 'Open Cook View',
      actionId: 'cook',
    },
    {
      id: 'timers',
      shortLabel: 'Timers & Log',
      title: 'Built-In Timers, Notes & Cook History',
      summary:
        'Run multiple timers at once and keep a private journal of every tweak and meal you make.',
      highlights: [
        {
          heading: 'Tap-to-start step timers',
          detail:
            'Cooking times inside recipe steps turn into one-tap countdown buttons. Add custom named timers anytime from the floating dock.',
        },
        {
          heading: 'Simultaneous multi-timers',
          detail:
            'Timers stay running even as you switch between recipes, with +1 min, pause/resume, rename, and a gentle completion chime.',
        },
        {
          heading: 'Personal notes & cook log',
          detail:
            'Record the date and meal every time you cook a dish and save personal substitutions or seasoning tweaks privately on your device.',
        },
      ],
      iconBg: 'bg-[#FEF6E2]',
      iconColor: 'text-[#8C5609]',
      renderIcon: () => <Timer className="w-5 h-5" />,
      actionLabel: 'Go to Cook View',
      actionId: 'cook',
    },
    {
      id: 'plan',
      shortLabel: 'Plan & Save',
      title: 'Meal Planning, Groceries & Your Own Recipes',
      summary:
        'Plan your week, build grocery lists automatically, add family recipes, and back everything up locally.',
      highlights: [
        {
          heading: 'Weekly Meal Planner',
          detail:
            'Schedule Breakfast, Lunch, and Dinner across the week and send every missing ingredient for the week straight to your grocery list.',
        },
        {
          heading: 'Smart Shopping List',
          detail:
            'Add single ingredients or all missing items from a recipe—automatically skipping staples and spices you already have.',
        },
        {
          heading: 'Private, offline & portable',
          detail:
            'Add your own recipes, load custom cookbook JSON files, install the app offline, and export/restore a backup file anytime.',
        },
      ],
      iconBg: 'bg-[#DCF3E5]',
      iconColor: 'text-[#1D4B34]',
      renderIcon: () => <CalendarDays className="w-5 h-5" />,
      actionLabel: 'Open Meal Plan',
      actionId: 'meal_plan',
      secondaryActionLabel: 'Open Groceries',
      secondaryActionId: 'shopping',
    },
  ];

  // Reset to step 0 when closed so reopening starts cleanly
  useEffect(() => {
    if (!open) {
      setStepIndex(0);
    }
  }, [open]);

  // Keyboard support: Escape to close, Left/Right arrows in Tour mode
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (viewMode === 'tour' && e.key === 'ArrowRight') {
        setStepIndex((prev) => Math.min(steps.length - 1, prev + 1));
      } else if (viewMode === 'tour' && e.key === 'ArrowLeft') {
        setStepIndex((prev) => Math.max(0, prev - 1));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, viewMode, steps.length, onClose]);

  const runAction = (
    actionId: TourStep['actionId'],
  ) => {
    if (!actionId) return;
    onClose();
    switch (actionId) {
      case 'kitchen':
        onJumpToKitchen();
        break;
      case 'scanner':
        onJumpToSpiceScanner();
        break;
      case 'recipes':
        onJumpToRecipes();
        break;
      case 'cook':
        onJumpToCook();
        break;
      case 'meal_plan':
        onJumpToMealPlan();
        break;
      case 'shopping':
        onJumpToShoppingList();
        break;
      case 'add_recipe':
        onJumpToAddRecipe();
        break;
    }
  };

  if (!open) return null;

  const activeStep = steps[stepIndex];
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === steps.length - 1;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Kitchen Cookbook guide and walkthrough"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0F1E16]/50 backdrop-blur-xs p-0 sm:p-4 print:hidden"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-2xl max-h-[90vh] sm:max-h-[86vh] rounded-t-3xl sm:rounded-3xl bg-white border border-[#D4E2D9] shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#E3ECE6] bg-gradient-to-b from-[#EDF6F0] to-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-10 h-10 rounded-2xl bg-[#1D4B34] text-[#F5D380] flex items-center justify-center shrink-0">
              <HelpCircle className="w-5 h-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 className="font-display text-lg font-bold text-[#143624] leading-tight">
                Kitchen Cookbook Guide
              </h2>
              <p className="text-xs text-[#547061] truncate">
                Optional walkthrough · Exit anytime
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close guide"
            className="min-w-[40px] min-h-[40px] rounded-full bg-white hover:bg-[#EDF4EF] border border-[#D4E2D9] flex items-center justify-center text-[#1D4B34] cursor-pointer shrink-0"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        {/* Mode Toggle: Step-by-Step Tour vs. Quick Feature Overview */}
        <div className="px-5 pt-3.5 pb-2 border-b border-[#ECF2EE] bg-[#FAFBF9] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div
            role="tablist"
            aria-label="Guide view mode"
            className="inline-flex p-1 rounded-2xl bg-[#E5EEE8] border border-[#D4E2D9]"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'tour'}
              onClick={() => setViewMode('tour')}
              className={`min-h-[36px] px-3.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                viewMode === 'tour'
                  ? 'bg-[#1D4B34] text-white shadow-2xs'
                  : 'text-[#3B5748] hover:text-[#152B1F]'
              }`}
            >
              Guided Tour
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'overview'}
              onClick={() => setViewMode('overview')}
              className={`min-h-[36px] px-3.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                viewMode === 'overview'
                  ? 'bg-[#1D4B34] text-white shadow-2xs'
                  : 'text-[#3B5748] hover:text-[#152B1F]'
              }`}
            >
              All Features
            </button>
          </div>

          {viewMode === 'tour' && (
            <span className="text-xs font-semibold text-[#547061] tabular-nums">
              Step {stepIndex + 1} of {steps.length}
            </span>
          )}
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 min-h-0 overflow-y-auto cookbook-scroll p-5">
          {viewMode === 'tour' ? (
            <div className="space-y-5">
              {/* Clickable Step Rail */}
              <div
                aria-label="Tour stops"
                className="flex items-center gap-1.5 overflow-x-auto cookbook-scroll pb-1"
              >
                {steps.map((s, idx) => {
                  const active = idx === stepIndex;
                  const completed = idx < stepIndex;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setStepIndex(idx)}
                      className={`min-h-[34px] px-3 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#1D4B34] text-white'
                          : completed
                            ? 'bg-[#DCF3E5] text-[#143B28]'
                            : 'bg-[#F1F5F2] text-[#4C6859] hover:bg-[#E4EDE7]'
                      }`}
                    >
                      <span className="tabular-nums text-[11px] opacity-85">
                        {completed ? (
                          <Check className="w-3 h-3 stroke-[3]" />
                        ) : (
                          `${idx + 1}.`
                        )}
                      </span>
                      <span>{s.shortLabel}</span>
                    </button>
                  );
                })}
              </div>

              {/* Active Step Card */}
              <div className="space-y-4">
                <div className="flex items-start gap-3.5">
                  <span
                    className={`w-11 h-11 rounded-2xl ${activeStep.iconBg} ${activeStep.iconColor} flex items-center justify-center shrink-0 mt-0.5`}
                  >
                    {activeStep.renderIcon()}
                  </span>
                  <div className="space-y-1 min-w-0">
                    <h3 className="font-display text-xl font-bold text-[#143624] leading-snug">
                      {activeStep.title}
                    </h3>
                    <p className="text-sm text-[#4A6657] leading-relaxed">
                      {activeStep.summary}
                    </p>
                  </div>
                </div>

                {/* Highlights List */}
                <div className="space-y-2.5">
                  {activeStep.highlights.map((item) => (
                    <div
                      key={item.heading}
                      className="rounded-2xl bg-[#F4F7F3] border border-[#E1EAE4] px-4 py-3 space-y-0.5"
                    >
                      <div className="text-sm font-bold text-[#152B1F]">
                        {item.heading}
                      </div>
                      <p className="text-xs sm:text-[13px] text-[#4B6858] leading-relaxed">
                        {item.detail}
                      </p>
                    </div>
                  ))}
                </div>

                {activeStep.tip && (
                  <div className="rounded-2xl bg-[#FEF6E2] border border-[#E5C175] px-4 py-3 flex items-start gap-2.5">
                    <Star
                      className="w-4 h-4 shrink-0 mt-0.5 fill-[#C98A1A] text-[#C98A1A]"
                      aria-hidden="true"
                    />
                    <p className="text-xs sm:text-[13px] text-[#6F4204] leading-relaxed">
                      <span className="font-bold">Tip: </span>
                      {activeStep.tip}
                    </p>
                  </div>
                )}

                {/* Direct Jump-to-Feature Buttons */}
                {(activeStep.actionLabel || activeStep.secondaryActionLabel) && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    {activeStep.actionLabel && activeStep.actionId && (
                      <button
                        type="button"
                        onClick={() => runAction(activeStep.actionId)}
                        className="min-h-[42px] px-4 rounded-full bg-[#EAF6EF] hover:bg-[#DCF3E5] border border-[#BBDAC7] text-xs sm:text-sm font-semibold text-[#1D4B34] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <span>{activeStep.actionLabel}</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    )}
                    {activeStep.secondaryActionLabel &&
                      activeStep.secondaryActionId && (
                        <button
                          type="button"
                          onClick={() => runAction(activeStep.secondaryActionId)}
                          className="min-h-[42px] px-4 rounded-full bg-white hover:bg-[#F3F8F5] border border-[#CFE0D5] text-xs sm:text-sm font-semibold text-[#1D4B34] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <span>{activeStep.secondaryActionLabel}</span>
                          <ArrowRight
                            className="w-3.5 h-3.5"
                            aria-hidden="true"
                          />
                        </button>
                      )}
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* Quick Reference: All Features at a Glance */
            <div className="space-y-5">
              <p className="text-sm text-[#4A6657] leading-relaxed">
                Everything in Kitchen Cookbook runs privately on your device with
                no accounts required. Tap any quick link below to jump straight
                to that tool.
              </p>

              <div className="space-y-4">
                {steps.map((section, idx) => (
                  <div
                    key={section.id}
                    className="rounded-2xl bg-[#F6F9F6] border border-[#E1EAE4] p-4 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-8 h-8 rounded-xl ${section.iconBg} ${section.iconColor} flex items-center justify-center shrink-0`}
                        >
                          {section.renderIcon()}
                        </span>
                        <h3 className="text-sm font-bold text-[#143624] truncate">
                          {idx + 1}. {section.title}
                        </h3>
                      </div>
                      {section.actionLabel && section.actionId && (
                        <button
                          type="button"
                          onClick={() => runAction(section.actionId)}
                          className="text-xs font-semibold text-[#1D4B34] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Try it →
                        </button>
                      )}
                    </div>

                    <ul className="space-y-1.5 pl-1">
                      {section.highlights.map((h) => (
                        <li
                          key={h.heading}
                          className="text-xs sm:text-[13px] text-[#3F5C4D] leading-relaxed"
                        >
                          <span className="font-semibold text-[#152B1F]">
                            {h.heading}:{' '}
                          </span>
                          {h.detail}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>

              {/* Quick shortcuts strip */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => runAction('scanner')}
                  className="min-h-[40px] px-3.5 rounded-full bg-white hover:bg-[#EAF6EF] border border-[#CFE0D5] text-xs font-semibold text-[#1D4B34] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                  Scan Spices
                </button>
                <button
                  type="button"
                  onClick={() => runAction('meal_plan')}
                  className="min-h-[40px] px-3.5 rounded-full bg-white hover:bg-[#EAF6EF] border border-[#CFE0D5] text-xs font-semibold text-[#1D4B34] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <CalendarDays className="w-3.5 h-3.5" aria-hidden="true" />
                  Meal Plan
                </button>
                <button
                  type="button"
                  onClick={() => runAction('shopping')}
                  className="min-h-[40px] px-3.5 rounded-full bg-white hover:bg-[#EAF6EF] border border-[#CFE0D5] text-xs font-semibold text-[#1D4B34] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ShoppingBasket className="w-3.5 h-3.5" aria-hidden="true" />
                  Groceries
                </button>
                <button
                  type="button"
                  onClick={() => runAction('add_recipe')}
                  className="min-h-[40px] px-3.5 rounded-full bg-white hover:bg-[#EAF6EF] border border-[#CFE0D5] text-xs font-semibold text-[#1D4B34] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  Add Recipe
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer Controls */}
        <div className="px-5 py-3.5 border-t border-[#E3ECE6] bg-[#F8FAF8] flex items-center justify-between gap-2 shrink-0">
          {viewMode === 'tour' ? (
            <>
              <button
                type="button"
                onClick={
                  isFirst
                    ? onClose
                    : () => setStepIndex((prev) => Math.max(0, prev - 1))
                }
                className="min-h-[44px] px-4 rounded-full bg-white hover:bg-[#EEF4F0] border border-[#CFE0D5] text-sm font-semibold text-[#355243] inline-flex items-center gap-1 cursor-pointer"
              >
                {!isFirst && (
                  <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                )}
                <span>{isFirst ? 'Close' : 'Back'}</span>
              </button>

              <div className="flex items-center gap-2">
                {!isLast && (
                  <button
                    type="button"
                    onClick={onClose}
                    className="min-h-[44px] px-3 text-xs font-semibold text-[#5B7466] hover:text-[#152B1F] cursor-pointer"
                  >
                    Skip
                  </button>
                )}
                <button
                  type="button"
                  onClick={
                    isLast
                      ? onClose
                      : () =>
                          setStepIndex((prev) =>
                            Math.min(steps.length - 1, prev + 1),
                          )
                  }
                  className="min-h-[44px] px-5 rounded-full bg-[#1D4B34] hover:bg-[#163A27] text-white text-sm font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <span>{isLast ? 'Done' : 'Next'}</span>
                  {!isLast && (
                    <ChevronRight className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  setStepIndex(0);
                  setViewMode('tour');
                }}
                className="min-h-[44px] px-4 rounded-full bg-white hover:bg-[#EEF4F0] border border-[#CFE0D5] text-sm font-semibold text-[#1D4B34] inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Flame className="w-4 h-4 text-[#C25423]" aria-hidden="true" />
                Start Guided Tour
              </button>
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] px-5 rounded-full bg-[#1D4B34] hover:bg-[#163A27] text-white text-sm font-semibold cursor-pointer"
              >
                Done
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
