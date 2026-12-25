// 여러 장소에 맞춰 지도를 옮길 때 가장자리 여백(px)
const DEFAULT_PADDING = { top: 60, right: 60, bottom: 60, left: 60 };
// 휴대폰은 지도 위를 도구 줄·검색창이, 아래를 경로 패널이 덮으므로 그만큼 비움
const MOBILE_MAP_PADDING = { top: 130, right: 50, bottom: 95, left: 50 };
const MOBILE_QUERY = '(max-width: 600px)';

// 도구·경로 패널이 덮는 지도(일정 짜는 화면)에서만 휴대폰 여백을 씀
export const fitPaddingOf = (mapElement) => {
    const covered = Boolean(mapElement?.closest('.map-area__map'));
    return covered && window.matchMedia(MOBILE_QUERY).matches ? MOBILE_MAP_PADDING : DEFAULT_PADDING;
};
