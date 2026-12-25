import React, { useEffect, useState } from 'react';
import { GoogleMap, InfoWindowF, MarkerF, OverlayViewF, PolylineF } from '@react-google-maps/api';
import { FILE_URL } from '../config/apiurl';
import './MapView.scss';
import { fitPaddingOf } from './fitPadding';
import { PIN_HEIGHT, PIN_WIDTH, pinIconUrl } from './markerIcon';

const DEFAULT_ZOOM = 12;
const LINE_WEIGHT = 5;
const LINE_OPACITY = 0.85;
const NO_POINTS = [];
// 지도에서 보기로 고른 장소: 이보다 멀리 보고 있으면 이 배율까지 확대
const FOCUS_ZOOM = 15;
const HIGHLIGHT_PANE = 'floatPane';
const MAP_OPTIONS = { mapTypeControl: false, streetViewControl: false, fullscreenControl: false };

// 경로를 못 찾은 구간은 점선
const dashedOptions = (color) => ({
    strokeColor: color,
    strokeOpacity: 0,
    icons: [{ icon: { path: 'M 0,-1 0,1', strokeOpacity: 1, scale: 3 }, offset: '0', repeat: '14px' }],
});

const lineOptions = (line) => (line.dashed ? dashedOptions(line.color)
    : { strokeColor: line.color, strokeOpacity: LINE_OPACITY, strokeWeight: LINE_WEIGHT });

// 이름표를 핀 바로 위에 두는 세로 위치 (이름표는 핀 윗부분 기준으로 놓이므로 색 핀은 더 올리지 않음)
const DEFAULT_PIN_LABEL_OFFSET = -47;
const COLOR_PIN_LABEL_OFFSET = 0;

// 종류 색이 있으면 색·번호 핀
const pinIcon = (marker) => ({
    url: pinIconUrl(marker.color, marker.badge, marker.glyph),
    scaledSize: new window.google.maps.Size(PIN_WIDTH, PIN_HEIGHT),
    anchor: new window.google.maps.Point(PIN_WIDTH / 2, PIN_HEIGHT),
});

const LabeledMarker = ({ marker, icon }) => (
    <MarkerF position={{ lat: marker.lat, lng: marker.lng }} icon={marker.color ? pinIcon(marker) : icon}>
        {marker.label && (
            <InfoWindowF position={{ lat: marker.lat, lng: marker.lng }} options={{ pixelOffset: new window.google.maps.Size(0, marker.color ? COLOR_PIN_LABEL_OFFSET : DEFAULT_PIN_LABEL_OFFSET) }}>
                <div className="map-label">{marker.label}</div>
            </InfoWindowF>
        )}
    </MarkerF>
);

// 고른 장소 표시: 파동 점 + 이름표 (카카오 화면과 같은 모양)
const HighlightPoint = ({ highlight }) => (
    <OverlayViewF position={{ lat: highlight.lat, lng: highlight.lng }} mapPaneName={HIGHLIGHT_PANE}>
        <div className="map-highlight">
            <span className="map-highlight__pulse" />
            <span className="map-highlight__dot" />
            <div className="map-highlight__label">{highlight.label}</div>
        </div>
    </OverlayViewF>
);

const useHighlightFocus = (map, highlight) => {
    useEffect(() => {
        if (!map || !highlight) return;
        if (map.getZoom() < FOCUS_ZOOM) map.setZoom(FOCUS_ZOOM);
        map.panTo({ lat: highlight.lat, lng: highlight.lng });
    }, [map, highlight]);
};

// focus 가 바뀌면 그 위치로 이동 (지도 중심을 focus 로 묶어 두면 focus 가 없어질 때 처음 중심으로 되돌아감)
const usePanTo = (map, focus) => {
    useEffect(() => {
        if (map && focus) map.panTo(focus);
    }, [map, focus]);
};

// 담은 장소가 바뀌면 모두 보이게 맞춤 (한 곳이면 그 위치로 이동)
const useFitTo = (map, points) => {
    useEffect(() => {
        if (!map || points.length === 0) return;
        if (points.length === 1) {
            map.panTo(points[0]);
            return;
        }
        const bounds = new window.google.maps.LatLngBounds();
        points.forEach((point) => bounds.extend(point));
        map.fitBounds(bounds, fitPaddingOf(map.getDiv()));
    }, [map, points]);
};

// 지도를 누름: 지도에 원래 있는 가게·명소 표시면 onPlaceClick(placeId, 좌표) (Google 기본 정보 창 대신), 아니면 onClick·onPointClick(좌표)
const clickHandler = ({ onClick, onPlaceClick, onPointClick }) => (onClick || onPlaceClick || onPointClick ? (event) => {
    const point = { lat: event.latLng.lat(), lng: event.latLng.lng() };
    if (event.placeId && onPlaceClick) {
        event.stop();
        onPlaceClick(event.placeId, point);
        return;
    }
    onClick?.(point);
    onPointClick?.(point);
} : undefined);

// 말풍선: 아래쪽 가운데가 좌표에 오게, 말풍선 위 누름·끌기는 지도로 넘기지 않음
const popupOffset = (width, height) => ({ x: -width / 2, y: -height });
const blockMapHits = (element) => { if (element) window.google.maps.OverlayView.preventMapHitsAndGesturesFrom(element); };

const PlacePopupOverlay = ({ popup }) => (
    <OverlayViewF position={popup.position} mapPaneName={HIGHLIGHT_PANE} getPixelPositionOffset={popupOffset}>
        <div ref={blockMapHits}>{popup.content}</div>
    </OverlayViewF>
);

/**
 * Google 지도 (KakaoMapView 와 같은 props). markerIcon 'pin' 이면 기본 핀, 없으면 서비스 마커 이미지
 *   onPlaceClick 은 Google 만 (카카오 지도는 기본 장소 표시를 누르는 기능이 없음), popup { position, content } 지도 위 말풍선
 */
const GoogleMapView = ({ center, markers = [], lines = [], onReady, onClick, onPlaceClick, onPointClick, popup, focus, fitTo, highlight, className, style, zoom, markerIcon }) => {
    const [map, setMap] = useState(null);
    useFitTo(map, fitTo || NO_POINTS);
    useHighlightFocus(map, highlight);
    usePanTo(map, focus);
    const icon = markerIcon === 'pin' ? undefined : `${FILE_URL}/imgs/marker.gif`;
    return (
        <GoogleMap mapContainerClassName={className} mapContainerStyle={style} options={MAP_OPTIONS}
            center={center} zoom={zoom || DEFAULT_ZOOM}
            onLoad={(loaded) => { setMap(loaded); onReady?.({ panTo: (point) => loaded.panTo(point) }); }}
            onClick={clickHandler({ onClick, onPlaceClick, onPointClick })}>
            {lines.map((line, index) => <PolylineF key={`${index}-${line.color}`} path={line.path} options={lineOptions(line)} />)}
            {/* 순서만 바뀌면 마커를 다시 만들지 않음 (다시 만들면 이름표(InfoWindow)가 열리며 키보드 초점을 가져감) */}
            {markers.map((marker) => <LabeledMarker key={`${marker.lat}-${marker.lng}-${marker.label || ''}`} marker={marker} icon={icon} />)}
            {highlight && <HighlightPoint highlight={highlight} />}
            {popup && <PlacePopupOverlay popup={popup} />}
        </GoogleMap>
    );
};

export default GoogleMapView;
