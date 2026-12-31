import { useEffect } from 'react';

/**
 * The prototype has two shells, selected by a `desktop` class on `<body>`: a
 * bottom bar on narrow or portrait screens and a horizontal header on wide
 * landscape screens. A Fold's inner display is wide enough in CSS pixels to
 * cross the desktop width threshold while still being held in portrait;
 * keeping that layout stacked makes the chart and controls easier to use there.
 */
export function useViewportMode(breakpoint = 760): void {
    useEffect(() => {
        const apply = () => {
            const params = new URLSearchParams(window.location.search);
            const forceMobile = params.has('mobile') || params.get('mode') === 'mobile';
            const landscapeViewport = window.innerWidth > window.innerHeight;
            const deviceOrientation = window.screen.orientation?.type;
            const landscapeDevice = deviceOrientation
                ? deviceOrientation.startsWith('landscape')
                : landscapeViewport;
            const isDesktop = !forceMobile && window.innerWidth >= breakpoint && landscapeViewport && landscapeDevice;
            document.body.classList.toggle('desktop', isDesktop);
            document.documentElement.classList.toggle('desktop', isDesktop);
            document.documentElement.classList.toggle('force-mobile', forceMobile && window.innerWidth >= breakpoint);
        };
        apply();
        window.addEventListener('resize', apply);
        window.addEventListener('orientationchange', apply);
        return () => {
            window.removeEventListener('resize', apply);
            window.removeEventListener('orientationchange', apply);
        };
    }, [breakpoint]);
}
