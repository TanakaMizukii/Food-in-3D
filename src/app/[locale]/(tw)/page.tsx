'use client';

import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { HiOutlineArrowNarrowRight } from 'react-icons/hi';
import LanguageSelector from '@/components/Common/LanguageSelector';
import StoreMap from '@/components/StoreMap/StoreMap';
import stores from '@/data/storeInfo';
import { Link } from '@/i18n/navigation';
import { getThumbSrc } from '@/lib/thumbSrc';
import styles from './home.module.css';

export default function Home() {
  const t = useTranslations('home');

  return (
    <main className={styles.home}>
      <div className={styles.content}>
        <header className={styles.header}>
          <div>
            <h1>{t('title')}</h1>
            <p>{t('description')}</p>
          </div>
          <LanguageSelector />
        </header>

        <div className={styles.explore}>
          <section id="store-map" aria-labelledby="map-title">
            <h2 id="map-title">{t('mapTitle')}</h2>
            <p className={styles.hint}>{t('selectStore')}</p>
            <StoreMap />
          </section>
          <nav className={styles.directory} aria-labelledby="store-list-title">
            <h2 id="store-list-title">{t('storeList')}</h2>
            <ul>
              {stores.map((store) => {
                const logo = getThumbSrc(store.use_name, 'logo');
                return (
                  <li key={store.use_name}>
                    <Link href={`/${store.use_name}`} prefetch={false} className={styles.storeLink}>
                      {logo && <Image src={logo} alt="" width={42} height={42} className={styles.logo} />}
                      <span>{store.true_name}</span>
                      <HiOutlineArrowNarrowRight aria-hidden="true" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>
      </div>
    </main>
  );
}
