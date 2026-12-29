// Google 길찾기가 대중교통 경로를 주지 않는 나라 (일본: 대부분 결과 없음, 오사카는 걷는 경로만 와서 "결과 없음"으로는 구분되지 않음)
const COUNTRIES_WITHOUT_TRANSIT = ['JP'];
const GOOGLE_DIRECTIONS_URL = 'https://www.google.com/maps/dir/?api=1';
const pointText = (point) => `${point.lat},${point.lng}`;

export const hasTransitRoutes = (countryCode) => !COUNTRIES_WITHOUT_TRANSIT.includes(countryCode);

/** 두 지점의 대중교통 길찾기를 Google 지도에서 여는 주소 (무료 링크) */
export const googleTransitUrl = (origin, destination) =>
    `${GOOGLE_DIRECTIONS_URL}&origin=${encodeURIComponent(pointText(origin))}&destination=${encodeURIComponent(pointText(destination))}&travelmode=transit`;
