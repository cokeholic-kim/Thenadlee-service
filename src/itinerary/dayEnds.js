import { serverProvider } from '../community/externalPlace';

// 숙소 기준 하루 모양: 첫날은 첫 장소에서 시작해 숙소로, 중간 날은 숙소 → 숙소, 마지막 날은 숙소에서 나와 마지막 장소에서 끝
//   stays[n] = n일차(0부터) 일정이 끝나고 자는 숙소 { name, lat, lon, placeProvider, placeId } 또는 null. 밤은 일수 - 1개
//   경로·시간표·지도 핀이 모두 이 규칙만 씀 (숙소가 없으면 지금처럼 첫 장소 → 마지막 장소)

export const nightCount = (dayCount) => Math.max(0, dayCount - 1);

/** 같은 숙소인지 (이름·좌표) */
export const sameStay = (a, b) => Boolean(a && b) && a.name === b.name && Number(a.lat) === Number(b.lat) && Number(a.lon) === Number(b.lon);

/** 밤 수에 맞춘 숙소 목록 (모자라면 null 로 채움) */
export const normalizeStays = (stays = [], nights) => Array.from({ length: nights }, (_, index) => stays[index] || null);

/** 모든 밤이 같은 숙소면 그 숙소 (여행 전체 숙소 1곳), 아니면 null */
export const tripStay = (stays, nights) => {
    const list = normalizeStays(stays, nights);
    return list.length > 0 && list.every((stay) => sameStay(stay, list[0])) ? list[0] : null;
};

export const hasAnyStay = (stays, nights) => normalizeStays(stays, nights).some(Boolean);

/** 여행 기간이 바뀔 때: 숙소 1곳이었으면 늘어난 밤에도 그 숙소, 날마다 달랐으면 남는 밤만 유지 */
export const resizeStays = (stays, nights) => {
    const single = tripStay(stays, stays.length);
    return single ? Array(nights).fill(single) : normalizeStays(stays, nights);
};

const toPoint = (stay, role) => (stay ? { id: `stay-${role}`, spotName: stay.name, lat: Number(stay.lat), lon: Number(stay.lon), isStay: true } : null);

/** dayIndex 일차의 시작·끝 숙소 지점 (없으면 null) */
export const dayEnds = (stays, dayIndex, dayCount) => {
    const list = normalizeStays(stays, nightCount(dayCount));
    return { start: toPoint(dayIndex > 0 ? list[dayIndex - 1] : null, 'start'), end: toPoint(list[dayIndex], 'end') };
};

/** 경로를 계산할 지점: 시작 숙소 + 장소들 + 끝 숙소 */
export const routePoints = (spots, ends) => [ends.start, ...spots, ends.end].filter(Boolean);

/** 장소 이름 검색 결과({ id, provider, name, position }) → 숙소 */
export const stayFromPlace = (place) => ({
    name: place.name,
    lat: place.position.lat,
    lon: place.position.lng,
    placeProvider: serverProvider(place.provider) || null,
    placeId: place.id ? String(place.id) : null,
});

/** 서버 응답 stays [{ dayNo, name, lat, lng, placeProvider, placeId }] → 일차별 숙소 */
export const staysFromResponse = (rows = [], dayCount) => {
    const list = normalizeStays([], nightCount(dayCount));
    rows.filter((row) => row.dayNo >= 1 && row.dayNo <= list.length).forEach((row) => {
        list[row.dayNo - 1] = { name: row.name, lat: row.lat, lon: row.lng, placeProvider: row.placeProvider || null, placeId: row.placeId || null };
    });
    return list;
};

/** 저장 요청 형식 (정한 밤만) */
export const staysPayload = (stays, dayCount) => normalizeStays(stays, nightCount(dayCount))
    .map((stay, index) => stay && { dayNo: index + 1, name: stay.name, lat: Number(stay.lat), lng: Number(stay.lon), placeProvider: stay.placeProvider, placeId: stay.placeId })
    .filter(Boolean);
