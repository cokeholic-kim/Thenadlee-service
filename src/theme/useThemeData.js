import { useEffect, useState } from 'react';
import { fetchSpots } from '../api/communityApi';
import { fetchItinerary } from '../api/itineraryApi';
import { fetchArticles } from '../api/articleApi';
import { themeCities, themeItineraryIds } from './themeContent';

const EMPTY = { loading: true, spots: {}, itineraries: {}, articles: [] };

// 하나를 못 불러와도(비공개로 바뀐 일정 등) 나머지는 보여 줌
const loadEach = async (keys, load) => {
    const values = await Promise.all(keys.map((key) => load(key).catch(() => null)));
    return Object.fromEntries(keys.map((key, index) => [key, values[index]]).filter(([, value]) => value));
};

const loadTheme = async (theme) => {
    const [spots, itineraries, articles] = await Promise.all([
        loadEach(themeCities(theme), fetchSpots),
        loadEach(themeItineraryIds(theme), fetchItinerary),
        fetchArticles({}).then((data) => data.items).catch(() => []),
    ]);
    return { spots, itineraries, articles };
};

/** 테마 페이지의 장소(여행지별)·공개 일정(번호별)·매거진 글. 모두 기존 공개 API → 보이는 범위도 같음 */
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
