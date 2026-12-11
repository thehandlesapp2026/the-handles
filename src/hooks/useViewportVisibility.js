import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Dimensions } from 'react-native';

const DEFAULT_THRESHOLD = 0.45;

/**
 * Polls measureInWindow so media can autoplay when the view is on screen (e.g. in a ScrollView).
 */
export const useViewportVisibility = (threshold = DEFAULT_THRESHOLD, enabled = true) => {
  const ref = useRef(null);
  /** Assume on-screen until measured so autoplay video is not stuck paused (black frame). */
  const [visible, setVisible] = useState(() => enabled);
  const visibleRef = useRef(enabled);

  const measure = useCallback(() => {
    if (!enabled || !ref.current) return;
    ref.current.measureInWindow((x, y, width, height) => {
      if (!height || height <= 0) return;
      const { height: winH } = Dimensions.get('window');
      const top = Math.max(y, 0);
      const bottom = Math.min(y + height, winH);
      const shown = Math.max(0, bottom - top);
      const ratio = shown / height;
      const next = ratio >= threshold;
      if (next !== visibleRef.current) {
        visibleRef.current = next;
        setVisible(next);
      }
    });
  }, [enabled, threshold]);

  useEffect(() => {
    if (!enabled) {
      visibleRef.current = false;
      setVisible(false);
      return undefined;
    }
    const tick = () => measure();
    tick();
    const interval = setInterval(tick, 320);
    const appSub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') {
        visibleRef.current = false;
        setVisible(false);
      } else {
        tick();
      }
    });
    return () => {
      clearInterval(interval);
      appSub.remove();
    };
  }, [enabled, measure]);

  return { ref, visible, remeasure: measure };
};