import React from 'react';
import { useDispatch } from 'react-redux';
import { reorderDay } from '../modules/add';
import { canOptimize, optimizeSpotOrder } from '../itinerary/routeOrder';
import { formatDistance } from '../route/formatRoute';
import { toast } from '../ui/feedback';
import { trackEvent } from '../analytics/analytics';
import useActiveDayEnds from './useActiveDayEnds';

const idsOf = (spots) => spots.map((spot) => spot.id);

// 숙소가 있으면 왜 순서가 바뀌었는지 한 줄 (같은 버튼인데 결과가 달라 보이지 않게)
const resultLabel = ({ start, end }) => {
    if (start && end) return '🛏 숙소에서 출발해 돌아오는 순서로 정리했어요.';
    if (start) return '🛏 숙소에서 출발하는 순서로 정리했어요.';
    if (end) return '🛏 숙소로 돌아오는 순서로 정리했어요.';
    return '동선을 정리했어요.';
};

// 동선 정리: 현재 일차를 가까운 순서로 다시 배열하고, 몇 초 동안 "되돌리기"를 보여 줌
//   출발지는 그날 시작 숙소(없으면 첫 장소), 끝 숙소가 있으면 돌아오는 거리까지 따짐
const OptimizeRouteButton = ({ activeDay, spots }) => {
    const dispatch = useDispatch();
    const ends = useActiveDayEnds();
    if (!canOptimize(spots, ends)) return null;
    const onOptimize = () => {
        const result = optimizeSpotOrder(spots, ends);
        trackEvent('optimize_route', { spot_count: spots.length });
        if (!result.changed) return toast('이미 가까운 순서로 담겨 있어요.');
        dispatch(reorderDay(activeDay, idsOf(result.spots)));
        return toast(`${resultLabel(ends)} 직선거리 ${formatDistance(result.beforeMeters)} → ${formatDistance(result.afterMeters)}`,
            { actionLabel: '되돌리기', onAction: () => dispatch(reorderDay(activeDay, idsOf(spots))) });
    };
    const title = ends.start ? '숙소에서 출발해 가까운 곳부터 들르도록 순서를 바꿔요' : '첫 장소에서 출발해 가까운 곳부터 들르도록 순서를 바꿔요';
    return <button type="button" className="OptimizeBtn" onClick={onOptimize} title={title}>동선 정리</button>;
};

export default OptimizeRouteButton;
