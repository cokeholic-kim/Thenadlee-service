import './RightControlbar.scss' ;
import { useParams, useSearchParams } from 'react-router-dom';
import AddSpot from './AddSpot';
import { useSelector } from 'react-redux';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { providerFor } from '../map/mapProvider';
import useSpotActions from '../community/useSpotActions';
import SpotModals from '../community/SpotModals';
import { GroupMapBanner } from '../group/GroupMapContext';
import { ALL_CATEGORIES, countCategories } from '../community/spotCategories';
import { countTags, hasTag, tagText } from '../community/spotTags';
import { CATEGORY_MIN_SPOTS } from '../seo/pageMeta';
import '../community/Community.scss';
import { useSpotCategoryRequest, useSpotFormRequest, useSpotTagRequest } from './mapPanelEvents';
import { usePopularRankMap } from '../ranking/useCityRankings';

// 필터에 보일 해시태그 수 (공식 → 많이 달린 순)
const MAX_TAG_FILTERS = 10;
const filterTags = (spots) => countTags(spots).filter((tag) => tag.official || tag.count >= CATEGORY_MIN_SPOTS).slice(0, MAX_TAG_FILTERS);

// 추천 장소 보기 필터 (서버 spot.source 값)
const SPOT_FILTERS = [
    { value: 'ALL', label: '모든 추천' },
    { value: 'OFFICIAL', label: '운영진 추천' },
    { value: 'USER', label: '여행자 추천' },
];

// 정렬: 추천순(운영진 → 여행자, 기본) / 인기순(많이 가는 곳 순위가 있는 장소 먼저) — 순위가 있는 여행지만 보임
const SORTS = { RECOMMENDED: 'RECOMMENDED', POPULAR: 'POPULAR' };
const SORT_OPTIONS = [
    { value: SORTS.RECOMMENDED, label: '추천순' },
    { value: SORTS.POPULAR, label: '인기순' },
];

