'use client'

import { useState, useCallback, useMemo, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import styled from 'styled-components';
import '../App.css';
import { ModelChangeContext } from '@/contexts/ModelChangeContext';
import TopAppBar from '@/components/Viewer/TopAppBar';
import CategoryCarousel from '@/components/Viewer/CategoryCarousel';
import NavArrows from '@/components/Viewer/NavArrows';
import SpecificPanels from '@/components/Viewer/SpecificPanels';
import BottomSheet, { type SheetSize } from '@/components/Viewer/BottomSheet';
import PrimaryFab from '@/components/Viewer/PrimaryFab';
import LoadingPanel from '@/components/Common/LoadingPanel';

import type { ProductModel } from '@/data/types';
import SideSlidePanel from '@/components/Viewer/SideSlidePanel';
import ThreeMain from '@/features/3DViewer/ThreeMain';
import { useStoreRoute } from '@/lib/useStoreRoute';
import { getLocalizedStoreMenu, getLocalizedStoreInfo } from '@/data/storeMenus';
import { findStoreBySlug } from '@/data/storeInfo';

type ModelInfo = { modelName?: string; modelPath?: string; modelDetail?: string; modelPrice?: string; };
type ChangeModelFn = (info: ModelInfo) => Promise<void>;

function ViewerPageInner() {
    const { store: nowStore, locale } = useStoreRoute();
    const storeMenu = useMemo(() => getLocalizedStoreMenu(nowStore, locale), [nowStore, locale]);
    const storeInfo = findStoreBySlug(nowStore);
    const menuDisplayMode = storeInfo?.menuDisplayMode ?? 'standard';
    const searchParams = useSearchParams();
    const modelIdParam = searchParams.get('model');

    const localizedStoreInfo = useMemo(() => {
        const baseLocalizedStoreInfo = getLocalizedStoreInfo(storeInfo, storeMenu, locale);
        if (!modelIdParam || !baseLocalizedStoreInfo?.firstEnvironment) return baseLocalizedStoreInfo;
        const id = Number(modelIdParam);
        const product = storeMenu.productModels.find(p => p.id === id);
        if (!product) return baseLocalizedStoreInfo;
        return {
            ...baseLocalizedStoreInfo,
            firstEnvironment: {
                ...baseLocalizedStoreInfo.firstEnvironment!,
                defaultModel: {
                    name: product.name,
                    path: product.model,
                    detail: product.description,
                    price: product.price,
                }
            }
        };
    }, [modelIdParam, storeInfo, storeMenu, locale]);

    const [currentIndex, setCurrentIndex] = useState(() => {
        const initialPath = localizedStoreInfo?.firstEnvironment?.defaultModel.path;
        return Math.max(0, storeMenu.productModels.findIndex(product => product.model === initialPath));
    });
    const [currentCategory, setCurrentCategory] = useState(storeMenu.categories[0]?.id ?? 1);
    const [loading, setLoading] = useState(true);
    const [loadingProgress, setLoadingProgress] = useState<number | undefined>(undefined);
    const handleLoadingChange = useCallback((loading: boolean) => {
        if (loading) setLoadingProgress(0);
        setLoading(loading);
    }, []);
    const [menuOpen, setMenuOpen] = useState(false);
    const [sheetSize, setSheetSize] = useState<SheetSize>('peek');

    const currentProduct: ProductModel = storeMenu.productModels[currentIndex]

    const [changeModel, setChangeModel] = useState<ChangeModelFn>(() => async (info: ModelInfo) => {
        console.warn("changeModel is not yet initialized", info);
    });

    const wrappedChangeModel: ChangeModelFn = async (info) => {
        setMenuOpen(false);
        if (info.modelName) {
            const idx = storeMenu.productModels.findIndex(p => p.name === info.modelName);
            if (idx >= 0) setCurrentIndex(idx);
        }
        await changeModel(info);
    };

    return (
        <>
        <LoadingPanel isVisible={loading} progress={loadingProgress} />
        <ModelChangeContext.Provider value={{ changeModel: wrappedChangeModel }}>
            <Root>
                <SceneLayer>
                    <ThreeMain
                        setChangeModel={setChangeModel}
                        onLoadingChange={handleLoadingChange}
                        onLoadingProgress={setLoadingProgress}
                        storeInfo={localizedStoreInfo}
                    />
                </SceneLayer>

                <TopLayer>
                    <TopAppBar menuOpen={menuOpen} setMenuOpen={setMenuOpen} storeName={storeInfo?.true_name}/>
                    <CategoryCarousel currentCategory={currentCategory} setCurrentCategory={setCurrentCategory} categories={storeMenu.categories}/>
                    <SpecificPanels currentIndex={currentIndex} currentCategory={currentCategory} setCurrentIndex={setCurrentIndex} categories={storeMenu.categories} productModels={storeMenu.productModels} productCategory={storeMenu.jaProductCategory}/>
                </TopLayer>

                <BottomLayer>
                    <SideSlidePanel menuOpen={menuOpen} setMenuOpen={setMenuOpen} productModels={storeMenu.productModels} jaCategories={storeMenu.jaProductCategory} translatedCategories={storeMenu.productCategory} menuDisplayMode={menuDisplayMode}/>
                    <NavArrows currentIndex={currentIndex} setCurrentIndex={setCurrentIndex} productModels={storeMenu.productModels} currentCategory={currentCategory} categories={storeMenu.categories} productCategory={storeMenu.jaProductCategory}/>
                    <BottomSheet currentProduct={currentProduct} size={sheetSize} setSize={setSheetSize}/>
                </BottomLayer>
                {/* BottomLayerの{ pointer-events: auto } に上書きされないようRoot直下に配置。*/}
                <PrimaryFab onOpenDetail={() => setSheetSize('expanded')} currentModelId={currentProduct?.id} />
            </Root>
        </ModelChangeContext.Provider>
        </>
    );
}

export default function ViewerPage() {
    return (
        <Suspense>
            <ViewerPageInner />
        </Suspense>
    );
}

const Root = styled.div`
    /* 海州の1行タイトル、ハンドル、余白を合わせたプレビュー高。 */
    --sheet-title-size: 1.25rem;
    --sheet-title-line: 1.5rem;
    --sheet-peek-height: calc(46px + var(--sheet-title-line) + env(safe-area-inset-bottom, 0px));
    @media (min-width: 768px) {
        --sheet-title-size: 1.5rem;
        --sheet-title-line: 1.8rem;
    }
    position: relative;
    width: 100%;
    height: 100dvh;
    overflow: hidden;
`;

const SceneLayer = styled.div`
    position: absolute;
    inset: 0;
    z-index: 0;
`;

const TopLayer = styled.div`
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    z-index: 10;
    pointer-events: auto;
    & > * { pointer-events: auto; }
`;

const BottomLayer = styled.div`
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 10;
    pointer-events: auto;
    & > * { pointer-events: auto; }
`;
