import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { trackEvent } from '../analytics/analytics';
import './MapGuide.scss';

// 지도 화면을 처음 연 사람에게만 보여 주는 3단계 안내 (다시 안 보기는 그 기기에만 저장, 서버로 보내지 않음)
const SEEN_KEY = 'thenadlee.mapGuideSeen';
const FOCUS_CLASS = 'is-guide-focus';

// 단계마다 살짝 강조할 영역 (PC 영역이 안 보이는 휴대폰은 다음 후보: 아래 탭·도구 줄)
const STEPS = [
    { title: '장소 담기', body: '추천 장소 목록의 ＋를 누르거나, 지도에서 가게·명소를 바로 눌러 담아요. 위 검색창으로 찾아도 돼요.', received: '받은 일정이 담겨 있어요. 장소를 빼거나 더해 보세요.', targets: ['.RightControlbar', '.map-mobile-tabs'] },
    { title: '순서·시간 정하기', body: '선택목록에서 끌어서 순서를 바꾸면 실제 이동 경로와 시간이 그려져요. "동선 정리"로 자동 정렬도 돼요.', targets: ['.LeftControlbar .left_bottom_ul', '.map-mobile-tabs'] },
    { title: '저장·공유', body: '"공유하기"로 로그인 없이 링크·일정표 이미지를 친구에게 보낼 수 있어요. 저장해 두려면 로그인하세요.', targets: ['.map-toolbar'] },
];

const readSeen = () => {
    try { return window.localStorage.getItem(SEEN_KEY) === '1'; } catch (error) { return true; }
};
const markSeen = () => {
    try { window.localStorage.setItem(SEEN_KEY, '1'); } catch (error) { /* 사생활 보호 모드 등: 이번에만 닫힘 */ }
};

// 보이는 첫 후보 영역에 강조 표시를 붙였다가 단계가 바뀌면 뗌
const useFocusTarget = (selectors, active) => {
    useEffect(() => {
        if (!active) return undefined;
        const target = selectors.map((selector) => document.querySelector(selector)).find((element) => element && element.offsetParent !== null);
        target?.classList.add(FOCUS_CLASS);
        return () => target?.classList.remove(FOCUS_CLASS);
    }, [selectors, active]);
};

const GuideCard = ({ step, index, received, onNext, onSkip }) => (
    <div className="map-guide" role="dialog" aria-label="지도 화면 사용 안내">
        <p className="map-guide__step">{index + 1} / {STEPS.length}</p>
        <h2 className="map-guide__title">{step.title}</h2>
        <p className="map-guide__body">{received && step.received ? step.received : step.body}</p>
        <div className="map-guide__actions">
            <button type="button" className="map-guide__skip" onClick={onSkip}>건너뛰기</button>
            <button type="button" className="map-guide__next" onClick={onNext}>{index === STEPS.length - 1 ? '시작하기' : '다음'}</button>
        </div>
    </div>
);

/** 지도 화면 첫 방문 안내: 장소 담기 → 순서·시간 → 저장·공유 (공유받은 일정·남의 일정으로 들어오면 1단계 문구가 바뀜) */
const MapGuide = () => {
    const [searchParams] = useSearchParams();
    const [index, setIndex] = useState(() => (readSeen() ? -1 : 0));
    const open = index >= 0;
    useFocusTarget(open ? STEPS[index].targets : STEPS[0].targets, open);
    if (!open) return null;
    const close = (completed) => { markSeen(); setIndex(-1); trackEvent(completed ? 'open_guide' : 'skip_guide', { tab: String(index + 1) }); };
    const next = () => (index === STEPS.length - 1 ? close(true) : setIndex(index + 1));
    const received = searchParams.has('plan') || searchParams.has('itinerary');
    return <GuideCard step={STEPS[index]} index={index} received={received} onNext={next} onSkip={() => close(false)} />;
};

export default MapGuide;
