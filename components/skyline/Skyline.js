'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { Piano as PianoIcon, Play, Square, X } from 'lucide-react';
import { RiGithubFill } from 'react-icons/ri';
import posthog from '@/lib/posthog';
import { isMuted, onMutedChange } from '@/lib/sound';
import { Label, buttonClass } from '@/components/ui/frame';
import { contributionsText, formatDay, toWeeks } from '@/components/skyline/format';

const Piano = dynamic(() => import('@/components/skyline/Piano'), { ssr: false });

/* Keys that move the slider, in weeks. */
const STEPS = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 4, PageDown: -4, Home: -Infinity, End: Infinity };

/* The line and its two controls. One sentence under the heading does all the talking:
   the year at rest, the week in hand otherwise. To assistive tech the drawing is a
   slider, so arrow keys walk it week by week and each week is read out. */
export default function Skyline({ start, counts, summary }) {
  const weeks = useMemo(() => toWeeks(start, counts), [start, counts]);
  const stage = useRef(null);
  const canvas = useRef(null);
  const engine = useRef(null);
  const [selected, setSelected] = useState(null);
  const [playing, setPlaying] = useState(false);
  const [ready, setReady] = useState(false);
  const [muted, setMuted] = useState(false);
  // Mounted while open, and until it has finished folding away.
  const [piano, setPiano] = useState(false);
  const [pianoOpen, setPianoOpen] = useState(false);
  const release = useRef(0);

  useEffect(() => {
    setMuted(isMuted());
    return onMutedChange(setMuted);
  }, []);

  useEffect(() => {
    let cancelled = false;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        import('@/components/skyline/engine').then(
          ({ createSkyline }) => {
            if (cancelled) return;
            engine.current = createSkyline(canvas.current, { start, weeks, onSelect: setSelected, onPlaying: setPlaying });
            setReady(true);
          },
          () => {}
        );
      },
      { rootMargin: '300px 0px' }
    );
    observer.observe(stage.current);
    return () => {
      cancelled = true;
      observer.disconnect();
      engine.current?.destroy();
      engine.current = null;
    };
  }, [start, weeks]);

  const last = weeks.length - 1;
  const current = selected ?? last;
  const describe = (w) => `Week of ${formatDay(start, weeks[w].first)}, ${contributionsText(weeks[w].total).toLowerCase()}`;

  const onKeyDown = (e) => {
    const step = STEPS[e.key];
    if (step === undefined || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    engine.current?.select(Math.min(last, Math.max(0, current + step)));
  };

  // Each piano note fills a week, which lets go once the playing pauses.
  const strike = useCallback((at) => {
    engine.current?.strike(at);
    clearTimeout(release.current);
    release.current = setTimeout(() => engine.current?.select(null), 900);
  }, []);
  const closePiano = useCallback(() => setPianoOpen(false), []);
  const removePiano = useCallback(() => setPiano(false), []);
  useEffect(() => () => clearTimeout(release.current), []);

  const togglePiano = () => {
    if (!pianoOpen) {
      engine.current?.stop();
      posthog.capture('opened_piano');
      setPiano(true);
    }
    setPianoOpen(!pianoOpen);
  };

  const toggle = () => {
    if (playing) {
      engine.current?.stop();
      return;
    }
    engine.current?.play();
    posthog.capture('played_skyline');
  };

  return (
    <>
      <div className="flex items-start justify-between gap-6 px-5 pt-8 sm:px-6 sm:pt-10">
        <div className="min-w-0">
          <Label as="p">
            The past year on{' '}
            <span className="whitespace-nowrap text-fg">
              <RiGithubFill aria-hidden className="mr-1 inline-block size-3.5 align-[-0.2em]" />
              GitHub
            </span>
          </Label>
          <h2 id="skyline-title" className="mt-2.5 text-xl font-semibold tracking-tight text-fg sm:text-2xl">
            My year in one line.
          </h2>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            aria-expanded={pianoOpen}
            aria-label="Play it on your keyboard"
            title="Play it on your keyboard"
            onClick={togglePiano}
            disabled={!ready}
            className={`${buttonClass.secondary} !grid aspect-square place-items-center !px-0 aria-expanded:bg-surface-2`}
          >
            <PianoIcon size={15} strokeWidth={1.75} aria-hidden className={`theme-icon col-start-1 row-start-1 ${pianoOpen ? 'rotate-90 scale-0 opacity-0' : ''}`} />
            <X size={15} strokeWidth={1.75} aria-hidden className={`theme-icon col-start-1 row-start-1 ${pianoOpen ? '' : '-rotate-90 scale-0 opacity-0'}`} />
          </button>
          <button type="button" data-sound="none" onClick={toggle} disabled={!ready} className={buttonClass.secondary}>
            {playing ? <Square size={11} strokeWidth={2} fill="currentColor" aria-hidden /> : <Play size={11} strokeWidth={2} fill="currentColor" aria-hidden />}
            <span className="max-[419px]:sr-only">{playing ? 'Stop' : 'Play it'}</span>
          </button>
        </div>
      </div>
      <p className="mt-2 truncate px-5 text-[13px] tabular-nums leading-relaxed text-muted sm:px-6">
        <span className={selected === null || piano ? '' : 'sr-only'}>{summary}</span>
        {selected !== null && !piano && (
          <span aria-hidden>
            {describe(selected)}
            {playing && muted && ' (sound is off)'}
          </span>
        )}
      </p>
      <div
        ref={stage}
        role="slider"
        tabIndex={0}
        aria-label="Contributions by week"
        aria-valuemin={1}
        aria-valuemax={weeks.length}
        aria-valuenow={current + 1}
        aria-valuetext={describe(current)}
        onKeyDown={onKeyDown}
        onBlur={() => !playing && engine.current?.select(null)}
        className="h-[210px] w-full select-none focus-visible:-outline-offset-2 sm:h-[250px]"
      >
        <canvas ref={canvas} aria-hidden className="block size-full touch-pan-y" />
      </div>
      {piano && <Piano open={pianoOpen} onStrike={strike} onClose={closePiano} onClosed={removePiano} muted={muted} />}
    </>
  );
}
