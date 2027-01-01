import {
  CookbookFile,
  Era,
  EraFilter,
  MatchInfo,
  MatchMode,
  ParsedNotes,
  PersonalFilter,
  PreparedRecipe,
  RankedRecipe,
  RawRecipe,
  SourceInfo,
} from '../types';

export interface PreparedCookbook {
  title: string;
  recipeCount: number;
  sources: SourceInfo[];
  sourceEraMap: Map<string, Era>;
  recipes: PreparedRecipe[];
  generatedAt: string;
  notes?: string;
}

function inferEra(
  sourceTitle: string,
  sourceFile: string,
  sourceEraMap: Map<string, Era>,
): Era {
  const mapped = sourceEraMap.get(sourceTitle);
  if (mapped) return mapped;
  const fileLower = (sourceFile || '').toLowerCase();
  if (fileLower.includes('pg') || fileLower.endsWith('.txt')) {
    return 'vintage_gutenberg';
  }
  return 'modern_pdf';
}

export function inferCookingTechnique(
  raw: RawRecipe,
  directions: string[],
): string {
  if (raw.cooking_technique && raw.cooking_technique.trim()) {
    return raw.cooking_technique.trim();
  }
  const title = (raw.title || '').toLowerCase();
  const cat = (raw.category || '').toLowerCase();
  const src = (raw.source_title || '').toLowerCase();
  const temp = (raw.cook_temp_setting || '').toLowerCase();
  const dirs = directions.join(' ').toLowerCase();
  const text = `${title} ${cat} ${dirs}`;

  if (/\b(sous[- ]?vide|immersion circulator)\b/.test(text)) {
    return 'Sous Vide';
  }
  if (
    src.includes('crockpot') ||
    text.includes('crockpot') ||
    text.includes('crock-pot') ||
    text.includes('crock pot') ||
    text.includes('slow cooker') ||
    temp === 'low' ||
    temp === 'high' ||
    temp === 'low/high' ||
    temp === 'high/low'
  ) {
    return 'Slow Cooking';
  }
  if (/\b(pressure cook|instant pot)\b/.test(text)) return 'Pressure Cooking';
  if (
    /\b(pickle|pickled|pickling|ferment|sauerkraut|kimchi|brine|canning|marmalade|preserves|jelly|jam|chutney|relish|catsup|ketchup)\b/.test(
      `${title} ${cat}`,
    )
  ) {
    return 'Pickling & Preserving';
  }
  if (
    /\b(candy|fudge|taffy|caramel|fondant|praline|brittle|nougat|toffee|confection|frosting|icing)\b/.test(
      `${title} ${cat}`,
    ) &&
    !/\b(bake|oven)\b/.test(dirs)
  ) {
    return 'Candy & Confectionery';
  }
  if (/\b(stir[- ]?fry|stir[- ]?frying|wok)\b/.test(text)) return 'Stir-Frying';
  if (
    /\b(grill|grilled|grilling|barbecue|barbeque|bbq|broil|broiler|broiled|charcoal|kebab|kabob|gridiron)\b/.test(
      text,
    )
  ) {
    return 'Grilling & Broiling';
  }
  if (
    /\b(deep[- ]?fry|deep[- ]?fat|hot fat|hot lard|doughnut|donut|fritter|croquette|timbale|tempura)\b/.test(
      text,
    ) &&
    /\b(fry|hot fat|hot oil|hot lard|deep)\b/.test(dirs)
  ) {
    return 'Deep-Frying';
  }
  if (
    /\b(roast|roasted|roasting)\b/.test(`${title} ${dirs}`) &&
    !/\b(cake|pie|cookie|bread|muffin|pastry|tart|biscuit|brownie)\b/.test(
      `${title} ${cat}`,
    )
  ) {
    return 'Roasting';
  }
  if (
    (/\b(bake|baked|baking|oven|preheat|casserole|baking sheet|baking dish|baking pan)\b/.test(
      dirs,
    ) ||
      /\b(cake|pie|tart|pastry|cookie|biscuit|muffin|scone|brownie|bread|pizza|quiche|souffle|soufflé|cobbler|crisp|gratin|lasagna)\b/.test(
        `${title} ${cat}`,
      )) &&
    !/\bno[- ]?bake\b/.test(text)
  ) {
    return 'Baking';
  }
  if (/\b(steam|steamer|double boiler|bain[- ]?marie)\b/.test(dirs)) {
    return 'Steaming';
  }
  if (
    /\b(microwave)\b/.test(dirs) &&
    !/\b(oven|simmer|boil|skillet|frying pan|bake|roast)\b/.test(dirs)
  ) {
    return 'Microwaving';
  }
  if (
    /\b(saute|sauté|pan[- ]?fry|skillet|frying pan|griddle|sear|brown in|fry in|fry until|pancake|crepe|omelet|frittata)\b/.test(
      text,
    )
  ) {
    return 'Sautéing & Pan-Frying';
  }
  if (/\b(simmer|stew|braise|ragout|chowder|bisque|gumbo|chili|curry|soup)\b/.test(text)) {
    return 'Simmering & Stewing';
  }
  if (/\b(boil|poach|parboil|blanch|scald|saucepan|kettle)\b/.test(dirs)) {
    return 'Boiling & Poaching';
  }
  return 'No-Cook & Chilling';
}

