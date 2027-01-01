'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Play, Square } from 'lucide-react';
import { play as playSound, setMuted } from '@/lib/sound';

/* The usual computer-keyboard piano: the home row is white keys, the row above is black.
   An index here is also the note's distance from C4 in semitones. */
const KEYS = ['a', 'w', 's', 'e', 'd', 'f', 't', 'g', 'y', 'h', 'u', 'j', 'k', 'o', 'l', 'p', ';', "'"];
const NAMES = ['C', 'C sharp', 'D', 'D sharp', 'E', 'F', 'F sharp', 'G', 'G sharp', 'A', 'A sharp', 'B'];
const WHITE = KEYS.map((_, i) => i).filter((i) => !NAMES[i % 12].includes('sharp'));
const TOP = KEYS.length - 1;

/* Traditional tunes and a raga, as keys. Each `-` holds the note before it for another beat. */
const TUNES = [
  { name: 'Twinkle Twinkle', beat: 380, keys: 'a a g g h h g - f f d d s s a -' },
  { name: 'Ode to Joy', beat: 340, keys: 'd d f g g f d s a a s d d s s -' },
  { name: 'Für Elise', beat: 230, keys: '; p ; p ; j l k h - - a d h j - - d y j k - -' },
  { name: 'Raag Bhupali', beat: 360, keys: 'a s d g h k - k h g d s a -' },
].map((tune) => ({
  ...tune,
  notes: tune.keys.split(' ').reduce((notes, key) => {
    if (key === '-') notes.at(-1).beats += 1;
    else notes.push({ key: KEYS.indexOf(key), beats: 1 });
    return notes;
  }, []),
}));

const isTyping = (el) => el instanceof HTMLElement && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));

export default function Piano({ onStrike, onClose, muted }) {
  const [down, setDown] = useState(() => new Set());
  const [tune, setTune] = useState(0);
  const [step, setStep] = useState(0);
  const [demo, setDemo] = useState(false);
  const next = useRef(0);
  const { notes, beat } = TUNES[tune];
  const wanted = notes[step]?.key;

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

  const press = useCallback(
    (key) => {
      playSound('key', key);
      onStrike(key / TOP);
      setDown((keys) => new Set(keys).add(key));
      // The right note moves the tune along; any other is just music.
      const at = next.current === notes.length ? 0 : next.current;
      if (notes[at].key === key) goTo(at + 1);
    },
    [notes, onStrike, goTo]
  );

  useEffect(() => {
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
      if (e.repeat) return;
      setDemo(false);
      press(key);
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
  }, [press, lift, onClose]);

  // Plays the tune through once, pressing the keys as it goes.
  useEffect(() => {
    if (!demo) return;
    let timer = 0;
    let held = null;
    const run = (i) => {
      if (held !== null) lift(held);
      held = null;
      if (i === notes.length) {
        setDemo(false);
        goTo(0);
        return;
      }
      held = notes[i].key;
      press(held);
      timer = setTimeout(run, notes[i].beats * beat, i + 1);
    };
    run(0);
    return () => {
      clearTimeout(timer);
      if (held !== null) lift(held);
    };
  }, [demo, notes, beat, press, lift, goTo]);

  const choose = (i) => {
    setDemo(false);
    setTune(i);
    goTo(0);
  };

  const toggleDemo = () => {
    goTo(0);
    setDemo(!demo);
  };

  const keyProps = (key) => ({
    type: 'button',
    tabIndex: -1,
    'data-sound': 'none',
    'aria-label': `${NAMES[key % 12]}, key ${KEYS[key]}`,
    onPointerDown: (e) => {
      // Lets a finger leave the key without it sticking.
      e.currentTarget.setPointerCapture(e.pointerId);
      setDemo(false);
      press(key);
    },
    onPointerUp: () => lift(key),
    onPointerCancel: () => lift(key),
  });
  const dot = (key) => key === wanted && !demo && <span aria-hidden className="size-1.5 rounded-full bg-red-500 motion-safe:animate-pulse" />;

  return (
    <div role="group" aria-label="Piano" className="border-t border-line">
      <div className="flex flex-wrap items-center gap-x-1 gap-y-2 px-5 py-3 sm:px-6">
        {TUNES.map(({ name }, i) => (
          <button
            key={name}
            type="button"
            aria-pressed={i === tune}
            onClick={() => choose(i)}
            className="h-7 cursor-pointer rounded-md px-2 text-[13px] text-subtle transition-colors hover:text-fg aria-pressed:bg-surface-2 aria-pressed:text-fg"
          >
            {name}
          </button>
        ))}
        <button
          type="button"
          data-sound="none"
          onClick={toggleDemo}
          className="ml-auto inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-md px-2 text-[13px] text-muted transition-colors hover:bg-surface-2 hover:text-fg"
        >
          {demo ? <Square size={9} fill="currentColor" aria-hidden /> : <Play size={9} fill="currentColor" aria-hidden />}
          {demo ? 'Stop' : 'Hear it'}
        </button>
      </div>

      {/* The tune as keys to press, filling in as they are played. */}
      <p className="flex flex-wrap gap-1 px-5 pb-4 font-mono text-[11px] uppercase sm:px-6">
        <span className="sr-only">Keys to press: {notes.map((note) => KEYS[note.key]).join(' ')}</span>
        {notes.map((note, i) => (
          <span
            key={i}
            aria-hidden
            className={`grid h-6 min-w-6 place-items-center rounded border transition-colors ${
              i < step ? 'border-fg bg-fg text-bg' : i === step ? 'border-red-500 text-fg' : 'border-line text-subtle'
            }`}
          >
            {KEYS[note.key]}
          </span>
        ))}
      </p>

      <div className="relative flex h-32 touch-none select-none border-t border-line sm:h-36">
        {WHITE.map((key) => (
          <button
            key={key}
            {...keyProps(key)}
            className={`flex min-w-0 flex-1 cursor-pointer flex-col items-center justify-end gap-2 border-l border-line pb-3 font-mono text-[11px] uppercase transition-colors duration-100 first:border-l-0 ${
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
              style={{ left: `${(WHITE.filter((white) => white < key).length / WHITE.length) * 100}%` }}
              className={`absolute top-0 flex h-[58%] w-[5.6%] -translate-x-1/2 cursor-pointer flex-col items-center justify-end gap-1.5 rounded-b-[5px] pb-2 font-mono text-[10px] uppercase text-bg transition-colors duration-100 ${
                down.has(key) ? 'bg-red-500' : 'bg-fg hover:bg-fg/85'
              }`}
            >
              {dot(key)}
              {KEYS[key]}
            </button>
          ))}
      </div>

      <p className="border-t border-line px-5 py-3 text-[13px] text-subtle sm:px-6">
        {muted ? (
          <>
            Sound is off.{' '}
            <button type="button" data-sound="none" onClick={() => setMuted(false)} className="cursor-pointer text-fg underline decoration-dashed underline-offset-4">
              Turn it on
            </button>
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
  );
}
