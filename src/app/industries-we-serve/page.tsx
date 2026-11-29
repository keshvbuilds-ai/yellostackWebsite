import type {Metadata} from 'next';
import Navigation from '@/components/Navigation';
import Footer from '@/components/Footer';
import Industries from '@/components/industries/Industries';
import { seoMetadata } from '@/lib/seo';
import { getLocale } from '@/lib/locale-server';
export async function generateMetadata():Promise<Metadata>{const arabic=await getLocale()==='ar';return seoMetadata({title:arabic?'القطاعات التي نخدمها | يللوستاك':'Industries we serve | YelloStack',description:arabic?'اكتشف حلول يللوستاك الرقمية للرعاية الصحية والطاقة والتجزئة والخدمات اللوجستية والسفر والبناء والتصنيع والتعليم والخدمات العامة.':'Explore YelloStack digital solutions for healthcare, energy, retail, logistics, travel, construction, manufacturing, education and public services.',path:'/industries-we-serve'});}
export default function IndustriesPage(){return <><Navigation solid/><main><Industries/></main><Footer/></>;}
