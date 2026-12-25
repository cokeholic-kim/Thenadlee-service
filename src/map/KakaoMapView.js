import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import './MapView.scss';
import { fitPaddingOf } from './fitPadding';
import useFitPoints from './useFitPoints';
import { PIN_HEIGHT, PIN_WIDTH, pinIconUrl } from './markerIcon';

const DEFAULT_LEVEL = 8;
const LINE_WEIGHT = 5;
const LINE_OPACITY = 0.85;

const NO_POINTS = [];
// 지도에서 보기로 고른 장소: 이보다 멀리 보고 있으면 이 단계까지 확대, 다른 표시보다 위에
const FOCUS_LEVEL = 5;
const HIGHLIGHT_Z_INDEX = 10;
// 장소 말풍선은 다른 표시보다 위
const POPUP_Z_INDEX = 20;

const toLatLng = (point) => new window.kakao.maps.LatLng(point.lat, point.lng);

// 장소 이름표 (Google 화면의 InfoWindow 와 같은 역할)
const labelContent = (text) => {
    const element = document.createElement('div');
    element.className = 'map-label';
    element.textContent = text;
    return element;
};

// 크기가 바뀌어도 보던 곳이 가운데에 남게 다시 그림
const relayoutKeepingCenter = (map) => {
    const center = map.getCenter();
    map.relayout();
    map.setCenter(center);
};

// 종류 색이 있으면 색·번호 핀, 없으면 카카오 기본 핀
const markerImage = (marker) => (marker.color ? new window.kakao.maps.MarkerImage(pinIconUrl(marker.color, marker.badge, marker.glyph),
    new window.kakao.maps.Size(PIN_WIDTH, PIN_HEIGHT), { offset: new window.kakao.maps.Point(PIN_WIDTH / 2, PIN_HEIGHT) }) : undefined);

const drawMarkers = (map, markers) => markers.flatMap((marker) => {
    const position = toLatLng(marker);
    const image = markerImage(marker);
    const pin = new window.kakao.maps.Marker({ map, position, ...(image ? { image } : {}) });
    if (!marker.label) return [pin];
    const label = new window.kakao.maps.CustomOverlay({ map, position, content: labelContent(marker.label), yAnchor: 2.6 });
    return [pin, label];
});

// 고른 장소 표시: 파동 점 + 이름표 (이름은 textContent 로만 넣음)
const highlightContent = (label) => {
    const root = document.createElement('div');
    root.className = 'map-highlight';
    ['map-highlight__pulse', 'map-highlight__dot', 'map-highlight__label'].forEach((name) => {
        const part = document.createElement(name.endsWith('label') ? 'div' : 'span');
        part.className = name;
        root.appendChild(part);
    });
    root.lastChild.textContent = label;
    return root;
};

const useHighlight = (map, highlight) => {
    useEffect(() => {
        if (!map || !highlight) return undefined;
        const position = toLatLng(highlight);
        const overlay = new window.kakao.maps.CustomOverlay({ map, position, content: highlightContent(highlight.label), zIndex: HIGHLIGHT_Z_INDEX });
        if (map.getLevel() > FOCUS_LEVEL) map.setLevel(FOCUS_LEVEL);
        map.panTo(position);
        return () => overlay.setMap(null);
    }, [map, highlight]);
};

const drawLines = (map, lines) => lines.map((line) => new window.kakao.maps.Polyline({
    map,
    path: line.path.map(toLatLng),
    strokeColor: line.color,
    strokeWeight: line.dashed ? 3 : LINE_WEIGHT,
    strokeOpacity: LINE_OPACITY,
    strokeStyle: line.dashed ? 'shortdash' : 'solid',
}));

// 그린 요소를 지우고 다시 그리는 효과 (마커·경로가 바뀔 때마다)
const useOverlays = (map, draw, items) => {
    useEffect(() => {
        if (!map) return undefined;
        const overlays = draw(map, items);
        return () => overlays.forEach((overlay) => overlay.setMap(null));
    }, [map, draw, items]);
};

