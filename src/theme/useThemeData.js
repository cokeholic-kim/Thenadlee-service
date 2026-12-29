import { useEffect, useState } from 'react';
import { fetchCityItineraries, fetchSpots } from '../api/communityApi';
import { fetchItinerary } from '../api/itineraryApi';
import { fetchArticles } from '../api/articleApi';
import { themeCities, themeItineraryIds, titleLookupCities } from './themeContent';

const EMPTY = { loading: true, spots: {}, plans: {}, itineraries: {}, articles: [] };

// 하나를 못 불러와도(비공개로 바뀐 일정 등) 나머지는 보여 줌
const loadEach = async (keys, load) => {
    const values = await Promise.all(keys.map((key) => load(key).catch(() => null)));
    return Object.fromEntries(keys.map((key, index) => [key, values[index]]).filter(([, value]) => value));
};

// 제목으로 적은 일정은 여행지 공개 일정에서 번호를 먼저 찾음
const loadItineraries = async (theme) => {
    const plans = await loadEach(titleLookupCities(theme), fetchCityItineraries);
    return { plans, itineraries: await loadEach(themeItineraryIds(theme, plans), fetchItinerary) };
};

// 전체 최신 목록은 한 쪽 분량뿐이라 새 글이 늘면 밀려남 → 여행지별로 불러옴
const loadArticles = async (theme) => Object.values(await loadEach(themeCities(theme), (city) => fetchArticles({ city })))
    .flatMap((data) => data.items);

const loadTheme = async (theme) => {
    const [spots, found, articles] = await Promise.all([loadEach(themeCities(theme), fetchSpots), loadItineraries(theme), loadArticles(theme)]);
    return { spots, ...found, articles };
};

/** 테마 페이지의 장소(여행지별)·공개 일정(목록은 여행지별, 상세는 번호별)·매거진 글. 모두 기존 공개 API → 보이는 범위도 같음 */
const useThemeData = (theme) => {
    const [state, setState] = useState(EMPTY);
    useEffect(() => {
        let alive = true;
        setState(EMPTY);
        if (theme) loadTheme(theme).then((data) => alive && setState({ ...data, loading: false }));
        return () => { alive = false; };
    }, [theme]);
    return state;
};

export default useThemeData;
