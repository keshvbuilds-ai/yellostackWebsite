import type { Metadata } from 'next';
import HomeExperience from './HomeExperience';
import { seoMetadata } from '@/lib/seo';
import { getLocale } from '@/lib/locale-server';

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const title = locale === 'ar'
    ? 'يللوستاك | منتجات رقمية وخدمات تقنية في السعودية'
    : 'YelloStack | Digital products and technology services in Saudi Arabia';
  const description = locale === 'ar'
    ? 'نساعد الشركات على بناء منتجات رقمية وحلول تقنية عملية تشمل البرمجيات والذكاء الاصطناعي وتطبيقات الجوال.'
    : 'Build practical digital products with YelloStack, a Saudi technology company delivering software, AI, mobile applications and connected digital experiences.';
  return seoMetadata({ title, description, path: '/' });
}

export default function HomePage() {
  return <HomeExperience />;
}
