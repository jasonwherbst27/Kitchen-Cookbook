import React from 'react';
import {
  AppleIcon,
  BeansIcon,
  BerryIcon,
  BreadIcon,
  ButterIcon,
  CarrotIcon,
  CeleryIcon,
  CheeseIcon,
  ChickenIcon,
  ChillIcon,
  CornIcon,
  CowIcon,
  EggsIcon,
  FishIcon,
  FlourIcon,
  FrySkilletIcon,
  GarlicIcon,
  GreensIcon,
  HerbIcon,
  KitchenIconProps,
  LemonIcon,
  MilkIcon,
  MixBowlIcon,
  MushroomIcon,
  OilIcon,
  OnionIcon,
  OvenBakeIcon,
  PepperIcon,
  PigIcon,
  PotatoIcon,
  PrepKnifeIcon,
  RiceBowlIcon,
  SaltIcon,
  ServePlateIcon,
  ShellfishIcon,
  SimmerPotIcon,
  SousVideIcon,
  SugarIcon,
  TomatoIcon,
  WaterDropIcon,
  WineIcon,
} from '../components/KitchenIcons';
import { PreparedRecipe } from '../types';

export interface IngredientVisual {
  key: string;
  label: string;
  tint: string;
  priority: number; // higher = more visually salient on recipe cards
  Icon: React.FC<KitchenIconProps>;
}

export interface VisualPantryTile {
  term: string;
  label: string;
  group: 'protein' | 'dairy' | 'produce' | 'pantry';
  tint: string;
  Icon: React.FC<KitchenIconProps>;
}

/**
 * 18 high-frequency visual pantry tiles for zero-reading tap-to-match filtering.
 * Tapping any tile adds/removes its term directly in the recipe matcher.
 */
export const VISUAL_PANTRY_TILES: readonly VisualPantryTile[] = [
  { term: 'chicken', label: 'Chicken', group: 'protein', tint: 'bg-[#EEF4EC]', Icon: ChickenIcon },
  { term: 'beef', label: 'Beef', group: 'protein', tint: 'bg-[#F4EEEA]', Icon: CowIcon },
  { term: 'pork', label: 'Pork', group: 'protein', tint: 'bg-[#F5EFEA]', Icon: PigIcon },
  { term: 'fish', label: 'Fish', group: 'protein', tint: 'bg-[#E9F2F4]', Icon: FishIcon },
  { term: 'eggs', label: 'Eggs', group: 'dairy', tint: 'bg-[#F7F3E6]', Icon: EggsIcon },
  { term: 'milk', label: 'Milk', group: 'dairy', tint: 'bg-[#ECF3F5]', Icon: MilkIcon },
  { term: 'cheese', label: 'Cheese', group: 'dairy', tint: 'bg-[#F9F1DC]', Icon: CheeseIcon },
  { term: 'butter', label: 'Butter', group: 'dairy', tint: 'bg-[#F8F3E1]', Icon: ButterIcon },
  { term: 'tomatoes', label: 'Tomato', group: 'produce', tint: 'bg-[#F6ECE9]', Icon: TomatoIcon },
  { term: 'potatoes', label: 'Potato', group: 'produce', tint: 'bg-[#F4EFE5]', Icon: PotatoIcon },
  { term: 'onion', label: 'Onion', group: 'produce', tint: 'bg-[#F2EEF4]', Icon: OnionIcon },
  { term: 'garlic', label: 'Garlic', group: 'produce', tint: 'bg-[#F2F2EC]', Icon: GarlicIcon },
  { term: 'carrots', label: 'Carrot', group: 'produce', tint: 'bg-[#F8EFE5]', Icon: CarrotIcon },
  { term: 'lemon', label: 'Lemon', group: 'produce', tint: 'bg-[#F9F6DF]', Icon: LemonIcon },
  { term: 'apples', label: 'Apple', group: 'produce', tint: 'bg-[#F6ECEC]', Icon: AppleIcon },
  { term: 'flour', label: 'Flour', group: 'pantry', tint: 'bg-[#F4F1EA]', Icon: FlourIcon },
  { term: 'bread', label: 'Bread', group: 'pantry', tint: 'bg-[#F6EFE4]', Icon: BreadIcon },
  { term: 'rice', label: 'Rice', group: 'pantry', tint: 'bg-[#EEF3EE]', Icon: RiceBowlIcon },
  { term: 'beans', label: 'Beans', group: 'pantry', tint: 'bg-[#EDF3EA]', Icon: BeansIcon },
  { term: 'mushrooms', label: 'Mushroom', group: 'produce', tint: 'bg-[#F2EFEA]', Icon: MushroomIcon },
] as const;

