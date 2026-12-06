'use client';
import styled from "styled-components";

import React from "react";
import type { ProductModel } from "@/data/types";
import { useTranslations } from 'next-intl';

export type SheetSize = 'peek' | 'expanded' | 'full';

type BottomProps = {
    currentProduct: ProductModel;
    size: SheetSize;
    setSize: (size: SheetSize) => void;
};

export default function BottomSheet({ currentProduct, size, setSize }: BottomProps) {
    const t = useTranslations('product');
    const detailId = React.useId();
    const startY = React.useRef<number | null>(null);
    const expanded = size !== 'peek';
    const toggleSheet = () => setSize(size === 'peek' ? 'expanded' : size === 'full' ? 'expanded' : 'peek');
    const swipeHandlers = {
        onTouchStart(event: React.TouchEvent) {
            startY.current = event.touches[0].clientY;
        },
        onTouchCancel() {
            startY.current = null;
        },
        onTouchEnd(event: React.TouchEvent) {
            if (startY.current === null) return;
            const distance = startY.current - event.changedTouches[0].clientY;
            startY.current = null;
            if (Math.abs(distance) <= 50) return;
            event.preventDefault();
            if (distance > 0) setSize(expanded ? 'full' : 'expanded');
            else setSize(size === 'full' ? 'expanded' : 'peek');
        },
    };

    return (
        <Sheet>
            {expanded && <div className="sheet-overlay" onClick={() => setSize('peek')} />}
            <div className={`bottom-sheet ${size}`} onKeyDown={event => {
                if (event.key === 'Escape') setSize('peek');
            }}>
                <button type="button" className="sheet-handle-area" onClick={toggleSheet}
                    aria-label={currentProduct.name} aria-expanded={expanded} aria-controls={detailId} {...swipeHandlers}>
                    <span className="sheet-handle" />
                </button>
                <div key={currentProduct.id} className="sheet-scroll" tabIndex={expanded ? 0 : -1}>
                    <h2 className="sheet-title">
                        <button type="button" onClick={toggleSheet} aria-expanded={expanded} aria-controls={detailId}
                            {...(expanded ? {} : swipeHandlers)}>
                            {currentProduct.name}
                        </button>
                    </h2>
                    <div className="sheet-expanded-content" id={detailId} hidden={!expanded}>
                        {expanded && <>
                        <div className="sheet-price">¥{currentProduct.price.toLocaleString()}</div>
                        <p className="sheet-description">{currentProduct.description}</p>

                        <div className="sheet-specs">
                            <div className="spec-card">
                                <div className="spec-label">{t('serving')}</div>
                                <div className="spec-value">{currentProduct.serving}</div>
                            </div>
                            {currentProduct.part ?(
                                    <div className="spec-card">
                                        <div className="spec-label">{t('part')}</div>
                                        <div className="spec-value">{currentProduct.part}</div>
                                    </div>
                                ): (
                                    <div className="spec-card">
                                        <div className="spec-label">{t('category')}</div>
                                        <div className="spec-value">{currentProduct.category}</div>
                                    </div>
                                )
                            }
                            {currentProduct.origin ?(
                                    <div className="spec-card">
                                        <div className="spec-label">{t('origin')}</div>
                                        <div className="spec-value">{currentProduct.origin}</div>
                                    </div>
                                ): (
                                    <div className="spec-card">
                                        <div className="spec-label">{t('recommendedFor')}</div>
                                        <div className="spec-value">{currentProduct.recPeople}</div>
                                    </div>
                                )
                            }
                            <div className="spec-card">
                                <div className="spec-label">{t('recommended')}</div>
                                <div className="spec-value">{currentProduct.recommended}</div>
                            </div>
                        </div>

                        <div className="sheet-tags">
                            {currentProduct.tags.map(tag => (
                                <span key={tag} className="tag">{tag}</span>
                            ))}
                        </div>

                        <div className="sheet-image-wrapper">
                            <img src={currentProduct.image} alt={currentProduct.name} className="sheet-image" />
                        </div>
                        </>}
                    </div>
                </div>
            </div>
        </Sheet>
    );
}

