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
  CalendarDays,
  Camera,
  Check,
  CheckCircle2,
  Heart,
  HelpCircle,
  List,
  Loader2,
  Plus,
  Search,
  ShoppingBasket,
  SlidersHorizontal,
  Star,
  Upload,
  X,
} from 'lucide-react';
import {
  ALL_SPICE_RACK_ITEMS,
  APP_NAME,
  PAGE_SIZE,
  PLANNER_DAYS,
  PLANNER_SLOTS,
  SEARCH_DEBOUNCE_MS,
  STORAGE_KEYS,
} from './config';
import { AddRecipeModal } from './components/AddRecipeModal';
import { AppGuideModal } from './components/AppGuideModal';
import { CookingTabItem, CookView } from './components/CookView';
import { CategoryOption, FilterSidebar } from './components/FilterSidebar';
import { SimmerPotIcon } from './components/KitchenIcons';
import { MealPlannerModal } from './components/MealPlannerModal';
import { MultiTimerDock } from './components/MultiTimerDock';
import { OfflineBanner, PWAInstallButton } from './components/PWAInstallButton';
import { RecipeList } from './components/RecipeList';
import { ShoppingListModal } from './components/ShoppingListModal';
import { SpiceScannerModal } from './components/SpiceScannerModal';
import { SAMPLE_COOKBOOK } from './data/sampleCookbook';
import { useLongPressHandlers } from './hooks/useLongPress';
import {
  CookLogEntry,
  CustomSpiceItem,
  EraFilter,
  KitchenTimer,
  MatchMode,
  MealPlanState,
  MealTime,
  MobileTab,
  PersonalFilter,
  PlannerDay,
  PlannerSlot,
  PreparedRecipe,
  RawRecipe,
  ShoppingListItem,
  SourceInfo,
  TextScale,
  UnitSystem,
} from './types';
import {
  filterAndRankRecipes,
  ingredientLineMatches,
  prepareCookbook,
  PreparedCookbook,
  validateCookbookPayload,
} from './utils/cookbookEngine';
import {
  extractIngredientQuantity,
  scaleQuantityText,
  VISUAL_PANTRY_TILES,
} from './utils/iconMapper';
import {
  createEmptyMealPlan,
  getLocalTodayIso,
  loadCheckedMap,
  loadCookLogs,
  loadCustomSpices,
  loadEnabledStaples,
  loadFavorites,
  loadMealPlan,
  loadOnHandIngredients,
  loadOwnedSpices,
  loadPantryEnabled,
  loadPinnedRecipes,
  loadRecentRecipes,
  loadRecipeNotes,
  loadRequiredIngredients,
  loadShoppingList,
  loadTextScale,
  loadUnitSystem,
  loadUserRecipes,
  loadWantToCook,
  parsePersonalBackup,
  PersonalKitchenBackup,
  saveCheckedMap,
  saveCookLogs,
  saveCustomSpices,
  saveEnabledStaples,
  saveFavorites,
  saveMealPlan,
  saveOnHandIngredients,
  saveOwnedSpices,
  savePantryEnabled,
  savePinnedRecipes,
  saveRecentRecipes,
  saveRecipeNotes,
  saveRequiredIngredients,
  saveShoppingList,
  saveTextScale,
  saveUnitSystem,
  saveUserRecipes,
  saveWantToCook,
} from './utils/storage';
import { foldSpiceText } from './utils/spiceScanner';
import { playGentleChime } from './utils/timers';
import { convertIngredientLine } from './utils/unitConverter';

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
  const [unitSystem, setUnitSystem] = useState<UnitSystem>(() =>
    loadUnitSystem(),
  );
  const [shoppingList, setShoppingList] = useState<ShoppingListItem[]>(() =>
    loadShoppingList(),
  );
  const [mealPlan, setMealPlan] = useState<MealPlanState>(() => loadMealPlan());
  const [recentRecipeIds, setRecentRecipeIds] = useState<string[]>(() =>
    loadRecentRecipes(),
  );
  const [pinnedRecipeIds, setPinnedRecipeIds] = useState<string[]>(() =>
    loadPinnedRecipes(),
  );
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
  const [customSpices, setCustomSpices] = useState<CustomSpiceItem[]>(() =>
    loadCustomSpices(),
  );
  const [onHandIngredients, setOnHandIngredients] = useState<string[]>(() =>
    loadOnHandIngredients(),
  );
  const [requiredIngredients, setRequiredIngredients] = useState<string[]>(() =>
    loadRequiredIngredients(),
  );

  // Global multi-timer state & kitchen tool modals
  const [timers, setTimers] = useState<KitchenTimer[]>([]);
  const [shoppingListOpen, setShoppingListOpen] = useState(false);
  const [mealPlannerOpen, setMealPlannerOpen] = useState(false);
  const [spiceScannerOpen, setSpiceScannerOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [pendingRecipeToPlan, setPendingRecipeToPlan] =
    useState<PreparedRecipe | null>(null);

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
      const res = await fetch(url);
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
    saveCustomSpices(customSpices);
  }, [customSpices]);

  useEffect(() => {
    saveOnHandIngredients(onHandIngredients);
  }, [onHandIngredients]);

  useEffect(() => {
    saveRequiredIngredients(requiredIngredients);
  }, [requiredIngredients]);

  useEffect(() => {
    saveUserRecipes(userRecipes);
  }, [userRecipes]);

  useEffect(() => {
    saveUnitSystem(unitSystem);
  }, [unitSystem]);

  useEffect(() => {
    saveShoppingList(shoppingList);
  }, [shoppingList]);

  useEffect(() => {
    saveMealPlan(mealPlan);
  }, [mealPlan]);

  useEffect(() => {
    saveRecentRecipes(recentRecipeIds);
  }, [recentRecipeIds]);

  useEffect(() => {
    savePinnedRecipes(pinnedRecipeIds);
  }, [pinnedRecipeIds]);

  // Global simultaneous kitchen timers tick
  const hasRunningTimers = useMemo(
    () => timers.some((t) => t.running && !t.finished),
    [timers],
  );

  useEffect(() => {
    if (!hasRunningTimers) return;
    const id = window.setInterval(() => {
      let chimeNeeded = false;
      setTimers((prev) =>
        prev.map((timer) => {
          if (!timer.running || timer.finished) return timer;
          if (timer.remainingSeconds <= 1) {
            chimeNeeded = true;
            return {
              ...timer,
              remainingSeconds: 0,
              running: false,
              finished: true,
            };
          }
          return { ...timer, remainingSeconds: timer.remainingSeconds - 1 };
        }),
      );
      if (chimeNeeded) {
        playGentleChime();
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [hasRunningTimers]);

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
  const requiredLowerSet = useMemo(
    () => new Set(requiredIngredients.map((i) => i.toLowerCase())),
    [requiredIngredients],
  );
  const {
    getHandlers: getRibbonLongPressHandlers,
    pressingKey: ribbonPressingKey,
  } = useLongPressHandlers();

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
        requiredIngredients,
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
      requiredIngredients,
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
    requiredIngredients,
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

  // Record recently viewed recipe for quick cooking tabs
  useEffect(() => {
    if (!activeRecipe?.id) return;
    setRecentRecipeIds((prev) => {
      const next = [
        activeRecipe.id,
        ...prev.filter((id) => id !== activeRecipe.id),
      ].slice(0, 6);
      if (
        next.length === prev.length &&
        next.every((val, idx) => val === prev[idx])
      ) {
        return prev;
      }
      return next;
    });
  }, [activeRecipe?.id]);

  const recentTabs: CookingTabItem[] = useMemo(() => {
    const pinnedSet = new Set(pinnedRecipeIds);
    const orderedIds: string[] = [];
    for (const id of pinnedRecipeIds) {
      if (recipeById.has(id) && !orderedIds.includes(id)) {
        orderedIds.push(id);
      }
    }
    for (const id of recentRecipeIds) {
      if (recipeById.has(id) && !orderedIds.includes(id)) {
        orderedIds.push(id);
      }
    }
    if (activeRecipe && !orderedIds.includes(activeRecipe.id)) {
      orderedIds.unshift(activeRecipe.id);
    }
    return orderedIds.slice(0, 6).map((id) => ({
      id,
      title: recipeById.get(id)?.title ?? 'Recipe',
      pinned: pinnedSet.has(id),
    }));
  }, [pinnedRecipeIds, recentRecipeIds, recipeById, activeRecipe]);

  const uncheckedShoppingCount = useMemo(
    () => shoppingList.filter((item) => !item.checked).length,
    [shoppingList],
  );

  const plannedMealCount = useMemo(() => {
    let count = 0;
    for (const day of PLANNER_DAYS) {
      for (const slot of PLANNER_SLOTS) {
        if (mealPlan[day]?.[slot]) count += 1;
      }
    }
    return count;
  }, [mealPlan]);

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
      customSpices,
      userRecipes,
      shoppingList,
      mealPlan,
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
    customSpices,
    userRecipes,
    shoppingList,
    mealPlan,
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
          setCustomSpices(parsed.customSpices ?? []);
          setUserRecipes(parsed.userRecipes);
          setShoppingList(parsed.shoppingList);
          setMealPlan(parsed.mealPlan);
          setLoadError(null);
          setStatusNotice(
            'Personal recipes, notes, cook log, meal plan, shopping list, and spice rack restored.',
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
    setRequiredIngredients((prev) =>
      prev.filter((item) => item.toLowerCase() !== lower),
    );
  }, []);

  const handleToggleRequiredIngredient = useCallback(
    (term: string) => {
      const cleaned = term.trim().toLowerCase();
      if (!cleaned) return;
      const label = cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
      const alreadyRequired = requiredLowerSet.has(cleaned);
      setRequiredIngredients((prev) =>
        alreadyRequired
          ? prev.filter((item) => item.toLowerCase() !== cleaned)
          : prev.some((item) => item.toLowerCase() === cleaned)
            ? prev
            : [...prev, cleaned],
      );
      setOnHandIngredients((prev) =>
        prev.some((item) => item.toLowerCase() === cleaned)
          ? prev
          : [...prev, cleaned],
      );
      setStatusNotice(
        alreadyRequired
          ? `${label} is now optional (still marked on hand).`
          : `★ ${label} is now required in every recipe shown.`,
      );
    },
    [requiredLowerSet],
  );

  const handleClearIngredients = useCallback(() => {
    setOnHandIngredients([]);
    setRequiredIngredients([]);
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

  const builtInSpiceByFolded = useMemo(
    () => new Map(ALL_SPICE_RACK_ITEMS.map((s) => [foldSpiceText(s), s])),
    [],
  );

  const handleAddCustomSpice = useCallback(
    (item: CustomSpiceItem) => {
      const cleaned = item.name.trim().toLowerCase().replace(/\s+/g, ' ');
      if (!cleaned) return;
      const folded = foldSpiceText(cleaned);
      const builtIn = builtInSpiceByFolded.get(folded);

      if (builtIn) {
        setOwnedSpices((prev) =>
          prev.includes(builtIn) ? prev : [...prev, builtIn],
        );
        setStatusNotice(`Checked "${builtIn}" in your Spice & Chile Rack.`);
        return;
      }

      setCustomSpices((prev) =>
        prev.some((c) => foldSpiceText(c.name) === folded)
          ? prev
          : [...prev, { name: cleaned, kind: item.kind }].sort((a, b) =>
              a.name.localeCompare(b.name),
            ),
      );
      setOwnedSpices((prev) =>
        prev.some((s) => foldSpiceText(s) === folded) ? prev : [...prev, cleaned],
      );
      setStatusNotice(`Added "${cleaned}" to your Spice & Chile Rack.`);
    },
    [builtInSpiceByFolded],
  );

  const handleRemoveCustomSpice = useCallback((name: string) => {
    const target = foldSpiceText(name);
    setCustomSpices((prev) =>
      prev.filter((c) => foldSpiceText(c.name) !== target),
    );
    setOwnedSpices((prev) => prev.filter((s) => foldSpiceText(s) !== target));
  }, []);

  const handleApplyScannedSpices = useCallback(
    (builtInSpices: string[], scannedCustom: CustomSpiceItem[]) => {
      const existingOwnedLower = new Set(
        ownedSpices.map((s) => foldSpiceText(s)),
      );
      let newlyAddedCount = 0;

      const nextOwned = [...ownedSpices];
      const nextCustom = [...customSpices];
      const existingCustomFolded = new Set(
        customSpices.map((c) => foldSpiceText(c.name)),
      );

      for (const spice of builtInSpices) {
        const key = foldSpiceText(spice);
        if (!existingOwnedLower.has(key)) {
          existingOwnedLower.add(key);
          nextOwned.push(spice);
          newlyAddedCount++;
        }
      }

      for (const custom of scannedCustom) {
        const cleaned = custom.name.trim().toLowerCase().replace(/\s+/g, ' ');
        if (!cleaned) continue;
        const key = foldSpiceText(cleaned);
        const builtIn = builtInSpiceByFolded.get(key);
        if (builtIn) {
          if (!existingOwnedLower.has(key)) {
            existingOwnedLower.add(key);
            nextOwned.push(builtIn);
            newlyAddedCount++;
          }
          continue;
        }
        if (!existingCustomFolded.has(key)) {
          existingCustomFolded.add(key);
          nextCustom.push({ name: cleaned, kind: custom.kind });
        }
        if (!existingOwnedLower.has(key)) {
          existingOwnedLower.add(key);
          nextOwned.push(cleaned);
          newlyAddedCount++;
        }
      }

      nextCustom.sort((a, b) => a.name.localeCompare(b.name));
      setCustomSpices(nextCustom);
      setOwnedSpices(nextOwned);

      if (newlyAddedCount > 0) {
        setStatusNotice(
          `Added ${newlyAddedCount} ${newlyAddedCount === 1 ? 'spice/pepper' : 'spices & peppers'} to your rack.`,
        );
      } else {
        setStatusNotice('Your Spice & Chile Rack already included those items.');
      }
    },
    [ownedSpices, customSpices, builtInSpiceByFolded],
  );

  const handleOpenSpiceScanner = useCallback(() => {
    setTabletDrawerOpen(false);
    setSpiceScannerOpen(true);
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

  const handleSetStepChecked = useCallback(
    (recipeId: string, index: number, checked: boolean) => {
      setCheckedSteps((prev) => {
        const current = prev[recipeId] ?? [];
        const has = current.includes(index);
        if (checked && has) return prev;
        if (!checked && !has) return prev;
        const next = checked
          ? [...current, index]
          : current.filter((i) => i !== index);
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

  // Multi-timer controls
  const handleStartTimer = useCallback(
    (label: string, seconds: number, recipeTitle?: string) => {
      const safeSec = Math.max(10, Math.round(seconds));
      const newTimer: KitchenTimer = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        label,
        recipeTitle,
        totalSeconds: safeSec,
        remainingSeconds: safeSec,
        running: true,
        finished: false,
      };
      setTimers((prev) => [...prev, newTimer]);
    },
    [],
  );

  const handleToggleTimer = useCallback((id: string) => {
    setTimers((prev) =>
      prev.map((t) => (t.id === id ? { ...t, running: !t.running } : t)),
    );
  }, []);

  const handleResetTimer = useCallback((id: string) => {
    setTimers((prev) =>
      prev.map((t) =>
        t.id === id
          ? {
              ...t,
              remainingSeconds: t.totalSeconds,
              running: true,
              finished: false,
            }
          : t,
      ),
    );
  }, []);

  const handleAddMinuteToTimer = useCallback((id: string) => {
    setTimers((prev) =>
      prev.map((t) =>
        t.id === id
          ? {
              ...t,
              remainingSeconds: t.remainingSeconds + 60,
              totalSeconds: Math.max(t.totalSeconds, t.remainingSeconds + 60),
              running: true,
              finished: false,
            }
          : t,
      ),
    );
  }, []);

  const handleRemoveTimer = useCallback((id: string) => {
    setTimers((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const handleRenameTimer = useCallback((id: string, label: string) => {
    const trimmed = label.trim();
    if (!trimmed) return;
    setTimers((prev) =>
      prev.map((t) => (t.id === id ? { ...t, label: trimmed } : t)),
    );
  }, []);

  // Shopping list handlers
  const handleAddManualShoppingItem = useCallback((text: string) => {
    const cleaned = text.trim();
    if (!cleaned) return;
    setShoppingList((prev) => [
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        text: cleaned,
        checked: false,
      },
      ...prev,
    ]);
  }, []);

  const handleAddIngredientToShoppingList = useCallback(
    (text: string, recipe: PreparedRecipe) => {
      const cleaned = text.trim();
      if (!cleaned) return;
      setShoppingList((prev) => {
        const dup = prev.some(
          (item) =>
            !item.checked &&
            item.text.toLowerCase() === cleaned.toLowerCase() &&
            item.recipeId === recipe.id,
        );
        if (dup) return prev;
        return [
          {
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            text: cleaned,
            checked: false,
            recipeTitle: recipe.title,
            recipeId: recipe.id,
          },
          ...prev,
        ];
      });
      setStatusNotice(`Added "${cleaned}" to your Shopping List.`);
    },
    [],
  );

  const addMissingRecipesToShoppingList = useCallback(
    (recipes: PreparedRecipe[], scale = 1) => {
      const candidates: ShoppingListItem[] = [];
      for (const r of recipes) {
        for (const rawLine of r.ingredients) {
          const trimmed = rawLine.trim();
          if (
            !trimmed ||
            (trimmed.endsWith(':') &&
              trimmed.length <= 64 &&
              !/^\d/.test(trimmed))
          ) {
            continue;
          }
          const matchStatus = ingredientLineMatches(
            rawLine,
            onHandIngredients,
            pantryEnabled,
            enabledStaples,
            ownedSpices,
          );
          if (matchStatus !== null) continue;

          const converted = convertIngredientLine(rawLine, unitSystem);
          const { qty, rest } = extractIngredientQuantity(converted);
          const scaledQty = qty ? scaleQuantityText(qty, scale) : null;
          const displayText = scaledQty ? `${scaledQty} ${rest}` : converted;

          candidates.push({
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
            text: displayText,
            checked: false,
            recipeTitle: r.title,
            recipeId: r.id,
          });
        }
      }

      if (candidates.length === 0) {
        setStatusNotice(
          'You already have all ingredients on hand in your pantry & spice rack!',
        );
        return;
      }

      let addedCount = 0;
      setShoppingList((prev) => {
        const existingLower = new Set(
          prev.filter((i) => !i.checked).map((i) => i.text.toLowerCase()),
        );
        const uniqueNew: ShoppingListItem[] = [];
        for (const c of candidates) {
          const key = c.text.toLowerCase();
          if (!existingLower.has(key)) {
            existingLower.add(key);
            uniqueNew.push(c);
          }
        }
        addedCount = uniqueNew.length;
        return [...uniqueNew, ...prev];
      });

      window.setTimeout(() => {
        if (addedCount > 0) {
          setStatusNotice(
            `Added ${addedCount} missing ingredient${addedCount === 1 ? '' : 's'} to your Shopping List.`,
          );
        } else {
          setStatusNotice('Those ingredients are already on your Shopping List.');
        }
      }, 0);
    },
    [
      onHandIngredients,
      pantryEnabled,
      enabledStaples,
      ownedSpices,
      unitSystem,
    ],
  );

  const handleAddMissingFromRecipe = useCallback(
    (recipe: PreparedRecipe, scale: number) => {
      addMissingRecipesToShoppingList([recipe], scale);
    },
    [addMissingRecipesToShoppingList],
  );

  const handleToggleShoppingItem = useCallback((id: string) => {
    setShoppingList((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, checked: !item.checked } : item,
      ),
    );
  }, []);

  const handleRemoveShoppingItem = useCallback((id: string) => {
    setShoppingList((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const handleClearCheckedShopping = useCallback(() => {
    setShoppingList((prev) => prev.filter((item) => !item.checked));
  }, []);

  const handleClearAllShopping = useCallback(() => {
    setShoppingList([]);
  }, []);

  // Meal planner handlers
  const handlePlanRecipe = useCallback((recipe: PreparedRecipe) => {
    setPendingRecipeToPlan(recipe);
    setMealPlannerOpen(true);
  }, []);

  const handleAssignMealSlot = useCallback(
    (day: PlannerDay, slot: PlannerSlot, recipe: PreparedRecipe) => {
      setMealPlan((prev) => ({
        ...prev,
        [day]: {
          ...prev[day],
          [slot]: { recipeId: recipe.id, title: recipe.title },
        },
      }));
      setStatusNotice(`Scheduled "${recipe.title}" for ${day} ${slot}.`);
    },
    [],
  );

  const handleClearMealSlot = useCallback(
    (day: PlannerDay, slot: PlannerSlot) => {
      setMealPlan((prev) => {
        const dayCopy = { ...prev[day] };
        delete dayCopy[slot];
        return { ...prev, [day]: dayCopy };
      });
    },
    [],
  );

  const handleClearMealWeek = useCallback(() => {
    setMealPlan(createEmptyMealPlan());
    setStatusNotice('Weekly meal plan cleared.');
  }, []);

  const handleSendWeekToShoppingList = useCallback(() => {
    const plannedRecipes: PreparedRecipe[] = [];
    const seen = new Set<string>();
    for (const day of PLANNER_DAYS) {
      for (const slot of PLANNER_SLOTS) {
        const entry = mealPlan[day]?.[slot];
        if (entry && !seen.has(entry.recipeId)) {
          const found = recipeById.get(entry.recipeId);
          if (found) {
            seen.add(entry.recipeId);
            plannedRecipes.push(found);
          }
        }
      }
    }
    if (plannedRecipes.length === 0) return;
    addMissingRecipesToShoppingList(plannedRecipes, 1);
    setMealPlannerOpen(false);
    setShoppingListOpen(true);
  }, [mealPlan, recipeById, addMissingRecipesToShoppingList]);

  // Cooking tabs pin / close
  const handleTogglePinRecipe = useCallback((recipeId: string) => {
    setPinnedRecipeIds((prev) =>
      prev.includes(recipeId)
        ? prev.filter((id) => id !== recipeId)
        : [recipeId, ...prev].slice(0, 6),
    );
  }, []);

  const handleCloseRecentTab = useCallback(
    (recipeId: string) => {
      setRecentRecipeIds((prev) => prev.filter((id) => id !== recipeId));
      setPinnedRecipeIds((prev) => prev.filter((id) => id !== recipeId));
      if (selectedRecipeId === recipeId) {
        const fallback = recentTabs.find((t) => t.id !== recipeId);
        if (fallback) {
          setSelectedRecipeId(fallback.id);
        }
      }
    },
    [selectedRecipeId, recentTabs],
  );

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
      requiredIngredients.length > 0 ||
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
    setRequiredIngredients([]);
    setMatchMode('all');
  }, []);

  const filterSidebarProps = {
    eraFilter,
    onEraFilterChange: setEraFilter,
    eraCounts,
    searchQuery,
    onSearchQueryChange: setSearchQuery,
    onHandIngredients,
    requiredIngredients,
    onAddIngredient: handleAddIngredient,
    onRemoveIngredient: handleRemoveIngredient,
    onToggleRequiredIngredient: handleToggleRequiredIngredient,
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
    customSpices,
    onAddCustomSpice: handleAddCustomSpice,
    onRemoveCustomSpice: handleRemoveCustomSpice,
    onOpenSpiceScanner: handleOpenSpiceScanner,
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
    <div className="fixed inset-0 w-full max-w-full flex flex-col overflow-hidden bg-[#F6F7F2] text-[#152B1F] print:static print:h-auto print:overflow-visible">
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
      <header className="h-13 lg:h-14 w-full min-w-0 px-3 sm:px-4 lg:px-5 border-b border-[#D5E3DA] bg-gradient-to-b from-[#D9EDE3] to-[#EAF4EE] flex items-center justify-between gap-2 lg:gap-4 shrink-0 overflow-hidden print:hidden">
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          <div className="w-8 h-8 rounded-full bg-[#1D4B34] text-[#F5D380] flex items-center justify-center shrink-0">
            <SimmerPotIcon className="w-4.5 h-4.5" strokeWidth={1.5} />
          </div>
          <span className="font-display text-base sm:text-lg lg:text-xl font-bold tracking-tight text-[#143624] whitespace-nowrap">
            {APP_NAME}
          </span>
        </div>

        {/* Tablet inline quick search (md-lg: 768px-1279px, hidden on mobile & wide desktop where sidebar is visible) */}
        <div className="hidden md:flex xl:hidden items-center gap-2 flex-1 min-w-0 max-w-md">
          <div className="relative flex-1 min-w-0">
            <Search
              className="w-4 h-4 text-[#5F796A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search recipes, ingredients..."
              aria-label="Search recipes"
              className="w-full min-w-0 h-9 pl-8.5 pr-3 rounded-full bg-white border border-[#CFE0D5] text-xs text-[#152B1F] placeholder:text-[#789082] focus:border-[#1D4B34] focus:outline-none"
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

        {/* Desktop collection stats (xl+) */}
        <div className="hidden xl:flex items-center gap-2 text-xs font-medium text-[#466454] min-w-0 truncate tabular-nums">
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

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {isLoadingData && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4B34] whitespace-nowrap">
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              <span className="hidden xl:inline">{loadingMessage}</span>
            </span>
          )}

          <PWAInstallButton />

          <button
            type="button"
            onClick={() => {
              setPendingRecipeToPlan(null);
              setMealPlannerOpen(true);
            }}
            title="Weekly Meal Planner"
            className="min-h-[36px] lg:min-h-[38px] px-2.5 lg:px-3 py-1.5 rounded-full bg-white hover:bg-[#F3F8F5] border border-[#C9DBD0] text-xs font-semibold text-[#1D4B34] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <CalendarDays className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="hidden xl:inline">Meal Plan</span>
            {plannedMealCount > 0 && (
              <span className="rounded-full bg-[#DCF3E5] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#1D4B34]">
                {plannedMealCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setShoppingListOpen(true)}
            title="Shopping List"
            className="min-h-[36px] lg:min-h-[38px] px-2.5 lg:px-3 py-1.5 rounded-full bg-white hover:bg-[#F3F8F5] border border-[#C9DBD0] text-xs font-semibold text-[#1D4B34] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <ShoppingBasket className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span className="hidden xl:inline">Groceries</span>
            {uncheckedShoppingCount > 0 && (
              <span className="rounded-full bg-[#1D4B34] px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                {uncheckedShoppingCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setAddRecipeOpen(true)}
            className="min-h-[36px] lg:min-h-[38px] px-2.5 lg:px-3.5 py-1.5 rounded-full bg-[#1D4B34] hover:bg-[#163A27] text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden lg:inline">Add Recipe</span>
            <span className="lg:hidden">Add</span>
          </button>

          <button
            type="button"
            onClick={openFilePicker}
            title="Load cookbook JSON file"
            className="min-h-[36px] lg:min-h-[38px] px-2.5 lg:px-3 py-1.5 rounded-full bg-white hover:bg-[#F3F8F5] border border-[#C9DBD0] text-xs font-semibold text-[#1D4B34] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-[#1D4B34]" aria-hidden="true" />
            <span className="hidden xl:inline">Load JSON</span>
          </button>

          <button
            type="button"
            onClick={() => setGuideOpen(true)}
            title="App Guide & Walkthrough"
            aria-label="Open app guide and walkthrough"
            className="min-w-[36px] min-h-[36px] lg:min-h-[38px] px-2 lg:px-3 py-1.5 rounded-full bg-white hover:bg-[#F3F8F5] border border-[#C9DBD0] text-xs font-semibold text-[#1D4B34] inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <HelpCircle className="w-3.5 h-3.5 text-[#1D4B34]" aria-hidden="true" />
            <span className="hidden xl:inline">Guide</span>
          </button>
        </div>
      </header>

      {/* Quiet Offline Indicator Banner (only visible when browser is offline) */}
      <OfflineBanner />

      {/* Tablet Kitchen-Counter Always-Visible Visual Pantry Ribbon (md-lg: 768px-1279px) */}
      <div className="hidden md:flex xl:hidden w-full min-w-0 max-w-full overflow-hidden flex-col gap-2 px-4 py-2.5 bg-[#EDF5F0] border-b border-[#D7E4DC] shrink-0 print:hidden">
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
            {requiredIngredients.length > 0 ? (
              <span
                title={`Required in recipe: ${requiredIngredients.join(', ')}`}
                className="inline-flex max-w-[220px] items-center gap-1 px-2 py-0.5 rounded-full bg-[#FEF3D6] border border-[#DFAA42] text-[11px] font-bold text-[#6F4204] whitespace-nowrap mr-1"
              >
                <Star className="w-3 h-3 shrink-0 fill-[#C98A1A] text-[#C98A1A]" aria-hidden="true" />
                <span className="truncate">
                  Must: {requiredIngredients.join(', ')}
                </span>
              </span>
            ) : (
              <span className="text-[11px] text-[#5B7466] whitespace-nowrap mr-1 hidden lg:inline">
                Hold any icon to require it
              </span>
            )}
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
              onClick={handleOpenSpiceScanner}
              title="Scan spice cabinet or pepper photos"
              className="min-h-[32px] px-2.5 rounded-full bg-white hover:bg-[#DCF3E5] border border-[#C6DACE] text-xs font-semibold text-[#1D4B34] inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Scan Spices</span>
            </button>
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

        {/* Horizontal scrollable visual icon strip for tablet counter tapping (Hold to require) */}
        <div className="w-full min-w-0 flex items-center gap-2 overflow-x-auto cookbook-scroll pb-1">
          {VISUAL_PANTRY_TILES.map(({ term, label, tint, Icon }) => {
            const lower = term.toLowerCase();
            const ribbonKey = `ribbon:${lower}`;
            const isHolding = ribbonPressingKey === ribbonKey;
            const required = requiredLowerSet.has(lower);
            const selected = required || onHandLowerSet.has(lower);
            const pressHandlers = getRibbonLongPressHandlers(
              ribbonKey,
              () =>
                selected
                  ? handleRemoveIngredient(term)
                  : handleAddIngredient(term),
              () => handleToggleRequiredIngredient(term),
            );

            return (
              <button
                key={term}
                type="button"
                {...pressHandlers}
                aria-pressed={selected}
                title={
                  required
                    ? `${label} (Required in recipe — hold to make optional, tap to remove)`
                    : selected
                      ? `${label} (On hand — hold to require in recipe)`
                      : `${label} (Tap to add, hold to require in recipe)`
                }
                className={`relative min-w-[68px] h-[64px] px-2 rounded-2xl border flex flex-col items-center justify-center gap-1 shrink-0 transition-all cursor-pointer select-none touch-manipulation [-webkit-touch-callout:none] ${
                  isHolding ? 'scale-95 ring-2 ring-[#D99B26]' : ''
                } ${
                  required
                    ? 'bg-[#FEF3D6] border-[#D99B26] ring-1 ring-[#D99B26]/45 text-[#6F4204]'
                    : selected
                      ? 'bg-[#DCF3E5] border-[#1D4B34] text-[#143B28]'
                      : `${tint} border-[#D8E4DC] text-[#223D2F] hover:border-[#9EB9AA]`
                }`}
              >
                {isHolding && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-1.5 bottom-1 h-1 rounded-full bg-[#D99B26]/25 overflow-hidden"
                  >
                    <span className="block h-full w-full bg-[#D99B26] animate-hold-fill" />
                  </span>
                )}
                {required && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0.5 right-1.5 text-[8px] font-bold uppercase tracking-wider text-[#9A5B06] leading-none"
                  >
                    Must
                  </span>
                )}
                <Icon className="w-5.5 h-5.5" strokeWidth={1.25} />
                <span className="text-[10px] font-semibold leading-none">
                  {label}
                </span>
                <span
                  aria-hidden="true"
                  className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full flex items-center justify-center border ${
                    required
                      ? 'bg-[#C98A1A] border-[#C98A1A] text-white'
                      : selected
                        ? 'bg-[#1D4B34] border-[#1D4B34] text-white'
                        : 'bg-white border-[#CBDAD0] text-[#1D4B34]'
                  }`}
                >
                  {required ? (
                    <Star className="w-2.5 h-2.5 fill-white" />
                  ) : selected ? (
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

      {/* Main Workspace: Mobile 1-pane tabs | Tablet (md-lg) 2-pane split | Desktop (xl+) 3-pane workspace */}
      <main className="flex-1 min-h-0 min-w-0 w-full max-w-full flex md:grid md:grid-rows-[minmax(0,1fr)] md:grid-cols-[260px_minmax(0,1fr)] lg:grid-cols-[310px_minmax(0,1fr)] xl:grid-cols-[290px_330px_minmax(0,1fr)] 2xl:grid-cols-[320px_370px_minmax(0,1fr)] overflow-hidden print:block">
        {/* Column 1: Left Filter & Visual Kitchen Sidebar (Mobile 'filters' tab + Desktop xl+) */}
        <aside
          aria-label="My kitchen and filters"
          className={`w-full xl:w-auto h-full min-h-0 min-w-0 max-w-full overflow-hidden border-r border-[#DCE6DF] print:hidden ${
            mobileTab === 'filters' ? 'block md:hidden xl:block' : 'hidden xl:block'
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
          className={`w-full md:w-auto h-full min-h-0 min-w-0 max-w-full overflow-hidden border-r border-[#DCE6DF] print:hidden ${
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
            matchingActive={
              onHandIngredients.length > 0 || requiredIngredients.length > 0
            }
            matchMode={matchMode}
            onHandIngredients={onHandIngredients}
            requiredIngredients={requiredIngredients}
            hasActiveFilters={hasActiveFilters}
            onResetFilters={handleResetFilters}
            listContainerRef={listContainerRef}
          />
        </section>

        {/* Column 3: Visual Cook View Reading Pane (Mobile 'cook' tab + Tablet + Desktop) */}
        <section
          aria-label="Cook view"
          className={`w-full md:w-auto h-full min-h-0 min-w-0 max-w-full overflow-hidden print:block print:h-auto ${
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
            unitSystem={unitSystem}
            onUnitSystemChange={setUnitSystem}
            checkedIngredients={
              activeRecipe ? checkedIngredients[activeRecipe.id] ?? [] : []
            }
            checkedSteps={
              activeRecipe ? checkedSteps[activeRecipe.id] ?? [] : []
            }
            onToggleIngredient={handleToggleIngredientCheck}
            onToggleStep={handleToggleStepCheck}
            onSetStepChecked={handleSetStepChecked}
            onClearChecks={handleClearRecipeChecks}
            onHandIngredients={onHandIngredients}
            pantryEnabled={pantryEnabled}
            enabledStaples={enabledStaples}
            ownedSpices={ownedSpices}
            timers={timers}
            onStartTimer={handleStartTimer}
            onAddMissingToShoppingList={handleAddMissingFromRecipe}
            onAddIngredientToShoppingList={handleAddIngredientToShoppingList}
            onPlanRecipe={handlePlanRecipe}
            recentTabs={recentTabs}
            onSelectRecipe={handleSelectRecipe}
            onTogglePinRecipe={handleTogglePinRecipe}
            onCloseRecentTab={handleCloseRecentTab}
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
          className="hidden md:flex xl:hidden fixed inset-0 z-50 bg-[#0F1E16]/45 backdrop-blur-xs print:hidden"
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

      {/* Mobile Bottom Tab Bar (< md, spacious stacked layout with safe-area breathing room) */}
      <nav
        aria-label="Mobile workspace navigation"
        className="md:hidden bg-white/95 backdrop-blur-md border-t border-[#DCE6DF] px-3 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] shrink-0 print:hidden"
      >
        <div className="grid grid-cols-3 gap-2 items-center max-w-md mx-auto">
          <button
            type="button"
            onClick={() => setMobileTab('filters')}
            aria-current={mobileTab === 'filters' ? 'page' : undefined}
            className="min-h-[50px] py-1 rounded-2xl flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer select-none focus-visible:outline-2 focus-visible:outline-[#1D4B34]"
          >
            <span
              className={`relative w-14 h-7 rounded-full flex items-center justify-center transition-colors ${
                mobileTab === 'filters'
                  ? 'bg-[#DCF3E5] text-[#1D4B34]'
                  : 'text-[#5A7466]'
              }`}
            >
              <SlidersHorizontal className="w-[18px] h-[18px]" aria-hidden="true" />
              {activeFilterCount > 0 && (
                <span className="absolute -top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#1D4B34] text-white text-[10px] font-bold leading-4 text-center tabular-nums">
                  {activeFilterCount > 99 ? '99+' : activeFilterCount}
                </span>
              )}
            </span>
            <span
              className={`text-[11px] leading-none whitespace-nowrap ${
                mobileTab === 'filters'
                  ? 'font-bold text-[#1D4B34]'
                  : 'font-medium text-[#5A7466]'
              }`}
            >
              Kitchen
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileTab('recipes')}
            aria-current={mobileTab === 'recipes' ? 'page' : undefined}
            className="min-h-[50px] py-1 rounded-2xl flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer select-none focus-visible:outline-2 focus-visible:outline-[#1D4B34]"
          >
            <span
              className={`relative w-14 h-7 rounded-full flex items-center justify-center transition-colors ${
                mobileTab === 'recipes'
                  ? 'bg-[#DCF3E5] text-[#1D4B34]'
                  : 'text-[#5A7466]'
              }`}
            >
              <List className="w-[18px] h-[18px]" aria-hidden="true" />
              {hasActiveFilters && (
                <span className="absolute -top-1 -right-0.5 min-w-[18px] h-4 px-1 rounded-full bg-[#1D4B34] text-white text-[10px] font-bold leading-4 text-center tabular-nums">
                  {filteredResults.length >= 1000
                    ? `${(filteredResults.length / 1000).toFixed(1)}k`
                    : filteredResults.length}
                </span>
              )}
            </span>
            <span
              className={`text-[11px] leading-none whitespace-nowrap ${
                mobileTab === 'recipes'
                  ? 'font-bold text-[#1D4B34]'
                  : 'font-medium text-[#5A7466]'
              }`}
            >
              Recipes
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileTab('cook')}
            aria-current={mobileTab === 'cook' ? 'page' : undefined}
            className="min-h-[50px] py-1 rounded-2xl flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer select-none focus-visible:outline-2 focus-visible:outline-[#1D4B34]"
          >
            <span
              className={`w-14 h-7 rounded-full flex items-center justify-center transition-colors ${
                mobileTab === 'cook'
                  ? 'bg-[#DCF3E5] text-[#1D4B34]'
                  : 'text-[#5A7466]'
              }`}
            >
              <BookOpen className="w-[18px] h-[18px]" aria-hidden="true" />
            </span>
            <span
              className={`text-[11px] leading-none whitespace-nowrap ${
                mobileTab === 'cook'
                  ? 'font-bold text-[#1D4B34]'
                  : 'font-medium text-[#5A7466]'
              }`}
            >
              Cook
            </span>
          </button>
        </div>
      </nav>

      {/* Floating Multi-Timer Dock (persists across recipe switches) */}
      <MultiTimerDock
        timers={timers}
        onStartTimer={handleStartTimer}
        onToggleTimer={handleToggleTimer}
        onResetTimer={handleResetTimer}
        onAddMinute={handleAddMinuteToTimer}
        onRemoveTimer={handleRemoveTimer}
        onRenameTimer={handleRenameTimer}
      />

      {/* Shopping List Slide-Over */}
      <ShoppingListModal
        open={shoppingListOpen}
        items={shoppingList}
        onClose={() => setShoppingListOpen(false)}
        onAddManualItem={handleAddManualShoppingItem}
        onToggleItem={handleToggleShoppingItem}
        onRemoveItem={handleRemoveShoppingItem}
        onClearChecked={handleClearCheckedShopping}
        onClearAll={handleClearAllShopping}
        onSelectRecipe={handleSelectRecipe}
      />

      {/* Weekly Meal Planner Modal */}
      <MealPlannerModal
        open={mealPlannerOpen}
        mealPlan={mealPlan}
        allRecipes={cookbook.recipes}
        selectedRecipe={activeRecipe}
        pendingRecipeToPlan={pendingRecipeToPlan}
        favoriteSet={favoritesSet}
        wantToCookSet={wantToCookSet}
        onClose={() => {
          setMealPlannerOpen(false);
          setPendingRecipeToPlan(null);
        }}
        onAssignSlot={handleAssignMealSlot}
        onClearSlot={handleClearMealSlot}
        onClearWeek={handleClearMealWeek}
        onClearPendingRecipe={() => setPendingRecipeToPlan(null)}
        onOpenRecipe={handleSelectRecipe}
        onSendWeekToShoppingList={handleSendWeekToShoppingList}
      />

      {/* Add Personal Recipe Modal */}
      <AddRecipeModal
        open={addRecipeOpen}
        onClose={() => setAddRecipeOpen(false)}
        onSaveRecipe={handleSaveUserRecipe}
      />

      {/* Photo-to-Spice-Rack & Peppers Scanner Modal */}
      <SpiceScannerModal
        open={spiceScannerOpen}
        ownedSpices={ownedSpices}
        customSpices={customSpices}
        onClose={() => setSpiceScannerOpen(false)}
        onApplyScannedSpices={handleApplyScannedSpices}
      />

      {/* Optional App Guide & Interactive Walkthrough Modal */}
      <AppGuideModal
        open={guideOpen}
        recipeCount={cookbook.recipeCount}
        sourceCount={cookbook.sources.length}
        onClose={() => setGuideOpen(false)}
        onJumpToKitchen={() => {
          setMobileTab('filters');
          if (window.innerWidth >= 768 && window.innerWidth < 1280) {
            setTabletDrawerOpen(true);
          }
        }}
        onJumpToSpiceScanner={handleOpenSpiceScanner}
        onJumpToRecipes={() => setMobileTab('recipes')}
        onJumpToCook={() => setMobileTab('cook')}
        onJumpToMealPlan={() => {
          setPendingRecipeToPlan(null);
          setMealPlannerOpen(true);
        }}
        onJumpToShoppingList={() => setShoppingListOpen(true)}
        onJumpToAddRecipe={() => setAddRecipeOpen(true)}
      />
    </div>
  );
}
