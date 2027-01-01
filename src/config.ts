import { MealTime } from './types';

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

export interface SpiceRackGroup {
  id: string;
  label: string;
  spices: readonly string[];
}

export const SPICE_RACK_GROUPS: readonly SpiceRackGroup[] = [
  {
    id: 'herbs',
    label: 'Dried & Fresh Herbs',
    spices: [
      'basil',
      'bay leaf',
      'chervil',
      'chives',
      'cilantro',
      'curry leaf',
      'dill',
      'epazote',
      'lemon balm',
      'lemongrass',
      'marjoram',
      'mint',
      'oregano',
      'parsley',
      'rosemary',
      'sage',
      'savory',
      'tarragon',
      'thyme',
    ],
  },
  {
    id: 'warm',
    label: 'Warm & Baking Spices',
    spices: [
      'allspice',
      'anise',
      'caraway',
      'cardamom',
      'cinnamon',
      'cloves',
      'coriander',
      'fennel seed',
      'ginger',
      'mace',
      'mahlab',
      'nutmeg',
      'poppy seed',
      'saffron',
      'star anise',
      'vanilla',
    ],
  },
  {
    id: 'heat',
    label: 'Peppers & Ground Heat',
    spices: [
      'aleppo pepper',
      'black pepper',
      'cayenne',
      'chili powder',
      'crushed red pepper',
      'green peppercorn',
      'mustard seed',
      'paprika',
      'pink peppercorn',
      'smoked paprika',
      'urfa biber',
      'white pepper',
    ],
  },
  {
    id: 'mexican_chiles',
    label: 'Mexican & Latin Chiles',
    spices: [
      'ají amarillo',
      'ancho chile',
      'california chile',
      'cascabel',
      'chilaca',
      'chile de árbol',
      'chilhuacle',
      'chiltepin',
      'chipotle',
      'costeño chile',
      'guajillo',
      'güero chile',
      'habanero',
      'jalapeño',
      'manzano chile',
      'morita chile',
      'mulato chile',
      'new mexico chile',
      'pasilla',
      'pequin chile',
      'poblano',
      'puya chile',
      'rocoto',
      'scotch bonnet',
      'serrano',
      'tajín',
    ],
  },
  {
    id: 'asian_chiles',
    label: 'Asian Hot Peppers & Pastes',
    spices: [
      "bird's eye chili",
      'byadgi chili',
      'cheongyang chili',
      'chili crisp',
      'doubanjiang',
      'erjingtiao chili',
      'facing heaven chili',
      'ghost pepper',
      'gochugaru',
      'gochujang',
      'guntur chili',
      'ichimi togarashi',
      'indian green chili',
      'kashmiri chili',
      'prik kee noo',
      'sambal oelek',
      'shichimi togarashi',
      'shishito',
      'siling labuyo',
      'sriracha',
      'szechuan peppercorn',
      'tien tsin chili',
      'yuzu kosho',
    ],
  },
  {
    id: 'savory',
    label: 'Earthy, Savory & Global',
    spices: [
      'annatto',
      'asafoetida',
      'celery salt',
      'celery seed',
      'cumin',
      'fenugreek',
      'garlic powder',
      'garlic salt',
      'juniper berry',
      'lavender',
      'nigella seed',
      'nutritional yeast',
      'onion powder',
      'sea salt',
      'sesame seed',
      'smoked salt',
      'sumac',
      'turmeric',
    ],
  },
  {
    id: 'blends',
    label: 'Blends & Seasonings',
    spices: [
      'apple pie spice',
      'berbere',
      'cajun seasoning',
      'chinese five-spice',
      'curry powder',
      'everything bagel',
      'furikake',
      'garam masala',
      'herbes de provence',
      'italian seasoning',
      'lemon pepper',
      'old bay',
      'poultry seasoning',
      'pumpkin pie spice',
      'ras el hanout',
      'taco seasoning',
      "za'atar",
    ],
  },
] as const;

export const ALL_SPICE_RACK_ITEMS: readonly string[] = SPICE_RACK_GROUPS.flatMap(
  (g) => [...g.spices],
);

export const PEPPER_SPICE_GROUP_IDS: ReadonlySet<string> = new Set([
  'heat',
  'mexican_chiles',
  'asian_chiles',
]);

