export type Era = 'modern_pdf' | 'vintage_gutenberg';

export type EraFilter = 'all' | Era;

export type MatchMode = 'all' | 'require_all' | 'exact' | 'missing_1_2';

export type MobileTab = 'filters' | 'recipes' | 'cook';

export type PersonalFilter = 'all' | 'favorites' | 'want_to_cook' | 'cooked';

export type TextScale = 'normal' | 'large' | 'xlarge';

export type UnitSystem = 'original' | 'us' | 'metric';

export type PlannerDay = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';

export type PlannerSlot = 'Breakfast' | 'Lunch' | 'Dinner';

export type CustomSpiceKind = 'spice' | 'pepper';

export interface CustomSpiceItem {
  name: string;
  kind: CustomSpiceKind;
}

export interface MealPlanEntry {
  recipeId: string;
  title: string;
}

export type MealPlanState = Record<
  PlannerDay,
  Partial<Record<PlannerSlot, MealPlanEntry>>
>;

export interface ShoppingListItem {
  id: string;
  text: string;
  checked: boolean;
  recipeTitle?: string;
  recipeId?: string;
}

export interface KitchenTimer {
  id: string;
  label: string;
  recipeTitle?: string;
  totalSeconds: number;
  remainingSeconds: number;
  running: boolean;
  finished: boolean;
}

export type MealTime =
  | 'Breakfast'
  | 'Brunch'
  | 'Lunch'
  | 'Afternoon Tea'
  | 'Snack'
  | 'Appetizer'
  | 'Dinner'
  | 'Dessert'
  | 'Late Night'
  | 'Holiday / Gathering';

export interface CookLogEntry {
  id: string;
  date: string; // YYYY-MM-DD local date
  meal: MealTime;
}

export interface RawSourceInfo {
  source_title: string;
  era?: Era;
  recipe_count?: number;
  batch_files?: string[];
}

export interface SourceInfo {
  source_title: string;
  era: Era;
  recipe_count: number;
}

export interface RawRecipe {
  id: string;
  title: string;
  category: string;
  cooking_technique?: string;
  source_title: string;
  source_file: string;
  ingredients: string[];
  ingredient_tags: string[];
  directions: string[];
  prep_time: string | null;
  cook_time: string | null;
  cook_temp_setting: string | null;
  servings: string | null;
  notes: string | null;
  page: number | null;
}

export interface CookbookFile {
  title: string;
  recipe_count: number;
  sources: RawSourceInfo[];
  generated_at: string;
  notes?: string;
  recipes: RawRecipe[];
}

export interface PreparedRecipe extends RawRecipe {
  cooking_technique: string;
  _era: Era;
  _searchText: string;
  _tagsLower: string[];
  _ingredientsLower: string;
  _proseLower: string;
  _isProseOnly: boolean;
  _directionsCharSplit: boolean;
}

export interface MatchInfo {
  matchedCount: number;
  totalCount: number;
  missingCount: number;
  matchPct: number;
  userMatchedCount: number;
  matchedTerms: string[];
  missingTerms: string[];
  usedProseFallback: boolean;
  badgeText: string;
  badgeVariant: 'exact' | 'close' | 'partial';
}

export interface RankedRecipe {
  recipe: PreparedRecipe;
  match: MatchInfo | null;
}

export interface ParsedNotes {
  safetyNotes: string[];
  otherNotes: string[];
}
