import { useCallback, useMemo, useRef, useState } from 'react';
import { MAP_PROVIDERS } from '../map/mapProvider';
import { fetchGooglePlace, findKakaoPlacesNear } from '../community/placeSearchApi';
import { toast, toastError } from '../ui/feedback';
import { usePlacePopupRequest } from './mapPanelEvents';

// 지도를 바로 눌러 장소 말풍선 보기
//   Google: 지도에 원래 있는 가게·명소 표시를 누르면 그 장소 (placeId)
//   카카오: 기본 장소 표시를 누른 정보를 주지 않아서, 누른 좌표 근처를 확대 단계별 반경으로 찾아 가장 가까운 곳
const NEARBY_RADIUS_BY_LEVEL = { 1: 20, 2: 30, 3: 50, 4: 80, 5: 120 };
const ZOOM_HINT = '지도를 조금 더 확대한 뒤 장소를 누르면 정보를 볼 수 있어요.';
const NOT_FOUND = '이 위치에서 장소를 찾지 못했어요. 가게·명소 이름 위를 눌러 보세요.';
const LOAD_FAILED = '장소 정보를 불러오지 못했어요.';

let zoomHintShown = false;
const hintZoomOnce = () => {
    if (!zoomHintShown) toast(ZOOM_HINT);
    zoomHintShown = true;
};

// 늦게 온 응답이 그사이 누른 다른 곳의 말풍선을 덮지 않게 요청 번호로 확인
const useLatest = () => {
    const seq = useRef(0);
    return useCallback(() => {
        seq.current += 1;
        const mine = seq.current;
        return () => mine === seq.current;
    }, []);
};

const usePopupState = () => {
    const [popup, setPopup] = useState(null);
    const close = useCallback(() => setPopup(null), []);
    // pan: 이름으로 찾은 장소는 지도를 그 위치로 옮김 (지도에서 바로 누른 곳은 그대로)
    const show = useCallback((place, nearby = [], pan = false) => setPopup({ position: place.position, place, nearby, pan }), []);
    const loadingAt = useCallback((position, pan = false) => setPopup({ position, loading: true, pan }), []);
    // 근처 칩을 누르면 그 장소로 바꾸고, 보던 장소는 근처 목록으로
    const select = useCallback((place) => setPopup((current) => ({ position: place.position, place,
        nearby: [current.place, ...current.nearby].filter((other) => other.id !== place.id) })), []);
    const actions = useMemo(() => ({ close, show, loadingAt, select }), [close, show, loadingAt, select]);
    return { popup, actions };
};

// 카카오 지도 누름: 근처 장소 찾기 (Google 은 장소 표시가 아닌 곳을 누르면 닫기만)
const usePointLookup = (provider, state, begin) => useCallback((point) => {
    const radius = NEARBY_RADIUS_BY_LEVEL[point.level];
    if (provider !== MAP_PROVIDERS.KAKAO || !radius) {
        state.close();
        if (provider === MAP_PROVIDERS.KAKAO) hintZoomOnce();
        return;
    }
    const isLatest = begin();
    state.loadingAt(point);
    findKakaoPlacesNear(point, radius).then((places) => {
        if (!isLatest()) return;
        if (places.length === 0) { state.close(); toast(NOT_FOUND); return; }
        state.show(places[0], places.slice(1));
    }).catch(() => { if (isLatest()) { state.close(); toastError(LOAD_FAILED); } });
}, [provider, state, begin]);

// Google 장소 표시 누름: 그 장소 기본 정보
const usePlaceIdLookup = (state, begin) => useCallback((placeId, position, pan = false) => {
    const isLatest = begin();
    state.loadingAt(position, pan);
    fetchGooglePlace(placeId)
        .then((place) => { if (isLatest()) state.show(place, [], pan); })
        .catch(() => { if (isLatest()) { state.close(); toastError(LOAD_FAILED); } });
}, [state, begin]);

/** 지도 화면 말풍선 상태: popup { position, loading } 또는 { position, place, nearby } */
const useMapPlacePopup = (provider) => {
    const begin = useLatest();
    const { popup, actions } = usePopupState();
    const onPointClick = usePointLookup(provider, actions, begin);
    const onPlaceClick = usePlaceIdLookup(actions, begin);
    // 이름으로 찾은 장소: Google 은 평점·사진까지 다시 불러오고, 카카오는 검색 결과 그대로
    usePlacePopupRequest((place) => {
        if (place.provider === MAP_PROVIDERS.GOOGLE) onPlaceClick(place.id, place.position, true);
        else { begin(); actions.show(place, [], true); }
    });
    return { popup, close: actions.close, select: actions.select, onPointClick, onPlaceClick };
};

export default useMapPlacePopup;
