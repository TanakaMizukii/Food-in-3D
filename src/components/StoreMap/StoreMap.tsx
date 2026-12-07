'use client';

import dynamic from 'next/dynamic';
import { useState } from 'react';

const MapboxStoreMap = dynamic(() => import('./MapboxStoreMap'), { ssr: false });
const LeafletStoreMap = dynamic(() => import('./LeafletStoreMap'), { ssr: false });
const token = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN?.trim();

export default function StoreMap() {
  const [unavailable, setUnavailable] = useState(false);
  if (unavailable || !token?.startsWith('pk.')) {
    return <LeafletStoreMap />;
  }
  return <MapboxStoreMap token={token} onUnavailable={setUnavailable} />;
}
