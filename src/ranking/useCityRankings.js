import { useEffect, useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import { fetchCityRankings } from '../api/cityApi';

// 여행지 장소 순위 "많이 가는 곳" (관광공사 내비게이션 검색 기준): 검색창 제안·추천 목록 배지·인기순이 함께 씀
//   같은 화면에서 여러 곳이 불러도 한 번만 받도록 여행지별로 기억 (실패하면 다음에 다시)
const cache = new Map();

const load = (cityName) => {
    if (!cache.has(cityName)) {
        cache.set(cityName, fetchCityRankings(cityName).catch(() => { cache.delete(cityName); return null; }));
    }
    return cache.get(cityName);
};

/** { popular: { periodKey, basis, items: [{ spotId, rank }] } | null } 또는 불러오기 전 null */
const useCityRankings = (cityName) => {
    const [rankings, setRankings] = useState(null);
    useEffect(() => {
        let cancelled = false;
        if (cityName) load(cityName).then((data) => { if (!cancelled) setRankings(data); });
        return () => { cancelled = true; };
    }, [cityName]);
    return rankings;
};

/** 장소 번호 → 순위 (많이 가는 곳) */
export const usePopularRankMap = (cityName) => {
    const rankings = useCityRankings(cityName);
    return useMemo(() => new Map((rankings?.popular?.items || []).map((item) => [item.spotId, item.rank])), [rankings]);
};

/** 많이 가는 곳 [{ spot, rank }] — 추천 장소 목록에 있는 것만 (count 개까지) + 근거 문구 */
export const usePopularSpots = (cityName, count) => {
    const rankings = useCityRankings(cityName);
    const spots = useSelector((state) => state.add.data);
    return useMemo(() => {
        const popular = rankings?.popular;
        if (!popular) return null;
        const byId = new Map(spots.map((spot) => [spot.id, spot]));
        const items = popular.items.map((item) => ({ spot: byId.get(item.spotId), rank: item.rank })).filter((item) => item.spot).slice(0, count);
        return items.length === 0 ? null : { items, basis: popular.basis, period: periodText(popular.periodKey) };
    }, [rankings, spots, count]);
};

// 202610 → 2026년 10월
export const periodText = (periodKey) => (/^\d{6}$/.test(periodKey || '') ? `${periodKey.slice(0, 4)}년 ${Number(periodKey.slice(4))}월` : '');

export default useCityRankings;
