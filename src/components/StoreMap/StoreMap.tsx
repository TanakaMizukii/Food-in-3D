'use client';

import Image from 'next/image';
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import stores from '@/data/storeInfo';
import { Link } from '@/i18n/navigation';
import styles from './StoreMap.module.css';

function getMapLayout() {
  const points = stores.flatMap(({ use_name: slug, true_name: name, location }) => {
    if (!location) return [];

    // XYZ tiles use Web Mercator coordinates normalized to a unit square.
    const latitude = location.latitude * Math.PI / 180;
    return [{
      slug,
      name,
      x: (location.longitude + 180) / 360,
      y: (1 - Math.asinh(Math.tan(latitude)) / Math.PI) / 2,
    }];
  });
  if (!points.length) return null;

  const xs = points.map((point) => point.x);
  const ys = points.map((point) => point.y);
  const west = Math.min(...xs);
  const east = Math.max(...xs);
  const north = Math.min(...ys);
  const south = Math.max(...ys);
  // Fit all points with room around the edges, even for a single restaurant.
  const span = Math.max((east - west) / 0.76, (south - north) / 0.72, 2 ** -16);
  const left = (west + east - span) / 2;
  const top = (north + south - span) / 2;
  const zoom = Math.max(5, Math.min(18, Math.round(Math.log2(2 / span))));
  const tilesPerSide = 2 ** zoom;
  const tileSize = 100 / (tilesPerSide * span);
  const tiles = [];
  for (let y = Math.floor(top * tilesPerSide); y < (top + span) * tilesPerSide; y++) {
    for (let x = Math.floor(left * tilesPerSide); x < (left + span) * tilesPerSide; x++) {
      tiles.push({
        url: `https://cyberjapandata.gsi.go.jp/xyz/pale/${zoom}/${x}/${y}.png`,
        left: (x / tilesPerSide - left) / span * 100,
        top: (y / tilesPerSide - top) / span * 100,
      });
    }
  }

  // Space the labels vertically while keeping the dots at the exact coordinates.
  const ordered = points.sort((a, b) => a.y - b.y);
  const gap = Math.min(18, 76 / Math.max(ordered.length - 1, 1));
  let previous = -gap;
  const markers = ordered.map((point, index) => {
    const x = (point.x - left) / span * 100;
    const y = (point.y - top) / span * 100;
    const lastAvailable = 88 - (ordered.length - index - 1) * gap;
    const labelY = Math.min(lastAvailable, Math.max(12, y, previous + gap));
    previous = labelY;
    return { ...point, x, y, labelY };
  });
  return { tiles, tileSize, markers };
}

const layout = getMapLayout();

export default function StoreMap() {
  const t = useTranslations('home');
  const [tileFailed, setTileFailed] = useState(false);
  if (!layout) return <p>{t('mapUnavailable')}</p>;

  return (
    <>
      <div className={styles.map}>
        <div aria-hidden="true" className={styles.tiles}>
          {layout.tiles.map((tile) => (
            <Image key={tile.url} src={tile.url} alt="" width={256} height={256}
              unoptimized loading="eager" onError={() => setTileFailed(true)}
              style={{ left: `${tile.left}%`, top: `${tile.top}%`, width: `${layout.tileSize}%`, height: `${layout.tileSize}%` }} />
          ))}
        </div>
        {layout.markers.map((marker) => (
          <Link key={marker.slug} href={`/${marker.slug}`} prefetch={false}
            className={`${styles.pin} ${marker.x <= 50 ? styles.toRight : styles.toLeft}`}
            style={{ left: `${marker.x}%`, top: `${marker.labelY}%` }}>
            <span aria-hidden="true" className={styles.leader} style={{
              height: `${Math.abs(marker.y - marker.labelY)}cqw`,
              [marker.y < marker.labelY ? 'bottom' : 'top']: '50%',
            }}>
              <span className={styles.dot} style={{ top: marker.y < marker.labelY ? 0 : '100%' }} />
            </span>
            {marker.name}
          </Link>
        ))}
        <a className={styles.credit} href="https://maps.gsi.go.jp/development/ichiran.html">
          {t('mapAttribution')}
        </a>
      </div>
      {tileFailed && <p role="status" className={styles.notice}>{t('mapUnavailable')}</p>}
    </>
  );
}