const ToolbarSelect = ({ label, value, options, onChange }) => (
    <select aria-label={label} value={value} onChange={(event) => onChange(event.target.value)}>
        {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
    </select>
);

const Chip = ({ active, onClick, children }) => (
    <button type="button" className={active ? 'is-active' : ''} aria-pressed={active} onClick={onClick}>{children}</button>
);

// 다른 곳(구성 안내·비 예보·추천 페이지)에서 고른 칩이 가로로 밀려 안 보이면 보이는 곳까지 넘김
const useActiveChipInView = (activeKey) => {
    const rowRef = useRef(null);
    useEffect(() => {
        const row = rowRef.current;
        const chip = [...(row?.querySelectorAll('.is-active') || [])].pop();
        if (!chip) return;
        const hidden = chip.offsetLeft < row.scrollLeft || chip.offsetLeft + chip.offsetWidth > row.scrollLeft + row.clientWidth;
        if (hidden) row.scrollLeft = chip.offsetLeft;
    }, [activeKey]);
    return rowRef;
};

// 가로로 넘기는 한 줄: 그 도시 목록에 있는 종류(하나만 고름) + 해시태그(다시 누르면 풂)
const FilterChips = ({ filters }) => {
    const { categories, category, setCategory, tags, tag, setTag } = filters;
    const rowRef = useActiveChipInView(`${category}/${tag}`);
    if (categories.length < 2 && tags.length === 0) return null;
    return (
        <div className="spot-toolbar__chips" ref={rowRef} role="group" aria-label="장소 종류와 상황">
            <Chip active={category === ALL_CATEGORIES} onClick={() => setCategory(ALL_CATEGORIES)}>모든 종류</Chip>
            {categories.map((item) => <Chip key={item.value} active={category === item.value} onClick={() => setCategory(item.value)}>{item.label} {item.count}</Chip>)}
            {tags.map((item) => <Chip key={item.key} active={tag === item.key} onClick={() => setTag(tag === item.key ? null : item.key)}>{item.icon || ''} {tagText(item)} {item.count}</Chip>)}
        </div>
    );
};

const sortSpots = (spots, sort, rankMap) => {
    if (sort !== SORTS.POPULAR) return spots;
    const rankOf = (spot) => rankMap.get(spot.id) ?? Number.MAX_SAFE_INTEGER;
    return spots.map((spot, index) => ({ spot, index })).sort((a, b) => rankOf(a.spot) - rankOf(b.spot) || a.index - b.index).map((item) => item.spot);
};

const SpotToolbar = ({ filters, sort, onSort, onRegister }) => (
    <div className="spot-toolbar">
        <div className="spot-toolbar__controls">
            <ToolbarSelect label="추천한 사람" value={filters.source} options={SPOT_FILTERS} onChange={filters.setSource}/>
            {sort && <ToolbarSelect label="정렬" value={sort} options={SORT_OPTIONS} onChange={onSort}/>}
            <button type="button" className="spot-toolbar__register" onClick={onRegister}>+ 장소 등록</button>
        </div>
        <FilterChips filters={filters}/>
    </div>
);

// 보여 줄 장소가 없을 때: 고른 조건 때문이면 조건을 풀 수 있게
const EmptySpots = ({ filtered, onReset }) => (
    <div className="spot-empty">
        <p>{filtered ? '이 조건에 맞는 장소가 없어요.' : '더 보여 줄 추천 장소가 없어요. 지도에서 가게·명소를 눌러 담아 보세요.'}</p>
        {filtered && <button type="button" onClick={onReset}>모든 장소 보기</button>}
    </div>
);

// 내 일정 안내에서 온 요청: "구성 안내"는 그 종류만, "비 예보"는 그 태그만 (운영진·여행자 구분은 풂)
const usePanelFilterRequests = (setSource, setCategory, setTag) => {
    const showCategory = useCallback((value) => { setSource('ALL'); setCategory(value); }, [setSource, setCategory]);
    const showTag = useCallback((value) => { setSource('ALL'); setCategory(ALL_CATEGORIES); setTag(value); }, [setSource, setCategory, setTag]);
    useSpotCategoryRequest(showCategory);
    useSpotTagRequest(showTag);
};

// 출처(운영진·여행자)·종류·상황 태그를 함께 적용. 고른 종류가 목록에서 사라지면(일정에 다 담음 등) 전체로 되돌림
// 종류·상황 추천 페이지(/spots/도시/…)에서 넘어오면 ?category= 또는 ?tag= 로 처음 필터를 정함
const useSpotFilters = (spots) => {
    const [searchParams] = useSearchParams();
    const [source, setSource] = useState('ALL');
    const [picked, setCategory] = useState(() => searchParams.get('category') || ALL_CATEGORIES);
    const [pickedTag, setTag] = useState(() => searchParams.get('tag')?.toLowerCase() || null);
    usePanelFilterRequests(setSource, setCategory, setTag);
    const bySource = spots.filter((spot) => source === 'ALL' || spot.source === source);
    const categories = countCategories(bySource);
    const category = categories.some((option) => option.value === picked) ? picked : ALL_CATEGORIES;
    const byCategory = bySource.filter((spot) => category === ALL_CATEGORIES || spot.category === category);
    const tags = filterTags(byCategory);
    const tag = tags.some((option) => option.key === pickedTag) ? pickedTag : null;
    const visible = byCategory.filter((spot) => !tag || hasTag(spot, tag));
    const reset = () => { setSource('ALL'); setCategory(ALL_CATEGORIES); setTag(null); };
    return { source, setSource, category, setCategory, categories, tag, setTag, tags, visible, reset };
};

const SpotList = ({ spots, rankMap, highlightId, onLocate, onOpen }) => (
    <ul className="spot-list">
        {spots.map((spot) => <AddSpot key={spot.id} spot={spot} rank={rankMap.get(spot.id)} onLocate={onLocate} isLocated={highlightId === spot.id} onOpen={onOpen}/>)}
    </ul>
);

// 거르고 정렬한 목록 + 많이 가는 곳 순위 (관광공사 내비게이션 검색 기준, 국내 여행지만: 카드 순위·인기순 정렬)
const useShownSpots = (cityName, spots) => {
    const filters = useSpotFilters(spots);
    const rankMap = usePopularRankMap(cityName);
    const [sort, setSort] = useState(SORTS.RECOMMENDED);
    return { filters, rankMap, sort: rankMap.size > 0 && sort, setSort, shown: sortSpots(filters.visible, sort, rankMap) };
};

// 오른쪽 추천 장소 목록: 운영진 추천 / 여행자 추천 구분, 여행자 장소 등록
const RightControlbar = ({ place, onLocate, highlightId, mobileHidden }) => {
    const { places } = useParams();
    const actions = useSpotActions(places);
    const spots = useSelector((state) => state.add.right);
    const center = useMemo(() => ({ lat: place.lat, lng: place.lon }), [place.lat, place.lon]);
    const { filters, rankMap, sort, setSort, shown } = useShownSpots(places, spots);
    // 지도 장소 말풍선의 "추천 장소로 등록" → 이름·위치를 채운 등록 창
    useSpotFormRequest((prefill) => actions.open('form', null, prefill));
    return (
        <div className={`RightControlbar${mobileHidden ? ' is-mobile-hidden' : ''}`}>
            <h2 className="RightControlbar__title">추천 장소 <span>{shown.length}곳</span></h2>
            <GroupMapBanner/>
            <SpotToolbar filters={filters} sort={sort} onSort={setSort} onRegister={() => actions.open('form')}/>
            <SpotList spots={shown} rankMap={rankMap} highlightId={highlightId} onLocate={onLocate} onOpen={(spot) => actions.open('detail', spot)}/>
            {shown.length === 0 && <EmptySpots filtered={spots.length > 0} onReset={filters.reset}/>}
            <SpotModals cityName={places} center={center} provider={providerFor(place.region)} actions={actions}/>
        </div>
    );
};

export default RightControlbar;
