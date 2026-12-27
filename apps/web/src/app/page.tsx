import { ArrowRight, Braces, Calculator, BookOpen, Compass, Target, TrendingUp } from 'lucide-react';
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
  return <>
    <section id="placements" className="placement-band">
      <div className="wrap">
        <div>
          <p className="eyebrow">Placement opportunities</p>
          <h2>Campus placements</h2>
          <Link className="more" href="/announcements">Read placement notices <ArrowRight/></Link>
        </div>
        <div className="upcoming">
          <h3>Coming soon</h3>
          <p>Current drive details and flyers</p>
          <p>Year-wise placement records and reports</p>
        </div>
      </div>
    </section>
    <section className="section wrap resources">
      <p className="eyebrow">Training &amp; skill development</p>
      <h2>Build your skills</h2>
      <div className="features">
        <Link id="technical" href="/training">
          <div className="photo"><Image src="/images/coding.webp" alt="" fill sizes="(max-width: 760px) 95vw, 48vw"/></div>
          <h3>Technical Training <ArrowRight/></h3>
          <p>Explore programming and engineering workshops. Select Technical on the training page.</p>
        </Link>
        <Link id="non-technical" href="/training">
          <div className="photo"><Image src="/images/seminar.webp" alt="" fill sizes="(max-width: 760px) 95vw, 38vw"/></div>
          <h3>Non-Technical Training <ArrowRight/></h3>
          <p>For aptitude, soft skills and communication, select Non-Technical on the training page.</p>
        </Link>
      </div>
    </section>
    <section className="pathways">
      <div className="wrap">
        <div id="internships">
          <div className="photo"><Image src="/images/team.webp" fill sizes="(max-width:760px) 94vw, 34vw" alt="Illustrative workplace collaboration"/></div>
          <div>
            <p className="eyebrow">Industry experience</p>
            <h2>Internship / OJT</h2>
            <p>Internships and on-the-job training give students a chance to apply classroom learning in a workplace.</p>
            <p className="pending">Coming soon · Company information and year-wise records</p>
          </div>
        </div>
        <div id="education">
          <div className="photo"><Image src="/images/graduate.webp" fill sizes="(max-width:760px) 94vw, 34vw" alt="Illustrative graduation photograph"/></div>
          <div>
            <p className="eyebrow">Further study</p>
            <h2>Higher Education</h2>
            <p>Explore study options and guidance for planning your next qualification.</p>
            <Link className="more" href="/higher-education">Browse education resources <ArrowRight/></Link>
          </div>
        </div>
      </div>
    </section>
    <section className="wrap section practice" id="assessments">
      <p className="eyebrow">Self-assessment</p>
      <h2>Test your skills</h2>
      <div className="platforms">
        <div><Calculator/><div><h3>Krishna Platform</h3><p>Online Aptitude</p><strong>Coming soon</strong></div></div>
        <div><Braces/><div><h3>Aryan Platform</h3><p>Online Technical Programming</p><strong>Coming soon</strong></div></div>
      </div>
    </section>
    <section className="community" id="community">
      <div className="wrap">
        <h2>Alumni &amp; success stories</h2><span>Coming soon</span>
        <h2>Events &amp; gallery</h2><span>Coming soon</span>
      </div>
    </section>
  </>;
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
        <section id="about" className="wrap section about">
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
