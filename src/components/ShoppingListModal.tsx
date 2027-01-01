import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Plus,
  ShoppingBasket,
  Trash2,
  X,
} from 'lucide-react';
import type { ShoppingListItem } from '../types';

interface ShoppingListModalProps {
  open: boolean;
  items: ShoppingListItem[];
  onClose: () => void;
  onAddManualItem: (text: string) => void;
  onToggleItem: (id: string) => void;
  onRemoveItem: (id: string) => void;
  onClearChecked: () => void;
  onClearAll: () => void;
  onSelectRecipe: (recipeId: string) => void;
}

export const ShoppingListModal: React.FC<ShoppingListModalProps> = ({
  open,
  items,
  onClose,
  onAddManualItem,
  onToggleItem,
  onRemoveItem,
  onClearChecked,
  onClearAll,
  onSelectRecipe,
}) => {
  const [newItemText, setNewItemText] = useState('');
  const [copied, setCopied] = useState(false);
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  useEffect(() => {
    if (!open) {
      setConfirmClearAll(false);
      return;
    }
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const unchecked = items.filter((i) => !i.checked);
  const checked = items.filter((i) => i.checked);

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newItemText.trim();
    if (!cleaned) return;
    onAddManualItem(cleaned);
    setNewItemText('');
  };

  const handleCopy = async () => {
    const lines = unchecked.map((i) =>
      i.recipeTitle ? `☐ ${i.text} (${i.recipeTitle})` : `☐ ${i.text}`,
    );
    const text =
      lines.length > 0
        ? `Kitchen Cookbook Shopping List\n\n${lines.join('\n')}`
        : 'Shopping list is empty.';
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure in restricted contexts
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#152B1F]/45 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Shopping List"
    >
      <div
        className="flex h-full w-full max-w-md flex-col bg-[#F6F7F2] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[#E4E7DF] bg-[#FFFFFF] px-5 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#DCF3E5] text-[#1D4B34]">
              <ShoppingBasket className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-serif text-lg font-semibold leading-tight text-[#152B1F]">
                Shopping List
              </h2>
              <p className="text-xs text-[#4C6355]">
                {unchecked.length === 0
                  ? 'All caught up'
                  : `${unchecked.length} item${unchecked.length === 1 ? '' : 's'} to pick up`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {unchecked.length > 0 && (
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[#D8E2DB] bg-[#F6F7F2] px-3 text-xs font-semibold text-[#1D4B34] transition-colors hover:bg-[#DCF3E5]"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Copy
                  </>
                )}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close shopping list"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-[#E4E7DF] bg-white text-[#4C6355] hover:bg-[#F6F7F2]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Manual Quick-Add */}
        <form
          onSubmit={handleAddSubmit}
          className="flex items-center gap-2 border-b border-[#E4E7DF] bg-[#FFFFFF] px-5 py-3"
        >
          <input
            type="text"
            value={newItemText}
            onChange={(e) => setNewItemText(e.target.value)}
            placeholder="Add item (e.g. 2 avocados, fresh basil)..."
            className="h-11 flex-1 rounded-full border border-[#D8E2DB] bg-[#F6F7F2] px-4 text-sm text-[#152B1F] placeholder:text-[#6B7E72] focus:border-[#1D4B34] focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            disabled={!newItemText.trim()}
            className="inline-flex h-11 shrink-0 items-center gap-1 rounded-full bg-[#1D4B34] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#163B28] disabled:opacity-45"
          >
            <Plus className="h-4 w-4" />
            Add
          </button>
        </form>

        {/* List Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-[#D2DBD5] bg-[#FFFFFF] px-6 py-12 text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#DCF3E5] text-[#1D4B34]">
                <ShoppingBasket className="h-6 w-6" />
              </div>
              <h3 className="font-serif text-base font-semibold text-[#152B1F]">
                Your basket is empty
              </h3>
              <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-[#4C6355]">
                Tap <strong>Add missing to list</strong> on any recipe — we&apos;ll
                automatically skip your pantry staples, spices, and on-hand ingredients.
                Or build a full week from <strong>Meal Plan</strong>.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {unchecked.length > 0 && (
                <ul className="space-y-2">
                  {unchecked.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-start gap-2.5 rounded-2xl border border-[#E4E7DF] bg-[#FFFFFF] p-3 shadow-2xs"
                    >
                      <button
                        type="button"
                        onClick={() => onToggleItem(item.id)}
                        aria-label={`Mark ${item.text} as bought`}
                        className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border-2 border-[#B8C7BE] bg-white text-transparent transition-colors hover:border-[#1D4B34]"
                      >
                        <Check className="h-3.5 w-3.5" />
                      </button>

                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium leading-snug text-[#152B1F]">
                          {item.text}
                        </p>
                        {item.recipeTitle && (
                          <button
                            type="button"
                            onClick={() => {
                              if (item.recipeId) {
                                onSelectRecipe(item.recipeId);
                                onClose();
                              }
                            }}
                            disabled={!item.recipeId}
                            className="mt-1 inline-block max-w-full truncate text-left text-[11px] font-medium text-[#4C6355] hover:text-[#1D4B34] hover:underline disabled:no-underline"
                          >
                            From: {item.recipeTitle}
                          </button>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.id)}
                        aria-label={`Remove ${item.text}`}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#7C8F83] transition-colors hover:bg-[#FEE2E2] hover:text-[#B91C1C]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              {checked.length > 0 && (
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-semibold tracking-wide text-[#5A7063] uppercase">
                      In Basket ({checked.length})
                    </span>
                    <button
                      type="button"
                      onClick={onClearChecked}
                      className="text-xs font-semibold text-[#1D4B34] hover:underline"
                    >
                      Clear checked
                    </button>
                  </div>
                  <ul className="space-y-1.5">
                    {checked.map((item) => (
                      <li
                        key={item.id}
                        className="flex items-center gap-2.5 rounded-2xl border border-[#ECEFE7] bg-[#F1F4EE] px-3 py-2.5"
                      >
                        <button
                          type="button"
                          onClick={() => onToggleItem(item.id)}
                          aria-label={`Uncheck ${item.text}`}
                          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-[#1D4B34] text-white"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                        <span className="min-w-0 flex-1 truncate text-sm text-[#6B7E72] line-through">
                          {item.text}
                        </span>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.id)}
                          aria-label={`Remove ${item.text}`}
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#8B9D92] hover:text-[#B91C1C]"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        {items.length > 0 && (
          <div className="flex items-center justify-between gap-2 border-t border-[#E4E7DF] bg-[#FFFFFF] px-5 py-3.5">
            {checked.length > 0 ? (
              <button
                type="button"
                onClick={onClearChecked}
                className="h-10 rounded-full border border-[#D8E2DB] px-3.5 text-xs font-semibold text-[#152B1F] hover:bg-[#F6F7F2]"
              >
                Clear Checked ({checked.length})
              </button>
            ) : (
              <span className="text-xs text-[#6B7E72]">
                Saved automatically on this device
              </span>
            )}

            {confirmClearAll ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setConfirmClearAll(false)}
                  className="h-9 rounded-full border border-[#D8E2DB] px-3 text-xs font-medium text-[#4C6355]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClearAll();
                    setConfirmClearAll(false);
                  }}
                  className="h-9 rounded-full bg-[#B91C1C] px-3.5 text-xs font-semibold text-white"
                >
                  Clear All
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClearAll(true)}
                className="h-10 rounded-full px-3 text-xs font-semibold text-[#991B1B] hover:bg-[#FEE2E2]"
              >
                Clear All
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
