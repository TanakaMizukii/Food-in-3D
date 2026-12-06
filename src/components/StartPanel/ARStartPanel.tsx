'use client';

import styled from "styled-components";
import { getThumbSrc } from "@/lib/thumbSrc";
import { useTranslations } from 'next-intl';
import { useSearchParams } from 'next/navigation';
import { Link } from '@/i18n/navigation';
import { useMobileOS } from '@/lib/useMobileOS';

type StartPanelProps = {
    onUpdate: () => void;
    loading: boolean;
    store: string;
}

export default function ARStartPanel({ onUpdate, loading, store }: StartPanelProps) {
    const t = useTranslations('webXR');
    const os = useMobileOS();
    const model = useSearchParams().get('model');

    const handleClick = () => {
        onUpdate();
    };

    const thumbSrc = (role: "right_top" | "logo" | "left_bottom") => getThumbSrc(store, role);

    return(
        // <!-- スタートパネル -->
        <MyStart>
            <div id="start-overlay" className={'startOverlay'}>
                <img src={thumbSrc("logo")} alt="メインイメージ" id="start-image" className={"startImage"} />
                {os === 'other' && (
                    <Link href={{ pathname: `/${store}/viewer`, query: model ? { model } : {} }} className="backButton">
                        {t('backToViewer')}
                    </Link>
                )}
                {(os === 'android' || os === 'ios') && <>
                    <div id="status-text" className="startText">{t('startTitle')}</div>
                    <button id="start-button" className={'startButton'} onClick={handleClick} disabled={loading}>
                        {loading ? t('checking') : t('startAR')}
                    </button>
                </>}
                <div id="loading-spinner" className={'loadingSpinner'} style={{ display: loading ? 'block' : 'none' }} />
            </div>
        </MyStart>
    )
}

const MyStart = styled.div`
.startOverlay {
    position: fixed;
    inset: 0;
    display: flex;
    flex-direction: column;
    justify-content: flex-start;
    align-items: center;
    z-index: 1000;
    transition: opacity 0.5s ease;
    background: #000;
    padding: 20px;
    padding-top: 23vh;
    box-sizing: border-box;
}

.startImage {
    width: 130px;
    height: auto;
    margin-bottom: 25px;
    border-radius: 12px; /* 円形ではなく角丸に */
    object-fit: cover;
    -webkit-user-drag: none;
    user-select: none;
}

.startSideImg {
    width: 100vw; /* Increased width */
    height: auto;
    animation: fadeIn 1.2s ease-out forwards;
    opacity: 0;
    -webkit-user-drag: none;
    user-select: none;
}

.rightTopImg {
    position: absolute;
    top: -15vh; /* Adjusted for overflow */
    right: -50vw; /* Adjusted for overflow */
    transform: rotate(15deg); /* Added rotation */
    animation-delay: 0.3s;
}

.leftBottomImg {
    position: absolute;
    bottom: -9vh; /* Adjusted for overflow */
    left: -40vw; /* Adjusted for overflow */
    transform: rotate(-15deg); /* Added rotation */
    animation-delay: 0.6s;
}

.startText {
    color: #f5f5f5; /* オフホワイト */
    font-size: 20px;
    font-family: "Garamond", "Times New Roman", serif;
    margin-bottom: 30px;
    text-align: center;
    text-shadow: 0 2px 4px rgba(0,0,0,0.7);
}

.startButton {
    background: linear-gradient(145deg, #b22222, #800000);
    color: white;
    padding: 18px 45px;
    border-radius: 50px;
    font-size: 18px;
    font-weight: 600;
    letter-spacing: 1px;
    box-shadow: 0 8px 20px rgba(0,0,0,0.5), inset 0 -3px 6px rgba(0,0,0,0.3);
    border: 1px solid #b22222;
    cursor: pointer;
    min-width: 280px;
    text-align: center;
    transition: all 0.2s ease-out;
    text-shadow: 0 1px 3px rgba(0,0,0,0.4);
}

.startButton:hover:not(:disabled) {
    transform: translateY(-3px);
    box-shadow: 0 12px 28px rgba(0,0,0,0.6), inset 0 -3px 6px rgba(0,0,0,0.3);
    background: linear-gradient(145deg, #c23b3b, #991111);
}

.startButton:active:not(:disabled) {
    transform: translateY(0);
    box-shadow: 0 5px 15px rgba(0,0,0,0.5), inset 0 -3px 6px rgba(0,0,0,0.3);
}

.startButton:disabled {
    background: #555;
    color: #999;
    border-color: #666;
    cursor: not-allowed;
}

.loadingSpinner {
    width: 40px;
    height: 40px;
    border: 4px solid rgba(178, 34, 34, 0.2);
    border-top: 4px solid #b22222;
    border-radius: 50%;
    animation: spin 1s linear infinite;
    margin: 20px auto;
}

@keyframes spin {
    0% { transform: rotate(0deg); }
    100% { transform: rotate(360deg); }
}

@keyframes fadeIn {
    from {
        opacity: 0;
        transform: translateY(20px);
    }
    to {
        opacity: 1;
        transform: translateY(0);
    }
}

.backButton {
    background: linear-gradient(145deg, rgba(60, 180, 90, 0.25), rgba(40, 160, 70, 0.25));
    color: #eaffea;
    margin: 20px;
    padding: 12px 32px;
    border-radius: 40px;
    font-size: 17px;
    font-weight: 600;
    letter-spacing: 0.8px;
    border: 1px solid rgba(80, 200, 120, 0.4);
    backdrop-filter: blur(6px); /* ← 未来感UP（過飾ではない） */
    cursor: pointer;
    min-width: 150px;
    text-align: center;
    transition: all 0.25s ease;
    text-shadow: none;
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.25);
}

/* ホバーで少しだけ存在感UP（光が入る感じ） */
.backButton:hover {
    background: linear-gradient(145deg, rgba(60, 200, 100, 0.32), rgba(40, 180, 80, 0.32));
    border-color: rgba(100, 255, 150, 0.5);
    box-shadow: 0 6px 16px rgba(0, 255, 120, 0.15);
}
`
