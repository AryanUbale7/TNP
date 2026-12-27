import { ArrowRight, BookOpen, Compass, Target, TrendingUp } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import { AnnouncementTicker } from '@/components/announcements/AnnouncementTicker';
import { Footer } from '@/components/layout/Footer';
import { Navbar, PortalActions } from '@/components/layout/Navbar';

const journey = [
  [Compass,'Explore','Identify the subjects and problems that interest you.'],
  [BookOpen,'Learn','Build technical skills through workshops and projects.'],
  [Target,'Prepare','Practise explaining your work and answering interview questions.'],
  [TrendingUp,'Grow','Use feedback to refine your goals and plan your next step.'],
] as const;

function CareerResources() {
  return <section className="resources section">
    <div className="wrap">
      <p className="eyebrow">Student resources</p>
      <h2>Explore career resources</h2>
      <div className="features">
        <Link href="/training">
          <div className="photo"><Image src="/images/coding.webp" alt="" fill sizes="(max-width: 760px) 95vw, 48vw"/></div>
          <h3>Training &amp; Skill Development <ArrowRight/></h3>
          <p>Find technical workshops, seminars and preparation materials.</p>
        </Link>
        <Link href="/higher-education">
          <div className="photo"><Image src="/images/graduate.webp" alt="" fill sizes="(max-width: 760px) 95vw, 36vw"/></div>
          <h3>Higher Education <ArrowRight/></h3>
          <p>Explore guidance for further study.</p>
        </Link>
      </div>
      <div className="directory">
        {[
          ['team','Department Structure','/department-structure'],
          ['notes','Rules & Regulations','/rules'],
          ['seminar','Announcements','/announcements']
        ].map(([photo,title,url])=><Link key={url} href={url}>
          <Image src={'/images/'+photo+'.webp'} width={90} height={64} alt=""/>{title}<ArrowRight/>
        </Link>)}
      </div>
    </div>
  </section>;
}

export default function HomePage() {
  return <>
    <a className="sr-only focus:not-sr-only" href="#content">Skip to main content</a>
    <Navbar>
      <main className="uni home" id="content">
        <section className="hero">
          <div className="wrap">
            <div className="intro">
              <p className="eyebrow">SLRTCE Careers</p>
              <h1>Empowering Talent. <em>Building Careers.</em></h1>
              <p>Explore training resources, career guidance and placement information through the SLRTCE Training &amp; Placement Portal.</p>
              <div className="hero-links">
                <Link className="uni-btn" href="/training">Explore Training <ArrowRight/></Link>
                <Link className="more" href="/announcements">View Announcements <ArrowRight/></Link>
              </div>
            </div>
            <figure className="photo">
              <Image src="/images/students.webp" alt="Illustrative photograph of students gathered around a table" fill priority quality={88} sizes="(max-width: 760px) 100vw, 54vw"/>
              <figcaption>Illustrative photography</figcaption>
            </figure>
          </div>
        </section>
        <AnnouncementTicker/>
        <section className="wrap section about">
          <div className="photo"><Image src="/images/interview.webp" alt="Illustrative interview discussion" fill sizes="(max-width: 760px) 95vw, 45vw"/></div>
          <div>
            <p className="eyebrow">About the department</p>
            <h2>Supporting students beyond the classroom.</h2>
            <p>The Training &amp; Placement Cell brings training opportunities, placement notices and guidance for further study together in one place.</p>
            <p>Meet the team and find out who to contact in your department.</p>
            <Link href="/department-structure" className="more">Department Structure <ArrowRight/></Link>
          </div>
        </section>
        <CareerResources/>
        <section className="wrap section journey">
          <h2>Your career journey</h2>
          <ol>{journey.map(([Icon,title,copy])=><li key={title}>
            <Icon aria-hidden="true"/><h3>{title}</h3><p>{copy}</p>
          </li>)}</ol>
        </section>
        <section className="portal"><div className="wrap">
          <div><h2>Ready to take the next step?</h2><p>Sign in to manage your profile and catch up on placement notices.</p></div>
          <PortalActions/>
        </div></section>
        <aside className="credit">Stock photographs are illustrative and do not depict SLRTCE students, staff or events. <a href="/images/SOURCES.md">Photo credits</a></aside>
      </main>
    </Navbar>
    <Footer/>
  </>;
}
