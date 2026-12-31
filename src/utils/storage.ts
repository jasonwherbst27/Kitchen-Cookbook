import { DEFAULT_PANTRY_STAPLES, STORAGE_KEYS } from '../config';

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

export function loadOnHandIngredients(): string[] {
  const parsed = readJson<unknown>(STORAGE_KEYS.onHandIngredients, []);
  return Array.isArray(parsed)
    ? parsed.filter((item): item is string => typeof item === 'string')
    : [];
}

export function saveOnHandIngredients(items: string[]): void {
  writeJson(STORAGE_KEYS.onHandIngredients, items);
}