const Sheet = styled.div`
    /* オーバーレイ */
    .sheet-overlay {
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        z-index: 98;
    }

    /* Bottom Sheet */
    .bottom-sheet {
        position: absolute;
        bottom: 0;
        left: 0;
        right: 0;
        background: rgba(255,255,255,0.95);
        backdrop-filter: blur(20px);
        border-radius: 24px 24px 0 0;
        transition: height 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        z-index: 99;
        height: var(--sheet-peek-height);
        padding-bottom: env(safe-area-inset-bottom, 0px);
        display: flex;
        flex-direction: column;
        overflow: hidden;
    }

    .bottom-sheet.expanded { height: max(var(--sheet-peek-height), 45dvh); }
    .bottom-sheet.full { height: max(var(--sheet-peek-height), 65dvh); }

    @media (min-width: 768px) {
        .bottom-sheet.expanded { height: max(var(--sheet-peek-height), 60dvh); }
        .bottom-sheet.full { height: max(var(--sheet-peek-height), 90dvh); }
    }

    @media (prefers-reduced-motion: reduce) {
        .bottom-sheet { transition: none; }
    }

    .sheet-handle-area,
    .sheet-title button {
        width: 100%;
        background: transparent;
        border: 0;
        color: inherit;
        font: inherit;
        cursor: pointer;
    }

    .sheet-handle-area {
        padding: 12px 0 6px;
        flex: none;
        display: flex;
        justify-content: center;
        touch-action: none;
    }

    .sheet-handle {
        width: 40px;
        height: 4px;
        background: #ddd;
        border-radius: 2px;
    }

    .sheet-scroll {
        flex: 1;
        min-height: 0;
        padding: 0 24px 24px;
        overflow-y: auto;
        overscroll-behavior-y: contain;
        overflow-wrap: anywhere;

        @media (min-width: 768px) {
            width: min(100%, max(50vw, 30rem));
            margin-inline: auto;
        }
    }

    .peek .sheet-scroll { overflow: hidden; }
    .sheet-title {
        margin: 0 0 16px;
        font-size: var(--sheet-title-size);
        line-height: var(--sheet-title-line);
        font-weight: 700;
        color: #1a1a1a;
        text-align: center;
    }
    .sheet-title button {
        display: block;
        line-height: inherit;
        overflow-wrap: anywhere;
    }
    .peek .sheet-title button {
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        touch-action: none;
    }

    .sheet-price {
        font-size: 28px;
        font-weight: 700;
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        -webkit-background-clip: text;
        -webkit-text-fill-color: transparent;
        background-clip: text;
        margin-bottom: 16px;

        @media (min-width: 768px) {
            font-size: 32px;
        }
    }

    .sheet-description {
        font-size: 14px;
        color: #666;
        line-height: 1.6;
        white-space: pre-line;
        margin-bottom: 20px;

        @media (min-width: 768px) {
            font-size: 16px;
        }
    }

    .sheet-specs {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 12px;
        margin-bottom: 20px;
    }

    .spec-card {
        background: #f5f5f5;
        padding: 12px;
        border-radius: 12px;
    }

    .spec-label {
        font-size: 12px;
        color: #999;
        margin-bottom: 4px;
    }

    .spec-value {
        font-size: 15px;
        font-weight: 600;
        color: #333;

        @media (min-width: 768px) {
            font-size: 16px;
        }
    }

    .sheet-tags {
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
        margin-bottom: 20px;
    }

    .tag {
        padding: 6px 12px;
        background: #f0f0f0;
        border-radius: 12px;
        font-size: 12px;
        color: #666;
    }

    .sheet-image-wrapper {
        margin-top: 20px;
        text-align: center;
    }

    .sheet-image {
        width: 100%;
        max-width: 300px;
        height: auto;
        border-radius: 8px;
        object-fit: cover;
    }
`;