interface VisualRule {
  pattern: RegExp;
  visual: IngredientVisual;
}

const VISUAL_RULES: VisualRule[] = [
  // Proteins (highest salience on cards)
  {
    pattern: /\b(chicken|turkey|duck|goose|fowl|poultry|capon|squab|pheasant|quail|grouse|partridge|pigeon|giblet)\b/,
    visual: { key: 'chicken', label: 'Poultry', tint: 'bg-[#EEF4EC]', priority: 100, Icon: ChickenIcon },
  },
  {
    pattern: /\b(beef|veal|steak|brisket|sirloin|chuck|venison|mutton|lamb|oxtail|tongue|liver|tripe|sweetbread|meat)\b/,
    visual: { key: 'beef', label: 'Beef', tint: 'bg-[#F4EEEA]', priority: 100, Icon: CowIcon },
  },
  {
    pattern: /\b(pork|ham|bacon|sausage|prosciutto|pancetta|lard|chorizo|sparerib|chop)\b/,
    visual: { key: 'pork', label: 'Pork', tint: 'bg-[#F5EFEA]', priority: 100, Icon: PigIcon },
  },
  {
    pattern: /\b(oyster|clam|shrimp|prawn|lobster|crab|scallop|mussel|shellfish|terrapin|turtle)\b/,
    visual: { key: 'shellfish', label: 'Shellfish', tint: 'bg-[#EAF3F4]', priority: 98, Icon: ShellfishIcon },
  },
  {
    pattern: /\b(fish|salmon|cod|tuna|trout|halibut|pike|mackerel|herring|shad|haddock|anchov|sardine|smelt|perch|eel|sole|bass|carp|whitefish)\b/,
    visual: { key: 'fish', label: 'Fish', tint: 'bg-[#E9F2F4]', priority: 98, Icon: FishIcon },
  },
  // Dairy & Eggs
  {
    pattern: /\b(cheese|cheddar|parmesan|mozzarella|swiss|gruyere|ricotta|feta|brie|roquefort|stilton)\b/,
    visual: { key: 'cheese', label: 'Cheese', tint: 'bg-[#F9F1DC]', priority: 92, Icon: CheeseIcon },
  },
  {
    pattern: /\b(egg|eggs|yolk|yolks|meringue)\b/,
    visual: { key: 'eggs', label: 'Eggs', tint: 'bg-[#F7F3E6]', priority: 86, Icon: EggsIcon },
  },
  {
    pattern: /\b(milk|cream|buttermilk|yogurt|curd|whey|custard|half-and-half)\b/,
    visual: { key: 'milk', label: 'Milk / Cream', tint: 'bg-[#ECF3F5]', priority: 82, Icon: MilkIcon },
  },
  {
    pattern: /\b(butter|margarine|shortening|suet|cottolene|dripping)\b/,
    visual: { key: 'butter', label: 'Butter', tint: 'bg-[#F8F3E1]', priority: 70, Icon: ButterIcon },
  },
  // Produce & Fruit
  {
    pattern: /\b(tomato|tomatoes|catsup|ketchup|marinara|salsa)\b/,
    visual: { key: 'tomato', label: 'Tomato', tint: 'bg-[#F6ECE9]', priority: 90, Icon: TomatoIcon },
  },
  {
    pattern: /\b(potato|potatoes|yam|yams)\b/,
    visual: { key: 'potato', label: 'Potato', tint: 'bg-[#F4EFE5]', priority: 88, Icon: PotatoIcon },
  },
  {
    pattern: /\b(mushroom|mushrooms|truffle)\b/,
    visual: { key: 'mushroom', label: 'Mushroom', tint: 'bg-[#F2EFEA]', priority: 88, Icon: MushroomIcon },
  },
  {
    pattern: /\b(carrot|carrots|parsnip|turnip|beet|radish|rutabaga)\b/,
    visual: { key: 'carrot', label: 'Carrot / Root', tint: 'bg-[#F8EFE5]', priority: 84, Icon: CarrotIcon },
  },
  {
    pattern: /\b(corn|cornmeal|hominy|grits|polenta)\b/,
    visual: { key: 'corn', label: 'Corn', tint: 'bg-[#F9F4DF]', priority: 84, Icon: CornIcon },
  },
  {
    pattern: /\b(celery|fennel|rhubarb|asparagus|leek)\b/,
    visual: { key: 'celery', label: 'Celery', tint: 'bg-[#ECF4EC]', priority: 82, Icon: CeleryIcon },
  },
  {
    pattern: /\b(apple|apples|pear|pears|peach|peaches|apricot|plum|quince|nectarine)\b/,
    visual: { key: 'apple', label: 'Orchard Fruit', tint: 'bg-[#F6ECEC]', priority: 88, Icon: AppleIcon },
  },
  {
    pattern: /\b(berr|cherr|grape|raisin|currant|cranberr|strawberr|blueberr|raspberr|prune|fig|date)\b/,
    visual: { key: 'berry', label: 'Berries / Fruit', tint: 'bg-[#F4ECF2]', priority: 86, Icon: BerryIcon },
  },
  {
    pattern: /\b(lemon|lime|orange|citrus|citron|grapefruit)\b/,
    visual: { key: 'lemon', label: 'Citrus', tint: 'bg-[#F9F6DF]', priority: 84, Icon: LemonIcon },
  },
  {
    pattern: /\b(spinach|cabbage|lettuce|pea|peas|broccoli|cauliflower|kale|greens|cucumber|squash|pumpkin|zucchini|eggplant|artichoke|okra|cress|endive|salad|kimchi|vegetable)\b/,
    visual: { key: 'greens', label: 'Greens / Veg', tint: 'bg-[#E9F3EA]', priority: 84, Icon: GreensIcon },
  },
  {
    pattern: /\b(onion|onions|shallot|shalot|scallion|chive)\b/,
    visual: { key: 'onion', label: 'Onion', tint: 'bg-[#F2EEF4]', priority: 74, Icon: OnionIcon },
  },
  {
    pattern: /\b(garlic)\b/,
    visual: { key: 'garlic', label: 'Garlic', tint: 'bg-[#F2F2EC]', priority: 74, Icon: GarlicIcon },
  },
  {
    pattern: /\b(bell pepper|chili|chile|jalapeno|cayenne|paprika|pimento|pimiento|capsicum)\b/,
    visual: { key: 'chili', label: 'Pepper', tint: 'bg-[#F6ECE8]', priority: 78, Icon: PepperIcon },
  },
  {
    pattern: /\b(parsley|thyme|rosemary|sage|basil|bay leaf|cilantro|dill|mint|oregano|tarragon|marjoram|chervil|savory|herb)\b/,
    visual: { key: 'herbs', label: 'Herbs', tint: 'bg-[#EAF3EA]', priority: 72, Icon: HerbIcon },
  },
  // Grains, Legumes & Baking
  {
    pattern: /\b(bean|beans|lentil|chickpea|almond|walnut|pecan|peanut|chestnut|hazelnut|pistachio|nut|nuts)\b/,
    visual: { key: 'beans', label: 'Beans / Nuts', tint: 'bg-[#EDF3EA]', priority: 86, Icon: BeansIcon },
  },
  {
    pattern: /\b(rice|pasta|macaroni|noodle|spaghetti|vermicelli|barley|tapioca|sago|farina|oat)\b/,
    visual: { key: 'rice', label: 'Rice / Pasta', tint: 'bg-[#EEF3EE]', priority: 86, Icon: RiceBowlIcon },
  },
  {
    pattern: /\b(bread|crumb|cracker|toast|biscuit|roll|bun|pastry|crust|cake|cookie|rusk|dough)\b/,
    visual: { key: 'bread', label: 'Bread / Pastry', tint: 'bg-[#F6EFE4]', priority: 82, Icon: BreadIcon },
  },
  {
    pattern: /\b(flour|cornstarch|starch|arrowroot|yeast|baking powder|baking soda|soda|saleratus|gelatin)\b/,
    visual: { key: 'flour', label: 'Flour / Baking', tint: 'bg-[#F4F1EA]', priority: 66, Icon: FlourIcon },
  },
  {
    pattern: /\b(sugar|honey|molasses|syrup|maple|chocolate|cocoa|vanilla|caramel|jam|jelly|marmalade|preserve)\b/,
    visual: { key: 'sugar', label: 'Sweet', tint: 'bg-[#F7F1E8]', priority: 68, Icon: SugarIcon },
  },
  {
    pattern: /\b(wine|brandy|rum|sherry|cider|beer|ale|whiskey|liqueur|champagne|coffee|tea|stock|broth|bouillon)\b/,
    visual: { key: 'wine', label: 'Wine / Broth', tint: 'bg-[#F4ECF0]', priority: 76, Icon: WineIcon },
  },
  {
    pattern: /\b(oil|vinegar|soy sauce|worcestershire|mustard|sauce|dressing|mayonnaise|gravy)\b/,
    visual: { key: 'oil', label: 'Oil / Sauce', tint: 'bg-[#EFF4E4]', priority: 62, Icon: OilIcon },
  },
  {
    pattern: /\b(water|ice)\b/,
    visual: { key: 'water', label: 'Water', tint: 'bg-[#ECF3F6]', priority: 20, Icon: WaterDropIcon },
  },
  {
    pattern: /\b(salt|pepper|nutmeg|cinnamon|clove|ginger|mace|allspice|cardamom|caraway|anise|spice|curry)\b/,
    visual: { key: 'salt', label: 'Seasoning', tint: 'bg-[#EFF2F0]', priority: 25, Icon: SaltIcon },
  },
];

