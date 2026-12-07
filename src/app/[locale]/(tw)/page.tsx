'use client';

import dynamic from 'next/dynamic';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { HiOutlineArrowNarrowRight, HiOutlineMenuAlt2 } from 'react-icons/hi';
import LanguageSelector from '@/components/Common/LanguageSelector';
import stores from '@/data/storeInfo';
import { Link } from '@/i18n/navigation';
import { getThumbSrc } from '@/lib/thumbSrc';
import styles from './home.module.css';

// Leaflet measures the browser viewport and needs a real DOM.
const StoreMap = dynamic(() => import('@/components/StoreMap/StoreMap'), { ssr: false });

export default function Home() {
  const t = useTranslations('home');

  return (
    <main id="store-map" className={styles.home}>
      <StoreMap />
      <header className={styles.header}>
        <div className={styles.heading}>
          <h1>{t('mapTitle')}</h1>
          <p>{t('selectStore')}</p>
        </div>
        <div className={styles.language}><LanguageSelector /></div>
      </header>
      <details className={styles.directory}>
        <summary><HiOutlineMenuAlt2 aria-hidden="true" />{t('storeList')}</summary>
        <nav aria-label={t('storeList')}>
          <ul>
            {stores.map((store) => {
              const logo = getThumbSrc(store.use_name, 'logo');
              return (
                <li key={store.use_name}>
                  <Link href={`/${store.use_name}`} prefetch={false} className={styles.storeLink}>
                    {logo && <Image src={logo} alt="" width={36} height={36} className={styles.logo} />}
                    <span>{store.true_name}</span>
                    <HiOutlineArrowNarrowRight aria-hidden="true" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </details>
    </main>
  );
}
