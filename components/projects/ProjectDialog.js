'use client';
import { ArrowUpRight, Box, Check, Clapperboard, Code2, Globe, Link2, MessagesSquare, PanelRight, ScanText, Webhook } from 'lucide-react';
import { RiChromeFill, RiGithubFill } from 'react-icons/ri';
import posthog from '@/lib/posthog';
import Modal, { ModalHeader } from '@/components/ui/Modal';
import { Label, buttonClass, textLinkClass } from '@/components/ui/frame';
import Preview, { hasPreview } from '@/components/projects/Preview';
import { chipClass } from '@/components/projects/styles';

const ICONS = { transcoder: Clapperboard, pluck: Globe, huddle: MessagesSquare, copyable: ScanText, 'pluck-chrome': PanelRight, knox: Code2, shrt: Link2, webhooks: Webhook };

export default function ProjectDialog({ project, open, onClose }) {
  return (
    <Modal open={open} onClose={onClose} labelledBy="project-title" className="max-w-2xl">
      <ProjectDetail project={project} onClose={onClose} />
    </Modal>
  );
}

function ProjectDetail({ project, onClose }) {
  const Icon = ICONS[project.slug] || Box;
  const { stats } = project;
  const github = project.repo && `https://github.com/${project.repo}`;

  const facts = [
    { label: 'Live', value: project.domain, href: project.url },
    github && { label: 'Source', value: project.repo.split('/')[1], href: github },
    project.store && { label: 'Install', value: 'Chrome Web Store', href: project.store },
  ].filter(Boolean);
  if (stats?.language && stats?.updated) {
    facts.push({ label: 'Language', value: stats.language }, { label: 'Updated', value: stats.updated });
  }
  const repoMeta = [stats?.license && `${stats.license} license`, stats?.stars > 0 && `${stats.stars} ${stats.stars === 1 ? 'star' : 'stars'}`].filter(Boolean);

  return (
    <>
      <ModalHeader onClose={onClose}>
        <Label>Project {project.index}</Label>
      </ModalHeader>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {hasPreview(project.slug) && (
          <div className="hatch border-b border-line px-5 pt-5 sm:px-6 sm:pt-6">
            <a
              href={project.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Open ${project.domain} in a new tab`}
              onClick={() => posthog.capture('clicked_project', { project: project.name, from: 'preview' })}
              className="group relative block focus-visible:outline-offset-4"
            >
              <Preview
                project={project}
                sizes="(min-width: 672px) 622px, calc(100vw - 66px)"
                className="rounded-b-none border-b-0 shadow-[0_-8px_32px_-16px_rgba(0,0,0,0.18)]"
                imageClassName="origin-top transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.015] motion-reduce:transition-none"
              />
              <span className="pointer-events-none absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-md bg-fg px-2 py-1 text-xs font-medium text-bg opacity-0 shadow-lg transition-[opacity,transform] duration-200 translate-y-1 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100">
                Open {project.domain}
                <ArrowUpRight size={13} strokeWidth={2} aria-hidden />
              </span>
            </a>
          </div>
        )}
        <div className="px-5 py-5 sm:px-6 sm:py-6">
          <div className="flex items-center gap-3.5">
            <span className="grid size-10 shrink-0 place-items-center rounded-lg border border-line bg-surface text-fg">
              <Icon size={18} strokeWidth={1.5} aria-hidden />
            </span>
            <div className="min-w-0">
              <h2 id="project-title" className="text-lg font-semibold tracking-tight text-fg">
                {project.name}
              </h2>
              <p className="text-[13px] text-muted">{project.category}</p>
            </div>
          </div>
          <p className="mt-5 text-sm leading-relaxed text-muted">{project.description}</p>
        </div>

        <dl className="grid grid-cols-2 gap-px border-y border-line bg-line">
          {facts.map(({ label, value, href }) => (
            <div key={label} className="min-w-0 bg-bg px-5 py-3.5 sm:px-6">
              <Label as="dt">{label}</Label>
              <dd className="mt-1.5 truncate text-sm text-fg">
                {href ? (
                  <a href={href} target="_blank" rel="noopener noreferrer" className={textLinkClass}>
                    {value}
                  </a>
                ) : (
                  value
                )}
              </dd>
            </div>
          ))}
        </dl>

        <div className="px-5 py-5 sm:px-6">
          <Label as="h3">Highlights</Label>
          <ul className="mt-3.5 grid gap-x-6 gap-y-2.5 sm:grid-cols-2">
            {project.highlights.map((item) => (
              <li key={item} className="flex gap-2.5 text-[13px] leading-snug text-fg">
                <Check size={15} strokeWidth={2} className="mt-px shrink-0 text-subtle" aria-hidden />
                {item}
              </li>
            ))}
          </ul>
        </div>

        <div className="border-t border-line px-5 py-5 sm:px-6">
          <Label as="h3">Stack</Label>
          <ul className="mt-3.5 flex flex-wrap gap-1.5">
            {project.stack.map((item) => (
              <li key={item} className={chipClass}>
                {item}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="flex shrink-0 flex-col gap-3 border-t border-line p-3 sm:flex-row sm:items-center sm:justify-between sm:pl-6">
        {repoMeta.length > 0 ? <Label className="max-sm:hidden">{repoMeta.join(' · ')}</Label> : <span className="max-sm:hidden" />}
        <div className="flex gap-2">
          {github && (
            <a href={github} target="_blank" rel="noopener noreferrer" className={`${buttonClass.secondary} ${project.store ? 'max-sm:hidden' : 'max-sm:flex-1'}`}>
              <RiGithubFill size={16} aria-hidden />
              Source
            </a>
          )}
          <a
            href={project.url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => posthog.capture('clicked_project', { project: project.name })}
            className={`${project.store ? buttonClass.secondary : buttonClass.primary} max-sm:flex-1`}
          >
            Visit site
            <ArrowUpRight size={15} strokeWidth={1.75} aria-hidden />
          </a>
          {project.store && (
            <a
              href={project.store}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => posthog.capture('clicked_project', { project: project.name, from: 'store' })}
              className={`${buttonClass.primary} max-sm:flex-1`}
            >
              <RiChromeFill size={15} aria-hidden />
              Add to Chrome
            </a>
          )}
        </div>
      </div>
    </>
  );
}
