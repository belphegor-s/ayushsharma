'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Play, Square } from 'lucide-react';
import { play as playSound, setMuted } from '@/lib/sound';
import { KEYS, TUNES, readOwn, record, saveOwn } from '@/components/skyline/tunes';

const NAMES = ['C', 'C sharp', 'D', 'D sharp', 'E', 'F', 'F sharp', 'G', 'G sharp', 'A', 'A sharp', 'B'];
const WHITE = KEYS.map((_, i) => i).filter((i) => !NAMES[i % 12].includes('sharp'));
const TOP = KEYS.length - 1;

// `tune` is an index into TUNES, or this for the visitor's own.
const OWN = -1;

// As long as `.piano-fold` takes in globals.css.
const FOLD_MS = 620;

const isTyping = (el) => el instanceof HTMLElement && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));

export default function Piano({ open, onStrike, onClose, onClosed, muted }) {
  const fold = useRef(null);
  // One painted frame folded up, so there is something to unfold from.
  const [shown, setShown] = useState(false);
  const [down, setDown] = useState(() => new Set());
  const [tune, setTune] = useState(0);
  const [step, setStep] = useState(0);
  const [demo, setDemo] = useState(false);
  const [own, setOwn] = useState(readOwn);
  const next = useRef(0);
  const lastPress = useRef(0);
  const strip = useRef(null);
  const recording = tune === OWN;
  const { notes, backing, length } = useMemo(() => (tune === OWN ? { notes: own, backing: [], length: (own.at(-1)?.at ?? 0) + 800 } : TUNES[tune]), [tune, own]);
  const wanted = recording ? undefined : notes[step]?.key;

  useEffect(() => {
    if (!open) {
      setDemo(false);
      setShown(false);
      // Transitions never end in a hidden tab, or when motion is turned off.
      const timer = setTimeout(onClosed, FOLD_MS);
      return () => clearTimeout(timer);
    }
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => setShown(true));
    });
    const timer = setTimeout(() => fold.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), FOLD_MS);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
  }, [open, onClosed]);

  const goTo = useCallback((value) => {
    next.current = value;
    setStep(value);
  }, []);

  const lift = useCallback((key) => {
    setDown((keys) => {
      if (!keys.has(key)) return keys;
      const rest = new Set(keys);
      rest.delete(key);
      return rest;
    });
  }, []);

  const strike = useCallback(
    (key, level) => {
      playSound('key', key, level);
      onStrike(key / TOP);
      setDown((keys) => new Set(keys).add(key));
    },
    [onStrike]
  );

  // A key pressed by the visitor, which takes over from a tune playing by itself.
  const press = useCallback(
    (key) => {
      setDemo(false);
      strike(key);
      if (recording) {
        const now = performance.now();
        const gap = now - lastPress.current;
        lastPress.current = now;
        setOwn((notes) => record(notes, key, gap));
        return;
      }
      // The right note moves the tune along; any other is just music.
      const at = next.current === notes.length ? 0 : next.current;
      if (notes[at].key === key) goTo(at + 1);
    },
    [recording, notes, strike, goTo]
  );

  useEffect(() => saveOwn(own), [own]);

  // Keeps the key to press in sight when the tune is longer than the strip.
  useEffect(() => {
    const at = recording && !demo ? notes.length - 1 : step;
    const key = strip.current?.children[Math.max(0, Math.min(at, notes.length - 1))];
    if (key) strip.current.scrollTo({ left: key.offsetLeft - strip.current.clientWidth / 2, behavior: 'smooth' });
  }, [step, notes, recording, demo]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target) || document.querySelector('[role="dialog"]')) return;
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      const key = KEYS.indexOf(e.key.toLowerCase());
      if (key < 0) return;
      // Firefox opens its quick find on the apostrophe.
      e.preventDefault();
      if (!e.repeat) press(key);
    };
    const onKeyUp = (e) => lift(KEYS.indexOf(e.key.toLowerCase()));
    const liftAll = () => setDown(new Set());
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', liftAll);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', liftAll);
    };
  }, [open, press, lift, onClose]);

  // Plays the tune through once, pressing the keys as it goes.
  useEffect(() => {
    if (!demo) return;
    const timers = [];
    const at = (ms, fn) => timers.push(setTimeout(fn, ms));
    let held = null;
    const release = () => {
      if (held !== null) lift(held);
      held = null;
    };
    notes.forEach((note, i) => {
      at(note.at, () => {
        release();
        held = note.key;
        strike(note.key);
        goTo(i + 1);
      });
      // Lets go just early enough for a repeated note to be seen twice.
      at((notes[i + 1]?.at ?? length) - 50, release);
    });
    backing.forEach((note) => at(note.at, () => playSound('key', note.key, 0.45)));
    at(length + 600, () => {
      setDemo(false);
      goTo(0);
    });
    return () => {
      timers.forEach(clearTimeout);
      release();
    };
  }, [demo, notes, backing, length, strike, lift, goTo]);

  const choose = (i) => {
    setTune(i);
    goTo(0);
    setDemo(i !== OWN);
  };

  const toggleDemo = () => {
    goTo(0);
    setDemo(!demo);
  };

  const clear = () => {
    setDemo(false);
    setOwn([]);
  };

  const keyProps = (key) => ({
    type: 'button',
    tabIndex: -1,
    'data-sound': 'none',
    'data-down': down.has(key) || undefined,
    'aria-label': `${NAMES[key % 12]}, key ${KEYS[key]}`,
    onPointerDown: (e) => {
      // Lets a finger leave the key without it sticking.
      e.currentTarget.setPointerCapture(e.pointerId);
      press(key);
    },
    onPointerUp: () => lift(key),
    onPointerCancel: () => lift(key),
  });
  const dot = (key) => key === wanted && !demo && <span aria-hidden className="size-1.5 rounded-full bg-red-500 motion-safe:animate-pulse" />;

  return (
    <div ref={fold} role="group" aria-label="Piano" inert={!open} data-open={shown} className="piano-fold">
      <div className="min-h-0 overflow-hidden border-t border-line">
        <div className="flex items-start gap-3 px-5 py-3 sm:px-6">
          <div className="-mx-2 flex min-w-0 flex-1 gap-1 overflow-x-auto [scrollbar-width:none] sm:flex-wrap">
            {[...TUNES.map(({ name, by }, i) => [i, name, by]), [OWN, 'Your own', 'Record a tune']].map(([i, name, by]) => (
              <button
                key={name}
                type="button"
                data-sound="none"
                aria-pressed={i === tune}
                title={by}
                onClick={() => choose(i)}
                className="inline-flex h-7 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-md px-2 text-[13px] text-subtle transition-colors hover:text-fg focus-visible:-outline-offset-2 aria-pressed:bg-surface-2 aria-pressed:text-fg"
              >
                {i === OWN && <span aria-hidden className="size-1.5 rounded-full bg-red-500" />}
                {name}
              </button>
            ))}
          </div>
          <button
            type="button"
            data-sound="none"
            onClick={toggleDemo}
            disabled={!notes.length}
            className="inline-flex h-7 shrink-0 cursor-pointer items-center gap-1.5 rounded-md px-2 text-[13px] text-muted transition-colors hover:bg-surface-2 hover:text-fg disabled:pointer-events-none disabled:opacity-50"
          >
            {demo ? <Square size={9} fill="currentColor" aria-hidden /> : <Play size={9} fill="currentColor" aria-hidden />}
            {demo ? 'Stop' : 'Hear it'}
          </button>
        </div>

        {/* The tune as keys to press, filling in as they are played. One line, so the piano
            below never moves. */}
        <p className="sr-only">{notes.length ? `Keys: ${notes.map((note) => KEYS[note.key]).join(' ')}` : 'Nothing recorded yet'}</p>
        <div key={tune} ref={strip} aria-hidden className="piano-fade relative mb-4 flex h-6 gap-1 overflow-x-auto px-5 font-mono text-[11px] uppercase [scrollbar-width:none] sm:px-6">
          {notes.map((note, i) => (
            <span
              key={i}
              className={`grid size-6 shrink-0 place-items-center rounded border transition-colors ${
                i < step ? 'border-fg bg-fg text-bg' : i === step && !recording ? 'border-red-500 text-fg' : 'border-line text-subtle'
              }`}
            >
              {KEYS[note.key]}
            </span>
          ))}
          {!notes.length && <span className="self-center normal-case text-subtle">Your notes will show up here</span>}
        </div>

        <div className="relative flex h-32 touch-none overflow-hidden select-none border-t border-line sm:h-36">
          {WHITE.map((key) => (
            <button
              key={key}
              {...keyProps(key)}
              style={{ '--i': key }}
              className={`piano-key flex min-w-0 flex-1 cursor-pointer flex-col items-center justify-end gap-2 border-l border-line pb-3 font-mono text-[11px] uppercase first:border-l-0 ${
                down.has(key) ? 'bg-surface-2 text-fg' : 'text-subtle hover:bg-surface'
              }`}
            >
              {dot(key)}
              <span className={`w-full border-b-2 pb-1 transition-colors duration-100 ${down.has(key) ? 'border-red-500' : 'border-transparent'}`}>{KEYS[key]}</span>
            </button>
          ))}
          {KEYS.map((_, key) => key)
            .filter((key) => !WHITE.includes(key))
            .map((key) => (
              <button
                key={key}
                {...keyProps(key)}
                style={{ '--i': key, left: `${(WHITE.filter((white) => white < key).length / WHITE.length) * 100}%` }}
                className={`piano-key absolute top-0 flex h-[58%] w-[5.6%] -translate-x-1/2 cursor-pointer flex-col items-center justify-end gap-1.5 rounded-b-[5px] pb-2 font-mono text-[10px] uppercase text-bg ${
                  down.has(key) ? 'bg-red-500' : 'bg-fg hover:bg-fg/85'
                }`}
              >
                {dot(key)}
                {KEYS[key]}
              </button>
            ))}
        </div>

        <p key={`${tune} ${demo} ${step === notes.length}`} className="piano-fade border-t border-line px-5 py-3 text-[13px] text-subtle sm:px-6">
          {muted ? (
            <>
              Sound is off.{' '}
              <button type="button" data-sound="none" onClick={() => setMuted(false)} className="cursor-pointer text-fg underline decoration-dashed underline-offset-4">
                Turn it on
              </button>
            </>
          ) : demo ? (
            recording ? 'Your own, as you played it.' : `${TUNES[tune].name}, ${TUNES[tune].by}. Press any key to take over.`
          ) : recording ? (
            <>
              Play anything. It is recorded with your timing and kept in this browser.{' '}
              {own.length > 0 && (
                <button type="button" onClick={clear} className="cursor-pointer text-fg underline decoration-dashed underline-offset-4">
                  Start over
                </button>
              )}
            </>
          ) : step === notes.length ? (
            <span role="status" className="text-fg">
              Beautiful. That was {TUNES[tune].name}.
            </span>
          ) : (
            <>
              <span className="pointer-coarse:hidden">Press the letters on your keyboard. </span>
              <span className="hidden pointer-coarse:inline">Tap the keys. </span>
              Follow the red dot for a tune, or make up your own.
            </>
          )}
        </p>
      </div>
    </div>
  );
}
