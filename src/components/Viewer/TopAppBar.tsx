'use client';
import styled from "styled-components";
import { Link } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { HiOutlineArrowLeft, HiOutlineMenu } from "react-icons/hi";
import LanguageSelector from "@/components/Common/LanguageSelector";

type TopAppBarProps = {
    menuOpen: boolean;
    setMenuOpen: (open: boolean) => void;
    storeName?: string;
};

export default function TopAppBar({ menuOpen, setMenuOpen, storeName }: TopAppBarProps) {
    const t = useTranslations('startPanel');

    return(
        <MyTopBar>
            {/* Top App Bar */}
            <div className="top-app-bar">
                <Link href={{ pathname: '/', hash: 'store-map' }} className="map-back" aria-label={t('backToMap')} title={t('backToMap')}>
                    <HiOutlineArrowLeft aria-hidden="true" />
                </Link>
                <h1>{storeName ?? '商品 3Dビュワー'}</h1>
                <div className="top-app-bar-right">
                    <LanguageSelector />
                    <button onClick={() => setMenuOpen(!menuOpen)}><HiOutlineMenu /></button>
                </div>
            </div>
        </MyTopBar>
    )
};

const MyTopBar = styled.div`
    /* Top App Bar */
    .top-app-bar {
        display: flex;
        position: relative;
        justify-content: space-between;
        align-items: center;
        padding: 12px 16px;
        background: rgba(0,0,0,0.1);
        backdrop-filter: blur(20px);
        border-bottom: 1px solid rgba(255,255,255,0.1);
        min-height: 56px;
        max-height: 40px;
        z-index: 30; /* Ensure it's above the side menu */
    }

    .top-app-bar button, .map-back {
        background: none;
        border: none;
        color: rgba(255,255,255,0.92);
        padding: 8px;
        min-width: 44px;
        min-height: 44px;
        border-radius: 12px;
        font-size: 20px;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 0.2s;

        svg {
            width: 24px;
            height: 24px;
        }
    }

    .top-app-bar button:active, .map-back:active {
        background: rgba(255,255,255,0.1);
    }

    .top-app-bar h1 {
        font-size: 18px;
        font-weight: 600;
        color: rgba(255,255,255,0.92);
        flex: 1;
        text-align: center;
        margin: 0 12px;
    }

    .top-app-bar-right {
        display: flex;
        align-items: center;
        gap: 8px;
    }
`
