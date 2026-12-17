'use client';

import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { useEffect, useRef, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { HiOutlineMinus, HiOutlinePlus, HiOutlineViewfinderCircle } from 'react-icons/hi2';
import type { Locale } from '@/i18n/routing';
import { createStoreLabel, placeStoreLabels, storeLocations } from './storeMarkers';
import styles from './StoreMap.module.css';

const viewKey = 'food-in-3d:mapbox-view';
const minZoom = 5;
const maxZoom = 20;
type Camera = { center: [number, number]; zoom: number; pitch: number; bearing: number };

function getCamera(map: mapboxgl.Map): Camera {
  return { center: map.getCenter().wrap().toArray(), zoom: map.getZoom(), pitch: map.getPitch(), bearing: map.getBearing() };
}

function validCamera(value: unknown): value is Camera {
  if (!value || typeof value !== 'object') return false;
  const { center, zoom, pitch, bearing } = value as Camera;
  return Array.isArray(center) && center.length === 2 && center.every(Number.isFinite) &&
    Math.abs(center[0]) <= 180 && Math.abs(center[1]) <= 85 && Number.isFinite(zoom) && zoom >= minZoom && zoom <= maxZoom &&
    Number.isFinite(pitch) && pitch >= 0 && pitch <= 65 && Number.isFinite(bearing);
}

const bounds = storeLocations.reduce((box, store) => box.extend([store.longitude, store.latitude]), new mapboxgl.LngLatBounds());
const tilt = { zoom: 16.5, pitch: 55, bearing: -18 };
const firstStore = storeLocations.find(store => store.slug === 'denden') ?? storeLocations[0];
// Without a saved view, the map opens in 3D on でんでん.
const firstCamera: Camera | undefined = firstStore && { center: [firstStore.longitude, firstStore.latitude], ...tilt };

function showStores(map: mapboxgl.Map) {
  if (bounds.isEmpty()) return;
  const { clientWidth: w, clientHeight: h } = map.getContainer();
  const side = Math.min(100, Math.floor(w / 5));
  map.fitBounds(bounds, {
    padding: { top: Math.min(126, h / 4), bottom: Math.min(106, h / 4), left: side, right: side },
    maxZoom: 16, pitch: 0, bearing: 0, duration: 0, retainPadding: false,
  });
}

export default function MapboxStoreMap({ token, onUnavailable }: {
  token: string; onUnavailable: (value: boolean) => void;
}) {
  const container = useRef<HTMLDivElement>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const flat = useRef<Camera | null>(null);
  const [ready, setReady] = useState(false);
  const [tilted, setTilted] = useState(false);
  const [zoom, setZoom] = useState(0);
  const locale = useLocale() as Locale;
  const t = useTranslations('home');

  useEffect(() => {
    if (!container.current) return;
    let saved: Camera | undefined;
    try {
      const view = JSON.parse(sessionStorage.getItem(viewKey) ?? 'null');
      if (validCamera(view?.camera)) saved = view.camera;
      flat.current = validCamera(view?.flat) ? view.flat : null;
    } catch { /* Storage is optional. */ }

    const initial = saved ?? firstCamera;
    let map: mapboxgl.Map;
    try {
      map = new mapboxgl.Map({
        container: container.current, accessToken: token, style: 'mapbox://styles/mapbox/standard',
        config: { basemap: { theme: 'faded', lightPreset: 'day', showPointOfInterestLabels: false, show3dObjects: (initial?.pitch ?? 0) > 0 } },
        language: locale === 'zh' ? 'zh-Hans' : locale, projection: 'mercator',
        center: bounds.isEmpty() ? [137.97, 36.24] : bounds.getCenter(), zoom: 13,
        minZoom, maxZoom, maxPitch: 65, ...initial,
      });
    } catch {
      onUnavailable(true);
      return;
    }
    mapRef.current = map;
    if (!initial) showStores(map);
    const labels = storeLocations.map(store => {
      const label = createStoreLabel(store, locale);
      const el = document.createElement('div');
      el.setAttribute('role', 'presentation');
      el.append(label.anchor);
      new mapboxgl.Marker({ element: el, occludedOpacity: 1 })
        .setLngLat([store.longitude, store.latitude]).addTo(map);
      label.anchor.addEventListener('focus', () => {
        if (!map.getBounds()?.contains([store.longitude, store.latitude])) {
          map.panTo([store.longitude, store.latitude], { duration: 0 });
        }
      });
      return label;
    });
    function positionLabels() {
      placeStoreLabels(labels, map.getContainer().clientWidth, s => map.project([s.longitude, s.latitude]));
    }
    let styleReady = false;
    let objectsVisible = (initial?.pitch ?? 0) > 0;
    function saveView() {
      const camera = getCamera(map);
      const isTilted = camera.pitch > 0.5;
      setTilted(isTilted);
      setZoom(camera.zoom);
      if (styleReady && objectsVisible !== isTilted) {
        objectsVisible = isTilted;
        map.setConfigProperty('basemap', 'show3dObjects', isTilted);
      }
      try {
        sessionStorage.setItem(viewKey, JSON.stringify({ camera, flat: flat.current }));
      } catch { /* The map remains usable when storage is disabled. */ }
      positionLabels();
    }
    // A failed style request can leave an empty interactive canvas.
    const timeout = window.setTimeout(() => { if (!styleReady) onUnavailable(true); }, 30000);
    map.on('style.load', () => {
      styleReady = true;
      window.clearTimeout(timeout);
      setReady(true);
      saveView();
    });
    map.on('error', ({ error }) => {
      const status = (error as Error & { status?: number }).status;
      if (!styleReady || status === 401 || status === 403) onUnavailable(true);
    });
    map.on('moveend', saveView);
    map.on('resize', positionLabels);
    positionLabels();
    const observer = new ResizeObserver(() => map.resize());
    observer.observe(map.getContainer());
    return () => {
      window.clearTimeout(timeout);
      observer.disconnect();
      map.remove();
      mapRef.current = null;
    };
  }, [token, locale, onUnavailable]);

  function toggleMode() {
    const map = mapRef.current;
    if (!map || !ready) return;
    const camera = getCamera(map);
    const duration = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 550;
    if (camera.pitch > 0.5) {
      map.easeTo({ ...(flat.current ?? camera), pitch: 0, duration });
    } else {
      flat.current = camera;
      let center = camera.center;
      if (camera.zoom < 15 && storeLocations.length) {
        const origin = map.getCenter();
        const distance = (s: typeof storeLocations[number]) => origin.distanceTo(new mapboxgl.LngLat(s.longitude, s.latitude));
        const nearest = storeLocations.reduce((best, s) => distance(s) < distance(best) ? s : best);
        center = [nearest.longitude, nearest.latitude];
      }
      map.easeTo({ center, zoom: Math.max(camera.zoom, tilt.zoom), pitch: tilt.pitch, bearing: camera.bearing || tilt.bearing, duration });
    }
  }

  return <>
    <div ref={container} className={styles.canvas} role="region" aria-label={t('mapTitle')} />
    <div className={styles.controls}>
      <button type="button" className={styles.modeToggle} aria-pressed={tilted} aria-label={t('mode3d')}
        title={t('mode3d')} disabled={!ready} onClick={toggleMode}>3D</button>
      <button type="button" aria-label={t('showAllStores')} title={t('showAllStores')} disabled={!ready}
        onClick={() => { if (mapRef.current) showStores(mapRef.current); }}><HiOutlineViewfinderCircle /></button>
      <div className={styles.zoom}>
        <button type="button" aria-label={t('zoomIn')} title={t('zoomIn')} disabled={!ready || zoom >= maxZoom}
          onClick={() => mapRef.current?.zoomIn()}><HiOutlinePlus /></button>
        <button type="button" aria-label={t('zoomOut')} title={t('zoomOut')} disabled={!ready || zoom <= minZoom}
          onClick={() => mapRef.current?.zoomOut()}><HiOutlineMinus /></button>
      </div>
    </div>
  </>;
}