const FALLBACK_VISUAL: IngredientVisual = {
  key: 'pantry_other',
  label: 'Ingredient',
  tint: 'bg-[#EFF3EF]',
  priority: 40,
  Icon: HerbIcon,
};

export function resolveIngredientVisual(text: string): IngredientVisual {
  const lower = text.toLowerCase();
  for (let i = 0; i < VISUAL_RULES.length; i++) {
    if (VISUAL_RULES[i].pattern.test(lower)) {
      return VISUAL_RULES[i].visual;
    }
  }
  return FALLBACK_VISUAL;
}

export interface RecipeCardIcon {
  key: string;
  tag: string;
  label: string;
  tint: string;
  Icon: React.FC<KitchenIconProps>;
}

/**
 * Picks up to `maxIcons` distinct, visually salient ingredient icons for a recipe
 * so anyone can scan what's inside a dish at a glance without reading prose.
 */
export function getRecipeIconStrip(
  recipe: PreparedRecipe,
  maxIcons = 6,
): RecipeCardIcon[] {
  const sourceTerms =
    recipe._tagsLower.length > 0 ? recipe._tagsLower : recipe.ingredients;

  const byKey = new Map<string, RecipeCardIcon & { priority: number }>();

  for (let i = 0; i < sourceTerms.length; i++) {
    const tag = sourceTerms[i];
    const visual = resolveIngredientVisual(tag);
    if (visual.key === 'pantry_other') continue;
    const existing = byKey.get(visual.key);
    if (!existing) {
      byKey.set(visual.key, {
        key: visual.key,
        tag,
        label: tag,
        tint: visual.tint,
        priority: visual.priority,
        Icon: visual.Icon,
      });
    }
  }

  // Fallback: scan title if tags were empty
  if (byKey.size === 0 && recipe.title) {
    const titleVis = resolveIngredientVisual(recipe.title);
    byKey.set(titleVis.key, {
      key: titleVis.key,
      tag: titleVis.label,
      label: titleVis.label,
      tint: titleVis.tint,
      priority: titleVis.priority,
      Icon: titleVis.Icon,
    });
  }

  return Array.from(byKey.values())
    .sort((a, b) => b.priority - a.priority)
    .slice(0, maxIcons);
}

