import React, { useEffect, useState } from 'react';
import { Plus, X } from 'lucide-react';
import {
  ALL_SPICE_RACK_ITEMS,
  COOKING_TECHNIQUES,
  DEFAULT_PANTRY_STAPLES,
  QUICK_ADD_INGREDIENTS,
  RECIPE_CATEGORIES,
} from '../config';
import { RawRecipe } from '../types';

interface AddRecipeModalProps {
  open: boolean;
  onClose: () => void;
  onSaveRecipe: (recipe: RawRecipe) => void;
}

const KNOWN_TAG_TERMS = Array.from(
  new Set([
    ...QUICK_ADD_INGREDIENTS,
    ...DEFAULT_PANTRY_STAPLES,
    ...ALL_SPICE_RACK_ITEMS,
    'salmon',
    'shrimp',
    'lobster',
    'turkey',
    'lamb',
    'duck',
    'sausage',
    'ham',
    'spinach',
    'broccoli',
    'asparagus',
    'corn',
    'bell pepper',
    'zucchini',
    'avocado',
    'lime',
    'orange',
    'berries',
    'chocolate',
    'honey',
    'maple syrup',
    'soy sauce',
    'vinegar',
    'mustard',
    'wine',
    'broth',
    'stock',
    'heavy cream',
    'sour cream',
    'cream cheese',
    'yogurt',
    'bread',
    'oats',
    'tofu',
    'miso',
  ]),
).sort((a, b) => b.length - a.length);

function extractIngredientTags(ingredients: string[]): string[] {
  const joined = ingredients
    .join(' ')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  const tags: string[] = [];
  const seen = new Set<string>();

  for (const term of KNOWN_TAG_TERMS) {
    const folded = term
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '');
    const escaped = folded.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (new RegExp(`\\b${escaped}s?\\b`, 'i').test(joined) && !seen.has(term)) {
      seen.add(term);
      tags.push(term);
      if (tags.length >= 20) break;
    }
  }
  return tags;
}

function cleanPastedLines(raw: string): string[] {
  return raw
    .split(/\r?\n/)
    .map((line) =>
      line
        .trim()
        .replace(/^[-*•–—]\s+/, '')
        .replace(/^(?:step\s+)?\d+[.)]\s+/i, '')
        .trim(),
    )
    .filter(Boolean);
}

