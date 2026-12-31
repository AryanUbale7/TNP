import { AlumniShowcase } from '@/components/alumni/AlumniShowcase';
import { Footer } from '@/components/layout/Footer';
import { Navbar } from '@/components/layout/Navbar';
import { SectionHero } from '@/components/layout/SectionHero';

export const metadata = { title: 'Alumni & Gallery | SLRTCE' };

export default function Page() {
  return <>
    <Navbar/>
    <main className="uni home">
      <SectionHero title="Alumni &amp; Gallery" description="Explore the SLRTCE alumni showcase and the Training &amp; Placement Cell’s events gallery." photo="students"/>
      <AlumniShowcase/>
    </main>
    <Footer/>
  </>;
}
