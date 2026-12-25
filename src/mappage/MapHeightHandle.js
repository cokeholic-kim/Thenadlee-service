import React, { useLayoutEffect, useRef, useState } from 'react';
import { MAP_HEIGHT, clampMapHeight, draggedMapHeight, readMapHeight, saveMapHeight, toggledMapHeight } from './mapHeight';

// 이만큼 움직여야 끌기로 봄 (그보다 작으면 누름)
const DRAG_THRESHOLD_PX = 5;
const KEY_STEPS = { ArrowUp: -5, ArrowDown: 5 };

// 높이는 손잡이를 감싼 지도 상자의 CSS 변수로만 바꿈 (끄는 동안 지도 화면 전체를 다시 그리지 않게)
const useMapHeight = (handleRef) => {
    const [height, setHeight] = useState(readMapHeight);
    useLayoutEffect(() => {
        handleRef.current.parentElement.style.setProperty('--map-height', `${height}vh`);
    }, [handleRef, height]);
    const change = (next) => { setHeight(next); saveMapHeight(next); };
    return { height, setHeight, change };
};

const useHeightDrag = ({ height, setHeight, change }) => {
    const drag = useRef(null);
    const onPointerDown = (event) => {
        const startPx = event.currentTarget.previousElementSibling.offsetHeight;
        drag.current = { startY: event.clientY, startHeight: height, startPx, moved: false };
        event.currentTarget.setPointerCapture(event.pointerId);
    };
    const onPointerMove = (event) => {
        const session = drag.current;
        if (!session) return;
        const movedPx = event.clientY - session.startY;
        session.moved = session.moved || Math.abs(movedPx) >= DRAG_THRESHOLD_PX;
        if (session.moved) setHeight(draggedMapHeight(session, movedPx));
    };
    const onPointerEnd = () => {
        if (drag.current?.moved) saveMapHeight(height);
        // 끌고 놓을 때 뒤따르는 클릭은 누름으로 보지 않음
        setTimeout(() => { drag.current = null; });
    };
    const onClick = () => { if (!drag.current?.moved) change(toggledMapHeight(height)); };
    return { onPointerDown, onPointerMove, onPointerUp: onPointerEnd, onPointerCancel: onPointerEnd, onClick };
};

// 휴대폰: 지도와 아래 목록 사이 손잡이. 끌면 높이가 바뀌고, 누르면 크게/기본으로 (PC 에서는 CSS 로 숨김)
const MapHeightHandle = () => {
    const handleRef = useRef(null);
    const mapHeight = useMapHeight(handleRef);
    const { height, change } = mapHeight;
    const handlers = useHeightDrag(mapHeight);
    const label = height > MAP_HEIGHT.DEFAULT ? '지도 작게' : '지도 크게';
    const onKeyDown = (event) => {
        if (!KEY_STEPS[event.key]) return;
        event.preventDefault();
        change(clampMapHeight(height + KEY_STEPS[event.key]));
    };
    return (
        <button type="button" ref={handleRef} className="map-height-handle" aria-label={`${label} (끌거나 위·아래 화살표 키로 높이 조절)`} onKeyDown={onKeyDown} {...handlers}>
            <span className="map-height-handle__grip" aria-hidden="true"/>
            <span className="map-height-handle__label" aria-hidden="true">{label}</span>
        </button>
    );
};

export default MapHeightHandle;
