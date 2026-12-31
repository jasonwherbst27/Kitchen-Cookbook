export type Era = 'modern_pdf' | 'vintage_gutenberg';

export type EraFilter = 'all' | Era;

export type MatchMode = 'all' | 'exact' | 'missing_1_2';

export type MobileTab = 'filters' | 'recipes' | 'cook';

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
  _era: Era;
  _searchText: string;
  _tagsLower: string[];
  _proseLower: string;
  _isProseOnly: boolean;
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
