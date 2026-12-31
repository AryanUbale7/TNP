import { Images, Info } from 'lucide-react';
import { AlumniCarousel } from './AlumniCarousel';
import { placeholders } from './profiles';
import styles from './alumni.module.css';

export function AlumniShowcase() {
  return <>
    <section id="community" className={styles.showcase} aria-labelledby="alumni-title">
      <div className="wrap">
        <h2 id="alumni-title">Meet Our Distinguished Alumni</h2>
        <p className={styles.lead}>Celebrating the professional journeys and career achievements of our graduates.</p>
        <p className={styles.notice}><Info aria-hidden="true"/>Verified alumni profiles will be available soon.</p>
        <AlumniCarousel profiles={placeholders}/>
      </div>
    </section>
    <section id="events-gallery" className={styles.gallery} aria-labelledby="events-title">
      <div className="wrap">
        <h2 id="events-title">Events Gallery</h2>
        <p className={styles.galleryNote}>Official event photos will be added here once they’re available.</p>
        <ul className={styles.galleryGrid} aria-label="Event photo placeholders">
          {['Training workshops', 'Placement drives', 'Seminars and talks'].map(category => (
            <li key={category}>
              <div className={styles.galleryPlaceholder} aria-hidden="true">
                <Images/>
              </div>
              <span>{category}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  </>;
}
