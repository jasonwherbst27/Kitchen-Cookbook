import {
  CookbookFile,
  Era,
  EraFilter,
  MatchInfo,
  MatchMode,
  ParsedNotes,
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
    const directions = Array.isArray(raw.directions) ? raw.directions : [];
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

    const ingredientsJoined = ingredients.join(' ');
    const directionsJoined = directions.join(' ');
    const proseLower = `${ingredientsJoined} ${directionsJoined}`.toLowerCase();
    const searchText = [
      raw.title || '',
      raw.category || '',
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
      _proseLower: proseLower,
      _isProseOnly: ingredients.length === 0,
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

function getTermVariants(term: string): string[] {
  const variants = new Set<string>([term]);
  if (term.endsWith('ies') && term.length > 4) {
    variants.add(term.slice(0, -3) + 'y');
  } else if (term.endsWith('oes') && term.length > 4) {
    variants.add(term.slice(0, -2));
  } else if (term.endsWith('es') && term.length > 4) {
    variants.add(term.slice(0, -2));
    variants.add(term.slice(0, -1));
  } else if (term.endsWith('s') && !term.endsWith('ss') && term.length > 3) {
    variants.add(term.slice(0, -1));
  } else if (!term.endsWith('s') && term.length > 2) {
    variants.add(term + 's');
    if (term.endsWith('o')) variants.add(term + 'es');
    if (term.endsWith('y') && !/[aeiou]y$/.test(term)) {
      variants.add(term.slice(0, -1) + 'ies');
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
  sourceFilter: string;
  favoritesOnly: boolean;
  favoritesSet: Set<string>;
  onHandIngredients: string[];
  pantryEnabled: boolean;
  enabledStaples: string[];
  matchMode: MatchMode;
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

  const matchingActive = opts.onHandIngredients.length > 0;
  const onHandCompiled = matchingActive
    ? compileTerms(opts.onHandIngredients)
    : null;
  const pantryCompiled =
    matchingActive && opts.pantryEnabled && opts.enabledStaples.length > 0
      ? compileTerms(opts.enabledStaples)
      : null;

  const results: RankedRecipe[] = [];

  for (let i = 0; i < recipes.length; i++) {
    const recipe = recipes[i];

    if (opts.eraFilter !== 'all' && recipe._era !== opts.eraFilter) continue;
    if (opts.favoritesOnly && !opts.favoritesSet.has(recipe.id)) continue;
    if (opts.categoryFilter && recipe.category !== opts.categoryFilter) continue;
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

      // Prose-style fallback: also check entered terms directly against ingredients + directions text
      if (useProseCheck) {
        for (let u = 0; u < onHandCompiled.compiled.length; u++) {
          const term = onHandCompiled.compiled[u];
          if (term.regex.test(recipe._proseLower)) {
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

    if (opts.matchMode === 'exact' && matchInfo.missingCount !== 0) continue;
    if (
      opts.matchMode === 'missing_1_2' &&
      (matchInfo.missingCount < 1 || matchInfo.missingCount > 2)
    ) {
      continue;
    }

    results.push({ recipe, match: matchInfo });
  }

  if (matchingActive) {
    // Rank by match percentage desc, then matched count desc, then fewest missing asc
    results.sort((a, b) => {
      const ma = a.match!;
      const mb = b.match!;
      if (mb.matchPct !== ma.matchPct) return mb.matchPct - ma.matchPct;
      if (mb.matchedCount !== ma.matchedCount) return mb.matchedCount - ma.matchedCount;
      if (ma.missingCount !== mb.missingCount) return ma.missingCount - mb.missingCount;
      if (mb.userMatchedCount !== ma.userMatchedCount) {
        return mb.userMatchedCount - ma.userMatchedCount;
      }
      return a.recipe.title.localeCompare(b.recipe.title);
    });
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
): 'onhand' | 'pantry' | null {
  if (onHand.length === 0) return null;
  const lower = line.toLowerCase();
  const userCompiled = compileTerms(onHand);
  for (const t of userCompiled.compiled) {
    if (t.regex.test(lower)) return 'onhand';
  }
  if (pantryEnabled && enabledStaples.length > 0) {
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