export const PEPPER_SPICE_SET: ReadonlySet<string> = new Set(
  SPICE_RACK_GROUPS.filter((g) => PEPPER_SPICE_GROUP_IDS.has(g.id)).flatMap(
    (g) => [...g.spices],
  ),
);

export function isPepperCatalogItem(name: string): boolean {
  return PEPPER_SPICE_SET.has(name.trim().toLowerCase());
}

export const BASIC_SPICE_RACK_ITEMS: readonly string[] = [
  'basil',
  'bay leaf',
  'black pepper',
  'cayenne',
  'chili powder',
  'cinnamon',
  'cloves',
  'coriander',
  'crushed red pepper',
  'cumin',
  'curry powder',
  'garlic powder',
  'ginger',
  'italian seasoning',
  'nutmeg',
  'onion powder',
  'oregano',
  'paprika',
  'parsley',
  'rosemary',
  'thyme',
  'turmeric',
  'vanilla',
];

export const COOKING_TECHNIQUES: readonly string[] = [
  'Sous Vide',
  'Baking',
  'Roasting',
  'Slow Cooking',
  'Simmering & Stewing',
  'Boiling & Poaching',
  'Sautéing & Pan-Frying',
  'Deep-Frying',
  'Stir-Frying',
  'Grilling & Broiling',
  'Steaming',
  'No-Cook & Chilling',
  'Pickling & Preserving',
  'Candy & Confectionery',
  'Pressure Cooking',
  'Microwaving',
] as const;

export const RECIPE_CATEGORIES: readonly string[] = [
  'Main Dish',
  'Beef',
  'Chicken/Poultry',
  'Pork',
  'Lamb/Game',
  'Seafood',
  'Vegetarian/Sides',
  'Soup/Stew',
  'Pasta/Grain',
  'Salad',
  'Breakfast/Eggs',
  'Bread/Baked Goods',
  'Appetizer/Snack',
  'Sandwich/Wrap',
  'Sauce/Condiment',
  'Dessert',
  'Beverage',
] as const;

export const MEAL_TIMES: readonly MealTime[] = [
  'Breakfast',
  'Brunch',
  'Lunch',
  'Afternoon Tea',
  'Snack',
  'Appetizer',
  'Dinner',
  'Dessert',
  'Late Night',
  'Holiday / Gathering',
] as const;

export const PLANNER_DAYS: readonly ('Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun')[] = [
  'Mon',
  'Tue',
  'Wed',
  'Thu',
  'Fri',
  'Sat',
  'Sun',
] as const;

export const PLANNER_SLOTS: readonly ('Breakfast' | 'Lunch' | 'Dinner')[] = [
  'Breakfast',
  'Lunch',
  'Dinner',
] as const;

export const STORAGE_KEYS = {
  favorites: 'kitchen_cookbook_favorites_v1',
  wantToCook: 'kitchen_cookbook_want_to_cook_v1',
  cookLogs: 'kitchen_cookbook_cook_logs_v1',
  recipeNotes: 'kitchen_cookbook_recipe_notes_v1',
  userRecipes: 'kitchen_cookbook_user_recipes_v1',
  textScale: 'kitchen_cookbook_text_scale_v1',
  unitSystem: 'kitchen_cookbook_unit_system_v1',
  shoppingList: 'kitchen_cookbook_shopping_list_v1',
  mealPlan: 'kitchen_cookbook_meal_plan_v1',
  recentRecipes: 'kitchen_cookbook_recent_recipes_v1',
  pinnedRecipes: 'kitchen_cookbook_pinned_recipes_v1',
  checkedIngredients: 'kitchen_cookbook_checked_ingredients_v1',
  checkedSteps: 'kitchen_cookbook_checked_steps_v1',
  pantryEnabled: 'kitchen_cookbook_pantry_enabled_v1',
  enabledStaples: 'kitchen_cookbook_enabled_staples_v1',
  ownedSpices: 'kitchen_cookbook_owned_spices_v1',
  customSpices: 'kitchen_cookbook_custom_spices_v1',
  onHandIngredients: 'kitchen_cookbook_on_hand_v1',
  requiredIngredients: 'kitchen_cookbook_required_ingredients_v1',
} as const;
