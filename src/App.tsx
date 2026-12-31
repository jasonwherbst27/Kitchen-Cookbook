import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Bookmark,
  BookOpen,
  Check,
  CheckCircle2,
  Heart,
  List,
  Loader2,
  Plus,
  Search,
  SlidersHorizontal,
  Upload,
  X,
} from 'lucide-react';
import {
  APP_NAME,
  PAGE_SIZE,
  SEARCH_DEBOUNCE_MS,
  STORAGE_KEYS,
} from './config';
import { AddRecipeModal } from './components/AddRecipeModal';
import { CookView } from './components/CookView';
import { CategoryOption, FilterSidebar } from './components/FilterSidebar';
import { SimmerPotIcon } from './components/KitchenIcons';
import { RecipeList } from './components/RecipeList';
import { SAMPLE_COOKBOOK } from './data/sampleCookbook';
import {
  CookLogEntry,
  EraFilter,
  MatchMode,
  MealTime,
  MobileTab,
  PersonalFilter,
  RawRecipe,
  SourceInfo,
  TextScale,
} from './types';
import {
  filterAndRankRecipes,
  prepareCookbook,
  PreparedCookbook,
  validateCookbookPayload,
} from './utils/cookbookEngine';
import { VISUAL_PANTRY_TILES } from './utils/iconMapper';
import {
  getLocalTodayIso,
  loadCheckedMap,
  loadCookLogs,
  loadEnabledStaples,
  loadFavorites,
  loadOnHandIngredients,
  loadOwnedSpices,
  loadPantryEnabled,
  loadRecipeNotes,
  loadTextScale,
  loadUserRecipes,
  loadWantToCook,
  parsePersonalBackup,
  PersonalKitchenBackup,
  saveCheckedMap,
  saveCookLogs,
  saveEnabledStaples,
  saveFavorites,
  saveOnHandIngredients,
  saveOwnedSpices,
  savePantryEnabled,
  saveRecipeNotes,
  saveTextScale,
  saveUserRecipes,
  saveWantToCook,
} from './utils/storage';

