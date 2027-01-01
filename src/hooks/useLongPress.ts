import { useCallback, useEffect, useRef, useState } from 'react';
import type React from 'react';

const LONG_PRESS_MS = 380;
const MOVE_CANCEL_PX = 20;

interface PointerStart {
  x: number;
  y: number;
}

/**
 * Touch- and pointer-safe long-press hook with:
 * - 380ms hold threshold and 20px finger-jitter tolerance (cancels cleanly on scroll/swipe)
 * - Live `pressingKey` state for immediate visual hold-progress feedback
 * - Indefinite trailing-click suppression regardless of how long the user holds before lifting
 * - Native context-menu prevention on touch tablets and right-click shortcut on desktop mice
 */
export function useLongPressHandlers() {
  const [pressingKey, setPressingKey] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);
  const cleanupSuppressTimerRef = useRef<number | null>(null);
  const startRef = useRef<PointerStart | null>(null);
  const suppressClickKeyRef = useRef<string | null>(null);
  const lastPointerTypeRef = useRef<string>('mouse');

  const clearHoldTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    startRef.current = null;
    setPressingKey(null);
  }, []);

  const scheduleSuppressCleanup = useCallback((key: string) => {
    if (cleanupSuppressTimerRef.current !== null) {
      window.clearTimeout(cleanupSuppressTimerRef.current);
    }
    cleanupSuppressTimerRef.current = window.setTimeout(() => {
      if (suppressClickKeyRef.current === key) {
        suppressClickKeyRef.current = null;
      }
      cleanupSuppressTimerRef.current = null;
    }, 500);
  }, []);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      if (cleanupSuppressTimerRef.current !== null) {
        window.clearTimeout(cleanupSuppressTimerRef.current);
      }
    };
  }, []);

  const getHandlers = useCallback(
    (
      key: string,
      onTap: () => void,
      onLongPress: () => void,
    ): {
      onPointerDown: (e: React.PointerEvent) => void;
      onPointerMove: (e: React.PointerEvent) => void;
      onPointerUp: () => void;
      onPointerCancel: () => void;
      onPointerLeave: () => void;
      onContextMenu: (e: React.MouseEvent) => void;
      onClick: (e: React.MouseEvent) => void;
    } => ({
      onPointerDown: (e: React.PointerEvent) => {
        lastPointerTypeRef.current = e.pointerType || 'mouse';
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        clearHoldTimer();
        if (cleanupSuppressTimerRef.current !== null) {
          window.clearTimeout(cleanupSuppressTimerRef.current);
          cleanupSuppressTimerRef.current = null;
        }
        suppressClickKeyRef.current = null;
        startRef.current = { x: e.clientX, y: e.clientY };
        setPressingKey(key);

        timerRef.current = window.setTimeout(() => {
          timerRef.current = null;
          startRef.current = null;
          suppressClickKeyRef.current = key;
          setPressingKey(null);
          if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
            try {
              navigator.vibrate(20);
            } catch {
              // Ignore browsers that block vibration
            }
          }
          onLongPress();
        }, LONG_PRESS_MS);
      },
      onPointerMove: (e: React.PointerEvent) => {
        if (!startRef.current || timerRef.current === null) return;
        const dx = e.clientX - startRef.current.x;
        const dy = e.clientY - startRef.current.y;
        if (dx * dx + dy * dy > MOVE_CANCEL_PX * MOVE_CANCEL_PX) {
          clearHoldTimer();
        }
      },
      onPointerUp: () => {
        clearHoldTimer();
        if (suppressClickKeyRef.current === key) {
          scheduleSuppressCleanup(key);
        }
      },
      onPointerCancel: () => {
        clearHoldTimer();
        if (suppressClickKeyRef.current === key) {
          scheduleSuppressCleanup(key);
        }
      },
      onPointerLeave: () => {
        clearHoldTimer();
        if (suppressClickKeyRef.current === key) {
          scheduleSuppressCleanup(key);
        }
      },
      onContextMenu: (e: React.MouseEvent) => {
        e.preventDefault();
        if (lastPointerTypeRef.current === 'mouse') {
          clearHoldTimer();
          onLongPress();
        }
      },
      onClick: (e: React.MouseEvent) => {
        if (suppressClickKeyRef.current === key) {
          e.preventDefault();
          e.stopPropagation();
          suppressClickKeyRef.current = null;
          if (cleanupSuppressTimerRef.current !== null) {
            window.clearTimeout(cleanupSuppressTimerRef.current);
            cleanupSuppressTimerRef.current = null;
          }
          return;
        }
        onTap();
      },
    }),
    [clearHoldTimer, scheduleSuppressCleanup],
  );

  return { getHandlers, pressingKey };
}
