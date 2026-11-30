import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { addExternalPlace } from '../api/communityApi';
import { setLeft } from '../modules/add';
import { getApiErrorMessage } from '../util/apiError';
import { toast, toastError } from '../ui/feedback';
import LoginRequired from './LoginRequired';
import MapModal from './MapModal';
import PlaceSearch from './PlaceSearch';
import { fetchGooglePlace } from './placeSearchApi';
import { placeLinkLabel, placeMapUrl, serverProvider } from './externalPlace';
import './PlaceFinder.scss';

const SEARCH_HINT = '다른 이름으로 찾아보거나, 추천 장소 목록을 확인해 주세요.';
const SEARCH_PLACEHOLDER = '가게·시장·명소 이름 (예: 이태원 시장)';

// 추천 장소에 같은 이름이 있으면 그 장소를 담도록 안내 (띄어쓰기 무시)
const sameName = (a, b) => a.replace(/\s/g, '') === b.replace(/\s/g, '');
const useRecommendedTwin = (place) => useSelector((state) => (place ? state.add.data.find((spot) => sameName(spot.spotName, place.name)) : null));

// 지도에서 찾은 장소 → 서버에 담을 장소 기록을 만들고 지금 일차에 담음
const useAddPlace = (cityName, onDone) => {
    const dispatch = useDispatch();
    const days = useSelector((state) => state.add.days);
    const [adding, setAdding] = useState(false);
    const add = async (place) => {
        setAdding(true);
        try {
            const spot = await addExternalPlace(cityName, { provider: serverProvider(place.provider), placeId: place.id, name: place.name, lat: place.position.lat, lng: place.position.lng });
            const already = days.some((spots) => spots.some((item) => item.id === spot.id));
            if (!already) dispatch(setLeft(spot));
            toast(already ? '이미 일정에 담은 장소예요.' : `"${spot.spotName}"을(를) 일정에 담았어요.`);
            onDone();
        } catch (error) {
            toastError(getApiErrorMessage(error));
            setAdding(false);
        }
    };
    return { adding, add };
};

// Google 지도에서 원래 있는 장소 표시를 눌렀을 때: 그 장소 기본 정보를 불러옴
const useInitialPlace = (initialPlaceId, setPicked) => {
    const [loading, setLoading] = useState(Boolean(initialPlaceId));
    useEffect(() => {
        if (!initialPlaceId) return undefined;
        let cancelled = false;
        fetchGooglePlace(initialPlaceId)
            .then((place) => { if (!cancelled) setPicked(place); })
            .catch(() => { if (!cancelled) toastError('장소 정보를 불러오지 못했어요. 이름으로 찾아 주세요.'); })
            .finally(() => { if (!cancelled) setLoading(false); });
        return () => { cancelled = true; };
    }, [initialPlaceId, setPicked]);
    return loading;
};

const PlaceFacts = ({ place }) => {
    const placeProvider = serverProvider(place.provider);
    return (
        <div className="place-finder__facts">
            <h3>{place.name}</h3>
            {place.category && <p className="place-finder__category">{place.category}</p>}
            {place.address && <p>{place.address}</p>}
            {place.phone && <p><a href={`tel:${place.phone}`}>{place.phone}</a></p>}
            <a className="place-finder__link" href={placeMapUrl({ placeProvider, placeId: place.id, name: place.name })} target="_blank" rel="noopener noreferrer">
                {placeLinkLabel(placeProvider)} ↗
            </a>
        </div>
    );
};

const TwinNotice = ({ twin, onAddTwin }) => (
    <div className="place-finder__twin">
        <p>추천 장소에 "{twin.spotName}"이(가) 있어요. 사진·소개가 있는 추천 장소로 담을 수 있어요.</p>
        <button type="button" className="map-modal__button is-small" onClick={() => onAddTwin(twin)}>추천 장소로 담기</button>
    </div>
);

// 고른 장소 정보 + 일정에 담기 / 추천 장소로 등록
const PlaceCard = ({ place, cityName, onBack, onDone, onRegister, onAddTwin }) => {
    const isLogin = useSelector((state) => state.logincheck.isLogin);
    const twin = useRecommendedTwin(place);
    const { adding, add } = useAddPlace(cityName, onDone);
    return (
        <>
            <PlaceFacts place={place} />
            {twin && <TwinNotice twin={twin} onAddTwin={onAddTwin} />}
            <p className="map-modal__hint">리뷰·사진·영업시간은 위 링크에서 확인해 주세요. 담은 장소는 추천 목록에는 보이지 않고, 이 일정(공유·공개한 일정 포함)에서만 보여요.</p>
            {!isLogin && <LoginRequired action="장소를 일정에 추가" />}
            <div className="map-modal__actions place-finder__actions">
                <button type="button" className="map-modal__button" onClick={onBack}>다른 장소 찾기</button>
                <button type="button" className="map-modal__button" onClick={() => onRegister(place)}>추천 장소로 등록</button>
                {isLogin && <button type="button" className="map-modal__button is-primary" onClick={() => add(place)} disabled={adding}>{adding ? '담는 중…' : '일정에 담기'}</button>}
            </div>
        </>
    );
};

/**
 * 추천 장소에 없는 곳 찾기: 카카오맵(국내)·Google(해외) 검색 → 기본 정보·지도 링크 → 일정에 담기 또는 추천 장소로 등록
 *   initialPlaceId: Google 지도에서 누른 장소 (있으면 바로 정보 카드)
 */
const PlaceFinderModal = ({ cityName, center, provider, initialPlaceId, onClose, onRegister, onAddTwin }) => {
    const [picked, setPicked] = useState(null);
    const loading = useInitialPlace(initialPlaceId, setPicked);
    return (
        <MapModal title="추천에 없는 장소 찾기" onClose={onClose}>
            {loading && <p className="map-modal__message">장소 정보를 불러오는 중…</p>}
            {!loading && picked && <PlaceCard place={picked} cityName={cityName} onBack={() => setPicked(null)} onDone={onClose}
                onRegister={onRegister} onAddTwin={onAddTwin} />}
            {!loading && !picked && (
                <>
                    <p className="map-modal__message">추천 장소에 없는 가게·명소도 지도에서 찾아 일정에 담을 수 있어요.</p>
                    <PlaceSearch provider={provider} center={center} onPick={setPicked} hint={SEARCH_HINT} placeholder={SEARCH_PLACEHOLDER} />
                </>
            )}
        </MapModal>
    );
};

export default PlaceFinderModal;
