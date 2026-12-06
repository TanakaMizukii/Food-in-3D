import { useSyncExternalStore } from 'react';
import { getMobileOS, type MobileOS } from './detectOS';

// The device OS remains the same for the lifetime of the page.
const subscribe = () => () => {};
const getServerSnapshot = () => null;

export function useMobileOS(): MobileOS | null {
    return useSyncExternalStore<MobileOS | null>(subscribe, getMobileOS, getServerSnapshot);
}
