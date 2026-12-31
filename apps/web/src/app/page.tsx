import { AlumniShowcase } from '@/components/alumni/AlumniShowcase';
import { ArrowRight, Bell, BriefcaseBusiness, GraduationCap, CodeXml } from 'lucide-react';
import { Recruiters } from '@/components/Recruiters';
import Image from 'next/image';
import Link from 'next/link';
import { Footer } from '@/components/layout/Footer';
import { HeroPortalLink, Navbar, PortalActions } from '@/components/layout/Navbar';

const careerStages = [
  { title: 'Explore', photo: 'students', description: 'Look at roles that match the subjects and projects you enjoy.' },
  { title: 'Learn', photo: 'notes', description: 'Pick a training programme and put what you learn into practice on a project.' },
  { title: 'Prepare', photo: 'interview', description: 'Update your résumé and practise explaining one of your projects in an interview.' },
  { title: 'Grow', photo: 'team', description: 'Use feedback from interviews and internships to decide what to work on next.' },
];
function CareerResources() {
  return <>
    <section id="placements" className="placement-band">
      <div className="wrap">
        <div>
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
      <h2>Training &amp; Skill Development</h2>
      <div className="features">
        <Link id="technical" href="/training/technical">
          <div className="photo"><Image src="/images/coding.webp" alt="" fill sizes="(max-width: 760px) 95vw, 48vw"/></div>
          <h3>Technical Training <ArrowRight/></h3>
          <p>Explore programming and engineering workshops.</p>
        </Link>
        <Link id="non-technical" href="/training/non-technical">
          <div className="photo"><Image src="/images/seminar.webp" alt="" fill sizes="(max-width: 760px) 95vw, 38vw"/></div>
          <h3>Non-Technical Training <ArrowRight/></h3>
          <p>Explore aptitude, soft skills and communication programs.</p>
        </Link>
      </div>
    </section>
    <section className="pathways">
      <div className="wrap">
        <div id="internships">
          <div className="photo"><Image src="/images/team.webp" fill sizes="(max-width:760px) 94vw, 34vw" alt="Illustrative workplace collaboration"/></div>
          <div>
            <h2>Internship / OJT</h2>
            <p>Internships and on-the-job training give students a chance to apply classroom learning in a workplace.</p>
            <p className="pending">Coming soon · Company information and year-wise records</p>
          </div>
        </div>
        <div id="education">
          <div className="photo"><Image src="/images/graduate.webp" fill sizes="(max-width:760px) 94vw, 34vw" alt="Illustrative graduation photograph"/></div>
          <div>
            <h2>Higher Education</h2>
            <p>Explore study options and guidance for planning your next qualification.</p>
            <Link className="more" href="/higher-education">Browse education resources <ArrowRight/></Link>
          </div>
        </div>
      </div>
    </section>
    <AlumniShowcase/>
  </>;
}

export default function HomePage() {
  return <>
    <a className="sr-only focus:not-sr-only" href="#content">Skip to main content</a>
    <Navbar>
      <main className="uni home" id="content">
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero-photo">
            <Image src="/images/career-hero.webp" alt="Illustrative photograph of a student group collaborating around a laptop" fill priority sizes="100vw"/>
          </div>
          <a className="hero-photo-credit" href="/images/SOURCES.md">Illustrative photo</a>
          <div className="wrap hero-copy">
            <h1 id="hero-title">Empowering Talent. Building Careers.</h1>
            <p>Training, placements and internships at SLRTCE.</p>
            <div className="hero-links">
              <Link className="uni-btn" href="/announcements">Placement Notices <ArrowRight aria-hidden="true"/></Link>
              <HeroPortalLink/>
            </div>
          </div>
        </section>
        <nav className="quick wrap" aria-label="Quick access">
          <Link href="/placements"><BriefcaseBusiness/>Placements</Link>
          <Link href="/training"><GraduationCap/>Training &amp; Skills</Link>
          <Link href="/test-your-skills"><CodeXml/><span>Test Your Skills<small>Coming soon</small></span></Link>
          <Link href="/announcements"><Bell/>Latest Updates</Link>
        </nav>
        <Recruiters />
        <section id="about" className="wrap section about">
          <div className="photo"><Image src="/images/interview.webp" alt="Illustrative interview discussion" fill sizes="(max-width: 760px) 95vw, 45vw"/></div>
          <div>
            <h2>About the Training &amp; Placement Cell</h2>
            <p>The Training &amp; Placement Cell brings training opportunities, placement notices and guidance for further study together in one place.</p>
            <p>Meet the team and find out who to contact in your department.</p>
            <Link href="/department-structure" className="more">Department Structure <ArrowRight/></Link>
          </div>
        </section>
        <CareerResources/>
        <section className="wrap section career-journey" aria-labelledby="career-journey-title">
          <div className="journey-heading">
            <h2 id="career-journey-title">Your career journey</h2>
            <a href="/images/SOURCES.md">Illustrative photos</a>
          </div>
          <ol>
            {careerStages.map(({ title, photo, description }, index) => (
              <li key={title}>
                <div className="journey-photo">
                  <Image src={`/images/${photo}.webp`} alt="" fill
                    sizes={index === 0 ? '(max-width: 760px) 92vw, 48vw' : '(max-width: 440px) 30vw, 200px'}/>
                </div>
                <div className="journey-copy">
                  <h3>{title}</h3>
                  <p>{description}</p>
                </div>
              </li>
            ))}
          </ol>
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
