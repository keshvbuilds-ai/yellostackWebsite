import type { Metadata } from 'next';

/** The public hostname selected for canonical URLs. Hosting must redirect apex to www. */
export const SITE_ORIGIN = 'https://www.yellostack.com';

/** Canonical URLs deliberately discard query/hash state and normalize trailing slashes. */
export function canonicalUrl(path: string): string {
  const pathname = `/${path}`.split(/[?#]/, 1)[0].replace(/\/{2,}/g, '/').replace(/\/$/, '') || '/';
  if (pathname === '/') return SITE_ORIGIN;
  return new URL(pathname, SITE_ORIGIN).toString();
}

type SeoMetadataInput = {
  title: string;
  description: string;
  path: string;
  image?: string;
  index?: boolean;
  type?: 'website' | 'article';
};

/** Consistent server-rendered metadata for canonical public routes. */
export function seoMetadata({ title, description, path, image = '/logoyelostack.png', index = true, type = 'website' }: SeoMetadataInput): Metadata {
  const url = canonicalUrl(path);
  const imageUrl = new URL(image, SITE_ORIGIN).toString();
  return {
    title,
    description,
    alternates: index ? { canonical: url } : undefined,
    robots: index ? { index: true, follow: true } : { index: false, follow: true },
    openGraph: {
      type,
      siteName: 'YelloStack',
      title,
      description,
      url,
      images: [{ url: imageUrl, alt: 'YelloStack' }],
    },
    twitter: { card: 'summary_large_image', title, description, images: [imageUrl] },
  };
}
