import {
  DEFAULT_PANTRY_STAPLES,
  MEAL_TIMES,
  PLANNER_DAYS,
  PLANNER_SLOTS,
  STORAGE_KEYS,
} from '../config';
import {
  CookLogEntry,
  CustomSpiceItem,
  MealPlanEntry,
  MealPlanState,
  MealTime,
  RawRecipe,
  ShoppingListItem,
  TextScale,
  UnitSystem,
} from '../types';

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or privacy-mode errors gracefully
  }
}

export function loadFavorites(): string[] {
  const parsed = readJson<unknown>(STORAGE_KEYS.favorites, []);
  return Array.isArray(parsed)
    ? parsed.filter((item): item is string => typeof item === 'string')
    : [];
}

export function saveFavorites(ids: string[]): void {
  writeJson(STORAGE_KEYS.favorites, ids);
}

export function loadWantToCook(): string[] {
  const parsed = readJson<unknown>(STORAGE_KEYS.wantToCook, []);
  return Array.isArray(parsed)
    ? parsed.filter((item): item is string => typeof item === 'string')
    : [];
}

export function saveWantToCook(ids: string[]): void {
  writeJson(STORAGE_KEYS.wantToCook, ids);
}

const VALID_MEALS = new Set<string>(MEAL_TIMES);

export function loadCookLogs(): Record<string, CookLogEntry[]> {
  const parsed = readJson<unknown>(STORAGE_KEYS.cookLogs, {});
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {};
  }
  const clean: Record<string, CookLogEntry[]> = {};
  for (const [recipeId, list] of Object.entries(parsed as Record<string, unknown>)) {
    if (!Array.isArray(list)) continue;
    const validEntries: CookLogEntry[] = [];
    for (const item of list) {
      if (item && typeof item === 'object' && !Array.isArray(item)) {
        const entry = item as Partial<CookLogEntry>;
        if (
          typeof entry.id === 'string' &&
          typeof entry.date === 'string' &&
          typeof entry.meal === 'string' &&
          VALID_MEALS.has(entry.meal)
        ) {
          validEntries.push({
            id: entry.id,
            date: entry.date,
            meal: entry.meal as MealTime,
          });
        }
      }
    }
    if (validEntries.length > 0) {
      clean[recipeId] = validEntries;
    }
  }
  return clean;
}

export function saveCookLogs(logs: Record<string, CookLogEntry[]>): void {
  writeJson(STORAGE_KEYS.cookLogs, logs);
}

export function loadRecipeNotes(): Record<string, string> {
  const parsed = readJson<unknown>(STORAGE_KEYS.recipeNotes, {});
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {};
  }
  const clean: Record<string, string> = {};
  for (const [recipeId, note] of Object.entries(parsed as Record<string, unknown>)) {
    if (typeof note === 'string' && note.trim().length > 0) {
      clean[recipeId] = note;
    }
  }
  return clean;
}

export function saveRecipeNotes(notes: Record<string, string>): void {
  writeJson(STORAGE_KEYS.recipeNotes, notes);
}

export function loadTextScale(): TextScale {
  const parsed = readJson<unknown>(STORAGE_KEYS.textScale, 'normal');
  if (parsed === 'normal' || parsed === 'large' || parsed === 'xlarge') {
    return parsed;
  }
  return 'normal';
}

export function saveTextScale(scale: TextScale): void {
  writeJson(STORAGE_KEYS.textScale, scale);
}

export function getSuggestedMealForNow(): MealTime {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 10) return 'Breakfast';
  if (hour >= 10 && hour < 12) return 'Brunch';
  if (hour >= 12 && hour < 15) return 'Lunch';
  if (hour >= 15 && hour < 17) return 'Snack';
  if (hour >= 17 && hour < 21) return 'Dinner';
  return 'Late Night';
}

export function getLocalTodayIso(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function formatCookDate(isoDate: string): string {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return isoDate;
  const dt = new Date(parts[0], parts[1] - 1, parts[2]);
  if (Number.isNaN(dt.getTime())) return isoDate;
  return dt.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: dt.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined,
  });
}

export function loadCheckedMap(
  key: typeof STORAGE_KEYS.checkedIngredients | typeof STORAGE_KEYS.checkedSteps,
): Record<string, number[]> {
  const parsed = readJson<unknown>(key, {});
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return {};
  }
  const clean: Record<string, number[]> = {};
  for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
    if (Array.isArray(v)) {
      clean[k] = v.filter((n): n is number => typeof n === 'number');
    }
  }
  return clean;
}

export function saveCheckedMap(
  key: typeof STORAGE_KEYS.checkedIngredients | typeof STORAGE_KEYS.checkedSteps,
  value: Record<string, number[]>,
): void {
  writeJson(key, value);
}

export function loadPantryEnabled(): boolean {
  const parsed = readJson<unknown>(STORAGE_KEYS.pantryEnabled, true);
  return typeof parsed === 'boolean' ? parsed : true;
}

export function savePantryEnabled(enabled: boolean): void {
  writeJson(STORAGE_KEYS.pantryEnabled, enabled);
}

