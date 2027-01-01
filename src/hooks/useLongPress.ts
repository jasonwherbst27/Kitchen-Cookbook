import { useCallback, useEffect, useRef } from 'react';
import type React from 'react';

const LONG_PRESS_MS = 420;
const MOVE_CANCEL_PX = 10;

interface PointerStart {
  x: number;
  y: number;
}

/**
 * Reusable long-press handler factory for touch tablets, phones, and desktop pointers.
 * Cancels automatically if the finger/pointer moves more than 10px (so scrolling/swiping never misfires)
 * and suppresses the trailing click event once a long-press has triggered.
 */
export function useLongPressHandlers() {
  const timerRef = useRef<number | null>(null);
  const startRef = useRef<PointerStart | null>(null);
  const longPressedKeyRef = useRef<string | null>(null);
  const longPressFiredAtRef = useRef<number>(0);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    startRef.current = null;
  }, []);

  useEffect(() => clearTimer, [clearTimer]);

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
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        clearTimer();
        longPressedKeyRef.current = null;
        startRef.current = { x: e.clientX, y: e.clientY };
        timerRef.current = window.setTimeout(() => {
          timerRef.current = null;
          startRef.current = null;
          longPressedKeyRef.current = key;
          longPressFiredAtRef.current = Date.now();
          if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
            try {
              navigator.vibrate(18);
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
          clearTimer();
        }
      },
      onPointerUp: () => {
        clearTimer();
      },
      onPointerCancel: () => {
        clearTimer();
      },
      onPointerLeave: () => {
        clearTimer();
      },
      onContextMenu: (e: React.MouseEvent) => {
        e.preventDefault();
      },
      onClick: (e: React.MouseEvent) => {
        if (
          longPressedKeyRef.current === key &&
          Date.now() - longPressFiredAtRef.current < 650
        ) {
          e.preventDefault();
          longPressedKeyRef.current = null;
          return;
        }
        onTap();
      },
    }),
    [clearTimer],
  );

  return getHandlers;
}
