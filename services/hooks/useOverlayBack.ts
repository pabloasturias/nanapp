import { useEffect,useRef } from 'react';
import { registerOverlayBack } from '../backNavigation';

export function useOverlayBack(onBack: () => void, priority: number, active = true) {
    const latest = useRef(onBack);
    latest.current = onBack;
    useEffect(() => {
        if (active) return registerOverlayBack(() => latest.current(), priority);
    }, [active, priority]);
}
