import type { MetadataRoute } from 'next';
import { appCategories, workProjects, workSections } from '@/content/work-catalogue';
import { getSiteContent } from '@/lib/cms/server';
import { canonicalUrl } from '@/lib/seo';

// CMS publications must appear without requiring a rebuild. Never infer lastmod from publish dates.
export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const content = await getSiteContent();
  const paths = new Set<string>(['/', '/blog', '/careers', '/industries-we-serve']);

  for (const page of content.pages) paths.add(`/${page.slug}`);
  for (const post of content.posts) paths.add(`/blog/${post.slug}`);

  const projects = workProjects(content);
  const sections = workSections(content);
  for (const section of sections) {
    const serviceProjects = projects.filter(project => project.service === section.service);
    // Empty work sections remain reachable in the UI, but do not create thin indexable listings.
    if (!serviceProjects.length) continue;
    paths.add(`/portfolio/projects/${section.slug}`);
    if (section.slug === 'mobile-apps') {
      for (const category of appCategories) {
        if (serviceProjects.some(project => project.category === category.slug)) {
          paths.add(`/portfolio/projects/${section.slug}/${category.slug}`);
        }
      }
      for (const project of serviceProjects) {
        if (project.title.trim() && project.description.trim() && project.image.trim()) {
          paths.add(`/portfolio/projects/${section.slug}/app/${encodeURIComponent(project.id)}`);
        }
      }
    }
  }

  return [...paths]
    .sort((a, b) => a.localeCompare(b))
    .map(path => ({ url: canonicalUrl(path) }));
}
