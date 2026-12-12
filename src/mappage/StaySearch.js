import React, { useRef, useState } from 'react';
import { searchStays } from '../community/placeSearchApi';
import { stayFromPlace } from '../itinerary/dayEnds';

const SEARCH_STATUS = { IDLE: 'idle', LOADING: 'loading', DONE: 'done', ERROR: 'error' };

// 숙소 이름 찾기 (찾기 버튼·Enter 를 누를 때만 지도 검색 호출). 늦게 온 이전 결과는 버림
const useStaySearch = (provider, center) => {
    const [state, setState] = useState({ status: SEARCH_STATUS.IDLE, results: [] });
    const requestRef = useRef(0);
    const search = (keyword) => {
        const requestId = requestRef.current + 1;
        requestRef.current = requestId;
        setState({ status: SEARCH_STATUS.LOADING, results: [] });
        searchStays(provider, keyword, center)
            .then((results) => { if (requestRef.current === requestId) setState({ status: SEARCH_STATUS.DONE, results }); })
            .catch(() => { if (requestRef.current === requestId) setState({ status: SEARCH_STATUS.ERROR, results: [] }); });
    };
    return { ...state, search };
};

const ResultItem = ({ place, onPick }) => (
    <li>
        <button type="button" onClick={() => onPick(stayFromPlace(place))}>
            <span className="stay-search__name">{place.isLodging && '🛏 '}{place.name}</span>
            <span className="stay-search__address">{[place.isLodging ? '' : place.category, place.address].filter(Boolean).join(' · ')}</span>
        </button>
    </li>
);

const SearchResults = ({ status, results, onPick }) => {
    if (status === SEARCH_STATUS.LOADING) return <p className="stay-search__message" role="status">찾는 중…</p>;
    if (status === SEARCH_STATUS.ERROR) return <p className="stay-search__message">지금은 숙소를 찾을 수 없어요. 잠시 뒤 다시 해 보세요.</p>;
    if (status === SEARCH_STATUS.DONE && results.length === 0) return <p className="stay-search__message">찾는 숙소가 없어요. 이름을 다르게 적어 보세요.</p>;
    return <ul className="stay-search__results">{results.map((place) => <ResultItem key={place.id} place={place} onPick={onPick} />)}</ul>;
};

/** 숙소 이름으로 찾아 고르기. onPick(숙소), onCancel 이 있으면 취소 버튼 */
const StaySearch = ({ provider, center, onPick, onCancel, label = '숙소 이름으로 찾기' }) => {
    const [keyword, setKeyword] = useState('');
    const { status, results, search } = useStaySearch(provider, center);
    const onSubmit = (event) => {
        event.preventDefault();
        if (keyword.trim()) search(keyword.trim());
    };
    return (
        <div className="stay-search">
            <form className="stay-search__form" onSubmit={onSubmit} role="search">
                <input type="search" value={keyword} onChange={(e) => setKeyword(e.target.value)} placeholder={label} aria-label={label} autoFocus={Boolean(onCancel)} />
                <button type="submit" className="is-primary">찾기</button>
                {onCancel && <button type="button" onClick={onCancel}>취소</button>}
            </form>
            <SearchResults status={status} results={results} onPick={onPick} />
        </div>
    );
};

export default StaySearch;
