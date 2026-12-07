'use client';

import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useEffect, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { HiOutlineMinus, HiOutlinePlus, HiOutlineViewfinderCircle } from 'react-icons/hi2';
import { createStoreLabel, placeStoreLabels, storeLocations } from './storeMarkers';
import type { Locale } from '@/i18n/routing';
import styles from './StoreMap.module.css';

const minZoom = 9;
const maxZoom = 18;
const viewKey = 'food-in-3d:store-map-view';
const bounds = L.latLngBounds(storeLocations.map(s => L.latLng(s.latitude, s.longitude)));

function showStores(map: L.Map) {
  if (bounds.isValid()) {
    const size = map.getSize();
    map.fitBounds(bounds, {
      paddingTopLeft: [Math.min(72, size.x / 6), Math.min(110, size.y / 3)],
      paddingBottomRight: [Math.min(72, size.x / 6), Math.min(100, size.y / 4)],
      maxZoom: 16,
      animate: false,
    });
  }
}

function restoreView(map: L.Map) {
  try {
    const view = JSON.parse(sessionStorage.getItem(viewKey) ?? 'null');
    if (view && Number.isFinite(view.lat) && Math.abs(view.lat) <= 85 &&
        Number.isFinite(view.lng) && Math.abs(view.lng) <= 180 &&
        Number.isInteger(view.zoom) && view.zoom >= minZoom && view.zoom <= maxZoom) {
      map.setView([view.lat, view.lng], view.zoom);
      return;
    }
  } catch { /* The map also works when browser storage is unavailable. */ }
  showStores(map);
}

export default function LeafletStoreMap() {
  const t = useTranslations('home');
  const locale = useLocale() as Locale;
  const canvas = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const [zoom, setZoom] = useState<number | null>(null);
  const [tileFailed, setTileFailed] = useState(false);

  useEffect(() => {
    if (!canvas.current || !bounds.isValid()) return;
    const map = L.map(canvas.current, { minZoom, maxZoom, zoomControl: false, attributionControl: false });
    mapRef.current = map;
    restoreView(map);

    const tiles = L.tileLayer('https://cyberjapandata.gsi.go.jp/xyz/pale/{z}/{x}/{y}.png', {
      minZoom, maxZoom, noWrap: true,
    });
    let failed = false;
    tiles.on('loading', () => { failed = false; });
    tiles.on('tileerror', () => { failed = true; });
    tiles.on('load', () => setTileFailed(failed));
    tiles.addTo(map);

    const markers = storeLocations.map(store => {
      const label = createStoreLabel(store, locale);
      const { anchor } = label;
      const point = L.latLng(store.latitude, store.longitude);
      L.DomEvent.disableClickPropagation(anchor);
      anchor.addEventListener('focus', () => {
        if (!map.getBounds().contains(point)) map.panTo(point, { animate: false });
      });
      L.marker(point, {
        keyboard: false,
        icon: L.divIcon({ className: styles.marker, html: anchor, iconSize: [0, 0], iconAnchor: [0, 0] }),
      }).addTo(map);
      return label;
    });

    function saveView() {
      const { lat, lng } = map.getCenter().wrap();
      const level = map.getZoom();
      setZoom(level);
      try {
        sessionStorage.setItem(viewKey, JSON.stringify({ lat, lng, zoom: level }));
      } catch { /* Private browsing may disable storage. */ }
      placeStoreLabels(markers, map.getSize().x, s => map.latLngToContainerPoint([s.latitude, s.longitude]));
    }
    saveView();
    map.on('moveend resize', saveView);
    const observer = new ResizeObserver(() => map.invalidateSize());
    observer.observe(canvas.current);
    return () => {
      observer.disconnect();
      map.off('moveend resize', saveView);
      map.remove();
      mapRef.current = null;
    };
  }, [locale]);

  return (
    <>
      <div ref={canvas} className={styles.canvas} role="region" aria-label={t('mapTitle')}
        aria-describedby="map-keyboard-hint" />
      <span className={styles.srOnly} id="map-keyboard-hint">{t('mapKeyboard')}</span>
      <div className={styles.controls}>
        <span className={styles.modeStatus} role="status">{t('flatMap')}</span>
        <button type="button" title={t('showAllStores')} aria-label={t('showAllStores')}
          onClick={() => { if (mapRef.current) showStores(mapRef.current); }}>
          <HiOutlineViewfinderCircle />
        </button>
        <div className={styles.zoom}>
          <button type="button" title={t('zoomIn')} aria-label={t('zoomIn')} disabled={zoom === null || zoom >= maxZoom}
            onClick={() => mapRef.current?.zoomIn()}><HiOutlinePlus /></button>
          <button type="button" title={t('zoomOut')} aria-label={t('zoomOut')} disabled={zoom === null || zoom <= minZoom}
            onClick={() => mapRef.current?.zoomOut()}><HiOutlineMinus /></button>
        </div>
      </div>
      <a className={styles.credit} href="https://maps.gsi.go.jp/development/ichiran.html">{t('mapAttribution')}</a>
      {(tileFailed || !bounds.isValid()) && <p role="status" className={styles.notice}>{t('mapUnavailable')}</p>}
    </>
  );
}
