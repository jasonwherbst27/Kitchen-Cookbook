import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  BookOpen,
  List,
  Loader2,
  SlidersHorizontal,
  Upload,
  X,
} from 'lucide-react';
import { APP_NAME, PAGE_SIZE, SEARCH_DEBOUNCE_MS } from './config';
import { CookView } from './components/CookView';
import { CategoryOption, FilterSidebar } from './components/FilterSidebar';
import { RecipeList } from './components/RecipeList';
import { SAMPLE_COOKBOOK } from './data/sampleCookbook';
import { EraFilter, MatchMode, MobileTab, SourceInfo } from './types';
import {
  filterAndRankRecipes,
  prepareCookbook,
  PreparedCookbook,
  validateCookbookPayload,
} from './utils/cookbookEngine';
import {
  loadCheckedMap,
  loadEnabledStaples,
  loadFavorites,
  loadOnHandIngredients,
  loadPantryEnabled,
  saveCheckedMap,
  saveEnabledStaples,
  saveFavorites,
  saveOnHandIngredients,
  savePantryEnabled,
} from './utils/storage';
import { STORAGE_KEYS } from './config';

export default function App() {
  // Loaded cookbook state
  const [cookbook, setCookbook] = useState<PreparedCookbook>(() =>
    prepareCookbook(SAMPLE_COOKBOOK),
  );
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [loadingMessage, setLoadingMessage] = useState('Loading recipes…');
  const [usingFallbackSample, setUsingFallbackSample] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadedFilename, setLoadedFilename] = useState<string | null>(null);

  // Filter & matcher state
  const [eraFilter, setEraFilter] = useState<EraFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [sourceFilter, setSourceFilter] = useState('');
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [matchMode, setMatchMode] = useState<MatchMode>('all');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  // Persisted kitchen state (localStorage)
  const [favorites, setFavorites] = useState<string[]>(() => loadFavorites());
  const [checkedIngredients, setCheckedIngredients] = useState<
    Record<string, number[]>
  >(() => loadCheckedMap(STORAGE_KEYS.checkedIngredients));
  const [checkedSteps, setCheckedSteps] = useState<Record<string, number[]>>(
    () => loadCheckedMap(STORAGE_KEYS.checkedSteps),
  );
  const [pantryEnabled, setPantryEnabled] = useState<boolean>(() =>
    loadPantryEnabled(),
  );
  const [enabledStaples, setEnabledStaples] = useState<string[]>(() =>
    loadEnabledStaples(),
  );
  const [onHandIngredients, setOnHandIngredients] = useState<string[]>(() =>
    loadOnHandIngredients(),
  );

  // Active recipe & mobile tab
  const [selectedRecipeId, setSelectedRecipeId] = useState<string | null>(
    () => SAMPLE_COOKBOOK.recipes[0]?.id ?? null,
  );
  const [mobileTab, setMobileTab] = useState<MobileTab>('recipes');

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const listContainerRef = useRef<HTMLDivElement | null>(null);
  const cookContainerRef = useRef<HTMLDivElement | null>(null);

  // Sync browser title with single APP_NAME constant
  useEffect(() => {
    document.title = APP_NAME;
  }, []);

  // Attempt fetch('./recipes.json') first (live GitHub Pages), then the attached
  // 5-recipe preview sample, falling back cleanly to the inline 2-recipe sample.
  useEffect(() => {
    let cancelled = false;

    async function tryFetchCookbook(url: string): Promise<PreparedCookbook> {
      const res = await fetch(url, { cache: 'no-cache' });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const contentType = res.headers.get('content-type') || '';
      const text = await res.text();
      const trimmed = text.trim();
      if (
        contentType.includes('text/html') ||
        trimmed.startsWith('<!doctype') ||
        trimmed.startsWith('<html') ||
        trimmed.startsWith('<')
      ) {
        throw new Error(`${url} returned HTML instead of JSON`);
      }
      const parsed = validateCookbookPayload(JSON.parse(trimmed));
      return prepareCookbook(parsed);
    }

    async function fetchLiveRecipes() {
      setIsLoadingData(true);
      setLoadingMessage('Loading recipes.json…');

      try {
        const prepared = await tryFetchCookbook('./recipes.json');
        if (!cancelled) {
          setCookbook(prepared);
          setSelectedRecipeId(prepared.recipes[0]?.id ?? null);
          setUsingFallbackSample(false);
          setLoadedFilename('recipes.json');
          setLoadError(null);
        }
        return;
      } catch {
        // ./recipes.json not present (e.g. preview environment); try attached sample
      }

      try {
        const preparedSample = await tryFetchCookbook(
          '/assets/aistudio/recipes_sample_d0cad838.json',
        );
        if (!cancelled) {
          setCookbook(preparedSample);
          setSelectedRecipeId(preparedSample.recipes[0]?.id ?? null);
          setUsingFallbackSample(true);
          setLoadedFilename('recipes_sample.json');
          setLoadError(null);
        }
      } catch {
        if (!cancelled) {
          const fallback = prepareCookbook(SAMPLE_COOKBOOK);
          setCookbook(fallback);
          setSelectedRecipeId(fallback.recipes[0]?.id ?? null);
          setUsingFallbackSample(true);
          setLoadedFilename(null);
        }
      } finally {
        if (!cancelled) {
          setIsLoadingData(false);
        }
      }
    }

    fetchLiveRecipes();
    return () => {
      cancelled = true;
    };
  }, []);

  // 150ms debounce for keyword search
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedQuery(searchQuery);
    }, SEARCH_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  // Persist kitchen state to localStorage
  useEffect(() => {
    saveFavorites(favorites);
  }, [favorites]);

  useEffect(() => {
    saveCheckedMap(STORAGE_KEYS.checkedIngredients, checkedIngredients);
  }, [checkedIngredients]);

  useEffect(() => {
    saveCheckedMap(STORAGE_KEYS.checkedSteps, checkedSteps);
  }, [checkedSteps]);

  useEffect(() => {
    savePantryEnabled(pantryEnabled);
  }, [pantryEnabled]);

  useEffect(() => {
    saveEnabledStaples(enabledStaples);
  }, [enabledStaples]);

  useEffect(() => {
    saveOnHandIngredients(onHandIngredients);
  }, [onHandIngredients]);

  const favoritesSet = useMemo(() => new Set(favorites), [favorites]);

  // Recipe map by ID for fast lookup
  const recipeById = useMemo(() => {
    const map = new Map(cookbook.recipes.map((r) => [r.id, r]));
    return map;
  }, [cookbook]);

  // Era counts across full loaded collection
  const eraCounts = useMemo(() => {
    let modern = 0;
    let vintage = 0;
    for (let i = 0; i < cookbook.recipes.length; i++) {
      if (cookbook.recipes[i]._era === 'modern_pdf') modern++;
      else vintage++;
    }
    return {
      all: cookbook.recipes.length,
      modern_pdf: modern,
      vintage_gutenberg: vintage,
    };
  }, [cookbook]);

  // Count of saved recipes present in currently loaded collection
  const loadedFavoritesCount = useMemo(() => {
    let count = 0;
    for (let i = 0; i < cookbook.recipes.length; i++) {
      if (favoritesSet.has(cookbook.recipes[i].id)) count++;
    }
    return count;
  }, [cookbook, favoritesSet]);

  // Dynamic source dropdown options filtered by selected era
  const sourceOptions: SourceInfo[] = useMemo(() => {
    return cookbook.sources
      .filter((s) => eraFilter === 'all' || s.era === eraFilter)
      .slice()
      .sort((a, b) => a.source_title.localeCompare(b.source_title));
  }, [cookbook, eraFilter]);

  // Dynamic category dropdown options filtered by selected era (sorted by count desc, then alphabetically)
  const categoryOptions: CategoryOption[] = useMemo(() => {
    const counts = new Map<string, number>();
    for (let i = 0; i < cookbook.recipes.length; i++) {
      const r = cookbook.recipes[i];
      if (eraFilter !== 'all' && r._era !== eraFilter) continue;
      if (sourceFilter && r.source_title !== sourceFilter) continue;
      const cat = r.category || 'Uncategorized';
      counts.set(cat, (counts.get(cat) || 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }, [cookbook, eraFilter, sourceFilter]);

  // Clear invalid source/category selections when era changes
  useEffect(() => {
    if (
      sourceFilter &&
      !sourceOptions.some((s) => s.source_title === sourceFilter)
    ) {
      setSourceFilter('');
    }
  }, [sourceFilter, sourceOptions]);

  useEffect(() => {
    if (
      categoryFilter &&
      !categoryOptions.some((c) => c.name === categoryFilter)
    ) {
      setCategoryFilter('');
    }
  }, [categoryFilter, categoryOptions]);

  // Memoized filtering & ingredient ranking across up to 7,010+ recipes
  const filteredResults = useMemo(
    () =>
      filterAndRankRecipes(cookbook.recipes, {
        eraFilter,
        debouncedQuery,
        categoryFilter,
        sourceFilter,
        favoritesOnly,
        favoritesSet,
        onHandIngredients,
        pantryEnabled,
        enabledStaples,
        matchMode,
      }),
    [
      cookbook.recipes,
      eraFilter,
      debouncedQuery,
      categoryFilter,
      sourceFilter,
      favoritesOnly,
      favoritesSet,
      onHandIngredients,
      pantryEnabled,
      enabledStaples,
      matchMode,
    ],
  );

  // Reset pagination to 50 and scroll list to top whenever filters or search change
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
    if (listContainerRef.current) {
      listContainerRef.current.scrollTop = 0;
    }
  }, [
    cookbook,
    eraFilter,
    debouncedQuery,
    categoryFilter,
    sourceFilter,
    favoritesOnly,
    onHandIngredients,
    pantryEnabled,
    enabledStaples,
    matchMode,
  ]);

  // Resolve active recipe & its match info
  const activeRanked = useMemo(() => {
    if (selectedRecipeId) {
      const inFiltered = filteredResults.find(
        (item) => item.recipe.id === selectedRecipeId,
      );
      if (inFiltered) return inFiltered;
      const fromAll = recipeById.get(selectedRecipeId);
      if (fromAll) return { recipe: fromAll, match: null };
    }
    return filteredResults[0] ?? null;
  }, [selectedRecipeId, filteredResults, recipeById]);

  const activeRecipe = activeRanked?.recipe ?? null;
  const activeMatch = activeRanked?.match ?? null;

  // Handle local JSON file upload (recipes_sample.json or recipes_master_7010.json)
  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      // Reset input so selecting the same filename again still triggers onChange
      e.target.value = '';
      if (!file) return;

      setLoadError(null);
      setIsLoadingData(true);
      setLoadingMessage(`Parsing ${file.name}…`);

      const reader = new FileReader();
      reader.onload = () => {
        // Yield a frame so the loading indicator paints before heavy JSON.parse on 14MB+ files
        window.setTimeout(() => {
          try {
            const rawText = String(reader.result || '');
            const parsed = validateCookbookPayload(JSON.parse(rawText));
            const prepared = prepareCookbook(parsed);

            setCookbook(prepared);
            setEraFilter('all');
            setSearchQuery('');
            setDebouncedQuery('');
            setCategoryFilter('');
            setSourceFilter('');
            setFavoritesOnly(false);
            setVisibleCount(PAGE_SIZE);
            setSelectedRecipeId(prepared.recipes[0]?.id ?? null);
            setUsingFallbackSample(false);
            setBannerDismissed(true);
            setLoadedFilename(file.name);
            setLoadError(null);
          } catch (err) {
            setLoadError(
              err instanceof Error
                ? `Could not load ${file.name}: ${err.message}`
                : `Could not parse ${file.name} as a valid cookbook JSON file.`,
            );
          } finally {
            setIsLoadingData(false);
          }
        }, 16);
      };
      reader.onerror = () => {
        setLoadError(`Failed to read ${file.name}. Please try again.`);
        setIsLoadingData(false);
      };
      reader.readAsText(file);
    },
    [],
  );

  const openFilePicker = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  // Ingredient matcher handlers
  const handleAddIngredient = useCallback((term: string) => {
    const cleaned = term.trim().toLowerCase();
    if (!cleaned) return;
    setOnHandIngredients((prev) =>
      prev.some((item) => item.toLowerCase() === cleaned)
        ? prev
        : [...prev, cleaned],
    );
  }, []);

  const handleRemoveIngredient = useCallback((term: string) => {
    const lower = term.toLowerCase();
    setOnHandIngredients((prev) =>
      prev.filter((item) => item.toLowerCase() !== lower),
    );
  }, []);

  const handleClearIngredients = useCallback(() => {
    setOnHandIngredients([]);
    setMatchMode('all');
  }, []);

  const handleToggleStaple = useCallback((staple: string) => {
    setEnabledStaples((prev) =>
      prev.includes(staple)
        ? prev.filter((s) => s !== staple)
        : [...prev, staple],
    );
  }, []);

  // Favorites & cooking checklist handlers
  const handleToggleFavorite = useCallback((recipeId: string) => {
    setFavorites((prev) =>
      prev.includes(recipeId)
        ? prev.filter((id) => id !== recipeId)
        : [...prev, recipeId],
    );
  }, []);

  const handleToggleIngredientCheck = useCallback(
    (recipeId: string, index: number) => {
      setCheckedIngredients((prev) => {
        const current = prev[recipeId] ?? [];
        const next = current.includes(index)
          ? current.filter((i) => i !== index)
          : [...current, index];
        if (next.length === 0) {
          const copy = { ...prev };
          delete copy[recipeId];
          return copy;
        }
        return { ...prev, [recipeId]: next };
      });
    },
    [],
  );

  const handleToggleStepCheck = useCallback(
    (recipeId: string, index: number) => {
      setCheckedSteps((prev) => {
        const current = prev[recipeId] ?? [];
        const next = current.includes(index)
          ? current.filter((i) => i !== index)
          : [...current, index];
        if (next.length === 0) {
          const copy = { ...prev };
          delete copy[recipeId];
          return copy;
        }
        return { ...prev, [recipeId]: next };
      });
    },
    [],
  );

  const handleClearRecipeChecks = useCallback((recipeId: string) => {
    setCheckedIngredients((prev) => {
      if (!(recipeId in prev)) return prev;
      const copy = { ...prev };
      delete copy[recipeId];
      return copy;
    });
    setCheckedSteps((prev) => {
      if (!(recipeId in prev)) return prev;
      const copy = { ...prev };
      delete copy[recipeId];
      return copy;
    });
  }, []);

  const handleSelectRecipe = useCallback((recipeId: string) => {
    setSelectedRecipeId(recipeId);
    setMobileTab('cook');
    if (cookContainerRef.current) {
      cookContainerRef.current.scrollTop = 0;
    }
  }, []);

  const hasActiveFilters = Boolean(
    eraFilter !== 'all' ||
      searchQuery.trim() ||
      categoryFilter ||
      sourceFilter ||
      favoritesOnly ||
      onHandIngredients.length > 0 ||
      matchMode !== 'all',
  );

  const activeFilterCount =
    (eraFilter !== 'all' ? 1 : 0) +
    (searchQuery.trim() ? 1 : 0) +
    (categoryFilter ? 1 : 0) +
    (sourceFilter ? 1 : 0) +
    (favoritesOnly ? 1 : 0) +
    onHandIngredients.length;

  const handleResetFilters = useCallback(() => {
    setEraFilter('all');
    setSearchQuery('');
    setDebouncedQuery('');
    setCategoryFilter('');
    setSourceFilter('');
    setFavoritesOnly(false);
    setOnHandIngredients([]);
    setMatchMode('all');
  }, []);

  return (
    <div className="h-[100dvh] w-full flex flex-col overflow-hidden bg-[#0b0f14] text-[#f3f5f8]">
      {/* Hidden shared JSON file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        onChange={handleFileChange}
        className="hidden"
        aria-label="Load cookbook JSON file"
      />

      {/* Top Header Bar */}
      <header className="h-12 lg:h-14 px-4 lg:px-5 border-b border-[#1e2938] bg-[#0e141c] flex items-center justify-between gap-4 shrink-0">
        <span className="font-display text-lg lg:text-xl font-semibold tracking-tight text-[#ffffff] whitespace-nowrap shrink-0">
          {APP_NAME}
        </span>

        <div className="hidden sm:flex items-center gap-2 text-xs text-[#8a99ad] truncate tabular-nums">
          <span>
            {cookbook.recipeCount.toLocaleString()}{' '}
            {cookbook.recipeCount === 1 ? 'recipe' : 'recipes'}
          </span>
          <span aria-hidden="true">·</span>
          <span>
            {cookbook.sources.length}{' '}
            {cookbook.sources.length === 1 ? 'source' : 'sources'}
          </span>
          {loadedFilename && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-[#a8b6c7] truncate max-w-[220px]">
                {loadedFilename}
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isLoadingData && (
            <span className="inline-flex items-center gap-1.5 text-xs text-amber-300 whitespace-nowrap">
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              <span className="hidden sm:inline">{loadingMessage}</span>
            </span>
          )}
          <button
            type="button"
            onClick={openFilePicker}
            className="min-h-[38px] lg:min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#182230] hover:bg-[#212f42] border border-[#2d3d54] text-xs lg:text-sm font-semibold text-[#f3f5f8] inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
            Load JSON
          </button>
        </div>
      </header>

      {/* Dismissible Fallback Banner when ./recipes.json is not present */}
      {usingFallbackSample && !bannerDismissed && !isLoadingData && (
        <div
          role="status"
          className="px-4 py-2.5 bg-[#161e2a] border-b border-amber-500/35 flex flex-wrap items-center justify-between gap-3 shrink-0"
        >
          <p className="text-xs sm:text-sm text-[#dbe4f0] leading-snug">
            Showing the {cookbook.recipeCount}-recipe preview sample (
            <span className="font-mono text-xs text-amber-300">./recipes.json</span>{' '}
            not found). Load{' '}
            <span className="font-medium text-[#ffffff]">
              recipes_master_7010.json
            </span>{' '}
            or any cookbook JSON file locally to test your full collection.
          </p>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={openFilePicker}
              className="min-h-[36px] px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#120d04] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              Load JSON file
            </button>
            <button
              type="button"
              onClick={() => setBannerDismissed(true)}
              aria-label="Dismiss preview notice"
              className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-[#9aa8ba] hover:text-[#ffffff] hover:bg-[#232f42] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Error banner if an uploaded file fails to parse */}
      {loadError && (
        <div
          role="alert"
          className="px-4 py-2.5 bg-red-950/60 border-b border-red-500/40 flex items-center justify-between gap-3 shrink-0"
        >
          <p className="text-xs sm:text-sm text-red-200">{loadError}</p>
          <button
            type="button"
            onClick={() => setLoadError(null)}
            aria-label="Dismiss error"
            className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-red-200 hover:bg-red-900/50 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Workspace: 3-column independent scroll on desktop; tabbed panes on mobile */}
      <main className="flex-1 min-h-0 flex lg:grid lg:grid-cols-[330px_380px_1fr] xl:grid-cols-[350px_420px_1fr]">
        {/* Column 1: Left Filter & Ingredient Matcher Sidebar */}
        <aside
          aria-label="Filters and ingredient matcher"
          className={`w-full lg:w-auto h-full min-h-0 border-r border-[#1e2938] ${
            mobileTab === 'filters' ? 'block' : 'hidden lg:block'
          }`}
        >
          <FilterSidebar
            eraFilter={eraFilter}
            onEraFilterChange={setEraFilter}
            eraCounts={eraCounts}
            searchQuery={searchQuery}
            onSearchQueryChange={setSearchQuery}
            onHandIngredients={onHandIngredients}
            onAddIngredient={handleAddIngredient}
            onRemoveIngredient={handleRemoveIngredient}
            onClearIngredients={handleClearIngredients}
            matchMode={matchMode}
            onMatchModeChange={setMatchMode}
            pantryEnabled={pantryEnabled}
            onPantryEnabledChange={setPantryEnabled}
            enabledStaples={enabledStaples}
            onToggleStaple={handleToggleStaple}
            onSetAllStaples={setEnabledStaples}
            categoryFilter={categoryFilter}
            onCategoryFilterChange={setCategoryFilter}
            categoryOptions={categoryOptions}
            sourceFilter={sourceFilter}
            onSourceFilterChange={setSourceFilter}
            sourceOptions={sourceOptions}
            favoritesOnly={favoritesOnly}
            onFavoritesOnlyChange={setFavoritesOnly}
            favoritesCount={loadedFavoritesCount}
            hasActiveFilters={hasActiveFilters}
            onResetFilters={handleResetFilters}
            resultCount={filteredResults.length}
            onViewResultsMobile={() => setMobileTab('recipes')}
          />
        </aside>

        {/* Column 2: Scrollable Paginated Recipe List */}
        <section
          aria-label="Matching recipes"
          className={`w-full lg:w-auto h-full min-h-0 border-r border-[#1e2938] ${
            mobileTab === 'recipes' ? 'block' : 'hidden lg:block'
          }`}
        >
          <RecipeList
            results={filteredResults}
            visibleCount={visibleCount}
            onShowMore={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
            selectedRecipeId={activeRecipe?.id ?? null}
            onSelectRecipe={handleSelectRecipe}
            favoritesSet={favoritesSet}
            onToggleFavorite={handleToggleFavorite}
            matchingActive={onHandIngredients.length > 0}
            hasActiveFilters={hasActiveFilters}
            onResetFilters={handleResetFilters}
            listContainerRef={listContainerRef}
          />
        </section>

        {/* Column 3: Scrollable Cook View Reading Pane */}
        <section
          aria-label="Cook view"
          className={`w-full lg:w-auto h-full min-h-0 ${
            mobileTab === 'cook' ? 'block' : 'hidden lg:block'
          }`}
        >
          <CookView
            recipe={activeRecipe}
            match={activeMatch}
            isFavorite={activeRecipe ? favoritesSet.has(activeRecipe.id) : false}
            onToggleFavorite={handleToggleFavorite}
            checkedIngredients={
              activeRecipe ? checkedIngredients[activeRecipe.id] ?? [] : []
            }
            checkedSteps={
              activeRecipe ? checkedSteps[activeRecipe.id] ?? [] : []
            }
            onToggleIngredient={handleToggleIngredientCheck}
            onToggleStep={handleToggleStepCheck}
            onClearChecks={handleClearRecipeChecks}
            onHandIngredients={onHandIngredients}
            pantryEnabled={pantryEnabled}
            enabledStaples={enabledStaples}
            cookContainerRef={cookContainerRef}
          />
        </section>
      </main>

      {/* Mobile Bottom Tab Navigation (thumb-zone ergonomic, compact height) */}
      <nav
        aria-label="Mobile workspace navigation"
        className="lg:hidden h-14 border-t border-[#1e2938] bg-[#0e141c] grid grid-cols-3 shrink-0"
      >
        <button
          type="button"
          onClick={() => setMobileTab('filters')}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            mobileTab === 'filters'
              ? 'text-amber-400 bg-[#151e2b]'
              : 'text-[#8a99ad] hover:text-[#f3f5f8]'
          }`}
        >
          <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
          <span>
            Filter / Pantry
            {activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setMobileTab('recipes')}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
            mobileTab === 'recipes'
              ? 'text-amber-400 bg-[#151e2b]'
              : 'text-[#8a99ad] hover:text-[#f3f5f8]'
          }`}
        >
          <List className="w-4 h-4" aria-hidden="true" />
          <span>Recipes ({filteredResults.length.toLocaleString()})</span>
        </button>

        <button
          type="button"
          onClick={() => setMobileTab('cook')}
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            mobileTab === 'cook'
              ? 'text-amber-400 bg-[#151e2b]'
              : 'text-[#8a99ad] hover:text-[#f3f5f8]'
          }`}
        >
          <BookOpen className="w-4 h-4" aria-hidden="true" />
          <span>Cook View</span>
        </button>
      </nav>
    </div>
  );
}
