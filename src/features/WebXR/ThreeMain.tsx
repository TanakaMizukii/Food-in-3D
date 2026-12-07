import { useEffect, useRef, useState, useCallback } from "react";
import { initThree, attachResizeHandlers, startARSession } from "@/features/WebXR/ThreeInit";
import { loadModel, disposeModel } from "@/features/WebXR/ThreeLoad";
import { handleClick } from "@/features/WebXR/ThreeClick";
import LoadingPanel from "@/components/Common/LoadingPanel";
import GuideScanPlane from "@/components/AR/GuideScanPlane";
import ARHelper from "@/components/AR/ARHelper";
import { updateHitTest, handleFirstHit } from "./ThreeHitTest";
import { handleSessionEndCleanup, handleSessionResetCleanup } from './ThreeCleanup';

import type { StoreInfo, ModelDisplaySettings } from "@/data/types";

type ThreeContext = ReturnType<typeof initThree>;

// 先に型を用意
type ModelInfo = { modelName?: string; modelPath?: string; modelDetail?: string; modelPrice?: string; displaySettings?: ModelDisplaySettings; };
type ChangeModelFn = (info: ModelInfo) => Promise<void>;

type ThreeMainProps = {
    setChangeModel: React.Dispatch<React.SetStateAction<ChangeModelFn>>;
    startAR: boolean;
    onSessionEnd: () => void;
    onSessionReset: () => void;
    storeInfo: StoreInfo | null;
};

