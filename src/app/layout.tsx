import PageJumpControls from '@/components/PageJumpControls';
import ScrollTextGradient from '@/components/animations/ScrollTextGradient';
import SmoothScroll from '@/components/SmoothScroll';
import PremiumCursor from '@/components/animations/PremiumCursor';
import { getLocalizedContent, getLocale } from '@/lib/locale-server';
import SiteReveals from '@/components/animations/SiteReveals';
import './locale.css';
import { ContentProvider } from '@/components/cms/ContentProvider';
import type { Metadata } from "next";
import { SITE_ORIGIN } from '@/lib/seo';
import localFont from "next/font/local";
import "./globals.css";
import "./media.css";
import "./refinements.css";

const cairo = localFont({src:"../../public/fonts/cairo-variable.ttf",weight:"200 1000",variable:"--font-cairo",display:"swap"});

const geistSans = localFont({
  src: [
    { path: "../../public/fonts/geist-regular.ttf", weight: "400" },
    { path: "../../public/fonts/geist-medium.ttf", weight: "500" },
    { path: "../../public/fonts/geist-semibold.ttf", weight: "600" },
    { path: "../../public/fonts/geist-bold.ttf", weight: "700" },
  ],
  variable: "--font-geist-sans",
  display: "swap",
});

const geistMono = localFont({
  src: "../../public/fonts/geist-mono.ttf",
  variable: "--font-geist-mono",
  display: "swap",
});

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_ORIGIN),
  title: { default: 'YelloStack | Digital products and technology services in Saudi Arabia', template: '%s' },
  description: 'Build practical digital products with YelloStack, a Saudi technology company delivering software, AI, mobile applications and connected digital experiences.',
  openGraph: { type: 'website', siteName: 'YelloStack', images: [{ url: '/logoyelostack.png', alt: 'YelloStack' }] },
  twitter: { card: 'summary_large_image', images: ['/logoyelostack.png'] },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const content = await getLocalizedContent();
  const locale=await getLocale();
  return (
    <html lang={locale} dir={locale==='ar'?'rtl':'ltr'} className={`${geistSans.variable} ${geistMono.variable} ${cairo.variable} antialiased`}>
      <body id="top" className="bg-black text-white selection:bg-yello selection:text-black">
        <ContentProvider content={content} locale={locale}><SmoothScroll><SiteReveals/><ScrollTextGradient/><PremiumCursor/>{children}<PageJumpControls/></SmoothScroll></ContentProvider>
      </body>
    </html>
  );
}
