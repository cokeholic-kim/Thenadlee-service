import React, { useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { setDayStartTime } from '../modules/itinerary';
import { DEFAULT_START_TIME, DEFAULT_STAY_MINUTES, buildTimetable } from '../itinerary/timetable';
import { TravelLine } from './SpotTiming';
import { STAY_SECTION_ID } from './StaySection';

// 현재 일차 시간표: 숙소가 있으면 숙소에서 나서는 시각부터, 끝 숙소까지 (경로를 다시 찾는 중에는 거리로 어림)
export const useDayTimetable = (spots, route, ends) => {
    const { dayStartTimes, stayMinutes } = useSelector((state) => state.itinerary);
    const activeDay = useSelector((state) => state.add.activeDay);
    const startTime = dayStartTimes[activeDay] || DEFAULT_START_TIME;
    const { loading, legs, travelMode } = route || {};
    return useMemo(() => buildTimetable(spots, {
        startTime, legs: loading ? [] : legs, travelMode, stayOf: (spot) => stayMinutes[spot.id] ?? DEFAULT_STAY_MINUTES,
        startPoint: ends?.start, endPoint: ends?.end,
    }), [spots, startTime, loading, legs, travelMode, stayMinutes, ends]);
};

// 숙소 이름을 누르면 숙소 칸으로 (숙소를 바꾸는 곳은 숙소 칸 한 곳)
const scrollToStaySection = () => document.getElementById(STAY_SECTION_ID)?.scrollIntoView({ behavior: 'smooth', block: 'center' });

const StayName = ({ point }) => (
    <button type="button" className="day-stay-name" onClick={scrollToStaySection}>🛏 {point.spotName}</button>
);

// 일차별 출발 시각 (장소를 담았을 때만). 숙소에서 시작하는 날은 "숙소에서 출발"
export const DayStartTime = ({ hasSpots, startPoint }) => {
    const dispatch = useDispatch();
    const activeDay = useSelector((state) => state.add.activeDay);
    const startTime = useSelector((state) => state.itinerary.dayStartTimes[activeDay]) || DEFAULT_START_TIME;
    if (!hasSpots) return null;
    return (
        <div className="day-start-time">
            <span>{startPoint ? <><StayName point={startPoint} />에서 출발</> : `${activeDay + 1}일차 출발`}</span>
            <input type="time" aria-label={`${activeDay + 1}일차 출발 시각`} value={startTime} step={600}
                onChange={(e) => dispatch(setDayStartTime(activeDay, e.target.value))} />
        </div>
    );
};

// 일정 끝 시각. 숙소로 돌아가는 날은 숙소까지 이동 + 도착 시각
export const DayEndTime = ({ timetable, endPoint }) => {
    if (timetable.rows.length === 0) return null;
    const nextDay = timetable.end.nextDay && ' (다음 날)';
    if (!endPoint) return <p className="day-end-time">일정 끝 <strong>{timetable.end.text}</strong>{nextDay}</p>;
    return (
        <div className="day-end-time is-stay">
            {timetable.endTravel && <TravelLine travel={timetable.endTravel} />}
            <p><StayName point={endPoint} /> 도착 <strong>{timetable.end.text}</strong>{nextDay}</p>
        </div>
    );
};
