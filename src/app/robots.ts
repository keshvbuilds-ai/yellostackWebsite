import type { MetadataRoute } from 'next';
import { SITE_ORIGIN } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export default function robots(): MetadataRoute.Robots {
  const deploymentEnvironments = [process.env.DEPLOYMENT_ENV, process.env.VERCEL_ENV]
    .map(value => value?.trim().toLowerCase())
    .filter((value): value is string => Boolean(value));
  const publicProduction = process.env.NODE_ENV === 'production'
    && deploymentEnvironments.every(value => value === 'production');

  if (!publicProduction) {
    return { rules: { userAgent: '*', disallow: '/' } };
  }
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/admin', '/api/'] },
    sitemap: `${SITE_ORIGIN}/sitemap.xml`,
  };
}
