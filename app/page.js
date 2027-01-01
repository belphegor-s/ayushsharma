import Home from '@/components/Home';
import { getContributions, getRepo } from '@/lib/github';
import { projects } from '@/lib/projects';
import { absoluteUrl, siteConfig } from '@/lib/site';
import previews from '@/lib/previews.json';

export const revalidate = 86400;

/* The projects as structured data: the detail copy otherwise only exists once a
   dialog is open. Authorship points at the Person node in app/layout.js. */
const projectsJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  '@id': `${siteConfig.url}/#projects`,
  name: `Projects by ${siteConfig.author.name}`,
  numberOfItems: projects.length,
  itemListElement: projects.map((project, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    item: {
      '@type': project.store ? 'SoftwareApplication' : 'WebApplication',
      name: project.name,
      url: project.url,
      description: project.description,
      applicationCategory: project.category,
      keywords: project.tags.join(', '),
      ...(project.store && { installUrl: project.store, operatingSystem: 'Chrome' }),
      ...(previews[project.slug] && { image: absoluteUrl(previews[project.slug].light.src) }),
      author: { '@id': `${siteConfig.url}/#person` },
    },
  })),
};

export default async function Page() {
  const [contributions, ...stats] = await Promise.all([getContributions(siteConfig.author.github), ...projects.map((p) => p.repo && getRepo(p.repo))]);
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(projectsJsonLd) }} />
      <Home projects={projects.map((p, i) => ({ ...p, stats: stats[i] }))} contributions={contributions} />
    </>
  );
}
