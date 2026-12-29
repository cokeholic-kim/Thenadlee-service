import { useCallback, useEffect, useRef, useState } from 'react';

const SLIDE_MILLIS = 6000;

const prefersReducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// 자동으로 넘기기. 배너가 바뀌면(손가락으로 넘기거나 점을 누름) 그때부터 다시 셈. 움직임 줄이기 설정이면 넘기지 않음
const useAutoAdvance = (count, index, paused, goTo) => {
    useEffect(() => {
        if (count < 2 || paused || prefersReducedMotion()) return undefined;
        const timer = setInterval(() => goTo((index + 1) % count), SLIDE_MILLIS);
        return () => clearInterval(timer);
    }, [count, index, paused, goTo]);
};

// 배너 줄은 브라우저 가로 스크롤(한 장씩 멈춤)로 움직임 → 손가락으로 밀어 넘길 수 있고, 몇 번째인지는 스크롤 위치에서 읽음
const useBannerSlides = (count, paused) => {
    const trackRef = useRef(null);
    const [index, setIndex] = useState(0);
    const goTo = useCallback((next, smooth = true) => {
        const track = trackRef.current;
        track?.scrollTo?.({ left: next * track.clientWidth, behavior: smooth && !prefersReducedMotion() ? 'smooth' : 'auto' });
    }, []);
    const onScroll = useCallback(() => {
        const track = trackRef.current;
        if (track?.clientWidth) setIndex(Math.round(track.scrollLeft / track.clientWidth));
    }, []);
    // 매거진 배너는 늦게 받아 앞에 끼워 넣으므로, 그때 첫 장부터 다시 보여 줌
    useEffect(() => goTo(0, false), [count, goTo]);
    useAutoAdvance(count, index, paused, goTo);
    return { trackRef, index, goTo, onScroll };
};

export default useBannerSlides;
