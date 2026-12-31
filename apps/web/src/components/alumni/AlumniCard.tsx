import Image from 'next/image';
import type { AlumniProfile } from './profiles';
import styles from './alumni.module.css';

export function AlumniCard({ profile, index }: { profile: AlumniProfile; index: number }) {
  return (
    <article className={styles.card}>
      {profile.placeholder && <small>Placeholder {String(index + 1).padStart(2, '0')}</small>}
      <div className={styles.portrait}>
        {profile.portrait ? (
          <Image src={profile.portrait} fill sizes="120px" alt={profile.name}/>
        ) : (
          <svg aria-hidden="true" viewBox="0 0 120 160">
            <circle cx="60" cy="58" r="29"/>
            <path d="M0 160v-8c0-34 27-55 60-55s60 21 60 55v8Z"/>
          </svg>
        )}
      </div>
      <h3>{profile.name}</h3>
      <p>{profile.designation}</p>
      <strong>
        {profile.companyLogo && <Image src={profile.companyLogo} alt="" width={24} height={24}/>}
        {profile.company}
      </strong>
      <footer>Batch: {profile.batch}</footer>
    </article>
  );
}
