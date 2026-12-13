import { DEFAULT_START_TIME, DEFAULT_STAY_MINUTES, buildTimetable } from './timetable';
import { dayEnds, staysFromResponse } from './dayEnds';

/** 저장된 일정(상세 응답)의 일차 숙소 { start, end } — 응답 stays 는 작성자·모임 멤버에게만 실림, 없으면 둘 다 null */
export const itineraryDayEnds = (itinerary, dayIndex) => {
    const dayCount = itinerary.days.length;
    return dayEnds(staysFromResponse(itinerary.stays, dayCount), dayIndex, dayCount);
};

// 저장된 일정(상세 응답)의 하루 시간표: day = { startTime, items: [{ spotId, lat, lon, stayMinutes }] }, ends = 그날 숙소
export const dayTimetable = (day, legs, travelMode, ends = {}) => buildTimetable(
    day.items.map((item) => ({ ...item, id: item.spotId })),
    {
        startTime: day.startTime || DEFAULT_START_TIME,
        stayOf: (item) => item.stayMinutes ?? DEFAULT_STAY_MINUTES,
        legs,
        travelMode,
        startPoint: ends.start || null,
        endPoint: ends.end || null,
    },
);
