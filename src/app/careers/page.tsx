import MediaPanel from '@/components/MediaPanel';
import InnerHero from "@/components/inner/InnerHero";
import Navigation from "@/components/Navigation";
import Footer from "@/components/Footer";
import CareersList from "@/components/CareersList";
import CareersMarquee from "@/components/CareersMarquee";
import type { Metadata } from 'next';
import { seoMetadata } from '@/lib/seo';
import { getLocale } from '@/lib/locale-server';

export async function generateMetadata(): Promise<Metadata> {
    const arabic = await getLocale() === 'ar';
    return seoMetadata({
        title: arabic ? 'الوظائف في يللوستاك | ابنِ ما هو قادم' : 'Careers at YelloStack | Build what comes next',
        description: arabic
            ? 'انضم إلى يللوستاك وساهم بفضولك وخبرتك وأفكارك في ابتكار تجارب رقمية تربط بين الناس والأعمال.'
            : 'Bring your curiosity, craft and ideas to YelloStack. Explore opportunities to create digital experiences that connect people and business.',
        path: '/careers',
    });
}

export default function CareersPage() {
    return (
        <>
            <Navigation solid />
            <main className="flex flex-col min-h-screen bg-black">
                <InnerHero title="Build what comes next." eyebrow="Careers at Yellostack" intro="Bring your curiosity, craft and ideas. Help us create digital experiences that connect people and business." />

                <CareersMarquee />
                <div className="px-[5%]"><MediaPanel topic="team" film/></div>

                <div className="max-w-7xl mx-auto w-full">
                    <CareersList />
                </div>
            </main>
            <Footer />
        </>
    );
}
