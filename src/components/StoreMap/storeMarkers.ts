import stores from '@/data/storeInfo';
import { getPathname } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';
import styles from './StoreMap.module.css';

export const storeLocations = stores.flatMap(({ location, use_name, true_name }) =>
  location ? [{ ...location, slug: use_name, name: true_name }] : []
).sort((a, b) => b.latitude - a.latitude);

export function createStoreLabel(store: typeof storeLocations[number], locale: Locale) {
  const anchor = document.createElement('a');
  anchor.href = getPathname({ locale, href: `/${store.slug}` });
  anchor.className = styles.pin;
  anchor.textContent = store.name;
  const leader = document.createElement('span');
  leader.className = styles.leader;
  leader.setAttribute('aria-hidden', 'true');
  const dot = document.createElement('span');
  dot.className = styles.dot;
  leader.append(dot);
  anchor.append(leader);
  return { store, anchor, leader };
}

// Offset colliding labels in screen pixels while their dots stay on the coordinates.
export function placeStoreLabels(
  labels: ReturnType<typeof createStoreLabel>[],
  width: number,
  project: (store: typeof storeLocations[number]) => { x: number; y: number },
) {
  const placed: { left: number; right: number; bottom: number }[] = [];
  const points = labels.map(label => ({ label, point: project(label.store) }))
    .sort((a, b) => a.point.y - b.point.y);
  for (const { label: { anchor, leader }, point: { x, y } } of points) {
    const toRight = x <= width / 2;
    const left = toRight ? x + 12 : x - 12 - anchor.offsetWidth;
    const right = left + anchor.offsetWidth;
    let top = y - anchor.offsetHeight / 2;
    for (const other of placed) {
      if (left < other.right + 4 && right > other.left - 4) top = Math.max(top, other.bottom + 4);
    }
    placed.push({ left, right, bottom: top + anchor.offsetHeight });
    const offset = top + anchor.offsetHeight / 2 - y;
    anchor.dataset.side = toRight ? 'right' : 'left';
    anchor.style.top = `${offset}px`;
    leader.style.height = `${offset}px`;
  }
}