export interface MethodVisual {
  label: string;
  shortLabel: string;
  Icon: React.FC<KitchenIconProps>;
}

export function resolveRecipeMethod(recipe: PreparedRecipe): MethodVisual {
  const tech = recipe.cooking_technique || '';
  switch (tech) {
    case 'Sous Vide':
      return { label: 'Sous Vide', shortLabel: 'Sous Vide', Icon: SousVideIcon };
    case 'Baking':
    case 'Roasting':
      return { label: tech, shortLabel: tech, Icon: OvenBakeIcon };
    case 'Slow Cooking':
    case 'Simmering & Stewing':
    case 'Boiling & Poaching':
    case 'Steaming':
    case 'Pressure Cooking':
    case 'Pickling & Preserving':
    case 'Candy & Confectionery':
      return { label: tech, shortLabel: tech, Icon: SimmerPotIcon };
    case 'Sautéing & Pan-Frying':
    case 'Deep-Frying':
    case 'Stir-Frying':
    case 'Grilling & Broiling':
      return { label: tech, shortLabel: tech, Icon: FrySkilletIcon };
    case 'No-Cook & Chilling':
      return { label: tech, shortLabel: tech, Icon: ChillIcon };
    case 'Microwaving':
      return { label: tech, shortLabel: tech, Icon: OvenBakeIcon };
    default:
      return { label: tech || 'Prep & Mix', shortLabel: tech || 'Mix', Icon: MixBowlIcon };
  }
}

