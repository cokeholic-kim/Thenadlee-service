import { useEffect, useRef } from 'react';

// 크기 바꾸기가 끝난 뒤(이 시간 동안 더 안 바뀌면) 다시 맞춤
const RESIZE_SETTLE_MS = 150;
const MOVE_EVENTS = ['pointerdown', 'wheel'];

// 지도 크기가 바뀌면 다시 맞춤. 사람이 지도를 옮기거나 확대한 뒤에는 보던 곳을 그대로 둠
const useRefitOnResize = (element, movedRef, fitRef) => {
    useEffect(() => {
        if (!element) return undefined;
        const markMoved = () => { movedRef.current = true; };
        let timer;
        const observer = new ResizeObserver(() => {
            clearTimeout(timer);
            timer = setTimeout(() => { if (!movedRef.current) fitRef.current(); }, RESIZE_SETTLE_MS);
        });
        MOVE_EVENTS.forEach((name) => element.addEventListener(name, markMoved, { capture: true, passive: true }));
        observer.observe(element);
        return () => {
            clearTimeout(timer);
            observer.disconnect();
            MOVE_EVENTS.forEach((name) => element.removeEventListener(name, markMoved, { capture: true }));
        };
    }, [element, movedRef, fitRef]);
};

/**
 * 담은 장소가 바뀌면 모두 보이게 맞추고, 지도 크기가 바뀌어도 다시 맞춤 (카카오·Google 공통)
 *   element: 지도 상자(지도가 준비되기 전에는 null), fit(points): 지도별 맞춤 함수, movedTo: 따로 이동해 보여 준 위치(있으면 다시 맞추지 않음)
 */
const useFitPoints = (element, points, fit, movedTo) => {
    const movedRef = useRef(false);
    const fitRef = useRef(() => {});
    fitRef.current = () => { if (points.length > 0) fit(points); };
    useEffect(() => {
        if (!element) return;
        movedRef.current = false;
        fitRef.current();
    }, [element, points]);
    useEffect(() => {
        if (movedTo) movedRef.current = true;
    }, [movedTo]);
    useRefitOnResize(element, movedRef, fitRef);
};

export default useFitPoints;
