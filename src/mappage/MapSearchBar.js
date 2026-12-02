import React, { useEffect, useRef, useState } from 'react';
import { useSelector } from 'react-redux';
import { FiSearch, FiX } from 'react-icons/fi';
import { searchPlaces } from '../community/placeSearchApi';
import { categoryLabel } from '../community/spotCategories';
import { requestPlacePopup } from './mapPanelEvents';
import useSameSpot from '../community/useSameSpot';
import { usePopularSpots } from '../ranking/useCityRankings';
import './MapSearchBar.scss';

// 지도 위 검색창: 추천 장소(이 여행지 목록에서 이름이 맞는 곳) + 지도 검색(국내 카카오·해외 Google)
//   글자를 치기 전에 누르면 "많이 가는 곳" 순위 제안 (관광공사 내비게이션 검색 기준, 국내 여행지만)
//   추천 장소는 지도에서 위치 표시, 지도 검색 결과는 그 위치로 옮겨 장소 말풍선(정보·일정에 담기)
const MAP_RESULT_LIMIT = 10;
const SUGGESTION_COUNT = 5;
const SPOT_RESULT_LIMIT = 3;
const FAILED = 'FAILED';

const normalize = (text) => text.replace(/\s/g, '').toLowerCase();
const useSpotMatches = (keyword) => useSelector((state) => state.add.data)
    .filter((spot) => keyword && normalize(spot.spotName).includes(normalize(keyword)))
    .slice(0, SPOT_RESULT_LIMIT);

const useMapSearch = (provider, center) => {
    const [state, setState] = useState({ keyword: '', places: null, searching: false });
    const run = async (keyword) => {
        if (!keyword.trim()) return;
        setState({ keyword, places: null, searching: true });
        try {
            setState({ keyword, places: await searchPlaces(provider, keyword.trim(), center, MAP_RESULT_LIMIT), searching: false });
        } catch (error) {
            setState({ keyword, places: FAILED, searching: false });
        }
    };
    return { ...state, run, clear: () => setState({ keyword: '', places: null, searching: false }) };
};

// 검색창 밖을 누르거나 Esc 를 누르면 목록 닫기
const useDismiss = (ref, open, onDismiss) => {
    useEffect(() => {
        if (!open) return undefined;
        const onDown = (event) => { if (!ref.current?.contains(event.target)) onDismiss(); };
        const onKey = (event) => { if (event.key === 'Escape') onDismiss(); };
        document.addEventListener('mousedown', onDown);
        document.addEventListener('keydown', onKey);
        return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
    }, [ref, open, onDismiss]);
};

const SpotResults = ({ spots, onPick }) => (spots.length === 0 ? null : (
    <>
        <p className="map-search__group">추천 장소</p>
        {spots.map((spot) => (
            <li key={`spot-${spot.id}`}>
                <button type="button" onClick={() => onPick(spot)}>
                    <strong>{spot.spotName} <span className="map-search__badge">추천</span></strong>
                    <span>{categoryLabel(spot.category) || '이 여행지 추천 장소'}</span>
                </button>
            </li>
        ))}
    </>
));

// 지도 검색 결과 한 줄: 이미 추천 장소인 곳은 "추천 장소" 표시 (누르면 말풍선에서 추천 장소로 담기 안내)
const PlaceRow = ({ place, cityName, onPick }) => {
    const twin = useSameSpot(place, cityName);
    return (
        <li>
            <button type="button" onClick={() => onPick(place)}>
                <strong>{place.name} {twin && <span className="map-search__badge is-twin">추천 장소</span>}</strong>
                <span>{[place.category, place.address].filter(Boolean).join(' · ')}</span>
            </button>
        </li>
    );
};

const PlaceResults = ({ places, searching, cityName, onPick }) => {
    if (searching) return <p className="map-search__note">찾는 중…</p>;
    if (places === FAILED) return <p className="map-search__note">지금은 검색할 수 없어요. 잠시 뒤 다시 해 주세요.</p>;
    if (!places) return null;
    if (places.length === 0) return <p className="map-search__note">지도에서 찾은 장소가 없어요. 다른 이름으로 찾아보세요.</p>;
    return (
        <>
            <p className="map-search__group">지도 검색</p>
            {places.map((place) => <PlaceRow key={place.id} place={place} cityName={cityName} onPick={onPick} />)}
        </>
    );
};

// 검색 전 제안: 많이 가는 곳 TOP 5 (누르면 지도에서 위치 표시, 이미 담은 곳은 표시)
const PopularSuggestions = ({ popular, onPick }) => {
    const days = useSelector((state) => state.add.days);
    const planned = new Set(days.flat().map((spot) => spot.id));
    return (
        <>
            <p className="map-search__group">👣 많이 가는 곳 <span className="map-search__basis">{popular.basis} · {popular.period}</span></p>
            {popular.items.map(({ spot, rank }) => (
                <li key={`popular-${spot.id}`}>
                    <button type="button" className="map-search__ranked" onClick={() => onPick(spot)}>
                        <span className="map-search__rank">{rank}</span>
                        <strong>{spot.spotName} {planned.has(spot.id) && <span className="map-search__badge is-done">담음</span>}</strong>
                        <span>{categoryLabel(spot.category)}</span>
                    </button>
                </li>
            ))}
        </>
    );
};

const SearchInput = ({ value, onChange, onSubmit, onClear, onFocus }) => (
    <form className="map-search__box" role="search" onSubmit={(e) => { e.preventDefault(); onSubmit(); }}>
        <FiSearch aria-hidden="true" className="map-search__icon" />
        <input value={value} onChange={(e) => onChange(e.target.value)} onFocus={onFocus} placeholder="장소·가게 이름으로 찾기 (예: 동문시장)" aria-label="지도에서 장소 찾기" enterKeyHint="search" />
        {value && <button type="button" className="map-search__clear" onClick={onClear} aria-label="검색어 지우기"><FiX aria-hidden="true" /></button>}
        <button type="submit" className="map-search__submit">검색</button>
    </form>
);

/** 지도 위 가운데 검색창 + 아래로 펼쳐지는 결과 목록 */
const MapSearchBar = ({ provider, center, cityName, onLocate }) => {
    const ref = useRef(null);
    const [text, setText] = useState('');
    const [open, setOpen] = useState(false);
    const search = useMapSearch(provider, center);
    const spots = useSpotMatches(search.keyword);
    useDismiss(ref, open, () => setOpen(false));
    const submit = () => { if (text.trim()) { search.run(text); setOpen(true); } };
    const clear = () => { setText(''); search.clear(); setOpen(false); };
    const pickSpot = (spot) => { setOpen(false); onLocate(spot); };
    const pickPlace = (place) => { setOpen(false); requestPlacePopup(place); };
    const popular = usePopularSpots(cityName, SUGGESTION_COUNT);
    // 검색어가 비어 있으면 순위 제안, 검색했으면 검색 결과
    const suggesting = text.trim() === '' || !search.keyword;
    return (
        <div className="map-search" ref={ref}>
            <SearchInput value={text} onChange={setText} onSubmit={submit} onClear={clear} onFocus={() => setOpen(true)} />
            {open && suggesting && popular && (
                <ul className="map-search__results" aria-label="많이 가는 곳"><PopularSuggestions popular={popular} onPick={pickSpot} /></ul>
            )}
            {open && !suggesting && (
                <ul className="map-search__results" aria-label="검색 결과">
                    <SpotResults spots={spots} onPick={pickSpot} />
                    <PlaceResults places={search.places} searching={search.searching} cityName={cityName} onPick={pickPlace} />
                </ul>
            )}
        </div>
    );
};

export default MapSearchBar;
