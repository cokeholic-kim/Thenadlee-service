// 경로를 모르는 구간의 이동 시간 어림 (직선거리 기준)
const MINUTES_PER_HOUR = 60;
const METERS_PER_KM = 1000;
const SPEED_KMH = { WALKING: 4, DRIVING: 35 };
// 대중교통: 역까지 걷고 기다리는 시간 + 시내 구간 + 그보다 먼 구간(급행·근교 열차)
// 값은 오사카·교토·고베·마쓰야마 8개 구간(2~31km)을 Google 지도 대중교통 시간과 비교해 맞춤
const TRANSIT = { ACCESS_MINUTES: 17, CITY_KM: 10, CITY_KMH: 25, LONG_KMH: 50 };

const minutesAt = (km, speed) => (km / speed) * MINUTES_PER_HOUR;

// 아주 가까우면 타러 가는 것보다 걷는 편이 빠름
const transitMinutes = (km) => {
    const cityKm = Math.min(km, TRANSIT.CITY_KM);
    const ride = TRANSIT.ACCESS_MINUTES + minutesAt(cityKm, TRANSIT.CITY_KMH) + minutesAt(km - cityKm, TRANSIT.LONG_KMH);
    return Math.min(ride, minutesAt(km, SPEED_KMH.WALKING));
};

/** 직선거리(m)와 이동수단으로 어림한 이동 시간(분, 1분 이상) */
export const estimateTravelMinutes = (meters, mode) => {
    const km = meters / METERS_PER_KM;
    const minutes = SPEED_KMH[mode] ? minutesAt(km, SPEED_KMH[mode]) : transitMinutes(km);
    return Math.max(1, Math.round(minutes));
};