export function loadEnabledStaples(): string[] {
  const parsed = readJson<unknown>(STORAGE_KEYS.enabledStaples, null);
  if (Array.isArray(parsed)) {
    return parsed.filter((item): item is string => typeof item === 'string');
  }
  return [...DEFAULT_PANTRY_STAPLES];
}

export function saveEnabledStaples(staples: string[]): void {
  writeJson(STORAGE_KEYS.enabledStaples, staples);
}

export function loadOwnedSpices(): string[] {
  const parsed = readJson<unknown>(STORAGE_KEYS.ownedSpices, []);
  return Array.isArray(parsed)
    ? parsed.filter((item): item is string => typeof item === 'string')
    : [];
}

export function saveOwnedSpices(spices: string[]): void {
  writeJson(STORAGE_KEYS.ownedSpices, spices);
}

function sanitizeCustomSpices(raw: unknown): CustomSpiceItem[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const clean: CustomSpiceItem[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
    const candidate = item as Partial<CustomSpiceItem>;
    if (typeof candidate.name !== 'string') continue;
    const cleaned = candidate.name.trim().toLowerCase().replace(/\s+/g, ' ');
    if (!cleaned || seen.has(cleaned)) continue;
    seen.add(cleaned);
    clean.push({
      name: cleaned,
      kind: candidate.kind === 'pepper' ? 'pepper' : 'spice',
    });
  }
  return clean;
}

export function loadCustomSpices(): CustomSpiceItem[] {
  return sanitizeCustomSpices(readJson<unknown>(STORAGE_KEYS.customSpices, []));
}

export function saveCustomSpices(items: CustomSpiceItem[]): void {
  writeJson(STORAGE_KEYS.customSpices, items);
}

export function loadOnHandIngredients(): string[] {
  const parsed = readJson<unknown>(STORAGE_KEYS.onHandIngredients, []);
  return Array.isArray(parsed)
    ? parsed.filter((item): item is string => typeof item === 'string')
    : [];
}

export function saveOnHandIngredients(items: string[]): void {
  writeJson(STORAGE_KEYS.onHandIngredients, items);
}

export function loadRequiredIngredients(): string[] {
  const parsed = readJson<unknown>(STORAGE_KEYS.requiredIngredients, []);
  return Array.isArray(parsed)
    ? parsed.filter((item): item is string => typeof item === 'string')
    : [];
}

export function saveRequiredIngredients(items: string[]): void {
  writeJson(STORAGE_KEYS.requiredIngredients, items);
}

export function loadUserRecipes(): RawRecipe[] {
  const parsed = readJson<unknown>(STORAGE_KEYS.userRecipes, []);
  if (!Array.isArray(parsed)) return [];
  return parsed.filter((item): item is RawRecipe => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return false;
    const r = item as Partial<RawRecipe>;
    return (
      typeof r.id === 'string' &&
      typeof r.title === 'string' &&
      Array.isArray(r.ingredients) &&
      Array.isArray(r.directions)
    );
  });
}

export function saveUserRecipes(recipes: RawRecipe[]): void {
  writeJson(STORAGE_KEYS.userRecipes, recipes);
}

export function loadUnitSystem(): UnitSystem {
  const parsed = readJson<unknown>(STORAGE_KEYS.unitSystem, 'original');
  if (parsed === 'original' || parsed === 'us' || parsed === 'metric') {
    return parsed;
  }
  return 'original';
}

export function saveUnitSystem(unit: UnitSystem): void {
  writeJson(STORAGE_KEYS.unitSystem, unit);
}

export function createEmptyMealPlan(): MealPlanState {
  return {
    Mon: {},
    Tue: {},
    Wed: {},
    Thu: {},
    Fri: {},
    Sat: {},
    Sun: {},
  };
}

function sanitizeShoppingList(raw: unknown): ShoppingListItem[] {
  if (!Array.isArray(raw)) return [];
  const items: ShoppingListItem[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
    const s = item as Partial<ShoppingListItem>;
    if (typeof s.id === 'string' && typeof s.text === 'string' && s.text.trim()) {
      items.push({
        id: s.id,
        text: s.text.trim(),
        checked: Boolean(s.checked),
        recipeTitle: typeof s.recipeTitle === 'string' ? s.recipeTitle : undefined,
        recipeId: typeof s.recipeId === 'string' ? s.recipeId : undefined,
      });
    }
  }
  return items;
}

export function loadShoppingList(): ShoppingListItem[] {
  return sanitizeShoppingList(readJson<unknown>(STORAGE_KEYS.shoppingList, []));
}

export function saveShoppingList(items: ShoppingListItem[]): void {
  writeJson(STORAGE_KEYS.shoppingList, items);
}