export default function App() {
  // Loaded base cookbook state
  const [baseCookbook, setBaseCookbook] = useState<PreparedCookbook>(() =>
    prepareCookbook(SAMPLE_COOKBOOK),
  );
  const [userRecipes, setUserRecipes] = useState<RawRecipe[]>(() =>
    loadUserRecipes(),
  );
  const [addRecipeOpen, setAddRecipeOpen] = useState(false);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [loadingMessage, setLoadingMessage] = useState('Loading recipes…');
  const [usingFallbackSample, setUsingFallbackSample] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [loadedFilename, setLoadedFilename] = useState<string | null>(null);

  // Filter & matcher state
  const [eraFilter, setEraFilter] = useState<EraFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [techniqueFilter, setTechniqueFilter] = useState('');
  const [sourceFilter, setSourceFilter] = useState('');
  const [personalFilter, setPersonalFilter] = useState<PersonalFilter>('all');
  const [matchMode, setMatchMode] = useState<MatchMode>('all');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  // Persisted kitchen state (saved locally on this device via localStorage)
  const [favorites, setFavorites] = useState<string[]>(() => loadFavorites());
  const [wantToCook, setWantToCook] = useState<string[]>(() =>
    loadWantToCook(),
  );
  const [cookLogs, setCookLogs] = useState<Record<string, CookLogEntry[]>>(() =>
    loadCookLogs(),
  );
  const [recipeNotes, setRecipeNotes] = useState<Record<string, string>>(() =>
    loadRecipeNotes(),
  );
  const [textScale, setTextScale] = useState<TextScale>(() => loadTextScale());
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
  const [ownedSpices, setOwnedSpices] = useState<string[]>(() =>
    loadOwnedSpices(),
  );
  const [onHandIngredients, setOnHandIngredients] = useState<string[]>(() =>
    loadOnHandIngredients(),
  );

  // Active recipe, mobile tab, and tablet slide-over filters drawer
  const [selectedRecipeId, setSelectedRecipeId] = useState<string | null>(
    () => SAMPLE_COOKBOOK.recipes[0]?.id ?? null,
  );
  const [mobileTab, setMobileTab] = useState<MobileTab>('recipes');
  const [tabletDrawerOpen, setTabletDrawerOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const backupInputRef = useRef<HTMLInputElement | null>(null);
  const listContainerRef = useRef<HTMLDivElement | null>(null);
  const cookContainerRef = useRef<HTMLDivElement | null>(null);

  // Sync browser title with single APP_NAME constant
  useEffect(() => {
    document.title = APP_NAME;
  }, []);

  // Auto-dismiss quiet status notice after 4 seconds
  useEffect(() => {
    if (!statusNotice) return;
    const id = window.setTimeout(() => setStatusNotice(null), 4000);
    return () => window.clearTimeout(id);
  }, [statusNotice]);

  // Attempt fetch('./recipes.json') first, then './recipes_sample.json', then inline fallback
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
          setBaseCookbook(prepared);
          setSelectedRecipeId(prepared.recipes[0]?.id ?? null);
          setUsingFallbackSample(false);
          setLoadedFilename('recipes.json');
          setLoadError(null);
        }
        return;
      } catch {
        // ./recipes.json not present; try sample JSON
      }

      try {
        const preparedSample = await tryFetchCookbook('./recipes_sample.json');
        if (!cancelled) {
          setBaseCookbook(preparedSample);
          setSelectedRecipeId(preparedSample.recipes[0]?.id ?? null);
          setUsingFallbackSample(true);
          setLoadedFilename('recipes_sample.json');
          setLoadError(null);
        }
      } catch {
        if (!cancelled) {
          const fallback = prepareCookbook(SAMPLE_COOKBOOK);
          setBaseCookbook(fallback);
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

  // Persist all personal kitchen state locally on this device
  useEffect(() => {
    saveFavorites(favorites);
  }, [favorites]);

  useEffect(() => {
    saveWantToCook(wantToCook);
  }, [wantToCook]);

  useEffect(() => {
    saveCookLogs(cookLogs);
  }, [cookLogs]);

  useEffect(() => {
    saveRecipeNotes(recipeNotes);
  }, [recipeNotes]);

  useEffect(() => {
    saveTextScale(textScale);
  }, [textScale]);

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
    saveOwnedSpices(ownedSpices);
  }, [ownedSpices]);

  useEffect(() => {
    saveOnHandIngredients(onHandIngredients);
  }, [onHandIngredients]);

  useEffect(() => {
    saveUserRecipes(userRecipes);
  }, [userRecipes]);

  const userRecipeIds = useMemo(
    () => new Set(userRecipes.map((r) => r.id)),
    [userRecipes],
  );

  const cookbook = useMemo<PreparedCookbook>(() => {
    if (userRecipes.length === 0) return baseCookbook;
    const preparedUser = prepareCookbook({
      title: 'My Personal Recipes',
      recipe_count: userRecipes.length,
      sources: [
        {
          source_title: 'My Personal Recipes',
          era: 'modern_pdf',
          recipe_count: userRecipes.length,
        },
      ],
      generated_at: '',
      recipes: userRecipes,
    });
    const existingSources = baseCookbook.sources.filter(
      (s) => s.source_title !== 'My Personal Recipes',
    );
    return {
      ...baseCookbook,
      recipeCount: preparedUser.recipeCount + baseCookbook.recipeCount,
      recipes: [...preparedUser.recipes, ...baseCookbook.recipes],
      sources: [
        {
          source_title: 'My Personal Recipes',
          era: 'modern_pdf',
          recipe_count: preparedUser.recipeCount,
        },
        ...existingSources,
      ],
    };
  }, [baseCookbook, userRecipes]);

  const favoritesSet = useMemo(() => new Set(favorites), [favorites]);
  const wantToCookSet = useMemo(() => new Set(wantToCook), [wantToCook]);
  const cookedSet = useMemo(
    () =>
      new Set(
        Object.entries(cookLogs)
          .filter(([, entries]) => entries.length > 0)
          .map(([id]) => id),
      ),
    [cookLogs],
  );
  const onHandLowerSet = useMemo(
    () => new Set(onHandIngredients.map((i) => i.toLowerCase())),
    [onHandIngredients],
  );

  // Recipe map by ID for fast lookup
  const recipeById = useMemo(
    () => new Map(cookbook.recipes.map((r) => [r.id, r])),
    [cookbook],
  );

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

  const personalCounts = useMemo(() => {
    let fav = 0;
    let want = 0;
    let cooked = 0;
    for (let i = 0; i < cookbook.recipes.length; i++) {
      const id = cookbook.recipes[i].id;
      if (favoritesSet.has(id)) fav++;
      if (wantToCookSet.has(id)) want++;
      if (cookedSet.has(id)) cooked++;
    }
    return { favorites: fav, wantToCook: want, cooked };
  }, [cookbook, favoritesSet, wantToCookSet, cookedSet]);

  const sourceOptions: SourceInfo[] = useMemo(() => {
    return cookbook.sources
      .filter((s) => eraFilter === 'all' || s.era === eraFilter)
      .slice()
      .sort((a, b) => a.source_title.localeCompare(b.source_title));
  }, [cookbook, eraFilter]);

  const techniqueOptions: CategoryOption[] = useMemo(() => {
    const counts = new Map<string, number>();
    for (let i = 0; i < cookbook.recipes.length; i++) {
      const r = cookbook.recipes[i];
      if (eraFilter !== 'all' && r._era !== eraFilter) continue;
      if (sourceFilter && r.source_title !== sourceFilter) continue;
      const tech = r.cooking_technique || 'Simmering & Stewing';
      counts.set(tech, (counts.get(tech) || 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }, [cookbook, eraFilter, sourceFilter]);

  const categoryOptions: CategoryOption[] = useMemo(() => {
    const counts = new Map<string, number>();
    for (let i = 0; i < cookbook.recipes.length; i++) {
      const r = cookbook.recipes[i];
      if (eraFilter !== 'all' && r._era !== eraFilter) continue;
      if (sourceFilter && r.source_title !== sourceFilter) continue;
      if (techniqueFilter && r.cooking_technique !== techniqueFilter) continue;
      const cat = r.category || 'Uncategorized';
      counts.set(cat, (counts.get(cat) || 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  }, [cookbook, eraFilter, sourceFilter, techniqueFilter]);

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
      techniqueFilter &&
      !techniqueOptions.some((t) => t.name === techniqueFilter)
    ) {
      setTechniqueFilter('');
    }
  }, [techniqueFilter, techniqueOptions]);

  useEffect(() => {
    if (
      categoryFilter &&
      !categoryOptions.some((c) => c.name === categoryFilter)
    ) {
      setCategoryFilter('');
    }
  }, [categoryFilter, categoryOptions]);

  // Memoized filtering & ingredient ranking across 10,800+ recipes
  const filteredResults = useMemo(
    () =>
      filterAndRankRecipes(cookbook.recipes, {
        eraFilter,
        debouncedQuery,
        categoryFilter,
        techniqueFilter,
        sourceFilter,
        personalFilter,
        favoritesSet,
        wantToCookSet,
        cookedSet,
        onHandIngredients,
        pantryEnabled,
        enabledStaples,
        ownedSpices,
        matchMode,
      }),
    [
      cookbook.recipes,
      eraFilter,
      debouncedQuery,
      categoryFilter,
      techniqueFilter,
      sourceFilter,
      personalFilter,
      favoritesSet,
      wantToCookSet,
      cookedSet,
      onHandIngredients,
      pantryEnabled,
      enabledStaples,
      ownedSpices,
      matchMode,
    ],
  );

  // Reset pagination to 50 whenever filters/search change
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
    techniqueFilter,
    sourceFilter,
    personalFilter,
    onHandIngredients,
    pantryEnabled,
    enabledStaples,
    ownedSpices,
    matchMode,
  ]);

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

  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file) return;

      setLoadError(null);
      setIsLoadingData(true);
      setLoadingMessage(`Parsing ${file.name}…`);

      const reader = new FileReader();
      reader.onload = () => {
        window.setTimeout(() => {
          try {
            const rawText = String(reader.result || '');
            const parsed = validateCookbookPayload(JSON.parse(rawText));
            const prepared = prepareCookbook(parsed);

            setBaseCookbook(prepared);
            setEraFilter('all');
            setSearchQuery('');
            setDebouncedQuery('');
            setCategoryFilter('');
            setTechniqueFilter('');
            setSourceFilter('');
            setPersonalFilter('all');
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

  const handleExportPersonalData = useCallback(() => {
    const payload: PersonalKitchenBackup = {
      version: 1,
      exported_at: new Date().toISOString(),
      favorites,
      wantToCook,
      cookLogs,
      recipeNotes,
      enabledStaples,
      ownedSpices,
      userRecipes,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kitchen-cookbook-my-data-${getLocalTodayIso()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setStatusNotice('Backup saved to your downloads.');
  }, [
    favorites,
    wantToCook,
    cookLogs,
    recipeNotes,
    enabledStaples,
    ownedSpices,
    userRecipes,
  ]);

  const handleBackupFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file) return;

      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = parsePersonalBackup(
            JSON.parse(String(reader.result || '')),
          );
          setFavorites(parsed.favorites);
          setWantToCook(parsed.wantToCook);
          setCookLogs(parsed.cookLogs);
          setRecipeNotes(parsed.recipeNotes);
          setEnabledStaples(parsed.enabledStaples);
          setOwnedSpices(parsed.ownedSpices);
          setUserRecipes(parsed.userRecipes);
          setLoadError(null);
          setStatusNotice(
            'Personal recipes, notes, cook log, lists, and spice rack restored.',
          );
        } catch (err) {
          setLoadError(
            err instanceof Error
              ? `Could not restore backup: ${err.message}`
              : 'Could not read backup file.',
          );
        }
      };
      reader.readAsText(file);
    },
    [],
  );

  const handleSaveUserRecipe = useCallback((newRecipe: RawRecipe) => {
    setUserRecipes((prev) => [newRecipe, ...prev]);
    setSelectedRecipeId(newRecipe.id);
    setMobileTab('cook');
    setStatusNotice(`Saved "${newRecipe.title}" to your personal recipes.`);
    if (cookContainerRef.current) {
      cookContainerRef.current.scrollTop = 0;
    }
  }, []);

  const handleDeleteUserRecipe = useCallback(
    (recipeId: string) => {
      setUserRecipes((prev) => prev.filter((r) => r.id !== recipeId));
      if (selectedRecipeId === recipeId) {
        setSelectedRecipeId(null);
      }
      setStatusNotice('Personal recipe removed from this device.');
    },
    [selectedRecipeId],
  );

  const openFilePicker = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const openBackupPicker = useCallback(() => {
    backupInputRef.current?.click();
  }, []);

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

  const handleToggleSpice = useCallback((spice: string) => {
    setOwnedSpices((prev) =>
      prev.includes(spice)
        ? prev.filter((s) => s !== spice)
        : [...prev, spice],
    );
  }, []);

  const handleToggleFavorite = useCallback((recipeId: string) => {
    setFavorites((prev) =>
      prev.includes(recipeId)
        ? prev.filter((id) => id !== recipeId)
        : [...prev, recipeId],
    );
  }, []);

  const handleToggleWantToCook = useCallback((recipeId: string) => {
    setWantToCook((prev) =>
      prev.includes(recipeId)
        ? prev.filter((id) => id !== recipeId)
        : [...prev, recipeId],
    );
  }, []);

  const handleAddCookLog = useCallback(
    (recipeId: string, date: string, meal: MealTime) => {
      const entry: CookLogEntry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        date,
        meal,
      };
      setCookLogs((prev) => {
        const existing = prev[recipeId] ?? [];
        const updated = [entry, ...existing].sort((a, b) =>
          b.date.localeCompare(a.date),
        );
        return { ...prev, [recipeId]: updated };
      });
    },
    [],
  );

  const handleRemoveCookLog = useCallback(
    (recipeId: string, entryId: string) => {
      setCookLogs((prev) => {
        const existing = prev[recipeId] ?? [];
        const next = existing.filter((e) => e.id !== entryId);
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

  const handleUpdatePersonalNote = useCallback(
    (recipeId: string, note: string) => {
      setRecipeNotes((prev) => {
        if (!note.trim()) {
          if (!(recipeId in prev)) return prev;
          const copy = { ...prev };
          delete copy[recipeId];
          return copy;
        }
        return { ...prev, [recipeId]: note };
      });
    },
    [],
  );

  const handleCycleTextScale = useCallback(() => {
    setTextScale((prev) =>
      prev === 'normal' ? 'large' : prev === 'large' ? 'xlarge' : 'normal',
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

  const handleSurpriseMe = useCallback(() => {
    if (filteredResults.length === 0) return;
    let pick =
      filteredResults[Math.floor(Math.random() * filteredResults.length)];
    if (filteredResults.length > 1 && pick.recipe.id === activeRecipe?.id) {
      pick =
        filteredResults[Math.floor(Math.random() * filteredResults.length)];
    }
    handleSelectRecipe(pick.recipe.id);
  }, [filteredResults, activeRecipe?.id, handleSelectRecipe]);

  const hasActiveFilters = Boolean(
    eraFilter !== 'all' ||
      searchQuery.trim() ||
      categoryFilter ||
      techniqueFilter ||
      sourceFilter ||
      personalFilter !== 'all' ||
      onHandIngredients.length > 0 ||
      matchMode !== 'all',
  );

  const activeFilterCount =
    (eraFilter !== 'all' ? 1 : 0) +
    (searchQuery.trim() ? 1 : 0) +
    (categoryFilter ? 1 : 0) +
    (techniqueFilter ? 1 : 0) +
    (sourceFilter ? 1 : 0) +
    (personalFilter !== 'all' ? 1 : 0) +
    onHandIngredients.length;

  const handleResetFilters = useCallback(() => {
    setEraFilter('all');
    setSearchQuery('');
    setDebouncedQuery('');
    setCategoryFilter('');
    setTechniqueFilter('');
    setSourceFilter('');
    setPersonalFilter('all');
    setOnHandIngredients([]);
    setMatchMode('all');
  }, []);

  const filterSidebarProps = {
    eraFilter,
    onEraFilterChange: setEraFilter,
    eraCounts,
    searchQuery,
    onSearchQueryChange: setSearchQuery,
    onHandIngredients,
    onAddIngredient: handleAddIngredient,
    onRemoveIngredient: handleRemoveIngredient,
    onClearIngredients: handleClearIngredients,
    matchMode,
    onMatchModeChange: setMatchMode,
    pantryEnabled,
    onPantryEnabledChange: setPantryEnabled,
    enabledStaples,
    onToggleStaple: handleToggleStaple,
    onSetAllStaples: setEnabledStaples,
    ownedSpices,
    onToggleSpice: handleToggleSpice,
    onSetOwnedSpices: setOwnedSpices,
    categoryFilter,
    onCategoryFilterChange: setCategoryFilter,
    categoryOptions,
    techniqueFilter,
    onTechniqueFilterChange: setTechniqueFilter,
    techniqueOptions,
    sourceFilter,
    onSourceFilterChange: setSourceFilter,
    sourceOptions,
    personalFilter,
    onPersonalFilterChange: setPersonalFilter,
    personalCounts,
    hasActiveFilters,
    onResetFilters: handleResetFilters,
    resultCount: filteredResults.length,
    onExportPersonalData: handleExportPersonalData,
    onImportPersonalData: openBackupPicker,
  };

  return (
    <div className="h-[100dvh] w-full flex flex-col overflow-hidden bg-[#F6F7F2] text-[#152B1F]">
      {/* Hidden cookbook JSON file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,application/json"
        onChange={handleFileChange}
        className="hidden"
        aria-label="Load cookbook JSON file"
      />

      {/* Hidden personal backup JSON file input */}
      <input
        ref={backupInputRef}
        type="file"
        accept=".json,application/json"
        onChange={handleBackupFileChange}
        className="hidden"
        aria-label="Restore personal kitchen data backup"
      />

      {/* Top Header Bar (Farm-Fresh Soft Sage Wash) */}
      <header className="h-13 lg:h-14 px-4 lg:px-5 border-b border-[#D5E3DA] bg-gradient-to-b from-[#D9EDE3] to-[#EAF4EE] flex items-center justify-between gap-4 shrink-0 print:hidden">
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="w-8 h-8 rounded-full bg-[#1D4B34] text-[#F5D380] flex items-center justify-center shrink-0">
            <SimmerPotIcon className="w-4.5 h-4.5" strokeWidth={1.5} />
          </div>
          <span className="font-display text-lg lg:text-xl font-bold tracking-tight text-[#143624] whitespace-nowrap">
            {APP_NAME}
          </span>
        </div>

        {/* Tablet inline quick search (md only, hidden on mobile & desktop where sidebar has search) */}
        <div className="hidden md:flex lg:hidden items-center gap-2 flex-1 max-w-md">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-[#5F796A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search recipes, chiles, techniques..."
              aria-label="Search recipes"
              className="w-full h-9 pl-9 pr-3 rounded-full bg-white border border-[#CFE0D5] text-xs text-[#152B1F] placeholder:text-[#789082] focus:border-[#1D4B34] focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() => setTabletDrawerOpen(true)}
            className="min-h-[36px] px-3 rounded-full bg-white hover:bg-[#F3F8F5] border border-[#CFE0D5] text-xs font-semibold text-[#1D4B34] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
            Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
          </button>
        </div>

        {/* Desktop collection stats */}
        <div className="hidden lg:flex items-center gap-2 text-xs font-medium text-[#466454] truncate tabular-nums">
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
              <span className="text-[#1D4B34] font-semibold truncate max-w-[220px]">
                {loadedFilename}
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isLoadingData && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4B34] whitespace-nowrap">
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              <span className="hidden sm:inline">{loadingMessage}</span>
            </span>
          )}
          <button
            type="button"
            onClick={() => setAddRecipeOpen(true)}
            className="min-h-[36px] lg:min-h-[38px] px-3.5 py-1.5 rounded-full bg-[#1D4B34] hover:bg-[#163A27] text-white text-xs lg:text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Add Recipe</span>
            <span className="sm:hidden">Add</span>
          </button>
          <button
            type="button"
            onClick={openFilePicker}
            className="min-h-[36px] lg:min-h-[38px] px-3.5 py-1.5 rounded-full bg-white hover:bg-[#F3F8F5] border border-[#C9DBD0] text-xs lg:text-sm font-semibold text-[#1D4B34] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-[#1D4B34]" aria-hidden="true" />
            <span className="hidden sm:inline">Load JSON</span>
            <span className="sm:hidden">Load</span>
          </button>
        </div>
      </header>

      {/* Tablet Kitchen-Counter Always-Visible Visual Pantry Ribbon (md only: 768px-1023px) */}
      <div className="hidden md:flex lg:hidden flex-col gap-2 px-4 py-2.5 bg-[#EDF5F0] border-b border-[#D7E4DC] shrink-0 print:hidden">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="inline-flex items-center gap-1 p-0.5 rounded-full bg-white border border-[#D4E2D9]">
            {(
              [
                { key: 'all', label: `All (${eraCounts.all.toLocaleString()})` },
                {
                  key: 'modern_pdf',
                  label: `Modern (${eraCounts.modern_pdf.toLocaleString()})`,
                },
                {
                  key: 'vintage_gutenberg',
                  label: `Vintage (${eraCounts.vintage_gutenberg.toLocaleString()})`,
                },
              ] as const
            ).map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => setEraFilter(item.key)}
                className={`min-h-[30px] px-3 rounded-full text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer tabular-nums ${
                  eraFilter === item.key
                    ? 'bg-[#1D4B34] text-white'
                    : 'text-[#426050] hover:text-[#152B1F]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 text-xs">
            {onHandIngredients.length > 0 && (
              <button
                type="button"
                onClick={handleClearIngredients}
                className="text-xs font-semibold text-[#1D4B34] hover:underline whitespace-nowrap cursor-pointer tabular-nums mr-1"
              >
                Clear icons ({onHandIngredients.length})
              </button>
            )}
            <button
              type="button"
              onClick={() =>
                setPersonalFilter((prev) =>
                  prev === 'favorites' ? 'all' : 'favorites',
                )
              }
              aria-pressed={personalFilter === 'favorites'}
              className={`min-h-[32px] px-2.5 rounded-full border text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer tabular-nums ${
                personalFilter === 'favorites'
                  ? 'bg-[#1D4B34] border-[#1D4B34] text-white'
                  : 'bg-white border-[#D4E2D9] text-[#1D4B34]'
              }`}
            >
              <Heart
                className={`w-3.5 h-3.5 ${
                  personalFilter === 'favorites' ? 'fill-white' : ''
                }`}
              />
              {personalCounts.favorites}
            </button>
            <button
              type="button"
              onClick={() =>
                setPersonalFilter((prev) =>
                  prev === 'want_to_cook' ? 'all' : 'want_to_cook',
                )
              }
              aria-pressed={personalFilter === 'want_to_cook'}
              className={`min-h-[32px] px-2.5 rounded-full border text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer tabular-nums ${
                personalFilter === 'want_to_cook'
                  ? 'bg-[#1D4B34] border-[#1D4B34] text-white'
                  : 'bg-white border-[#D4E2D9] text-[#1D4B34]'
              }`}
            >
              <Bookmark
                className={`w-3.5 h-3.5 ${
                  personalFilter === 'want_to_cook' ? 'fill-white' : ''
                }`}
              />
              {personalCounts.wantToCook}
            </button>
            <button
              type="button"
              onClick={() =>
                setPersonalFilter((prev) =>
                  prev === 'cooked' ? 'all' : 'cooked',
                )
              }
              aria-pressed={personalFilter === 'cooked'}
              className={`min-h-[32px] px-2.5 rounded-full border text-xs font-semibold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer tabular-nums ${
                personalFilter === 'cooked'
                  ? 'bg-[#1D4B34] border-[#1D4B34] text-white'
                  : 'bg-white border-[#D4E2D9] text-[#1D4B34]'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              {personalCounts.cooked}
            </button>
          </div>
        </div>

        {/* Horizontal scrollable visual icon strip for tablet counter tapping */}
        <div className="flex items-center gap-2 overflow-x-auto cookbook-scroll pb-1">
          {VISUAL_PANTRY_TILES.map(({ term, label, tint, Icon }) => {
            const selected = onHandLowerSet.has(term.toLowerCase());
            return (
              <button
                key={term}
                type="button"
                onClick={() =>
                  selected
                    ? handleRemoveIngredient(term)
                    : handleAddIngredient(term)
                }
                aria-pressed={selected}
                className={`relative min-w-[68px] h-[64px] px-2 rounded-2xl border flex flex-col items-center justify-center gap-1 shrink-0 transition-all cursor-pointer ${
                  selected
                    ? 'bg-[#DCF3E5] border-[#1D4B34] text-[#143B28]'
                    : `${tint} border-[#D8E4DC] text-[#223D2F] hover:border-[#9EB9AA]`
                }`}
              >
                <Icon className="w-5.5 h-5.5" strokeWidth={1.25} />
                <span className="text-[10px] font-semibold leading-none">
                  {label}
                </span>
                <span
                  aria-hidden="true"
                  className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full flex items-center justify-center border ${
                    selected
                      ? 'bg-[#1D4B34] border-[#1D4B34] text-white'
                      : 'bg-white border-[#CBDAD0] text-[#1D4B34]'
                  }`}
                >
                  {selected ? (
                    <Check className="w-2.5 h-2.5 stroke-[3]" />
                  ) : (
                    <Plus className="w-2.5 h-2.5 stroke-[2.5]" />
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Dismissible Fallback Banner when ./recipes.json is not present */}
      {usingFallbackSample && !bannerDismissed && !isLoadingData && (
        <div
          role="status"
          className="px-4 py-2.5 bg-[#FEF6E2] border-b border-[#E5C175] flex flex-wrap items-center justify-between gap-3 shrink-0 print:hidden"
        >
          <p className="text-xs sm:text-sm text-[#4F3206] leading-snug">
            Showing the {cookbook.recipeCount}-recipe preview sample (
            <span className="font-mono text-xs font-semibold">
              ./recipes.json
            </span>{' '}
            not found). Load a cookbook JSON file locally.
          </p>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={openFilePicker}
              className="min-h-[34px] px-3.5 py-1 rounded-full bg-[#1D4B34] hover:bg-[#163A27] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              Load JSON file
            </button>
            <button
              type="button"
              onClick={() => setBannerDismissed(true)}
              aria-label="Dismiss preview notice"
              className="min-w-[34px] min-h-[34px] flex items-center justify-center rounded-full text-[#7A5110] hover:bg-[#F7E6BE] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Quiet status banner (e.g. Backup exported / restored) */}
      {statusNotice && (
        <div
          role="status"
          className="px-4 py-2 bg-[#DCF3E5] border-b border-[#9ECBAE] flex items-center justify-between gap-3 shrink-0 print:hidden"
        >
          <p className="text-xs sm:text-sm font-semibold text-[#143B28]">
            {statusNotice}
          </p>
          <button
            type="button"
            onClick={() => setStatusNotice(null)}
            aria-label="Dismiss notice"
            className="min-w-[32px] min-h-[32px] flex items-center justify-center rounded-full text-[#1D4B34] hover:bg-[#C6EAD5] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Error banner if an uploaded file fails to parse */}
      {loadError && (
        <div
          role="alert"
          className="px-4 py-2.5 bg-red-50 border-b border-red-200 flex items-center justify-between gap-3 shrink-0 print:hidden"
        >
          <p className="text-xs sm:text-sm text-red-800">{loadError}</p>
          <button
            type="button"
            onClick={() => setLoadError(null)}
            aria-label="Dismiss error"
            className="min-w-[34px] min-h-[34px] flex items-center justify-center rounded-full text-red-700 hover:bg-red-100 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Workspace: Mobile 1-pane tabs | Tablet 2-pane split | Desktop 3-pane workspace */}
      <main className="flex-1 min-h-0 flex md:grid md:grid-cols-[330px_1fr] lg:grid-cols-[340px_380px_1fr] xl:grid-cols-[360px_420px_1fr] print:block">
        {/* Column 1: Left Filter & Visual Kitchen Sidebar (Mobile 'filters' tab + Desktop lg+) */}
        <aside
          aria-label="My kitchen and filters"
          className={`w-full lg:w-auto h-full min-h-0 border-r border-[#DCE6DF] print:hidden ${
            mobileTab === 'filters' ? 'block md:hidden lg:block' : 'hidden lg:block'
          }`}
        >
          <FilterSidebar
            {...filterSidebarProps}
            onViewResultsMobile={() => setMobileTab('recipes')}
          />
        </aside>

        {/* Column 2: Visual Paginated Recipe List (Mobile 'recipes' tab + Tablet + Desktop) */}
        <section
          aria-label="Matching recipes"
          className={`w-full md:w-auto h-full min-h-0 border-r border-[#DCE6DF] print:hidden ${
            mobileTab === 'recipes' ? 'block' : 'hidden md:block'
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
            wantToCookSet={wantToCookSet}
            onToggleWantToCook={handleToggleWantToCook}
            cookLogs={cookLogs}
            recipeNotes={recipeNotes}
            onSurpriseMe={handleSurpriseMe}
            matchingActive={onHandIngredients.length > 0}
            hasActiveFilters={hasActiveFilters}
            onResetFilters={handleResetFilters}
            listContainerRef={listContainerRef}
          />
        </section>

        {/* Column 3: Visual Cook View Reading Pane (Mobile 'cook' tab + Tablet + Desktop) */}
        <section
          aria-label="Cook view"
          className={`w-full md:w-auto h-full min-h-0 print:block print:h-auto ${
            mobileTab === 'cook' ? 'block' : 'hidden md:block'
          }`}
        >
          <CookView
            recipe={activeRecipe}
            match={activeMatch}
            isFavorite={activeRecipe ? favoritesSet.has(activeRecipe.id) : false}
            onToggleFavorite={handleToggleFavorite}
            isWantToCook={
              activeRecipe ? wantToCookSet.has(activeRecipe.id) : false
            }
            onToggleWantToCook={handleToggleWantToCook}
            cookLogs={activeRecipe ? cookLogs[activeRecipe.id] ?? [] : []}
            onAddCookLog={handleAddCookLog}
            onRemoveCookLog={handleRemoveCookLog}
            personalNote={
              activeRecipe ? recipeNotes[activeRecipe.id] ?? '' : ''
            }
            onUpdatePersonalNote={handleUpdatePersonalNote}
            textScale={textScale}
            onCycleTextScale={handleCycleTextScale}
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
            ownedSpices={ownedSpices}
            isUserRecipe={
              activeRecipe ? userRecipeIds.has(activeRecipe.id) : false
            }
            onDeleteUserRecipe={handleDeleteUserRecipe}
            cookContainerRef={cookContainerRef}
          />
        </section>
      </main>

      {/* Tablet Slide-Over Drawer for Advanced Filters (Spice Rack, Technique, Category, Source, Lists) */}
      {tabletDrawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Filters, spice rack, and pantry staples"
          className="hidden md:flex lg:hidden fixed inset-0 z-50 bg-[#0F1E16]/45 backdrop-blur-xs print:hidden"
          onClick={() => setTabletDrawerOpen(false)}
        >
          <div
            className="w-[370px] max-w-[85vw] h-full bg-[#F4F7F3] border-r border-[#CFDCD2] shadow-xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-[#DCE6DF] bg-[#EAF4EE] flex items-center justify-between shrink-0">
              <span className="font-display text-base font-bold text-[#143624]">
                Kitchen, Spices &amp; Filters
              </span>
              <button
                type="button"
                onClick={() => setTabletDrawerOpen(false)}
                aria-label="Close filters"
                className="min-w-[36px] min-h-[36px] rounded-full bg-white border border-[#D4E2D9] flex items-center justify-center text-[#1D4B34] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 min-h-0">
              <FilterSidebar {...filterSidebarProps} />
            </div>
          </div>
        </div>
      )}

      {/* Mobile Floating Botanical Pill Bottom Nav (< md, compact thumb-zone ergonomics) */}
      <nav
        aria-label="Mobile workspace navigation"
        className="md:hidden px-3 py-2 bg-[#F6F7F2] border-t border-[#E1EAE4] shrink-0 print:hidden"
      >
        <div className="h-13 px-1.5 rounded-full bg-[#1D4B34] text-white grid grid-cols-3 gap-1 items-center shadow-sm">
          <button
            type="button"
            onClick={() => setMobileTab('filters')}
            className={`h-10 rounded-full text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              mobileTab === 'filters'
                ? 'bg-white text-[#1D4B34]'
                : 'text-[#D3E6DB] hover:text-white'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>
              Kitchen{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileTab('recipes')}
            className={`h-10 rounded-full text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
              mobileTab === 'recipes'
                ? 'bg-white text-[#1D4B34]'
                : 'text-[#D3E6DB] hover:text-white'
            }`}
          >
            <List className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Recipes ({filteredResults.length.toLocaleString()})</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileTab('cook')}
            className={`h-10 rounded-full text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
              mobileTab === 'cook'
                ? 'bg-white text-[#1D4B34]'
                : 'text-[#D3E6DB] hover:text-white'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Cook View</span>
          </button>
        </div>
      </nav>

      {/* Add Personal Recipe Modal */}
      <AddRecipeModal
        open={addRecipeOpen}
        onClose={() => setAddRecipeOpen(false)}
        onSaveRecipe={handleSaveUserRecipe}
      />
    </div>
  );
}
