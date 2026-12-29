// Google 길찾기가 대중교통 경로를 주지 않는 나라와, 실제 노선을 볼 지도
const GOOGLE_DIRECTIONS_URL = 'https://www.google.com/maps/dir/?api=1';
const AMAP_NAVIGATION_URL = 'https://uri.amap.com/navigation';
const AMAP_SOURCE = 'thenadlee';

const googlePoint = (point) => encodeURIComponent(`${point.lat},${point.lng}`);
const amapPoint = (point) => encodeURIComponent(`${point.lng},${point.lat}`);

const googleTransitUrl = (origin, destination) =>
    `${GOOGLE_DIRECTIONS_URL}&origin=${googlePoint(origin)}&destination=${googlePoint(destination)}&travelmode=transit`;

// 고덕지도는 경도가 먼저. 중국 여행지의 장소 좌표는 Google 지도의 중국 지역과 같은 좌표계(GCJ-02)라 그대로 넘김
const amapTransitUrl = (origin, destination) =>
    `${AMAP_NAVIGATION_URL}?from=${amapPoint(origin)}&to=${amapPoint(destination)}&mode=bus&src=${AMAP_SOURCE}`;

// 일본: 대부분 결과 없음, 오사카는 걷는 경로만 와서 "결과 없음"으로는 구분되지 않음
// 중국: 결과 없음. 현지에서는 Google 지도가 막혀 있어 고덕지도로 연결
const TRANSIT_MAPS = {
    JP: { mapName: 'Google 지도', urlOf: googleTransitUrl },
    CN: { mapName: '고덕지도', urlOf: amapTransitUrl },
};

export const hasTransitRoutes = (countryCode) => !TRANSIT_MAPS[countryCode];

/** 대중교통 경로가 없는 나라에서 두 지점의 노선을 여는 무료 링크 { url, mapName } */
export const transitLinkOf = (countryCode, origin, destination) => {
    const { mapName, urlOf } = TRANSIT_MAPS[countryCode];
    return { mapName, url: urlOf(origin, destination) };
};
