import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { addExternalPlace } from '../api/communityApi';
import { setLeft } from '../modules/add';
import { getApiErrorMessage } from '../util/apiError';
import { toast, toastError } from '../ui/feedback';
import { loginPathHere } from '../session/loginPath';
import { requestSpotForm } from '../mappage/mapPanelEvents';
import { placeDirectionsUrl, placeLinkLabel, placeMapUrl, serverProvider } from './externalPlace';
import useSameSpot from './useSameSpot';
import StayFromPopup from '../mappage/StayFromPopup';
import './PlacePopup.scss';

const isInPlan = (days, spotId) => days.some((spots) => spots.some((item) => item.id === spotId));
// 이 지도 장소를 외부 장소로 이미 담았는지 (서버 기록 번호를 몰라도 지도 장소 ID 로 확인)
const isPlaceInPlan = (days, place) => days.some((spots) => spots.some((item) => item.placeId === place.id));

// 지도에서 찾은 장소 → 서버에 담을 장소 기록을 만들고 지금 일차에 담음
const useAddPlace = (cityName, onDone) => {
    const dispatch = useDispatch();
    const days = useSelector((state) => state.add.days);
    const [adding, setAdding] = useState(false);
    const add = async (place) => {
        setAdding(true);
        try {
            const spot = await addExternalPlace(cityName, { provider: serverProvider(place.provider), placeId: place.id, name: place.name, lat: place.position.lat, lng: place.position.lng });
            const already = isInPlan(days, spot.id);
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

const PopupHead = ({ place, links, onClose }) => (
    <div className="place-popup__head">
        <a className="place-popup__name" href={links.detail} target="_blank" rel="noopener noreferrer" title={placeLinkLabel(links.provider)}>
            {place.name} <span aria-hidden="true">›</span>
        </a>
        <button type="button" className="place-popup__close" onClick={onClose} aria-label="닫기">×</button>
    </div>
);

// 평점·리뷰 수 (Google 만, 카카오는 공개 API 에 없어 표시하지 않음)
const RATING_STARS = 5;
const PopupRating = ({ rating, count }) => (rating == null ? null : (
    <p className="place-popup__rating" aria-label={`평점 ${rating}점, 리뷰 ${count ?? 0}개`}>
        <strong>{rating.toFixed(1)}</strong>
        <span className="place-popup__stars" aria-hidden="true">{'★'.repeat(Math.round(rating))}{'☆'.repeat(RATING_STARS - Math.round(rating))}</span>
        {count != null && <span className="place-popup__count">({count.toLocaleString()})</span>}
    </p>
));

// 대표 사진 + 올린 사람 (Google 정책상 사진과 함께 표시)
const PopupPhoto = ({ photo, detailUrl }) => (
    <div className="place-popup__photo">
        <a href={detailUrl} target="_blank" rel="noopener noreferrer"><img src={photo.url} alt="" /></a>
        {photo.author && (photo.authorUrl
            ? <a className="place-popup__credit" href={photo.authorUrl} target="_blank" rel="noopener noreferrer">{photo.author}</a>
            : <span className="place-popup__credit">{photo.author}</span>)}
    </div>
);

const PopupFacts = ({ place, links }) => (
    <div className="place-popup__facts">
        <PopupRating rating={place.rating} count={place.ratingCount} />
        {place.category && <p className="place-popup__category">{place.category}</p>}
        {place.address && <p>{place.address}</p>}
        {place.jibunAddress && <p className="place-popup__sub">(지번) {place.jibunAddress}</p>}
        {place.phone && <p><a className="place-popup__phone" href={`tel:${place.phone}`}>{place.phone}</a></p>}
        <p className="place-popup__links">
            <a href={links.detail} target="_blank" rel="noopener noreferrer">리뷰·사진 보기</a>
            <a href={links.directions} target="_blank" rel="noopener noreferrer">길찾기</a>
        </p>
    </div>
);

// 근처에 다른 장소가 더 있으면 바꿔 보기 (누른 곳이 가장 가까운 장소가 아닐 수 있음)
const NearbyChips = ({ nearby, onSelect }) => (nearby.length === 0 ? null : (
    <div className="place-popup__nearby">
        <span>근처</span>
        {nearby.map((other) => <button key={other.id} type="button" onClick={() => onSelect(other)}>{other.name}</button>)}
    </div>
));

const InPlanButton = () => <button type="button" className="is-done" disabled>✓ 이미 일정에 있어요</button>;

// 이미 추천 장소인 곳: 추천 장소(사진·소개 있음)로 담기 + 추천 장소 보기 (새로 등록·외부 장소 담기는 막음)
const TwinActions = ({ twin, onClose, onLocate }) => {
    const days = useSelector((state) => state.add.days);
    const dispatch = useDispatch();
    const addTwin = () => { dispatch(setLeft(twin)); toast(`추천 장소 "${twin.spotName}"을(를) 일정에 담았어요.`); onClose(); };
    return (
        <>
            <p className="place-popup__twin">추천 장소 <strong>{twin.spotName}</strong>에 이미 있는 곳이에요.</p>
            <div className="place-popup__actions">
                {isInPlan(days, twin.id) ? <InPlanButton /> : <button type="button" className="is-primary" onClick={addTwin}>추천 장소로 담기</button>}
                <button type="button" onClick={() => { onClose(); onLocate(twin); }}>추천 장소 보기</button>
            </div>
        </>
    );
};

// 추천 장소에 없는 곳: 외부 장소로 일정에 담기(로그인) + 추천 장소로 등록
const PlaceActions = ({ place, cityName, onClose }) => {
    const isLogin = useSelector((state) => state.logincheck.isLogin);
    const days = useSelector((state) => state.add.days);
    const { adding, add } = useAddPlace(cityName, onClose);
    const addButton = isLogin
        ? <button type="button" className="is-primary" onClick={() => add(place)} disabled={adding}>{adding ? '담는 중…' : '일정에 담기'}</button>
        : <Link className="is-primary" to={loginPathHere()}>로그인하고 담기</Link>;
    return (
        <div className="place-popup__actions">
            {isPlaceInPlan(days, place) ? <InPlanButton /> : addButton}
            <button type="button" onClick={() => { requestSpotForm({ name: place.name, position: place.position }); onClose(); }}>추천 장소로 등록</button>
        </div>
    );
};

const PopupActions = ({ place, cityName, onClose, onLocate }) => {
    const twin = useSameSpot(place, cityName);
    return twin ? <TwinActions twin={twin} onClose={onClose} onLocate={onLocate} />
        : <PlaceActions place={place} cityName={cityName} onClose={onClose} />;
};

/**
 * 지도 위 장소 말풍선 (지도에서 바로 누르거나 이름으로 찾은 장소)
 *   정보는 지도 검색 결과만 보여 주고 저장하지 않음, 리뷰·사진은 그 지도로 연결
 */
const PlacePopup = ({ place, nearby = [], cityName, onSelect, onClose, onLocate }) => {
    const provider = serverProvider(place.provider);
    const links = { provider, detail: placeMapUrl({ placeProvider: provider, placeId: place.id, name: place.name }),
        directions: placeDirectionsUrl({ placeProvider: provider, placeId: place.id, name: place.name, position: place.position }) };
    return (
        <div className="place-popup" role="dialog" aria-label={`${place.name} 정보`}>
            <PopupHead place={place} links={links} onClose={onClose} />
            <div className="place-popup__body">
                <PopupFacts place={place} links={links} />
                {place.photo && <PopupPhoto photo={place.photo} detailUrl={links.detail} />}
            </div>
            <NearbyChips nearby={nearby} onSelect={onSelect} />
            <PopupActions place={place} cityName={cityName} onClose={onClose} onLocate={onLocate} />
            <StayFromPopup place={place} onClose={onClose} />
        </div>
    );
};

export const PlacePopupLoading = ({ onClose }) => (
    <div className="place-popup is-loading" role="status">
        <span>이 위치의 장소를 찾는 중…</span>
        <button type="button" className="place-popup__close" onClick={onClose} aria-label="닫기">×</button>
    </div>
);

export default PlacePopup;