const useKakaoMap = (containerRef, center, onReady, onClick) => {
    const [map, setMap] = useState(null);
    useEffect(() => {
        const created = new window.kakao.maps.Map(containerRef.current, { center: toLatLng(center), level: DEFAULT_LEVEL });
        // 지도 영역 크기가 바뀌면(모바일 회전, 높이 조절 등) 다시 그리기
        const observer = new ResizeObserver(() => relayoutKeepingCenter(created));
        observer.observe(containerRef.current);
        setMap(created);
        onReady?.({ panTo: (point) => created.panTo(toLatLng(point)) });
        return () => observer.disconnect();
    }, []); // eslint-disable-line react-hooks/exhaustive-deps
    useEffect(() => {
        if (!map || !onClick) return undefined;
        const handler = (event) => onClick({ lat: event.latLng.getLat(), lng: event.latLng.getLng() });
        window.kakao.maps.event.addListener(map, 'click', handler);
        return () => window.kakao.maps.event.removeListener(map, 'click', handler);
    }, [map, onClick]);
    return map;
};

// 지도 누름 → onPointClick({ lat, lng, level }) (level: 확대 단계, 1이 가장 가까움)
const usePointClick = (map, onPointClick) => {
    useEffect(() => {
        if (!map || !onPointClick) return undefined;
        const handler = (event) => onPointClick({ lat: event.latLng.getLat(), lng: event.latLng.getLng(), level: map.getLevel() });
        window.kakao.maps.event.addListener(map, 'click', handler);
        return () => window.kakao.maps.event.removeListener(map, 'click', handler);
    }, [map, onPointClick]);
};

// 말풍선: 좌표 바로 위(아래쪽 가운데가 좌표)에 상자를 띄우고, 내용은 React 로 그 상자 안에 그림
//   clickable 이라 말풍선을 눌러도 지도 누름으로 넘어가지 않음
const usePopupBox = (map, position) => {
    const [element] = useState(() => document.createElement('div'));
    useEffect(() => {
        if (!map || !position) return undefined;
        const overlay = new window.kakao.maps.CustomOverlay({ map, position: toLatLng(position), content: element,
            xAnchor: 0.5, yAnchor: 1, zIndex: POPUP_Z_INDEX, clickable: true });
        return () => overlay.setMap(null);
    }, [map, position, element]);
    return element;
};

// 장소가 모두 보이게 맞춤 (한 곳이면 그 위치로 이동)
const fitTo = (map, points) => {
    if (points.length === 1) {
        map.panTo(toLatLng(points[0]));
        return;
    }
    const bounds = new window.kakao.maps.LatLngBounds();
    points.forEach((point) => bounds.extend(toLatLng(point)));
    const { top, right, bottom, left } = fitPaddingOf(map.getNode());
    map.setBounds(bounds, top, right, bottom, left);
};

/**
 * 카카오 지도. props: center {lat,lng}, markers [{lat,lng,label}], lines [{path,color,dashed}],
 * onReady({ panTo }), onClick({lat,lng}), focus {lat,lng}(바뀌면 그 위치로 이동), fitTo [{lat,lng}](바뀌면 모두 보이게 맞춤),
 * highlight {lat,lng,label}(그 위치로 이동해 강조 표시), onPointClick({lat,lng,level}), popup { position, content }(지도 위 말풍선), className, style
 */
const KakaoMapView = ({ center, markers = [], lines = [], onReady, onClick, onPointClick, popup, focus, fitTo: fitPoints, highlight, className, style }) => {
    const containerRef = useRef(null);
    const map = useKakaoMap(containerRef, center, onReady, onClick);
    usePointClick(map, onPointClick);
    const popupBox = usePopupBox(map, popup?.position);
    useOverlays(map, drawMarkers, markers);
    useOverlays(map, drawLines, lines);
    useFitPoints(map && containerRef.current, fitPoints || NO_POINTS, (points) => fitTo(map, points), highlight || focus);
    useHighlight(map, highlight);
    useEffect(() => {
        if (map && focus) map.panTo(toLatLng(focus));
    }, [map, focus]);
    return (
        <>
            <div ref={containerRef} className={className} style={style} />
            {popup && createPortal(popup.content, popupBox)}
        </>
    );
};

export default KakaoMapView;
