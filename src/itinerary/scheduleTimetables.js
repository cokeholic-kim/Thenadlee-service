import { computeLeg } from '../route/routeService';
import { dayTimetable, itineraryDayEnds } from './itineraryTimetable';
import { routePoints } from './dayEnds';

// 저장된 일정의 모든 일차 시간표 (캘린더·일정표 이미지·인쇄·엑셀 공용, 같은 구간은 지도에서 계산한 경로 캐시 사용)
//   숙소가 있으면(작성자 본인) 숙소에서 출발·숙소까지 구간도 포함
const toPoint = (item) => ({ lat: Number(item.lat), lng: Number(item.lon) });

const computeDayLegs = async (points, { travelMode, countryCode }, provider) => {
    const legs = [];
    for (let index = 1; index < points.length; index += 1) {
        legs.push(await computeLeg(toPoint(points[index - 1]), toPoint(points[index]), travelMode, null, provider, countryCode));
    }
    return legs;
};

/** 일차 순서대로 시간표 [{ rows, end, endTravel, ends }] (ends = 그날 숙소) */
export const computeTimetables = async (itinerary, provider) => {
    const timetables = [];
    for (const [dayIndex, day] of itinerary.days.entries()) {
        const ends = day.items.length > 0 ? itineraryDayEnds(itinerary, dayIndex) : {};
        const legs = await computeDayLegs(routePoints(day.items, ends), itinerary, provider);
        timetables.push({ ...dayTimetable(day, legs, itinerary.travelMode, ends), ends });
    }
    return timetables;
};
