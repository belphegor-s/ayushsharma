'use client';
import { useProjects } from '@/components/projects/ProjectsHost';

/* Opens a project's detail dialog. It is a real link to the project's address, so it can be
   copied, opened in a new tab, and still lands on the card without JavaScript. The card
   around it, and this link's label, are server-rendered; only the handler ships. */
export default function ProjectTrigger({ slug, children, ...props }) {
  const { show, prefetch } = useProjects();

  const onClick = (e) => {
    // A modified click is asking for a new tab or window, which the browser does itself.
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    show(slug);
  };

  return (
    <a href={`#${slug}`} aria-haspopup="dialog" data-sound="none" onClick={onClick} onPointerEnter={prefetch} onFocus={prefetch} {...props}>
      {children}
    </a>
  );
}
