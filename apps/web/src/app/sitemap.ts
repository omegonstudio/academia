import type { MetadataRoute } from 'next';
import { listPublishedBlogSlugs } from '@/lib/public-blog';
import {
  listPublishedOnlineCourseSlugs,
  publicRoutes,
  site,
} from '@/lib/site';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticEntries: MetadataRoute.Sitemap = publicRoutes.map((route) => ({
    url: `${site.url}${route.path === '/' ? '' : route.path}`,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));

  const [courseSlugs, blogSlugs] = await Promise.all([
    listPublishedOnlineCourseSlugs(),
    listPublishedBlogSlugs(),
  ]);

  const courseEntries: MetadataRoute.Sitemap = courseSlugs.map((slug) => ({
    url: `${site.url}/cursos/${encodeURIComponent(slug)}`,
    changeFrequency: 'weekly',
    priority: 0.7,
  }));

  // Only published posts — drafts never appear here.
  const blogEntries: MetadataRoute.Sitemap = blogSlugs.map((slug) => ({
    url: `${site.url}/blog/${encodeURIComponent(slug)}`,
    changeFrequency: 'weekly',
    priority: 0.65,
  }));

  return [...staticEntries, ...courseEntries, ...blogEntries];
}
