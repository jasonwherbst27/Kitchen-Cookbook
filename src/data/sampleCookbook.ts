import { CookbookFile } from '../types';

/**
 * Compact 2-recipe fallback sample matching the exact 14-field schema
 * of recipes_master_7010.json for instant preview when ./recipes.json
 * is not present (e.g. inside Google AI Studio preview).
 */
export const SAMPLE_COOKBOOK: CookbookFile = {
  title: 'Kitchen Cookbook (Preview Sample)',
  recipe_count: 2,
  sources: [
    {
      source_title: '470+ Crockpot Recipes',
      era: 'modern_pdf',
      recipe_count: 1,
    },
    {
      source_title:
        'Fifty-two Sunday dinners : A book of recipes (Elizabeth O. Hiller, 1913)',
      era: 'vintage_gutenberg',
      recipe_count: 1,
    },
  ],
  generated_at: '2026-01-01T00:00:00Z',
  notes:
    'Built-in 2-recipe preview sample. Load recipes_sample.json or recipes_master_7010.json to explore your full collection.',
  recipes: [
    {
      id: 'cp-001-16-bean-soup',
      title: 'Hearty Crockpot 16-Bean & Ham Soup',
      category: 'Soups',
      source_title: '470+ Crockpot Recipes',
      source_file: '470_crockpot_recipes.pdf',
      ingredients: [
        '1 lb dried 16-bean soup mix, rinsed and sorted (discard seasoning packet)',
        '8 cups water or low-sodium chicken broth',
        '1 lb diced cooked ham or 1 meaty ham bone',
        '1 large yellow onion, finely diced',
        '3 cloves garlic, minced',
        '1 can (14.5 oz) diced tomatoes, undrained',
        '2 medium carrots, sliced into rounds',
        '2 ribs celery, diced',
        '1 tsp dried thyme',
        '1 bay leaf',
        '1/2 tsp black pepper',
        'Salt to taste (add at end of cooking)',
      ],
      ingredient_tags: [
        'beans',
        'water',
        'chicken broth',
        'ham',
        'onion',
        'garlic',
        'tomatoes',
        'carrots',
        'celery',
        'thyme',
        'bay leaf',
        'black pepper',
        'salt',
      ],
      directions: [
        'Place the rinsed and sorted beans in a large bowl, cover with cold water by 2 inches, and soak overnight. Drain and rinse thoroughly before cooking.',
        'Transfer the drained beans to a 6-quart slow cooker along with the ham, diced onion, minced garlic, carrots, celery, thyme, bay leaf, and black pepper.',
        'Pour in 8 cups of water or chicken broth and stir gently to combine. Do not add the tomatoes or salt yet, as acid and salt can keep dried beans from softening.',
        'Cover and cook on LOW for 7 to 8 hours (or HIGH for 4 to 5 hours) until the beans are tender.',
        'Stir in the undrained diced tomatoes during the final 45 minutes of cooking so the flavors meld.',
        'Remove and discard the bay leaf. If using a ham bone, remove it, shred any remaining meat back into the pot, taste, and adjust seasoning with salt before serving.',
      ],
      prep_time: '20 mins',
      cook_time: '7-8 hrs',
      cook_temp_setting: 'LOW (or HIGH 4-5 hrs)',
      servings: '8 servings',
      notes:
        'Leftovers thicken considerably in the refrigerator; thin with a splash of broth or water when reheating.',
      page: 14,
    },
    {
      id: 'pg31534-001',
      title: 'Roast Chicken with Savory Bread Dressing & Giblet Gravy',
      category: 'Chicken',
      source_title:
        'Fifty-two Sunday dinners : A book of recipes (Elizabeth O. Hiller, 1913)',
      source_file: 'pg31534.txt',
      ingredients: [],
      ingredient_tags: [
        'chicken',
        'butter',
        'bread',
        'onion',
        'celery',
        'salt',
        'black pepper',
        'flour',
        'water',
      ],
      directions: [
        'Clean, singe, and wipe dry a plump four-pound roasting chicken. Rub the cavity lightly with one teaspoon of salt and a generous pinch of freshly ground black pepper.',
        'For the dressing, melt four tablespoons of butter in a saucepan, add one small finely chopped onion and half a cup of minced celery, and cook gently until soft without browning. Toss with three cups of stale bread crumbs, one teaspoon of salt, a quarter teaspoon of black pepper, and just enough hot water to moisten lightly.',
        'Pack the dressing loosely into the bird, truss the legs and wings neatly against the body, and brush the skin all over with two tablespoons of softened butter dredged lightly with flour.',
        'Place breast-side up on a rack in a roasting pan with half a cup of hot water in the bottom. Roast in a moderate oven, basting every twenty minutes with the pan drippings, until the meat on the thigh is tender and the skin is a deep golden brown.',
        'Transfer the chicken to a warm platter. Skim excess fat from the roasting pan, whisk two tablespoons of flour into the browned juices until smooth, and gradually pour in one and a half cups of hot water or giblet stock, simmering five minutes until glossy.',
      ],
      prep_time: null,
      cook_time: null,
      cook_temp_setting: null,
      servings: null,
      notes:
        'Modern/Safety Note: Always roast whole chicken until a meat thermometer inserted into the thickest part of the thigh and the center of any interior stuffing reaches at least 165°F (74°C). For faster, more even food safety, bake bread dressing in a separate buttered dish alongside the bird.\n\nServed in the October Sunday Dinner menu alongside mashed turnips and cranberry jelly.',
      page: 68,
    },
  ],
};
