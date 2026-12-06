'use client';
import styled from "styled-components";
import { Link, useRouter } from "@/i18n/navigation";
import { HiOutlineArrowLeft } from "react-icons/hi";
import { getThumbSrc } from "@/lib/thumbSrc";
import { useTranslations } from 'next-intl';
import LanguageSelector from "@/components/Common/LanguageSelector";
import { useTransition } from "react";
import { findStoreBySlug } from "@/data/storeInfo";
import { requestIMUPermission } from "@/lib/useDeviceOrientation";

type StartPanelProps = {
    store: string;
}

type OptionalImgProps = {
    src: string | undefined;
    alt: string;
    id?: string;
    className?: string;
};

function OptionalImg({ src, alt, id, className }: OptionalImgProps) {
    if (!src) return null;
    return <img src={src} alt={alt} id={id} className={className} />;
}

export default function StoreStartPanel({ store }: StartPanelProps) {
    const router = useRouter();
    const t = useTranslations('startPanel');
    const [loading, startTransition] = useTransition();

    const handleClick = () => {
        startTransition(async () => {
            await requestIMUPermission();
            startTransition(() => router.push(`/${store}/viewer`));
        });
    };

    const storeData = findStoreBySlug(store);
    const bgColor = storeData?.startPanelBgColor ?? '#000';
    const textColor = storeData?.startPanelTextColor ?? '#f5f5f5';

    const thumbSrc = (role: "right_top" | "logo" | "left_bottom") => getThumbSrc(store, role);

    return(
        <MyStart $bgColor={bgColor} $textColor={textColor}>
            <div id="start-overlay" className={'startOverlay'}>
                <div className="navigation">
                    <Link href={{ pathname: '/', hash: 'store-map' }} className="backToMap">
                        <HiOutlineArrowLeft aria-hidden="true" />
                        {t('backToMap')}
                    </Link>
                    <LanguageSelector />
                </div>
                <OptionalImg
                    src={thumbSrc("right_top")}
                    alt=""
                    id="start-right-up"
                    className="startSideImg rightTopImg"
                />
                <OptionalImg
                    src={thumbSrc("logo")}
                    alt={storeData?.true_name ?? store}
                    id="start-image"
                    className="startImage"
                />
                <OptionalImg
                    src={thumbSrc("left_bottom")}
                    alt=""
                    id="start-left-bottom"
                    className="startSideImg leftBottomImg"
                />
                <div id="status-text" className={'startText'}>
                    {t('message').split('\n').map((line, i) => (
                        <span key={i}>{line}<br /></span>
                    ))}
                </div>
                <button id="start-button" className="startButton" onClick={handleClick} disabled={loading}>
                    {loading ? t('loading') : t('startButton')}
                </button>
                <div id="loading-spinner" className={'loadingSpinner'} style={{ display: loading ? 'block' : 'none' }} />
            </div>
        </MyStart>
    )
}

const MyStart = styled.div<{ $bgColor: string; $textColor: string }>`
.startOverlay {
    position: fixed;
    inset: 0;
    display: flex;
    flex-direction: column;
    justify-content: center;
    align-items: center;
    z-index: 1000;
    transition: opacity 0.5s ease;
    background: ${({ $bgColor }) => $bgColor};
    padding: 20px;
    box-sizing: border-box;
}

.startImage {
    width: 150px;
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
    top: -20vw;
    right: -60vw;
    transform: rotate(15deg);
    animation-delay: 0.3s;
}

.leftBottomImg {
    position: absolute;
    bottom: -20vw;
    left: -50vw;
    transform: rotate(-15deg);
    animation-delay: 0.6s;
}

@media (min-width: 768px) {
    .startSideImg {
        max-width: 500px;
    }

    .rightTopImg {
        top: -5vw;
        right: -10vw;
    }

    .leftBottomImg {
        bottom: -5vw;
        left: -10vw;
    }
}

.startText {
    color: ${({ $textColor }) => $textColor};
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
    z-index: 1000;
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

.navigation {
    position: absolute;
    inset: max(16px, env(safe-area-inset-top)) max(24px, env(safe-area-inset-right)) auto max(16px, env(safe-area-inset-left));
    z-index: 1001;
    display: flex;
    align-items: center;
    justify-content: space-between;
}

.backToMap {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    min-height: 44px;
    padding: 0 14px;
    color: #fff;
    background: rgba(0, 0, 0, 0.8);
    border: 1px solid rgba(255, 255, 255, 0.45);
    border-radius: 8px;
    font-size: 14px;
    font-weight: 600;
    text-decoration: none;
}

.backToMap:hover {
    background: #222;
}

.backToMap:focus-visible {
    outline: 3px solid #4da3ff;
    outline-offset: 2px;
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
`
