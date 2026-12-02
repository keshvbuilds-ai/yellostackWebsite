import {notFound} from 'next/navigation';
import Navigation from '@/components/Navigation';
import Footer from '@/components/Footer';
import ProjectCollection from '@/components/work/ProjectCollection';
import AppProject from '@/components/work/AppProject';
import {appCategories,workServices,workSections,workProjects} from '@/content/work-catalogue';
import {getSiteContent} from '@/lib/cms/server';
import { seoMetadata } from '@/lib/seo';
import { getLocale } from '@/lib/locale-server';
import { translate } from '@/lib/i18n';
type Props={params:Promise<{collection:string[]}>};
async function resolve(parts:string[]){
 const [collection,category,id]=parts;
 const section=workSections(await getSiteContent()).find(s=>s.slug===collection);
 if(!section)notFound();
 if(collection==='mobile-apps'&&category==='app'&&parts.length===3){const project=workProjects(await getSiteContent()).find(p=>p.id===id&&p.service===workServices[1].service);if(!project)notFound();return {collection,project,section};}
 if(parts.length>2||(category&&(collection!=='mobile-apps'||!appCategories.some(c=>c.slug===category))))notFound();
 return {collection,category,section};
}
export async function generateMetadata({params}:Props){
 const parts=(await params).collection;
 const result=await resolve(parts);
 const path=`/portfolio/projects/${parts.join('/')}`;
 const locale=await getLocale();
 const content=await getSiteContent();
 if(result.project){
  const title=translate(result.project.title,locale,content.copy);
  const source=(result.project.shortDescription||result.project.description||'').trim();
  const description=source.length>=30?translate(source,locale,content.copy):(locale==='ar'?`${title}. اكتشف تجربة التطبيق وتفاصيل المشروع من يللوستاك.`:`${title}. Explore the application experience and project details from YelloStack.`);
  return seoMetadata({title:locale==='ar'?`${title} | تطبيق يللوستاك`:`${title} app | YelloStack`,description,path,image:result.project.image||'/logoyelostack.png',type:'article'});
 }
 const category=appCategories.find(c=>c.slug===result.category);
 const categoryTitle=category?translate(category.title,locale,content.copy):undefined;
 const projects=workProjects(content).filter(project=>project.service===result.section.service&&(!result.category||project.category===result.category));
 const title=category?(locale==='ar'?`${categoryTitle} | تطبيقات يللوستاك`:`${categoryTitle} apps | YelloStack`):(locale==='ar'?`مشاريع ${result.section.title} | يللوستاك`:`${result.section.title} projects | YelloStack`);
 const description=category?(locale==='ar'?`تطبيقات ${categoryTitle}. ${result.section.description}`:`${categoryTitle} applications. ${result.section.description}`):result.section.description;
 return seoMetadata({title,description,path,index:projects.length>0});
}
export default async function Page({params}:Props){const result=await resolve((await params).collection);return <><Navigation solid/>{result.project?<AppProject id={result.project.id}/>:<ProjectCollection collection={result.collection} category={result.category}/>}<Footer/></>;}
