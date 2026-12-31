'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import posthog from '@/lib/posthog';

/* The project detail dialog, and the framer-motion it animates with, load the first
   time a card is about to be opened. Until then the grid is plain server-rendered HTML. */
const loadDialog = () => import('@/components/projects/ProjectDialog');
const ProjectDialog = dynamic(loadDialog);

const ProjectsContext = createContext(null);

export function useProjects() {
  const value = useContext(ProjectsContext);
  if (!value) throw new Error('useProjects must be used inside <ProjectsHost>');
  return value;
}

/* Every project has an address, /#slug, and the dialog follows it: a shared link opens the
   project, Back closes it and Forward opens it again. */
export default function ProjectsHost({ projects, children }) {
  // `selected` outlives `open` so the dialog keeps its content while animating out.
  const [selected, setSelected] = useState(null);
  const [open, setOpen] = useState(false);
  // The slug on screen, readable the moment it changes rather than on the next render.
  const current = useRef(null);
  const prefetched = useRef(false);

  const prefetch = useCallback(() => {
    if (prefetched.current) return;
    prefetched.current = true;
    loadDialog();
  }, []);

  const reveal = useCallback((project) => {
    if (current.current === project.slug) return;
    current.current = project.slug;
    setSelected(project);
    setOpen(true);
    posthog.capture('opened_project', { project: project.name });
  }, []);

  const show = useCallback(
    (slug) => {
      const project = projects.find((p) => p.slug === slug);
      if (!project) return;
      // The marker tells close() that the entry behind this one is the page without the dialog.
      if (window.location.hash !== `#${slug}`) window.history.pushState({ projectDialog: true }, '', `#${slug}`);
      reveal(project);
    },
    [projects, reveal]
  );

  const close = useCallback(() => {
    // Going back is asynchronous, so a second Escape must not go back twice.
    if (!current.current) return;
    current.current = null;
    setOpen(false);
    if (window.history.state?.projectDialog) window.history.back();
    else window.history.replaceState(null, '', window.location.pathname + window.location.search);
  }, []);

  useEffect(() => {
    const sync = () => {
      const project = projects.find((p) => window.location.hash === `#${p.slug}`);
      if (!project) {
        current.current = null;
        setOpen(false);
        return;
      }
      // Arriving by link, nothing has focus yet. Start from the card, so closing returns there.
      if (document.activeElement === document.body) document.getElementById(project.slug)?.querySelector('a')?.focus({ preventScroll: true });
      reveal(project);
    };

    sync();
    window.addEventListener('popstate', sync);
    window.addEventListener('hashchange', sync);
    return () => {
      window.removeEventListener('popstate', sync);
      window.removeEventListener('hashchange', sync);
    };
  }, [projects, reveal]);

  const value = useMemo(() => ({ show, prefetch }), [show, prefetch]);

  return (
    <ProjectsContext.Provider value={value}>
      {children}
      {selected && <ProjectDialog project={selected} open={open} onClose={close} />}
    </ProjectsContext.Provider>
  );
}