export interface StepActionVisual {
  verb: string;
  Icon: React.FC<KitchenIconProps>;
}

export function resolveStepAction(
  stepText: string,
  index: number,
  totalSteps: number,
  cookingTechnique?: string,
): StepActionVisual {
  const lower = stepText.toLowerCase();
  const isSousVideRecipe = cookingTechnique === 'Sous Vide';

  // Sous vide immersion circulator / water-bath steps (checked BEFORE oven/bake)
  if (
    /\b(preheat|set|heat).*(sous[- ]?vide|water bath|circulator)\b/.test(lower) ||
    (isSousVideRecipe &&
      /\bpreheat\b/.test(lower) &&
      !/\b(oven|broil|grill|skillet|pan)\b/.test(lower))
  ) {
    return { verb: 'Heat Bath', Icon: SousVideIcon };
  }
  if (
    /\b(submerge|sous[- ]?vide|water bath|immersion circulator)\b/.test(lower) ||
    (isSousVideRecipe && /\blower.*into.*water\b/.test(lower))
  ) {
    return { verb: 'Sous Vide', Icon: SousVideIcon };
  }
  if (
    isSousVideRecipe &&
    /\b(vacuum|zip-top|zipper bag|cooking bag|freezer bag|water-displacement|fingertip-tight|seal the)\b/.test(
      lower,
    )
  ) {
    return { verb: 'Bag & Seal', Icon: PrepKnifeIcon };
  }

  if (
    /\b(serve|garnish|platter|ladle|transfer to|arrange on|pile|sprinkle.*serv|send to table)\b/.test(
      lower,
    ) &&
    index >= totalSteps - 2
  ) {
    return { verb: 'Serve', Icon: ServePlateIcon };
  }
  if (/\b(bake|roast|oven|broil|rack in a)\b/.test(lower) || /\bpreheat\b(?!.*(?:water|bath|skillet|pan|oil|grill|circulator))/.test(lower)) {
    return { verb: 'Bake', Icon: OvenBakeIcon };
  }
  if (/\b(fry|saute|sauté|skillet|brown|sear|torch|caramelize|melt butter|melt.*pan|griddle|heat.*oil|heat.*iron|dip)\b/.test(lower)) {
    return { verb: 'Sear / Heat', Icon: FrySkilletIcon };
  }
  if (/\b(boil|simmer|stew|slow cooker|crockpot|cook on|cover and cook|parboil|scald|steam|kettle|saucepan)\b/.test(lower)) {
    return { verb: 'Simmer', Icon: SimmerPotIcon };
  }
  if (/\b(chill|cool|refrigerat|freeze|overnight|ice|cold water|let stand)\b/.test(lower)) {
    return { verb: 'Chill / Rest', Icon: ChillIcon };
  }
  if (/\b(cut|chop|dice|slice|mince|peel|pare|core|trim|grate|shred|wash|clean|rinse|soak|open|loosen|singe|draw|quarter)\b/.test(lower)) {
    return { verb: 'Prep', Icon: PrepKnifeIcon };
  }
  if (/\b(mix|stir|beat|whisk|whip|fold|sift|combine|toss|knead|blend|mash|cream|strain|drain|pour|add|spread|rub|season|dredge|pack|stuff)\b/.test(lower)) {
    return { verb: 'Mix', Icon: MixBowlIcon };
  }
  if (index === totalSteps - 1) {
    return { verb: 'Finish', Icon: ServePlateIcon };
  }
  return { verb: 'Cook', Icon: SimmerPotIcon };
}

