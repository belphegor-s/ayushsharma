'use client';
import { useEffect, useRef, useState } from 'react';
import { Volume2 } from 'lucide-react';

const swapClass = 'col-start-1 row-start-1 transition-[opacity,transform] duration-200 motion-reduce:transition-none';

/* Says the name out loud. The clip is only fetched on the first press, and it plays even with
   the interface sounds muted, since pressing this is asking to hear it. */
export default function SayName({ src, className = '' }) {
  const [playing, setPlaying] = useState(false);
  const audio = useRef(null);

  useEffect(() => () => audio.current?.pause(), []);

  const say = async () => {
    if (!audio.current) {
      audio.current = new Audio(src);
      audio.current.addEventListener('ended', () => setPlaying(false));
    }
    audio.current.currentTime = 0;
    setPlaying(true);
    try {
      await audio.current.play();
    } catch {
      setPlaying(false);
    }
  };

  return (
    <button
      type="button"
      data-sound="none"
      onClick={say}
      aria-label="Hear how to say my name"
      title="Hear how to say my name"
      className={`grid size-8 cursor-pointer place-items-center rounded-full text-subtle transition-colors hover:bg-surface-2 hover:text-fg ${className}`}
    >
      <Volume2 size={16} strokeWidth={1.75} aria-hidden className={`${swapClass} ${playing ? 'scale-75 opacity-0' : ''}`} />
      <span aria-hidden className={`voice ${swapClass} text-fg ${playing ? '' : 'scale-75 opacity-0'}`} data-playing={playing || undefined}>
        <span />
        <span />
        <span />
        <span />
      </span>
    </button>
  );
}