function sanitizeMealPlan(raw: unknown): MealPlanState {
  const clean = createEmptyMealPlan();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return clean;
  const obj = raw as Record<string, unknown>;
  for (const day of PLANNER_DAYS) {
    const dayObj = obj[day];
    if (!dayObj || typeof dayObj !== 'object' || Array.isArray(dayObj)) continue;
    for (const slot of PLANNER_SLOTS) {
      const entry = (dayObj as Record<string, unknown>)[slot];
      if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue;
      const e = entry as Partial<MealPlanEntry>;
      if (typeof e.recipeId === 'string' && typeof e.title === 'string' && e.title.trim()) {
        clean[day][slot] = { recipeId: e.recipeId, title: e.title.trim() };
      }
    }
  }
  return clean;
}

export function loadMealPlan(): MealPlanState {
  return sanitizeMealPlan(readJson<unknown>(STORAGE_KEYS.mealPlan, null));
}

export function saveMealPlan(plan: MealPlanState): void {
  writeJson(STORAGE_KEYS.mealPlan, plan);
}

export function loadRecentRecipes(): string[] {
  const parsed = readJson<unknown>(STORAGE_KEYS.recentRecipes, []);
  return Array.isArray(parsed)
    ? parsed.filter((item): item is string => typeof item === 'string').slice(0, 8)
    : [];
}

export function saveRecentRecipes(ids: string[]): void {
  writeJson(STORAGE_KEYS.recentRecipes, ids.slice(0, 8));
}

export function loadPinnedRecipes(): string[] {
  const parsed = readJson<unknown>(STORAGE_KEYS.pinnedRecipes, []);
  return Array.isArray(parsed)
    ? parsed.filter((item): item is string => typeof item === 'string').slice(0, 6)
    : [];
}

export function savePinnedRecipes(ids: string[]): void {
  writeJson(STORAGE_KEYS.pinnedRecipes, ids.slice(0, 6));
}

export interface PersonalKitchenBackup {
  version: 1;
  exported_at: string;
  favorites: string[];
  wantToCook: string[];
  cookLogs: Record<string, CookLogEntry[]>;
  recipeNotes: Record<string, string>;
  enabledStaples: string[];
  ownedSpices: string[];
  customSpices?: CustomSpiceItem[];
  userRecipes: RawRecipe[];
  shoppingList: ShoppingListItem[];
  mealPlan: MealPlanState;
}

export function parsePersonalBackup(raw: unknown): PersonalKitchenBackup {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('Backup file must be a valid JSON object.');
  }
  const obj = raw as Record<string, unknown>;
  const favorites = Array.isArray(obj.favorites)
    ? obj.favorites.filter((x): x is string => typeof x === 'string')
    : [];
  const wantToCook = Array.isArray(obj.wantToCook)
    ? obj.wantToCook.filter((x): x is string => typeof x === 'string')
    : [];
  const cookLogs: Record<string, CookLogEntry[]> = {};
  if (obj.cookLogs && typeof obj.cookLogs === 'object' && !Array.isArray(obj.cookLogs)) {
    for (const [rid, list] of Object.entries(obj.cookLogs as Record<string, unknown>)) {
      if (!Array.isArray(list)) continue;
      const valid = list.filter((item): item is CookLogEntry => {
        if (!item || typeof item !== 'object') return false;
        const e = item as Partial<CookLogEntry>;
        return (
          typeof e.id === 'string' &&
          typeof e.date === 'string' &&
          typeof e.meal === 'string' &&
          VALID_MEALS.has(e.meal)
        );
      });
      if (valid.length > 0) cookLogs[rid] = valid;
    }
  }
  const recipeNotes: Record<string, string> = {};
  if (
    obj.recipeNotes &&
    typeof obj.recipeNotes === 'object' &&
    !Array.isArray(obj.recipeNotes)
  ) {
    for (const [rid, note] of Object.entries(obj.recipeNotes as Record<string, unknown>)) {
      if (typeof note === 'string' && note.trim()) {
        recipeNotes[rid] = note;
      }
    }
  }
  const enabledStaples = Array.isArray(obj.enabledStaples)
    ? obj.enabledStaples.filter((x): x is string => typeof x === 'string')
    : [...DEFAULT_PANTRY_STAPLES];
  const ownedSpices = Array.isArray(obj.ownedSpices)
    ? obj.ownedSpices.filter((x): x is string => typeof x === 'string')
    : [];
  const userRecipes = Array.isArray(obj.userRecipes)
    ? obj.userRecipes.filter((item): item is RawRecipe => {
        if (!item || typeof item !== 'object' || Array.isArray(item)) return false;
        const r = item as Partial<RawRecipe>;
        return (
          typeof r.id === 'string' &&
          typeof r.title === 'string' &&
          Array.isArray(r.ingredients) &&
          Array.isArray(r.directions)
        );
      })
    : [];

  return {
    version: 1,
    exported_at:
      typeof obj.exported_at === 'string'
        ? obj.exported_at
        : new Date().toISOString(),
    favorites,
    wantToCook,
    cookLogs,
    recipeNotes,
    enabledStaples,
    ownedSpices,
    customSpices: sanitizeCustomSpices(obj.customSpices),
    userRecipes,
    shoppingList: sanitizeShoppingList(obj.shoppingList),
    mealPlan: sanitizeMealPlan(obj.mealPlan),
  };
}