/**
 * Extracts a clean leading measurement for bold visual display while preserving
 * the full verbatim ingredient text alongside it.
 */
export function extractIngredientQuantity(line: string): {
  qty: string | null;
  rest: string;
} {
  const trimmed = line.trim();
  const m = trimmed.match(
    /^((?:\d+\s*[-/]\s*\d+|\d+(?:\.\d+)?|[¼½¾⅓⅔⅛⅜⅝⅞]+|\d+\s*[¼½¾⅓⅔⅛⅜⅝⅞]+)(?:\s*(?:to|-|–)\s*(?:\d+\s*[-/]\s*\d+|\d+(?:\.\d+)?|[¼½¾⅓⅔⅛⅜⅝⅞]+|\d+\s*[¼½¾⅓⅔⅛⅜⅝⅞]+))?(?:\s*(?:lbs?\.?|pounds?|oz\.?|ounces?|g|grams?|kg|ml|l|liters?|litres?|cups?|c\.|tbsps?\.?|tablespoons?|tsps?\.?|teaspoons?|cans?|cloves?|ribs?|stalks?|slices?|sprigs?|pinch(?:es)?|dash(?:es)?|pints?|pts?\.?|quarts?|qts?\.?|gals?\.?|gallons?|packages?|pkgs?\.?|jars?|bottles?|sticks?|bunches?|heads?|large|medium|small))?(?:\s*\([^)]+\))?)\s+(.+)$/i,
  );
  if (m) {
    return { qty: m[1].trim(), rest: m[2].trim() };
  }
  return { qty: null, rest: trimmed };
}

const UNICODE_FRAC_MAP: Record<string, number> = {
  '¼': 0.25,
  '½': 0.5,
  '¾': 0.75,
  '⅓': 1 / 3,
  '⅔': 2 / 3,
  '⅛': 0.125,
  '⅜': 0.375,
  '⅝': 0.625,
  '⅞': 0.875,
};

function parseQtyToken(token: string): number | null {
  const s = token.trim();
  if (!s) return null;
  // Mixed unicode fraction like "1½" or "1 ½"
  const mixedUni = s.match(/^(\d+)\s*([¼½¾⅓⅔⅛⅜⅝⅞])$/);
  if (mixedUni) {
    return parseInt(mixedUni[1], 10) + (UNICODE_FRAC_MAP[mixedUni[2]] ?? 0);
  }
  if (s.length === 1 && s in UNICODE_FRAC_MAP) {
    return UNICODE_FRAC_MAP[s];
  }
  // Mixed ascii fraction like "1 1/2"
  const mixedAscii = s.match(/^(\d+)\s+(\d+)\s*\/\s*(\d+)$/);
  if (mixedAscii) {
    const den = parseInt(mixedAscii[3], 10);
    if (den === 0) return null;
    return parseInt(mixedAscii[1], 10) + parseInt(mixedAscii[2], 10) / den;
  }
  const simpleFrac = s.match(/^(\d+)\s*\/\s*(\d+)$/);
  if (simpleFrac) {
    const den = parseInt(simpleFrac[2], 10);
    if (den === 0) return null;
    return parseInt(simpleFrac[1], 10) / den;
  }
  const num = Number(s);
  return Number.isFinite(num) ? num : null;
}

