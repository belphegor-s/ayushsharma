import Image from 'next/image';
import { ArrowUpRight, ChevronRight, FileText, Mail } from 'lucide-react';
import { RiGithubFill, RiLinkedinBoxFill, RiMailFill, RiTwitterXFill } from 'react-icons/ri';
import { siteConfig } from '@/lib/site';
import { signature } from '@/lib/fonts';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import Projects from '@/components/Projects';
import SkylineSection from '@/components/skyline/SkylineSection';
import DialogHost from '@/components/home/DialogHost';
import DialogTrigger from '@/components/home/DialogTrigger';
import CopyEmail from '@/components/home/CopyEmail';
import LocalTime from '@/components/home/LocalTime';
import SayName from '@/components/home/SayName';
import { BOSS_URL } from '@/components/home/boss';
import { Label, Row, Spacer, buttonClass, navItemClass } from '@/components/ui/frame';

/* The page renders on the server. Only the dialog host and its triggers are client
   components, so none of the markup below, and none of the icon sets it draws from,
   costs the visitor a byte of JavaScript. */

const LINKS = [
  { label: 'GitHub', value: siteConfig.author.github, href: siteConfig.social.github, icon: RiGithubFill },
  { label: 'LinkedIn', value: siteConfig.author.linkedin, href: siteConfig.social.linkedin, icon: RiLinkedinBoxFill },
  { label: 'X', value: siteConfig.author.twitter, href: siteConfig.social.twitter, icon: RiTwitterXFill },
];

export default function Home({ projects, contributions }) {
  return (
    <DialogHost>
      <SiteHeader>
        <a href="#work" className={`${navItemClass} max-sm:hidden`}>
          Work
        </a>
        <DialogTrigger dialog="resume" className={`${navItemClass} max-[419px]:hidden`}>
          Resume
        </DialogTrigger>
        <DialogTrigger dialog="contact" className={navItemClass}>
          Contact
        </DialogTrigger>
      </SiteHeader>

      <main id="main" tabIndex={-1} className="outline-none">
        <Hero />
        <Links />
        <Spacer />

        <Row id="work">
          <div className="flex items-end justify-between gap-6 px-5 py-8 sm:px-6 sm:py-10">
            <div>
              <Label as="p">Selected work</Label>
              <h2 className="mt-2.5 text-xl font-semibold tracking-tight text-fg sm:text-2xl">A few things I have shipped.</h2>
            </div>
            <Label className="tabular-nums">{String(projects.length).padStart(2, '0')}</Label>
          </div>
        </Row>
        <Row>
          <Projects projects={projects} />
        </Row>
        <Spacer />
        {contributions && (
          <>
            <SkylineSection contributions={contributions} />
            <Spacer />
          </>
        )}
      </main>

      <SiteFooter />
    </DialogHost>
  );
}

