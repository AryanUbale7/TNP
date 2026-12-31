import Image from 'next/image';
import styles from './SectionHero.module.css';

interface SectionHeroProps {
  title: string;
  description?: string;
  photo: string;
}

export function SectionHero({ title, description, photo }: SectionHeroProps) {
  return (
    <header className={styles.hero}>
      <div className={styles.photo}>
        <Image src={`/images/${photo}.webp`} alt="" fill priority sizes="(max-width: 760px) 80vw, 64vw"/>
      </div>
      <div className={styles.inner}>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
        <a className={styles.credit} href="/images/SOURCES.md">Illustrative photo</a>
      </div>
    </header>
  );
}
