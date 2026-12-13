import { DEFAULT_START_TIME, DEFAULT_STAY_MINUTES, buildTimetable } from '../itinerary/timetable';
import { optimizeSpotOrder } from '../itinerary/routeOrder';
import { dayEnds, staysFromResponse } from '../itinerary/dayEnds';

// 모임 계획 탭 하루 정보: 시간표(직선거리로 이동 시간 어림, 길찾기 호출 없음)와 더 짧은 순서가 있는지
//   day = { dayNo, startTime, spots: [{ spotId, lat, lon, stayMinutes }] }, ends = 그날 숙소 { start, end } (없으면 첫 장소 → 마지막 장소)

/** 확정 동선 응답(data.stays·dayCount, 모임 멤버에게만)으로 그날 숙소 */
export const planDayEnds = (data, day) => {
    const dayCount = data.dayCount || 0;
    return day.spots.length > 0 ? dayEnds(staysFromResponse(data.stays, dayCount), day.dayNo - 1, dayCount) : { start: null, end: null };
};

export const planDayStartTime = (day) => day.startTime || DEFAULT_START_TIME;

export const planDayTimetable = (day, travelMode, ends = {}) => buildTimetable(
    day.spots.map((spot) => ({ ...spot, id: spot.spotId })),
    { startTime: planDayStartTime(day), stayOf: (spot) => spot.stayMinutes ?? DEFAULT_STAY_MINUTES, travelMode,
        startPoint: ends.start || null, endPoint: ends.end || null },
);

/** 직선거리 기준으로 줄일 수 있으면 { beforeMeters, afterMeters }, 아니면 null (숙소가 있으면 숙소에서 출발·숙소까지 포함) */
export const shorterOrder = (day, ends = {}) => {
    const result = optimizeSpotOrder(day.spots, ends);
    return result.changed ? { beforeMeters: result.beforeMeters, afterMeters: result.afterMeters } : null;
};