export default function ThreeMain({ setChangeModel, startAR, onSessionEnd, onSessionReset, storeInfo }: ThreeMainProps) {
    const containerRef = useRef<HTMLDivElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const contextRef = useRef<ThreeContext | null>(null);
    const [loadingProgress, setLoadingProgress] = useState<number | undefined>(undefined);
    const reticleShowTimeRef = useRef<DOMHighResTimeStamp | null>(null);
    const viewNumRef = useRef<number>(0);
    const reset = useRef(false);
    const sessionEvents = useRef({ onSessionEnd, onSessionReset });
    useEffect(() => {
        sessionEvents.current = { onSessionEnd, onSessionReset };
    }, [onSessionEnd, onSessionReset]);

    // 店舗のmodelDisplaySettingsを取得
    const storeDisplaySettings = storeInfo?.firstEnvironment?.modelDisplaySettings;

    const changeModel = useCallback(async (modelInfo: ModelInfo) => {
        const ctx = contextRef.current;
        if (!ctx) return;
        // displaySettingsが渡されていない場合は店舗のmodelDisplaySettingsを使用
        const modelWithSettings = {
            ...modelInfo,
            displaySettings: modelInfo.displaySettings ?? storeDisplaySettings,
        };
        // 新しいモデルをロード
        setLoadingProgress(0);
        await loadModel(modelWithSettings, ctx, setLoadingProgress);
        setLoadingProgress(undefined);
    }, [storeDisplaySettings]);

    useEffect(() => {
        setChangeModel(() => changeModel);
        return () => setChangeModel(() => async () => {});
    }, [changeModel, setChangeModel]);

    useEffect(() => {
        // 初期化処理
        if (!containerRef.current || !canvasRef.current) return;

        const canvasElement = canvasRef.current;
        const firstEnvironment = storeInfo?.firstEnvironment;
        const rendererOptions = {
            pixelRatioCap: 2,
            alpha: true,
            antialias: true,
            hdrPath: firstEnvironment?.hdrPath,
            hdrFile: firstEnvironment?.hdrFile,
            lightSettings: firstEnvironment?.lightSettings,
        };
        const threeContext = initThree(canvasElement, rendererOptions);
        contextRef.current = threeContext;
        const clickHandler = handleClick(threeContext);
        threeContext.labelRenderer.domElement.addEventListener('click', clickHandler);

        const detach = attachResizeHandlers(threeContext, containerRef.current);

        // 初期モデル情報を準備
        const firstModelInfo = firstEnvironment?.defaultModel ? {
            modelName: firstEnvironment.defaultModel.name,
            modelPath: firstEnvironment.defaultModel.path,
            modelDetail: firstEnvironment.defaultModel.detail,
            modelPrice: firstEnvironment.defaultModel.price,
            displaySettings: firstEnvironment.modelDisplaySettings,
        } : undefined;

        // 毎フレーム実行部分
        threeContext.renderer.setAnimationLoop(animate);
        function animate(timestamp: DOMHighResTimeStamp, frame: XRFrame) {
            // ヒットテスト実行関数
            updateHitTest(threeContext, frame);
            // 初回ヒット時の処理関数（fire-and-forget: viewNumRefで二重実行を防ぐ）
            handleFirstHit(threeContext, timestamp, reticleShowTimeRef, viewNumRef, firstModelInfo, async (info) => {
                setLoadingProgress(0);
                await loadModel(info, threeContext, setLoadingProgress);
                setLoadingProgress(undefined);
            });

            // XRセッション中かつXRフレームがない場合はスキップ
            // isPresenting より getSession() の方がタイミング的に信頼性が高い
            if (threeContext.renderer.xr.getSession() && !frame) return;
            threeContext.renderer.render(threeContext.scene, threeContext.camera);
            threeContext.labelRenderer.render(threeContext.scene, threeContext.camera);
        };

        return () => {
            contextRef.current = null;
            threeContext.renderer.setAnimationLoop(null);
            threeContext.labelRenderer.domElement.removeEventListener('click', clickHandler);
            threeContext.labelRenderer.domElement.parentNode?.removeChild(threeContext.labelRenderer.domElement);
            detach();
            threeContext.dispose();
        };
    }, [storeInfo]);

    useEffect(() => {
        const ctx = contextRef.current;
        if (!startAR || !ctx) return;
        let active = true;

        const onEnd = () => {
            ctx.currentSession = undefined;
            ctx.hitTestSource = null;
            ctx.hitTestSourceRequested = false;
            if (!active) return;
            if (reset.current) {
                handleSessionResetCleanup(ctx, reticleShowTimeRef, viewNumRef);
                sessionEvents.current.onSessionReset();
            } else {
                handleSessionEndCleanup(ctx, reticleShowTimeRef, viewNumRef);
                sessionEvents.current.onSessionEnd();
            }
        };

        (async () => {
            try {
                const session = await startARSession();
                if (!session) {
                    if (active) sessionEvents.current.onSessionReset();
                    return;
                }
                if (!active) {
                    await session.end();
                    return;
                }
                ctx.currentSession = session;
                session.addEventListener('end', onEnd, { once: true });
                ctx.renderer.xr.setReferenceSpaceType('local');
                await ctx.renderer.xr.setSession(session);

                if (active && ctx.currentSession === session && session.requestHitTestSource) {
                    try {
                        const viewer = await session.requestReferenceSpace('viewer');
                        const source = await session.requestHitTestSource({ space: viewer });
                        if (active && ctx.currentSession === session) {
                            ctx.hitTestSource = source ?? null;
                            ctx.hitTestSourceRequested = true;
                        }
                    } catch (err) {
                        console.error('WebXR: hit-test source の取得に失敗:', err);
                    }
                }
            } catch (error) {
                if (active) {
                    console.error("Failed to start AR session:", error);
                    if (ctx.currentSession) {
                        reset.current = true;
                        await ctx.currentSession.end();
                    } else {
                        sessionEvents.current.onSessionReset();
                    }
                }
            }
        })();
        return () => {
            active = false;
            if (ctx.currentSession) {
                ctx.currentSession.removeEventListener('end', onEnd);
                void ctx.currentSession.end().catch(console.error);
            }
        };
    }, [startAR, storeInfo]);

    const handleExit = () => {
        const ctx = contextRef.current;
        if (ctx && ctx.currentSession) {
            reset.current = false;
            ctx.currentSession.end();
        }
    };

    const handleClear = () => {
        const ctx = contextRef.current;
        if (!ctx) return;
        // 表示されているモデルだけ削除・メモリ解放
        ctx.objectList.forEach((obj) => {
            ctx.scene.remove(obj);
            disposeModel(obj);
        });
        ctx.objectList.length = 0;
        document.querySelectorAll('.detail').forEach((detail) => detail.remove());
        ctx.transControls.detach();
    };

    const handleReset = () => {
        const ctx = contextRef.current;
        if (ctx && ctx.currentSession) {
            reset.current = true;
            ctx.currentSession.end();
        }
    }

    return (
        <>
            <GuideScanPlane />
            <LoadingPanel isVisible={loadingProgress !== undefined} progress={loadingProgress} />
            <ARHelper onExit={handleExit} onClear={handleClear} onReset={handleReset} showClearObjects={true} showResetHit={true} groupActions={true} />
            <div id="wrapper" ref={containerRef} >
                <canvas id="myCanvas" ref={canvasRef} />
            </div>
        </>
    );
}
