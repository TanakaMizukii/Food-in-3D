import { useParams } from 'next/navigation';
import type { Locale } from '@/i18n/routing';

export function useStoreRoute() {
    return useParams<{ locale: Locale; store: string }>();
}
