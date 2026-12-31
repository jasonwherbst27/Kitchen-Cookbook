/**
 * Easy-to-edit application configuration.
 * Rename APP_NAME here to update the header and browser tab title everywhere.
 */
export const APP_NAME = 'Kitchen Cookbook';

export const PAGE_SIZE = 50;
export const SEARCH_DEBOUNCE_MS = 150;

export const DEFAULT_PANTRY_STAPLES: readonly string[] = [
  'salt',
  'black pepper',
  'kosher salt',
  'olive oil',
  'vegetable oil',
  'neutral oil',
  'butter',
  'salted butter',
  'unsalted butter',
  'water',
  'garlic',
  'onion',
  'sugar',
  'flour',
] as const;

export const QUICK_ADD_INGREDIENTS: readonly string[] = [
  'chicken',
  'beef',
  'pork',
  'eggs',
  'cheese',
  'milk',
  'cream',
  'tomatoes',
  'potatoes',
  'carrots',
  'celery',
  'rice',
  'pasta',
  'lemon',
  'bacon',
  'mushrooms',
  'beans',
  'apples',
] as const;

export const STORAGE_KEYS = {
  favorites: 'kitchen_cookbook_favorites_v1',
  checkedIngredients: 'kitchen_cookbook_checked_ingredients_v1',
  checkedSteps: 'kitchen_cookbook_checked_steps_v1',
  pantryEnabled: 'kitchen_cookbook_pantry_enabled_v1',
  enabledStaples: 'kitchen_cookbook_enabled_staples_v1',
  onHandIngredients: 'kitchen_cookbook_on_hand_v1',
} as const;