export function validateCookbookPayload(data: unknown): CookbookFile {
  if (!data || typeof data !== 'object') {
    throw new Error('JSON file must be an object with a "recipes" array.');
  }
  const obj = data as Partial<CookbookFile>;
  if (!Array.isArray(obj.recipes)) {
    throw new Error('Missing "recipes" array in JSON file.');
  }
  return {
    title: typeof obj.title === 'string' && obj.title.trim() ? obj.title : 'Kitchen Cookbook',
    recipe_count:
      typeof obj.recipe_count === 'number' ? obj.recipe_count : obj.recipes.length,
    sources: Array.isArray(obj.sources) ? obj.sources : [],
    generated_at: typeof obj.generated_at === 'string' ? obj.generated_at : '',
    notes: typeof obj.notes === 'string' ? obj.notes : undefined,
    recipes: obj.recipes as RawRecipe[],
  };
}

function normalizeDirections(rawDirections: unknown): {
  directions: string[];
  charSplit: boolean;
} {
  if (typeof rawDirections === 'string') {
    const trimmed = rawDirections.trim();
    return { directions: trimmed ? [trimmed] : [], charSplit: false };
  }
  if (!Array.isArray(rawDirections) || rawDirections.length === 0) {
    return { directions: [], charSplit: false };
  }

  // Detect corrupted character-by-character arrays (e.g. ["I","f","p","o",...])
  if (rawDirections.length > 5) {
    let allSingleChar = true;
    for (let i = 0; i < rawDirections.length; i++) {
      const item = rawDirections[i];
      if (typeof item !== 'string' || item.length > 1) {
        allSingleChar = false;
        break;
      }
    }
    if (allSingleChar) {
      const joined = (rawDirections as string[])
        .join('')
        // Restore readable breathing room after punctuation where spaces were stripped
        .replace(/([,;:])(?=[A-Za-z0-9(])/g, '$1 ')
        .replace(/([.!?])(?=[A-Z"'(])/g, '$1 ')
        .replace(/\)(?=[A-Za-z0-9])/g, ') ')
        .trim();

      if (!joined) return { directions: [], charSplit: true };

      // Break into sentence-like chunks for manageable cooking steps
      const sentences = joined
        .split(/(?<=[.!?])\s+(?=[A-Z"'(])/)
        .map((s) => s.trim())
        .filter(Boolean);

      return {
        directions: sentences.length > 0 ? sentences : [joined],
        charSplit: true,
      };
    }
  }

  return {
    directions: rawDirections
      .map((item) => String(item).trim())
      .filter(Boolean),
    charSplit: false,
  };
}

/**
 * Immediately builds source_title -> era Map and precomputes lowercase _searchText,
 * _tagsLower, and _proseLower per recipe so 7,010-recipe filtering stays instant.
 */
export function prepareCookbook(data: CookbookFile): PreparedCookbook {
  const sourceEraMap = new Map<string, Era>();
  for (const src of data.sources) {
    if (src && src.source_title) {
      sourceEraMap.set(
        src.source_title,
        src.era === 'vintage_gutenberg' ? 'vintage_gutenberg' : 'modern_pdf',
      );
    }
  }

  const countBySource = new Map<string, number>();
  const recipes: PreparedRecipe[] = new Array(data.recipes.length);

  for (let i = 0; i < data.recipes.length; i++) {
    const raw = data.recipes[i];
    const ingredients = Array.isArray(raw.ingredients) ? raw.ingredients : [];
    const { directions, charSplit } = normalizeDirections(raw.directions);
    const rawTags = Array.isArray(raw.ingredient_tags) ? raw.ingredient_tags : [];

    const era = inferEra(raw.source_title || '', raw.source_file || '', sourceEraMap);
    if (raw.source_title && !sourceEraMap.has(raw.source_title)) {
      sourceEraMap.set(raw.source_title, era);
    }
    if (raw.source_title) {
      countBySource.set(raw.source_title, (countBySource.get(raw.source_title) || 0) + 1);
    }

    const seenTags = new Set<string>();
    const tagsLower: string[] = [];
    for (let t = 0; t < rawTags.length; t++) {
      const cleaned = String(rawTags[t]).trim().toLowerCase();
      if (cleaned && !seenTags.has(cleaned)) {
        seenTags.add(cleaned);
        tagsLower.push(cleaned);
      }
    }

    const cookingTechnique = inferCookingTechnique(raw, directions);
    const ingredientsJoined = ingredients.join(' ');
    const directionsJoined = directions.join(' ');
    const proseLower = `${ingredientsJoined} ${directionsJoined}`.toLowerCase();
    const searchText = [
      raw.title || '',
      raw.category || '',
      cookingTechnique,
      raw.source_title || '',
      tagsLower.join(' '),
      ingredientsJoined,
      directionsJoined,
    ]
      .join(' ')
      .toLowerCase();

    recipes[i] = {
      id: raw.id || `recipe-${i}`,
      title: raw.title || 'Untitled Recipe',
      category: raw.category || 'Uncategorized',
      cooking_technique: cookingTechnique,
      source_title: raw.source_title || 'Unknown Source',
      source_file: raw.source_file || '',
      ingredients,
      ingredient_tags: rawTags,
      directions,
      prep_time: raw.prep_time ?? null,
      cook_time: raw.cook_time ?? null,
      cook_temp_setting: raw.cook_temp_setting ?? null,
      servings: raw.servings ?? null,
      notes: raw.notes ?? null,
      page: typeof raw.page === 'number' ? raw.page : null,
      _era: era,
      _searchText: searchText,
      _tagsLower: tagsLower,
      _ingredientsLower: ingredientsJoined.toLowerCase(),
      _proseLower: proseLower,
      _isProseOnly: ingredients.length === 0,
      _directionsCharSplit: charSplit,
    };
  }

  // Ensure every source present in loaded recipes is represented with accurate counts
  const sources: SourceInfo[] = [];
  const seenSources = new Set<string>();
  for (const src of data.sources) {
    if (src?.source_title && !seenSources.has(src.source_title)) {
      const actualCount = countBySource.get(src.source_title) ?? 0;
      if (actualCount === 0 && recipes.length > 0) continue;
      seenSources.add(src.source_title);
      sources.push({
        source_title: src.source_title,
        era: src.era === 'vintage_gutenberg' ? 'vintage_gutenberg' : 'modern_pdf',
        recipe_count: actualCount,
      });
    }
  }
  for (const [sourceTitle, count] of countBySource.entries()) {
    if (!seenSources.has(sourceTitle)) {
      seenSources.add(sourceTitle);
      sources.push({
        source_title: sourceTitle,
        era: sourceEraMap.get(sourceTitle) ?? 'modern_pdf',
        recipe_count: count,
      });
    }
  }

  return {
    title: data.title,
    recipeCount: recipes.length,
    sources,
    sourceEraMap,
    recipes,
    generatedAt: data.generated_at,
    notes: data.notes,
  };
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function normalizeTerm(raw: string): string {
  return raw.trim().toLowerCase().replace(/\s+/g, ' ');
}

function stripAccents(str: string): string {
  return str.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

const GENERIC_CATEGORY_SYNONYMS: Record<string, readonly string[]> = {
  fish: [
    'salmon',
    'cod',
    'tuna',
    'trout',
    'halibut',
    'haddock',
    'sole',
    'bass',
    'tilapia',
    'snapper',
    'mackerel',
    'flounder',
    'perch',
    'catfish',
    'swordfish',
    'whitefish',
    'pollock',
    'whiting',
    'plaice',
    'turbot',
    'monkfish',
    'sardine',
    'herring',
    'pike',
    'carp',
    'mullet',
    'bream',
    'anchovy',
  ],
  cheese: [
    'parmesan',
    'parmigiano',
    'cheddar',
    'mozzarella',
    'gruyere',
    'gruyère',
    'feta',
    'ricotta',
    'pecorino',
    'brie',
    'swiss',
    'fontina',
    'mascarpone',
    'gouda',
    'provolone',
    'stilton',
    'gorgonzola',
    'roquefort',
    'manchego',
    'halloumi',
    'paneer',
    'emmental',
    'asiago',
    'cotija',
    'queso',
  ],
};

function getTermVariants(term: string): string[] {
  const baseTerms = new Set<string>([term]);
  const synonyms = GENERIC_CATEGORY_SYNONYMS[term];
  if (synonyms) {
    for (const syn of synonyms) baseTerms.add(syn);
  }
  const ascii = stripAccents(term);
  if (ascii !== term) baseTerms.add(ascii);
  // Handle chile / chili interchangeable spelling (e.g. ancho chile <-> ancho chili)
  for (const t of Array.from(baseTerms)) {
    const tAscii = stripAccents(t);
    if (tAscii !== t) baseTerms.add(tAscii);
    if (t.includes('chile')) baseTerms.add(t.replace(/chile/g, 'chili'));
    if (t.includes('chili')) baseTerms.add(t.replace(/chili/g, 'chile'));
  }

  const variants = new Set<string>();
  for (const t of baseTerms) {
    variants.add(t);
    if (t.endsWith('ies') && t.length > 4) {
      variants.add(t.slice(0, -3) + 'y');
    } else if (t.endsWith('oes') && t.length > 4) {
      variants.add(t.slice(0, -2));
    } else if (t.endsWith('es') && t.length > 4) {
      variants.add(t.slice(0, -2));
      variants.add(t.slice(0, -1));
    } else if (t.endsWith('s') && !t.endsWith('ss') && t.length > 3) {
      variants.add(t.slice(0, -1));
    } else if (!t.endsWith('s') && t.length > 2) {
      variants.add(t + 's');
      if (t.endsWith('o')) variants.add(t + 'es');
      if (t.endsWith('y') && !/[aeiou]y$/.test(t)) {
        variants.add(t.slice(0, -1) + 'ies');
      }
    }
  }
  return Array.from(variants);
}

interface CompiledTerm {
  raw: string;
  variants: string[];
  regex: RegExp;
}

function compileTerms(rawList: string[]): {
  compiled: CompiledTerm[];
  exactSet: Set<string>;
} {
  const seen = new Set<string>();
  const compiled: CompiledTerm[] = [];
  const exactSet = new Set<string>();

  for (const item of rawList) {
    const norm = normalizeTerm(item);
    if (!norm || seen.has(norm)) continue;
    seen.add(norm);
    const variants = getTermVariants(norm);
    for (const v of variants) exactSet.add(v);
    const pattern = variants.map(escapeRegExp).join('|');
    compiled.push({
      raw: norm,
      variants,
      regex: new RegExp(`\\b(?:${pattern})\\b`),
    });
  }

  return { compiled, exactSet };
}

function tagMatchesCompiled(
  tag: string,
  exactSet: Set<string>,
  compiled: CompiledTerm[],
): boolean {
  if (exactSet.has(tag)) return true;
  for (let i = 0; i < compiled.length; i++) {
    const term = compiled[i];
    if (term.regex.test(tag)) return true;
    // Also match when user enters a more specific term (e.g. "unsalted butter") for generic tag ("butter")
    if (tag.length >= 3 && term.raw.length > tag.length) {
      const idx = term.raw.indexOf(tag);
      if (idx !== -1) {
        const beforeOk = idx === 0 || term.raw[idx - 1] === ' ';
        const afterIdx = idx + tag.length;
        const afterOk = afterIdx === term.raw.length || term.raw[afterIdx] === ' ';
        if (beforeOk && afterOk) return true;
      }
    }
  }
  return false;
}

function formatBadge(
  matchedCount: number,
  totalCount: number,
  missingCount: number,
): { badgeText: string; badgeVariant: 'exact' | 'close' | 'partial' } {
  if (missingCount === 0) {
    return { badgeText: 'Exact match', badgeVariant: 'exact' };
  }
  if (missingCount <= 2) {
    return {
      badgeText: `Missing ${missingCount}`,
      badgeVariant: 'close',
    };
  }
  return {
    badgeText: `${matchedCount}/${totalCount} matched`,
    badgeVariant: 'partial',
  };
}

export interface FilterOptions {
  eraFilter: EraFilter;
  debouncedQuery: string;
  categoryFilter: string;
  techniqueFilter: string;
  sourceFilter: string;
  personalFilter: PersonalFilter;
  favoritesSet: Set<string>;
  wantToCookSet: Set<string>;
  cookedSet: Set<string>;
  onHandIngredients: string[];
  requiredIngredients?: string[];
  pantryEnabled: boolean;
  enabledStaples: string[];
  ownedSpices: string[];
  matchMode: MatchMode;
}

function recipeContainsTerm(recipe: PreparedRecipe, term: CompiledTerm): boolean {
  const inTags = recipe._tagsLower.some(
    (tag) =>
      term.regex.test(tag) ||
      (tag.length >= 3 &&
        term.raw.length > tag.length &&
        new RegExp(`\\b${escapeRegExp(tag)}\\b`).test(term.raw)),
  );
  if (inTags) return true;
  if (recipe._ingredientsLower.length > 0) {
    return term.regex.test(recipe._ingredientsLower);
  }
  return term.regex.test(recipe._proseLower);
}

export function filterAndRankRecipes(
  recipes: PreparedRecipe[],
  opts: FilterOptions,
): RankedRecipe[] {
  const queryTokens = opts.debouncedQuery
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);

  const requiredList = opts.requiredIngredients ?? [];
  const combinedOnHand =
    requiredList.length > 0
      ? [...opts.onHandIngredients, ...requiredList]
      : opts.onHandIngredients;
  const matchingActive = combinedOnHand.length > 0;
  const onHandCompiled = matchingActive ? compileTerms(combinedOnHand) : null;
  const requiredCompiled =
    requiredList.length > 0 ? compileTerms(requiredList) : null;
  const combinedPantry = [
    ...(opts.pantryEnabled ? opts.enabledStaples : []),
    ...opts.ownedSpices,
  ];
  const pantryCompiled =
    matchingActive && combinedPantry.length > 0
      ? compileTerms(combinedPantry)
      : null;

  const results: RankedRecipe[] = [];

  for (let i = 0; i < recipes.length; i++) {
    const recipe = recipes[i];

    if (opts.eraFilter !== 'all' && recipe._era !== opts.eraFilter) continue;
    if (opts.personalFilter === 'favorites' && !opts.favoritesSet.has(recipe.id)) {
      continue;
    }
    if (
      opts.personalFilter === 'want_to_cook' &&
      !opts.wantToCookSet.has(recipe.id)
    ) {
      continue;
    }
    if (opts.personalFilter === 'cooked' && !opts.cookedSet.has(recipe.id)) {
      continue;
    }
    if (opts.categoryFilter && recipe.category !== opts.categoryFilter) continue;
    if (
      opts.techniqueFilter &&
      recipe.cooking_technique !== opts.techniqueFilter
    ) {
      continue;
    }
    if (opts.sourceFilter && recipe.source_title !== opts.sourceFilter) continue;

    if (queryTokens.length > 0) {
      let allFound = true;
      for (let q = 0; q < queryTokens.length; q++) {
        if (!recipe._searchText.includes(queryTokens[q])) {
          allFound = false;
          break;
        }
      }
      if (!allFound) continue;
    }

    if (!matchingActive || !onHandCompiled) {
      results.push({ recipe, match: null });
      continue;
    }

    // Enforce any individually required ingredients (long-pressed / starred items)
    if (requiredCompiled && requiredCompiled.compiled.length > 0) {
      let hasAllRequired = true;
      for (let r = 0; r < requiredCompiled.compiled.length; r++) {
        if (!recipeContainsTerm(recipe, requiredCompiled.compiled[r])) {
          hasAllRequired = false;
          break;
        }
      }
      if (!hasAllRequired) continue;
    }

    // Require All mode: short-circuit early — EVERY user-specified ingredient MUST appear
    if (opts.matchMode === 'require_all') {
      let hasAllSelected = true;
      for (let u = 0; u < onHandCompiled.compiled.length; u++) {
        if (!recipeContainsTerm(recipe, onHandCompiled.compiled[u])) {
          hasAllSelected = false;
          break;
        }
      }
      if (!hasAllSelected) continue;
    }

    let matchInfo: MatchInfo | null = null;
    const hasTags = recipe._tagsLower.length > 0;
    const useProseCheck = !hasTags || recipe._isProseOnly;

    if (hasTags) {
      const matchedTerms: string[] = [];
      const missingTerms: string[] = [];
      let userMatchedCount = 0;

      for (let t = 0; t < recipe._tagsLower.length; t++) {
        const tag = recipe._tagsLower[t];
        const hitUser = tagMatchesCompiled(
          tag,
          onHandCompiled.exactSet,
          onHandCompiled.compiled,
        );
        if (hitUser) {
          userMatchedCount++;
          matchedTerms.push(tag);
        } else if (
          pantryCompiled &&
          tagMatchesCompiled(tag, pantryCompiled.exactSet, pantryCompiled.compiled)
        ) {
          matchedTerms.push(tag);
        } else {
          missingTerms.push(tag);
        }
      }

      // Prose-style fallback (or Require All / required ingredient-line match): include entered terms matched in text
      if (
        useProseCheck ||
        opts.matchMode === 'require_all' ||
        (requiredCompiled && requiredCompiled.compiled.length > 0)
      ) {
        const haystack =
          recipe._ingredientsLower.length > 0
            ? recipe._ingredientsLower
            : recipe._proseLower;
        for (let u = 0; u < onHandCompiled.compiled.length; u++) {
          const term = onHandCompiled.compiled[u];
          if (term.regex.test(haystack)) {
            const alreadyMatched = matchedTerms.some(
              (m) => m === term.raw || term.regex.test(m),
            );
            if (!alreadyMatched) {
              userMatchedCount++;
              matchedTerms.push(term.raw);
            } else if (userMatchedCount === 0) {
              userMatchedCount++;
            }
          }
        }
      }

      if (userMatchedCount === 0) continue;

      const totalCount = matchedTerms.length + missingTerms.length;
      const matchedCount = matchedTerms.length;
      const missingCount = missingTerms.length;
      const matchPct = totalCount > 0 ? matchedCount / totalCount : 0;
      const badge = formatBadge(matchedCount, totalCount, missingCount);

      matchInfo = {
        matchedCount,
        totalCount,
        missingCount,
        matchPct,
        userMatchedCount,
        matchedTerms,
        missingTerms,
        usedProseFallback: useProseCheck,
        badgeText: badge.badgeText,
        badgeVariant: badge.badgeVariant,
      };
    } else {
      // No ingredient_tags: check entered/pantry terms directly against ingredients + directions text
      const matchedTerms: string[] = [];
      const missingTerms: string[] = [];

      for (let u = 0; u < onHandCompiled.compiled.length; u++) {
        const term = onHandCompiled.compiled[u];
        if (term.regex.test(recipe._proseLower)) {
          matchedTerms.push(term.raw);
        } else {
          missingTerms.push(term.raw);
        }
      }

      const userMatchedCount = matchedTerms.length;
      if (userMatchedCount === 0) continue;

      const totalCount = onHandCompiled.compiled.length;
      const matchedCount = userMatchedCount;
      const missingCount = missingTerms.length;
      const matchPct = totalCount > 0 ? matchedCount / totalCount : 0;
      const badge = formatBadge(matchedCount, totalCount, missingCount);

      matchInfo = {
        matchedCount,
        totalCount,
        missingCount,
        matchPct,
        userMatchedCount,
        matchedTerms,
        missingTerms,
        usedProseFallback: true,
        badgeText: badge.badgeText,
        badgeVariant: badge.badgeVariant,
      };
    }

    if (opts.matchMode === 'require_all') {
      const reqCount = onHandCompiled.compiled.length;
      if (matchInfo.missingCount === 0) {
        matchInfo = {
          ...matchInfo,
          badgeText: 'All required · Exact',
          badgeVariant: 'exact',
        };
      } else {
        matchInfo = {
          ...matchInfo,
          badgeText: `All ${reqCount} used · +${matchInfo.missingCount} extra`,
          badgeVariant: matchInfo.missingCount <= 3 ? 'close' : 'partial',
        };
      }
    } else if (opts.matchMode === 'exact' && matchInfo.missingCount !== 0) {
      continue;
    } else if (
      opts.matchMode === 'missing_1_2' &&
      (matchInfo.missingCount < 1 || matchInfo.missingCount > 2)
    ) {
      continue;
    }

    results.push({ recipe, match: matchInfo });
  }

  if (matchingActive) {
    if (opts.matchMode === 'require_all') {
      // Rank Require All matches by fewest extra ingredients first, then match percentage desc
      results.sort((a, b) => {
        const ma = a.match!;
        const mb = b.match!;
        if (ma.missingCount !== mb.missingCount) {
          return ma.missingCount - mb.missingCount;
        }
        if (mb.matchPct !== ma.matchPct) return mb.matchPct - ma.matchPct;
        return a.recipe.title.localeCompare(b.recipe.title);
      });
    } else {
      // Rank by match percentage desc, then matched count desc, then fewest missing asc
      results.sort((a, b) => {
        const ma = a.match!;
        const mb = b.match!;
        if (mb.matchPct !== ma.matchPct) return mb.matchPct - ma.matchPct;
        if (mb.matchedCount !== ma.matchedCount) {
          return mb.matchedCount - ma.matchedCount;
        }
        if (ma.missingCount !== mb.missingCount) {
          return ma.missingCount - mb.missingCount;
        }
        if (mb.userMatchedCount !== ma.userMatchedCount) {
          return mb.userMatchedCount - ma.userMatchedCount;
        }
        return a.recipe.title.localeCompare(b.recipe.title);
      });
    }
  }

  return results;
}

/**
 * Checks whether a single ingredient display line matches any active on-hand/pantry term,
 * used to subtly highlight matched lines inside Cook View.
 */
export function ingredientLineMatches(
  line: string,
  onHand: string[],
  pantryEnabled: boolean,
  enabledStaples: string[],
  ownedSpices: string[] = [],
): 'onhand' | 'pantry' | 'spice' | null {
  const lower = line.toLowerCase();
  if (onHand.length > 0) {
    const userCompiled = compileTerms(onHand);
    for (const t of userCompiled.compiled) {
      if (t.regex.test(lower)) return 'onhand';
    }
  }
  if (ownedSpices.length > 0) {
    const spiceCompiled = compileTerms(ownedSpices);
    for (const t of spiceCompiled.compiled) {
      if (t.regex.test(lower)) return 'spice';
    }
  }
  if (onHand.length > 0 && pantryEnabled && enabledStaples.length > 0) {
    const pantryCompiled = compileTerms(enabledStaples);
    for (const t of pantryCompiled.compiled) {
      if (t.regex.test(lower)) return 'pantry';
    }
  }
  return null;
}

/**
 * Extracts any "Modern/Safety Note:" portions from recipe.notes so they render in a
 * distinct high-contrast amber warning callout, preserving any other notes below.
 */
export function parseRecipeNotes(notes: string | null): ParsedNotes {
  if (!notes || !notes.trim()) {
    return { safetyNotes: [], otherNotes: [] };
  }

  const safetyMarker = /modern\s*\/\s*safety\s+note\s*:/i;
  if (!safetyMarker.test(notes)) {
    return {
      safetyNotes: [],
      otherNotes: notes
        .split(/\n{2,}/)
        .map((p) => p.trim())
        .filter(Boolean),
    };
  }

  const safetyNotes: string[] = [];
  const otherNotes: string[] = [];

  // Split by blank lines first to preserve paragraph boundaries
  const paragraphs = notes
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  for (const para of paragraphs) {
    const match = para.match(safetyMarker);
    if (!match || match.index === undefined) {
      otherNotes.push(para);
      continue;
    }

    const before = para.slice(0, match.index).trim();
    if (before) {
      otherNotes.push(before);
    }

    const afterMarker = para.slice(match.index + match[0].length).trim();
    // Check if there are multiple single-newline lines inside this block
    const lines = afterMarker.split(/\n/).map((l) => l.trim()).filter(Boolean);
    if (lines.length > 0) {
      safetyNotes.push(lines.join(' '));
    }
  }

  return { safetyNotes, otherNotes };
}
