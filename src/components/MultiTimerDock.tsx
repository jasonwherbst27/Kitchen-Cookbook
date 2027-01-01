import React, { useState } from 'react';
import {
  BellRing,
  Check,
  ChevronDown,
  ChevronUp,
  Pause,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Timer,
  X,
} from 'lucide-react';
import type { KitchenTimer } from '../types';
import { formatTimerClock, QUICK_TIMER_PRESETS } from '../utils/timers';

interface MultiTimerDockProps {
  timers: KitchenTimer[];
  onStartTimer: (label: string, seconds: number, recipeTitle?: string) => void;
  onToggleTimer: (id: string) => void;
  onResetTimer: (id: string) => void;
  onAddMinute: (id: string) => void;
  onRemoveTimer: (id: string) => void;
  onRenameTimer: (id: string, label: string) => void;
}

export const MultiTimerDock: React.FC<MultiTimerDockProps> = ({
  timers,
  onStartTimer,
  onToggleTimer,
  onResetTimer,
  onAddMinute,
  onRemoveTimer,
  onRenameTimer,
}) => {
  const [showCreator, setShowCreator] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [customMinutes, setCustomMinutes] = useState('10');
  const [customLabel, setCustomLabel] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingLabel, setEditingLabel] = useState('');

  const handleCustomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const mins = parseFloat(customMinutes);
    if (Number.isNaN(mins) || mins <= 0) return;
    const secs = Math.max(10, Math.round(mins * 60));
    const label = customLabel.trim() || `${mins} min timer`;
    onStartTimer(label, secs);
    setCustomLabel('');
    setShowCreator(false);
    setCollapsed(false);
  };

  const handlePresetStart = (presetLabel: string, seconds: number) => {
    const label = customLabel.trim() || `${presetLabel} timer`;
    onStartTimer(label, seconds);
    setCustomLabel('');
    setShowCreator(false);
    setCollapsed(false);
  };

  const startEditing = (timer: KitchenTimer) => {
    setEditingId(timer.id);
    setEditingLabel(timer.label);
  };

  const commitRename = () => {
    if (editingId && editingLabel.trim()) {
      onRenameTimer(editingId, editingLabel.trim());
    }
    setEditingId(null);
    setEditingLabel('');
  };

  const cancelRename = () => {
    setEditingId(null);
    setEditingLabel('');
  };

  const finishedCount = timers.filter((t) => t.finished).length;
  const activeCount = timers.length;

  return (
    <div className="print:hidden fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] right-3 z-40 flex flex-col items-end gap-2 md:bottom-5 md:right-5">
      {/* Quick Timer Creator Popover */}
      {showCreator && (
        <div className="w-72 rounded-2xl border border-[#D8E2DB] bg-[#FFFFFF] p-4 shadow-xl">
          <div className="mb-3 flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-sm font-semibold text-[#152B1F]">
              <Timer className="h-4 w-4 text-[#1D4B34]" />
              New Kitchen Timer
            </span>
            <button
              type="button"
              onClick={() => setShowCreator(false)}
              aria-label="Close timer creator"
              className="flex h-8 w-8 items-center justify-center rounded-full text-[#4C6355] hover:bg-[#F6F7F2]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mb-3">
            <label
              htmlFor="new-timer-name"
              className="mb-1 block text-[11px] font-semibold text-[#4C6355]"
            >
              Timer name (optional)
            </label>
            <input
              id="new-timer-name"
              type="text"
              value={customLabel}
              onChange={(e) => setCustomLabel(e.target.value)}
              placeholder="e.g. Pasta, Rest steak, Bread..."
              autoFocus
              className="h-9 w-full rounded-xl border border-[#D8E2DB] bg-[#F6F7F2] px-3 text-xs text-[#152B1F] placeholder:text-[#6B7E72] focus:border-[#1D4B34] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="mb-3 grid grid-cols-3 gap-1.5">
            {QUICK_TIMER_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => handlePresetStart(preset.label, preset.seconds)}
                className="h-9 rounded-xl border border-[#E4E7DF] bg-[#F6F7F2] font-mono text-xs font-semibold text-[#152B1F] transition-colors hover:border-[#1D4B34] hover:bg-[#DCF3E5] hover:text-[#1D4B34]"
              >
                +{preset.label}
              </button>
            ))}
          </div>

          <form
            onSubmit={handleCustomSubmit}
            className="flex items-center gap-2 border-t border-[#ECEFE7] pt-3"
          >
            <div className="relative flex-1">
              <input
                type="number"
                min="0.5"
                max="1440"
                step="0.5"
                value={customMinutes}
                onChange={(e) => setCustomMinutes(e.target.value)}
                aria-label="Minutes"
                className="h-9 w-full rounded-xl border border-[#D8E2DB] bg-[#F6F7F2] pl-3 pr-11 font-mono text-xs font-semibold text-[#152B1F] focus:border-[#1D4B34] focus:bg-white focus:outline-none"
              />
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[11px] font-medium text-[#5A7063]">
                min
              </span>
            </div>
            <button
              type="submit"
              className="h-9 shrink-0 rounded-xl bg-[#1D4B34] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#163B28]"
            >
              Start
            </button>
          </form>
        </div>
      )}

      {/* Active Timer Stack */}
      {!collapsed && activeCount > 0 && (
        <div className="flex max-h-[45vh] w-72 flex-col gap-2 overflow-y-auto sm:w-80">
          {timers.map((timer) => {
            const pct =
              timer.totalSeconds > 0
                ? Math.max(
                    0,
                    Math.min(100, (timer.remainingSeconds / timer.totalSeconds) * 100),
                  )
                : 0;
            const isEditing = editingId === timer.id;

            return (
              <div
                key={timer.id}
                className={`overflow-hidden rounded-2xl border shadow-lg transition-colors ${
                  timer.finished
                    ? 'border-[#D97706] bg-[#FFFBEB] text-[#78350F]'
                    : 'border-[#1D4B34]/25 bg-[#152B1F] text-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2 px-3.5 py-2.5">
                  <div className="min-w-0 flex-1">
                    {isEditing ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          commitRename();
                        }}
                        className="flex items-center gap-1"
                      >
                        <input
                          type="text"
                          value={editingLabel}
                          onChange={(e) => setEditingLabel(e.target.value)}
                          onBlur={commitRename}
                          onKeyDown={(e) => {
                            if (e.key === 'Escape') {
                              e.preventDefault();
                              cancelRename();
                            }
                          }}
                          autoFocus
                          aria-label="Rename timer"
                          className={`h-7 min-w-0 flex-1 rounded-lg border px-2 text-xs font-semibold focus:outline-none ${
                            timer.finished
                              ? 'border-[#D97706] bg-white text-[#78350F]'
                              : 'border-[#F5D380]/70 bg-[#1D4B34] text-white placeholder:text-white/50'
                          }`}
                        />
                        <button
                          type="submit"
                          onMouseDown={(e) => e.preventDefault()}
                          aria-label="Save timer name"
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                            timer.finished
                              ? 'bg-[#D97706] text-white'
                              : 'bg-[#F5D380] text-[#152B1F]'
                          }`}
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                      </form>
                    ) : (
                      <button
                        type="button"
                        onClick={() => startEditing(timer)}
                        title="Click to rename timer"
                        className="group flex max-w-full items-center gap-1.5 text-left"
                      >
                        {timer.finished ? (
                          <BellRing className="h-3.5 w-3.5 shrink-0 text-[#D97706]" />
                        ) : (
                          <Timer className="h-3.5 w-3.5 shrink-0 text-[#F5D380]" />
                        )}
                        <span className="truncate text-xs font-semibold group-hover:underline">
                          {timer.label}
                        </span>
                        <Pencil
                          className={`h-3 w-3 shrink-0 opacity-60 transition-opacity group-hover:opacity-100 ${
                            timer.finished ? 'text-[#92400E]' : 'text-[#A9C7B5]'
                          }`}
                          aria-hidden="true"
                        />
                      </button>
                    )}
                    {timer.recipeTitle && (
                      <p
                        className={`mt-0.5 truncate text-[11px] ${
                          timer.finished ? 'text-[#92400E]' : 'text-[#A9C7B5]'
                        }`}
                      >
                        {timer.recipeTitle}
                      </p>
                    )}
                  </div>

                  <span
                    className={`shrink-0 font-mono text-base font-bold tabular-nums ${
                      timer.finished ? 'text-[#B45309]' : 'text-[#F5D380]'
                    }`}
                  >
                    {timer.finished ? 'Done!' : formatTimerClock(timer.remainingSeconds)}
                  </span>
                </div>

                <div
                  className={`flex items-center justify-between border-t px-2.5 py-1.5 ${
                    timer.finished
                      ? 'border-[#FDE68A] bg-[#FEF3C7]/60'
                      : 'border-white/10 bg-black/15'
                  }`}
                >
                  <div className="flex items-center gap-1">
                    {!timer.finished && (
                      <button
                        type="button"
                        onClick={() => onToggleTimer(timer.id)}
                        aria-label={timer.running ? 'Pause timer' : 'Resume timer'}
                        className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-[11px] font-semibold text-white/90 hover:bg-white/10"
                      >
                        {timer.running ? (
                          <>
                            <Pause className="h-3.5 w-3.5" />
                            Pause
                          </>
                        ) : (
                          <>
                            <Play className="h-3.5 w-3.5" />
                            Resume
                          </>
                        )}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onAddMinute(timer.id)}
                      className={`h-8 rounded-lg px-2 font-mono text-[11px] font-semibold ${
                        timer.finished
                          ? 'text-[#92400E] hover:bg-[#FDE68A]'
                          : 'text-[#DCF3E5] hover:bg-white/10'
                      }`}
                    >
                      +1m
                    </button>
                    <button
                      type="button"
                      onClick={() => onResetTimer(timer.id)}
                      aria-label="Restart timer"
                      className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                        timer.finished
                          ? 'text-[#92400E] hover:bg-[#FDE68A]'
                          : 'text-white/80 hover:bg-white/10'
                      }`}
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => onRemoveTimer(timer.id)}
                    aria-label="Dismiss timer"
                    className={`inline-flex h-8 items-center gap-1 rounded-lg px-2 text-[11px] font-semibold ${
                      timer.finished
                        ? 'bg-[#D97706] text-white hover:bg-[#B45309]'
                        : 'text-white/75 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <X className="h-3.5 w-3.5" />
                    {timer.finished ? 'Dismiss' : ''}
                  </button>
                </div>

                {!timer.finished && (
                  <div className="h-1 w-full bg-white/10">
                    <div
                      className="h-full bg-[#F5D380] transition-all duration-700"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Dock Trigger Row */}
      <div className="flex items-center gap-1.5">
        {activeCount > 0 && (
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className={`inline-flex h-11 items-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold shadow-md transition-colors ${
              finishedCount > 0
                ? 'border-[#D97706] bg-[#FFFBEB] text-[#B45309]'
                : 'border-[#1D4B34]/30 bg-[#152B1F] text-[#F5D380]'
            }`}
          >
            <Timer className="h-4 w-4" />
            <span className="font-mono tabular-nums">
              {finishedCount > 0
                ? `${finishedCount} Done`
                : collapsed
                  ? formatTimerClock(
                      Math.min(...timers.map((t) => t.remainingSeconds)),
                    )
                  : `${activeCount} Timer${activeCount > 1 ? 's' : ''}`}
            </span>
            {collapsed ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>
        )}

        <button
          type="button"
          onClick={() => setShowCreator((s) => !s)}
          aria-label="Add kitchen timer"
          className="inline-flex h-11 items-center gap-1.5 whitespace-nowrap rounded-full border border-[#D8E2DB] bg-[#FFFFFF] px-3.5 text-xs font-semibold text-[#1D4B34] shadow-md transition-colors hover:border-[#1D4B34] hover:bg-[#DCF3E5]"
        >
          <Plus className="h-4 w-4" />
          <span>Timer</span>
        </button>
      </div>
    </div>
  );
};
