import { absoluteUrl, siteConfig } from '@/lib/site';
import previews from '@/lib/previews.json';

export default function sitemap() {
  const base = siteConfig.url;
  const now = new Date();
  const images = Object.values(previews).map((shot) => absoluteUrl(shot.light.src));

  const staticEntries = [
    { url: `${base}/`, lastModified: now, changeFrequency: 'monthly', priority: 1.0, images },
    { url: `${base}/privacy`, lastModified: now, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${base}/terms`, lastModified: now, changeFrequency: 'yearly', priority: 0.3 },
  ];

  return [...staticEntries];
}
