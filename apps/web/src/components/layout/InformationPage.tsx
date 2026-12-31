import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { SectionHero } from './SectionHero';

interface InformationProps {
  title: string;
  introduction: string;
  photo: string;
  topics: [string, string][];
  action: [string, string];
}

export function InformationPage({ title, introduction, photo, topics, action }: InformationProps) {
  return <>
    <Navbar/>
    <main className="uni home">
      <SectionHero title={title} description={introduction} photo={photo}/>
      <div className="wrap py-10">
        <dl className="grid gap-x-10 gap-y-5 border-y border-slate-200 py-5 md:grid-cols-2">
          {topics.map(([name, detail]) => <div key={name}>
            <dt className="font-semibold text-[#123b60]">{name}</dt>
            <dd className="mt-1 text-sm leading-relaxed text-slate-600">{detail}</dd>
          </div>)}
        </dl>
        <Link href={action[1]} className="more mt-5">{action[0]} <ArrowRight aria-hidden="true"/></Link>
      </div>
    </main>
    <Footer/>
  </>;
}
