import Link from 'next/link';
import Logo from '@/components/Logo';
import ThemeButton from '@/components/ThemeButton';
import SeasonGuest from '@/components/season/SeasonGuest';
import { Row } from '@/components/ui/frame';

export default function SiteHeader({ children }) {
  return (
    <Row as="header" className="sticky top-0 z-40 bg-bg/80 backdrop-blur-md">
      <div className="flex h-12 items-center justify-between gap-2 pl-5 pr-3 sm:pl-6 sm:pr-4">
        <div className="flex items-center gap-2.5">
          <Link href="/" className="-m-1 flex items-center gap-2.5 whitespace-nowrap rounded-md p-1 text-sm font-medium tracking-[-0.01em] text-fg max-[374px]:text-[13px]">
            <Logo className="size-5 shrink-0" />
            Ayush Sharma
          </Link>
          <SeasonGuest className="size-5 shrink-0" />
        </div>
        <div className="flex items-center gap-0.5">
          {children && (
            <nav aria-label="Primary" className="flex items-center gap-0.5">
              {children}
            </nav>
          )}
          <ThemeButton />
        </div>
      </div>
      <span aria-hidden className="season-lights" />
    </Row>
  );
}
