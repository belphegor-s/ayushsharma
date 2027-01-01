'use client';
import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';

const MINUTE = 60_000;
// India keeps one offset all year, so there is no daylight saving to account for.
const IST_OFFSET = 330;

const clock = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Kolkata', hour: 'numeric', minute: '2-digit' });

function difference(minutes) {
  if (minutes === 0) return 'same time as you';
  const hours = Math.floor(Math.abs(minutes) / 60);
  const rest = Math.abs(minutes) % 60;
  const amount = [hours && `${hours}h`, rest && `${rest}m`].filter(Boolean).join(' ');
  return `${amount} ${minutes > 0 ? 'ahead of' : 'behind'} you`;
}

/* My time, and how far it is from the visitor's. The page is static, so the server renders the
   zone alone and the visitor's own clock fills in the rest. */
export default function LocalTime({ className = '', ...props }) {
  const [now, setNow] = useState(null);

  useEffect(() => {
    let timer = 0;
    const tick = () => {
      setNow(new Date());
      timer = setTimeout(tick, MINUTE - (Date.now() % MINUTE));
    };
    tick();
    return () => clearTimeout(timer);
  }, []);

  const hour = now && new Date(now.getTime() + IST_OFFSET * MINUTE).getUTCHours();
  const Icon = hour !== null && (hour < 6 || hour >= 18) ? Moon : Sun;

  return (
    <p className={`flex items-center gap-2 font-mono text-[11px] leading-none tracking-[0.06em] text-subtle ${className}`} {...props}>
      <Icon size={13} strokeWidth={1.75} aria-hidden className={`shrink-0 transition-opacity duration-300 ${now ? '' : 'opacity-0'}`} />
      {now ? (
        <span>
          <time dateTime={now.toISOString()} className="tabular-nums text-muted">
            {clock.format(now)} IST
          </time>
          <span aria-hidden className="mx-2">
            ·
          </span>
          {difference(IST_OFFSET + now.getTimezoneOffset())}
        </span>
      ) : (
        <span>IST, UTC+5:30</span>
      )}
    </p>
  );
}
