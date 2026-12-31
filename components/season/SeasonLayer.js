'use client';
import { useEffect, useRef } from 'react';
import { useEffects } from '@/components/season/effects';

const whenIdle = (fn) => {
  if (!window.requestIdleCallback) {
    const timer = setTimeout(fn, 300);
    return () => clearTimeout(timer);
  }
  const id = window.requestIdleCallback(fn, { timeout: 2000 });
  return () => window.cancelIdleCallback(id);
};

/* The canvas the season is drawn on. It lies above the page and below the header and
   dialogs, lets every click through, and its engine is fetched only when there is a
   season to draw and the page itself has finished loading. */
export default function SeasonLayer() {
  const canvas = useRef(null);
  const on = useEffects();

  useEffect(() => {
    const root = document.documentElement;
    const { season } = root.dataset;
    if (!on || !season) return;
    root.dataset.effects = 'on';

    let atmosphere = null;
    let cancelled = false;
    let cancelIdle = () => {};
    const start = () => {
      cancelIdle = whenIdle(() => {
        import('@/components/season/engine').then(
          ({ createAtmosphere }) => {
            if (!cancelled) atmosphere = createAtmosphere(canvas.current, season);
          },
          () => {}
        );
      });
    };
    if (document.readyState === 'complete') start();
    else window.addEventListener('load', start, { once: true });

    return () => {
      cancelled = true;
      delete root.dataset.effects;
      window.removeEventListener('load', start);
      cancelIdle();
      atmosphere?.destroy();
    };
  }, [on]);

  return <canvas ref={canvas} aria-hidden className="season-canvas pointer-events-none fixed inset-0 z-30 h-full w-full print:hidden" />;
}
