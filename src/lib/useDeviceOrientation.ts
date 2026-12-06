'use client';
import { useRef, useEffect, useState } from 'react';

export type OrientationDelta = {
    deltaBeta: number;   // 前後傾き差分（度）
    deltaGamma: number;  // 左右傾き差分（度）
};

export type UseDeviceOrientationReturn = {
    /** アニメーションループから再レンダーなしに読めるref */
    orientationRef: React.RefObject<OrientationDelta>;
    /** センサーあり・権限済みの場合 true */
    isSupported: boolean;
};

// TypeScript の DOM 型に requestPermission が含まれないため追加して拡張
type DeviceOrientationEventStatic = typeof DeviceOrientationEvent & {
    // ?にするのはAndroidやPCには存在しないから
    requestPermission?: () => Promise<'granted' | 'denied'>;
};

const SESSION_KEY = 'imu_permission';

/**
 * StoreStartPanel のスタートボタン onClick から呼ぶ。
 * iOS 13+ は OS の権限ダイアログを出し、結果を sessionStorage に保存する。
 * Android / その他は即座に 'granted' を保存して返る。
 * ユーザージェスチャー（click イベント）の中から呼ぶこと。
 */
export async function requestIMUPermission(): Promise<void> {
    if (typeof window === 'undefined' || !window.DeviceOrientationEvent) return;

    const orientation = window.DeviceOrientationEvent as DeviceOrientationEventStatic;
    try {
        const result = await orientation.requestPermission?.() ?? 'granted';
        if (result === 'granted') {
            sessionStorage.setItem(SESSION_KEY, 'granted');
        } else {
            sessionStorage.removeItem(SESSION_KEY);
        }
    } catch (err) {
        console.warn('[IMU] Could not enable device orientation:', err);
    }
}

/**
 * 3DViewerの animation ループ内で端末傾きを読むためのフック。
 * StoreStartPanel で requestIMUPermission() を先に呼んでおくことを前提とする。
 */
export function useDeviceOrientation(): UseDeviceOrientationReturn {
    // アニメーションループが読む hot-path ref（再レンダーを起こさない）
    const orientationRef = useRef<OrientationDelta>({ deltaBeta: 0, deltaGamma: 0 });

    const [isSupported, setIsSupported] = useState(false);

    useEffect(() => {
        const orientation = window.DeviceOrientationEvent as DeviceOrientationEventStatic | undefined;
        if (!orientation) return;
        if (typeof orientation.requestPermission === 'function') {
            try {
                if (sessionStorage.getItem(SESSION_KEY) !== 'granted') return;
            } catch {
                return;
            }
        }

        let baseline: { beta: number; gamma: number } | undefined;
        const handler = (e: DeviceOrientationEvent) => {
            if (e.beta === null && e.gamma === null) return;
            const beta = e.beta ?? 0;
            const gamma = e.gamma ?? 0;
            if (!baseline) {
                baseline = { beta, gamma };
                setIsSupported(true);
            }

            orientationRef.current = {
                deltaBeta: beta - baseline.beta,
                deltaGamma: gamma - baseline.gamma,
            };
        };

        window.addEventListener('deviceorientation', handler, { passive: true });
        return () => window.removeEventListener('deviceorientation', handler);
    }, []);

    return { orientationRef, isSupported };
}
