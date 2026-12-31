'use client';
import { useEffect, useRef, useState } from 'react';
import { Check, Copy } from 'lucide-react';

const RESET_AFTER = 2000;
const swapClass = 'col-start-1 row-start-1 transition-[opacity,transform,color] duration-200 motion-reduce:transition-none';

/* The email tile. Copies the address, since a mailto link does nothing for anyone without a
   mail app set up, and falls back to exactly that link if the clipboard is unavailable. */
export default function CopyEmail({ email, icon, className = '' }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef(0);

  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(email);
    } catch {
      window.location.href = `mailto:${email}`;
      return;
    }
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), RESET_AFTER);
  };

  return (
    <>
      <button type="button" onClick={copy} aria-label={`Copy email ${email}`} className={`${className} w-full cursor-pointer text-left`}>
        <span className="flex items-center justify-between">
          {icon}
          <span aria-hidden className="grid">
            <Copy size={14} strokeWidth={1.75} className={`${swapClass} text-subtle group-hover:text-fg ${copied ? 'scale-75 opacity-0' : ''}`} />
            <Check size={14} strokeWidth={2} className={`${swapClass} text-fg ${copied ? '' : 'scale-75 opacity-0'}`} />
          </span>
        </span>
        <span className="block min-w-0">
          <span className="block text-[13px] font-medium text-fg">Email</span>
          <span className="mt-0.5 grid text-xs text-muted">
            <span className={`${swapClass} truncate ${copied ? 'opacity-0' : ''}`}>{email}</span>
            <span className={`${swapClass} text-fg ${copied ? '' : 'opacity-0'}`}>Copied</span>
          </span>
        </span>
      </button>
      <span role="status" className="sr-only">
        {copied ? 'Email address copied' : ''}
      </span>
    </>
  );
}
