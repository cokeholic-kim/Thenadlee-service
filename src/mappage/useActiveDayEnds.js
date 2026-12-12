import { useMemo } from 'react';
import { useSelector } from 'react-redux';
import { dayEnds } from '../itinerary/dayEnds';

// 지금 보는 일차의 시작·끝 숙소 지점 ({ start, end }, 없으면 null) — 경로·시간표·지도 핀이 함께 씀
const useActiveDayEnds = () => {
    const stays = useSelector((state) => state.itinerary.stays);
    const activeDay = useSelector((state) => state.add.activeDay);
    const dayCount = useSelector((state) => state.add.days.length);
    return useMemo(() => dayEnds(stays, activeDay, dayCount), [stays, activeDay, dayCount]);
};

export default useActiveDayEnds;