function Hero() {
  return (
    <Row>
      <div className="relative grid items-center gap-7 px-5 pb-10 pt-8 sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-10 sm:px-6 sm:pb-12 sm:pt-14 lg:pt-16">
        <div aria-hidden className="grid-texture pointer-events-none absolute inset-0 max-sm:hidden" />
        <Portrait />
        <div className="relative">
          <Label as="p" className="reveal">
            {siteConfig.tagline}
          </Label>
          {/* Shrinks to the name, so the line below ends exactly where the signature does. */}
          <div className="relative w-fit">
            <h1 className={`${signature.className} mt-3 text-[2.6rem] font-bold leading-[1.15] text-fg sm:text-6xl lg:text-[4.25rem]`}>
              {/* The wipe cover sits on this span rather than the heading so it is exactly as
                  wide as the name, and never reaches the rails or the line above. */}
              <span className="sign">
                Ayush Sharma
                {/* Dot caps the exit stroke of the final "a" (Dancing Script Bold: tip ≈ 0.034em past the advance,
                    0.164em above baseline, rising up-right), nudged along the stroke with a small gap from the tip,
                    like an "i" dot sits off its stem. */}
                <a href="/matrix" aria-hidden tabIndex={-1} className="relative bottom-[0.21em] ml-[0.03em] inline-block size-[0.085em] rounded-full bg-red-500 transition-transform duration-300 hover:scale-150" />
              </span>
            </h1>
            {/* Out of the flow, so the line below still ends where the name does. */}
            <div className="reveal absolute left-full top-0 ml-2 mt-3 flex h-[3rem] items-center sm:ml-3 sm:h-[4.3rem] lg:h-[4.9rem]" style={{ '--delay': '650ms' }}>
              <SayName src="/assets/ayush-sharma.mp3" />
            </div>
            {/* The pronouns sit where the signature line trails off, and arrive as it finishes drawing.
                The row is 1px tall so the text centers on the line without pushing the bio down. */}
            <div className="mt-2 flex h-px items-center gap-2.5">
              <span aria-hidden className="draw-line dash-line block h-px flex-1" />
              <span className="reveal font-mono text-[11px] leading-none tracking-[0.06em] text-subtle" style={{ '--delay': '750ms' }}>
                {siteConfig.author.pronouns}
              </span>
            </div>
          </div>
          <p className="reveal mt-5 max-w-md text-[15px] leading-relaxed text-muted sm:text-base" style={{ '--delay': '80ms' }}>
            {siteConfig.bio}
          </p>
          <LocalTime className="reveal mt-4" style={{ '--delay': '100ms' }} />
          <div className="reveal mt-6 flex flex-wrap items-center gap-2" style={{ '--delay': '120ms' }}>
            <DialogTrigger dialog="contact" className={buttonClass.primary}>
              <Mail size={15} strokeWidth={1.75} aria-hidden />
              Get in touch
            </DialogTrigger>
            <DialogTrigger dialog="resume" className={buttonClass.secondary}>
              <FileText size={15} strokeWidth={1.75} aria-hidden />
              Resume
            </DialogTrigger>
            {/* Playful pill, deliberately unlike the two buttons: at rest just Leo's face inside an orbiting
                comet ring, tilting his head now and then (see .leo-orbit). On hover/focus the face rolls a full turn while the label unrolls beside it (it opens in place).
                The label animates 0fr -> 1fr grid columns so it can expand to its natural width; its padding
                lives on an inner span because padding on the collapsing item would stop the track reaching 0. */}
            <DialogTrigger
              dialog="boss"
              aria-haspopup="dialog"
              className="group inline-flex h-10 cursor-pointer items-center rounded-full border border-line-strong bg-surface p-[2px] text-[13px] text-muted shadow-[0_0_14px_-1px_color-mix(in_oklab,var(--fg)_30%,transparent)] transition-[color,border-color,box-shadow] duration-300 hover:text-fg hover:shadow-[0_0_20px_0_color-mix(in_oklab,var(--fg)_42%,transparent)] focus-visible:shadow-[0_0_20px_0_color-mix(in_oklab,var(--fg)_42%,transparent)] sm:ml-1"
            >
              <span className="leo-orbit size-[34px] shrink-0">
                <span className="relative block size-full overflow-hidden rounded-full bg-surface-2 transition-[rotate] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:rotate-360 group-focus-visible:rotate-360 motion-reduce:transition-none">
                  <span className="leo-tilt absolute inset-0 block">
                    <Image
                      src={BOSS_URL}
                      alt=""
                      fill
                      sizes="64px"
                      className="origin-[54%_32%] scale-[1.6] object-cover object-[50%_20%]"
                      draggable={false}
                    />
                  </span>
                </span>
              </span>
              <span className="grid grid-cols-[0fr] transition-[grid-template-columns] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:grid-cols-[1fr] group-focus-visible:grid-cols-[1fr] motion-reduce:transition-none">
                <span className="min-w-0 overflow-hidden opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100">
                  <span className="flex items-center gap-1.5 whitespace-nowrap pl-2 pr-1.5">
                    Meet the boss
                    <ChevronRight size={14} strokeWidth={1.75} className="shrink-0 text-subtle transition group-hover:translate-x-0.5 group-hover:text-fg" aria-hidden />
                  </span>
                </span>
              </span>
            </DialogTrigger>
          </div>
        </div>
      </div>
    </Row>
  );
}

function Portrait() {
  return (
    <div className="reveal relative justify-self-start sm:order-last sm:mr-2 lg:mr-8" style={{ '--delay': '80ms' }}>
      <div className="rounded-full border border-line bg-bg p-1">
        <div className="relative size-20 overflow-hidden rounded-full bg-surface-2 sm:size-32 lg:size-36">
          {/* One sketch for each theme. Lazy, so only the visible one is fetched. */}
          {[
            ['light', 'dark:hidden'],
            ['dark', 'hidden dark:block'],
          ].map(([theme, visibility]) => (
            <Image
              key={theme}
              src={`/assets/ayush-portrait-${theme}.webp`}
              alt="Portrait of Ayush Sharma"
              fill
              quality={90}
              sizes="(min-width: 1024px) 144px, (min-width: 640px) 128px, 80px"
              className={`select-none object-cover ${visibility}`}
              draggable={false}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

const tileClass = 'group flex h-full flex-col justify-between gap-6 p-4 transition-colors hover:bg-surface focus-visible:-outline-offset-2 sm:px-6 sm:py-5';

function Links() {
  return (
    <Row>
      <ul className="grid grid-cols-2 gap-px bg-line sm:grid-cols-4">
        {LINKS.map(({ label, value, href, icon: Icon }) => (
          <li key={label} className="bg-bg">
            <a href={href} target="_blank" rel="noopener noreferrer" className={tileClass}>
              <span className="flex items-center justify-between">
                <Icon aria-hidden className="size-4 text-fg" />
                <ArrowUpRight size={14} strokeWidth={1.75} aria-hidden className="text-subtle transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-fg" />
              </span>
              <span className="block min-w-0">
                <span className="block text-[13px] font-medium text-fg">{label}</span>
                <span className="mt-0.5 block truncate text-xs text-muted">{value}</span>
              </span>
            </a>
          </li>
        ))}
        <li className="relative bg-bg">
          <CopyEmail email={siteConfig.author.email} icon={<RiMailFill aria-hidden className="size-4 text-fg" />} className={tileClass} />
        </li>
      </ul>
    </Row>
  );
}
