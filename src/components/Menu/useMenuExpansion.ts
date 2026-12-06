import { useCallback, useState } from 'react';

export function useMenuExpansion(guideId: string) {
    const [toggle, setToggle] = useState(false);
    const dismissGuide = useCallback(() => {
        const guide = document.getElementById(guideId);
        if (guide) guide.style.display = 'none';
    }, [guideId]);

    const menuRef = useCallback((element: HTMLDivElement | null) => {
        if (!element) return;
        const desktop = window.matchMedia('(min-width: 1024px)');
        const openOnDesktop = () => {
            if (desktop.matches) {
                setToggle(true);
                dismissGuide();
            }
        };
        openOnDesktop();
        desktop.addEventListener('change', openOnDesktop);
        return () => desktop.removeEventListener('change', openOnDesktop);
    }, [dismissGuide]);

    return { toggle, setToggle, dismissGuide, menuRef };
}
