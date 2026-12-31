'use client';
import { Sparkles } from 'lucide-react';
import { setEffects, useEffects } from '@/components/season/effects';

/* Stops and starts the seasonal effects, beside the sound switch. CSS shows it only while
   a season is on, so nothing shifts when the page wakes up. */
export default function SeasonToggle() {
  const on = useEffects();
  return (
    <div className="season-only items-center rounded-full border border-line p-[3px]">
      <button
        type="button"
        aria-pressed={on}
        aria-label="Seasonal effects"
        title={on ? 'Turn seasonal effects off' : 'Turn seasonal effects on'}
        onClick={() => setEffects(!on)}
        className="grid size-6 cursor-pointer place-items-center rounded-full text-subtle transition-colors hover:text-fg aria-pressed:text-fg"
      >
        <Sparkles size={13} strokeWidth={1.75} aria-hidden />
      </button>
    </div>
  );
}