export const AddRecipeModal: React.FC<AddRecipeModalProps> = ({
  open,
  onClose,
  onSaveRecipe,
}) => {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<string>('Main Dish');
  const [technique, setTechnique] = useState<string>('Sous Vide');
  const [prepTime, setPrepTime] = useState('');
  const [cookTime, setCookTime] = useState('');
  const [cookTemp, setCookTemp] = useState('');
  const [servings, setServings] = useState('');
  const [ingredientsText, setIngredientsText] = useState('');
  const [directionsText, setDirectionsText] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const resetForm = () => {
    setTitle('');
    setCategory('Main Dish');
    setTechnique('Sous Vide');
    setPrepTime('');
    setCookTime('');
    setCookTemp('');
    setServings('');
    setIngredientsText('');
    setDirectionsText('');
    setNotes('');
    setError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const ingredients = cleanPastedLines(ingredientsText);
    const directions = cleanPastedLines(directionsText);

    if (!cleanTitle) {
      setError('Please enter a recipe title.');
      return;
    }
    if (directions.length === 0) {
      setError('Please add at least one direction step.');
      return;
    }

    const slug = cleanTitle
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 48);

    const newRecipe: RawRecipe = {
      id: `my-${Date.now()}-${slug || 'recipe'}`,
      title: cleanTitle,
      category,
      cooking_technique: technique,
      source_title: 'My Personal Recipes',
      source_file: 'Saved locally on this device',
      ingredients,
      ingredient_tags: extractIngredientTags(ingredients),
      directions,
      prep_time: prepTime.trim() || null,
      cook_time: cookTime.trim() || null,
      cook_temp_setting: cookTemp.trim() || null,
      servings: servings.trim() || null,
      notes: notes.trim() || null,
      page: null,
    };

    onSaveRecipe(newRecipe);
    resetForm();
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-recipe-title"
      className="fixed inset-0 z-50 bg-[#0F1E16]/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[92dvh] rounded-3xl bg-[#F6F7F2] border border-[#CFE0D5] shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 bg-gradient-to-b from-[#D9EDE3] to-[#EAF4EE] border-b border-[#D5E3DA] flex items-center justify-between gap-3 shrink-0">
          <div>
            <h2
              id="add-recipe-title"
              className="font-display text-lg sm:text-xl font-bold text-[#143624]"
            >
              Add Personal Recipe
            </h2>
            <p className="text-xs text-[#4C6A5A]">
              Saved locally on this device and included in Backup / Restore
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close add recipe form"
            className="min-w-[38px] min-h-[38px] rounded-full bg-white border border-[#CFE0D5] flex items-center justify-center text-[#1D4B34] hover:bg-[#F3F8F5] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto cookbook-scroll p-5 space-y-4"
        >
          {error && (
            <div
              role="alert"
              className="rounded-2xl px-4 py-2.5 bg-red-50 border border-red-200 text-xs font-semibold text-red-800"
            >
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor="new-recipe-title"
              className="block text-xs font-bold text-[#3D594A] mb-1.5"
            >
              Recipe Title *
            </label>
            <input
              id="new-recipe-title"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError(null);
              }}
              placeholder="e.g. Sous Vide Picanha with Chimichurri"
              required
              className="w-full min-h-[44px] px-4 py-2 rounded-2xl bg-white border border-[#D4E2D9] text-sm text-[#152B1F] placeholder:text-[#789082] focus:border-[#1D4B34] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="new-recipe-technique"
                className="block text-xs font-bold text-[#3D594A] mb-1.5"
              >
                Cooking Technique
              </label>
              <select
                id="new-recipe-technique"
                value={technique}
                onChange={(e) => setTechnique(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-2xl bg-white border border-[#D4E2D9] text-sm text-[#152B1F] focus:border-[#1D4B34] focus:outline-none cursor-pointer"
              >
                {COOKING_TECHNIQUES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="new-recipe-category"
                className="block text-xs font-bold text-[#3D594A] mb-1.5"
              >
                Category
              </label>
              <select
                id="new-recipe-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-2xl bg-white border border-[#D4E2D9] text-sm text-[#152B1F] focus:border-[#1D4B34] focus:outline-none cursor-pointer"
              >
                {RECIPE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div>
              <label
                htmlFor="new-recipe-prep"
                className="block text-xs font-bold text-[#3D594A] mb-1"
              >
                Prep Time
              </label>
              <input
                id="new-recipe-prep"
                type="text"
                value={prepTime}
                onChange={(e) => setPrepTime(e.target.value)}
                placeholder="10 min"
                className="w-full min-h-[40px] px-3 py-1.5 rounded-xl bg-white border border-[#D4E2D9] text-xs sm:text-sm text-[#152B1F] placeholder:text-[#789082] focus:border-[#1D4B34] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="new-recipe-cook"
                className="block text-xs font-bold text-[#3D594A] mb-1"
              >
                Cook Time
              </label>
              <input
                id="new-recipe-cook"
                type="text"
                value={cookTime}
                onChange={(e) => setCookTime(e.target.value)}
                placeholder="2 hours"
                className="w-full min-h-[40px] px-3 py-1.5 rounded-xl bg-white border border-[#D4E2D9] text-xs sm:text-sm text-[#152B1F] placeholder:text-[#789082] focus:border-[#1D4B34] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="new-recipe-temp"
                className="block text-xs font-bold text-[#3D594A] mb-1"
              >
                Temp / Setting
              </label>
              <input
                id="new-recipe-temp"
                type="text"
                value={cookTemp}
                onChange={(e) => setCookTemp(e.target.value)}
                placeholder="135°F (57°C)"
                className="w-full min-h-[40px] px-3 py-1.5 rounded-xl bg-white border border-[#D4E2D9] text-xs sm:text-sm text-[#152B1F] placeholder:text-[#789082] focus:border-[#1D4B34] focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="new-recipe-servings"
                className="block text-xs font-bold text-[#3D594A] mb-1"
              >
                Servings
              </label>
              <input
                id="new-recipe-servings"
                type="text"
                value={servings}
                onChange={(e) => setServings(e.target.value)}
                placeholder="4"
                className="w-full min-h-[40px] px-3 py-1.5 rounded-xl bg-white border border-[#D4E2D9] text-xs sm:text-sm text-[#152B1F] placeholder:text-[#789082] focus:border-[#1D4B34] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="new-recipe-ingredients"
              className="block text-xs font-bold text-[#3D594A] mb-1.5"
            >
              Ingredients (one per line)
            </label>
            <textarea
              id="new-recipe-ingredients"
              value={ingredientsText}
              onChange={(e) => setIngredientsText(e.target.value)}
              rows={5}
              placeholder={'2 lbs ribeye steak\n2 tsp kosher salt\n2 cloves garlic, smashed\n2 sprigs rosemary'}
              className="w-full p-3 rounded-2xl bg-white border border-[#D4E2D9] text-sm text-[#152B1F] placeholder:text-[#7D9486] focus:border-[#1D4B34] focus:outline-none leading-relaxed resize-y"
            />
          </div>

          <div>
            <label
              htmlFor="new-recipe-directions"
              className="block text-xs font-bold text-[#3D594A] mb-1.5"
            >
              Directions (one step per line) *
            </label>
            <textarea
              id="new-recipe-directions"
              value={directionsText}
              onChange={(e) => {
                setDirectionsText(e.target.value);
                if (error) setError(null);
              }}
              rows={5}
              placeholder={'Preheat sous vide water bath to 135°F (57°C).\nSeason steak, seal in bag, and cook for 2 hours.\nPat completely dry and sear 60 seconds per side in a hot skillet.'}
              required
              className="w-full p-3 rounded-2xl bg-white border border-[#D4E2D9] text-sm text-[#152B1F] placeholder:text-[#7D9486] focus:border-[#1D4B34] focus:outline-none leading-relaxed resize-y"
            />
          </div>

          <div>
            <label
              htmlFor="new-recipe-notes"
              className="block text-xs font-bold text-[#3D594A] mb-1.5"
            >
              Recipe Notes (optional)
            </label>
            <textarea
              id="new-recipe-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
              placeholder="Source link, tips, or serving ideas..."
              className="w-full p-3 rounded-2xl bg-white border border-[#D4E2D9] text-sm text-[#152B1F] placeholder:text-[#7D9486] focus:border-[#1D4B34] focus:outline-none leading-relaxed resize-y"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-5 rounded-full text-sm font-semibold text-[#4B6658] hover:bg-[#E7F0EA] transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-6 rounded-full bg-[#1D4B34] hover:bg-[#163A27] text-white text-sm font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              Save Recipe
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