function formatScaledNumber(val: number): string {
  const whole = Math.floor(val + 1e-6);
  const frac = val - whole;
  const knownFracs: Array<[number, string]> = [
    [0, ''],
    [0.125, '⅛'],
    [0.25, '¼'],
    [1 / 3, '⅓'],
    [0.375, '⅜'],
    [0.5, '½'],
    [0.625, '⅝'],
    [2 / 3, '⅔'],
    [0.75, '¾'],
    [0.875, '⅞'],
    [1, ''],
  ];
  for (const [target, sym] of knownFracs) {
    if (Math.abs(frac - target) < 0.04) {
      if (target === 1) return String(whole + 1);
      if (whole === 0) return sym || '0';
      return sym ? `${whole}${sym}` : String(whole);
    }
  }
  return val < 10 ? Number(val.toFixed(1)).toString() : String(Math.round(val));
}

/**
 * Smartly scales the leading measurement string when serving scale !== 1.
 */
export function scaleQuantityText(qty: string, multiplier: number): string {
  if (multiplier === 1) return qty;
  return qty.replace(
    /(\d+\s+\d+\/\d+|\d+\s*[¼½¾⅓⅔⅛⅜⅝⅞]|\d+\/\d+|[¼½¾⅓⅔⅛⅜⅝⅞]|\d+(?:\.\d+)?)/g,
    (match) => {
      const parsed = parseQtyToken(match);
      if (parsed === null || parsed <= 0) return match;
      return formatScaledNumber(parsed * multiplier);
    },
  );
}

export interface DetectedStepTimer {
  label: string;
  seconds: number;
}

/**
 * Detects explicit durations in a cooking step (e.g., "30 minutes", "1 hour", "15–20 min")
 * so the cook can start a hands-free kitchen timer with a single tap.
 */
export function extractStepTimers(stepText: string): DetectedStepTimer[] {
  const timers: DetectedStepTimer[] = [];
  const seenSec = new Set<number>();
  const regex =
    /\b(\d+(?:\.\d+)?|[½¼¾])\s*(?:(?:to|-|–)\s*(\d+(?:\.\d+)?))?\s*(hours?|hrs?|minutes?|mins?|seconds?|secs?)\b/gi;

  let m: RegExpExecArray | null;
  while ((m = regex.exec(stepText)) !== null) {
    const firstVal = parseQtyToken(m[1]);
    const secondVal = m[2] ? parseQtyToken(m[2]) : null;
    if (!firstVal || firstVal <= 0) continue;
    const val = secondVal && secondVal > firstVal ? firstVal : firstVal;
    const unit = m[3].toLowerCase();
    let seconds = 0;
    let shortUnit = 'min';
    if (unit.startsWith('h')) {
      seconds = Math.round(val * 3600);
      shortUnit = val === 1 ? 'hr' : 'hrs';
    } else if (unit.startsWith('m')) {
      seconds = Math.round(val * 60);
      shortUnit = 'min';
    } else if (unit.startsWith('s')) {
      seconds = Math.round(val);
      shortUnit = 'sec';
    }
    // Skip unreasonable durations (e.g., < 15 sec or > 12 hours)
    if (seconds < 15 || seconds > 12 * 3600 || seenSec.has(seconds)) continue;
    seenSec.add(seconds);
    timers.push({
      label: `${m[1]}${m[2] ? `–${m[2]}` : ''} ${shortUnit}`,
      seconds,
    });
    if (timers.length >= 2) break;
  }
  return timers;
}
